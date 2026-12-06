// ============================================================
// shared/stats.ts — статистика изучения.
//
// Считает: известные слова, доступные фразы (по всем шаблонам),
// прогресс по частям речи и урокам, проекции «выучишь X → +Y фраз».
// ============================================================

import type { PartOfSpeech, Progress, Word } from './types'
import { KNOWN_THRESHOLD } from './types'
import { ALL_WORDS, WORD_COUNT, POS_LABELS, wordsByLesson, getWord, findWord } from './data/words'
import { LESSONS, lessonLevel } from './data/lessons'
import { allTemplates } from './phrases/templates'
import { countTemplate, gainsTemplate, templateReady } from './phrases/engine'
import type { Template } from './phrases/schema'
import { knownSet } from './progress-core'

// Лёгкая часть переехала в ./progress-core — re-export для совместимости
// (тесты и ленивые страницы импортируют как раньше)
export { knownSet, inProgressWords } from './progress-core'



/** Количество известных слов (level — только слова этого уровня:
 *  a1 не считает слова A2, они скрыты переключателем) */
export function knownWordsCount(progress: Progress, level: 'a1' | 'a2' = 'a2'): number {
  const known = knownSet(progress)
  if (level === 'a2') return known.size
  return ALL_WORDS.filter((w) => lessonLevel(w.lesson) === 'a1' && known.has(w.id)).length
}

/** Слов уровня (для дашборда): a1 — только уроки 1–39 */
export function wordsCountOfLevel(level: 'a1' | 'a2'): number {
  if (level === 'a2') return WORD_COUNT
  return ALL_WORDS.filter((w) => lessonLevel(w.lesson) === 'a1').length
}


// ============================================================
// Слабые слова — работа над ошибками
// ============================================================

/** Слабое слово: попытки были, ошибки тоже */
export interface WeakWord {
  word: Word
  correct: number
  wrong: number
}

/**
 * Слабые слова: слова с хотя бы одной неверной попыткой, отсортированные
 * по «слабости» — больше ошибок выше; при равных — меньше верных ответов
 * выше; при равных — более ранний урок выше (базовые слова важнее).
 * Основа блока «Слабые слова» и практики ?pool=weak.
 */
export function weakWords(progress: Progress, limit = 20): WeakWord[] {
  const out: WeakWord[] = []
  for (const [id, wp] of Object.entries(progress.words)) {
    if (wp.wrong <= 0) continue
    const word = findWord(id)
    if (!word) continue // слово удалено из словаря — счётчики не важны
    out.push({ word, correct: wp.correct, wrong: wp.wrong })
  }
  out.sort(
    (a, b) =>
      b.wrong - a.wrong ||
      a.correct - b.correct ||
      a.word.lesson - b.word.lesson ||
      a.word.id.localeCompare(b.word.id),
  )
  return out.slice(0, limit)
}

// ============================================================
// Подсчёт фраз (с кешированием по составу известных слов)
// ============================================================

const countCache = new Map<string, { known: number; total: number }>()

/** Кеш-ключ множества (отсортированные id) */
function setKey(set: Set<string>): string {
  return [...set].sort().join(',')
}

export interface PhraseStats {
  /** Доступных фраз из известных слов */
  known: number
  /** Всего возможных фраз (все слова) */
  total: number
}

/** Статистика фраз: доступно сейчас / всего возможно */
export function phraseStats(progress: Progress): PhraseStats {
  const known = knownSet(progress)
  const key = setKey(known)
  const cached = countCache.get(key)
  if (cached) return cached

  const templates = allTemplates()
  let knownPhrases = 0
  for (const t of templates) knownPhrases += countTemplate(t, known)
  // Всего возможно — константа корпуса (не зависит от прогресса):
  // считается один раз за жизнь модуля (totalCache в totalPhrases),
  // а не заново по каждому новому составу известных слов
  const result = { known: knownPhrases, total: totalPhrases() }
  // Ограничиваем кеш, чтобы не рос бесконечно
  if (countCache.size > 50) countCache.clear()
  countCache.set(key, result)
  return result
}

/** Сколько фраз доступно для произвольного множества слов */
export function phrasesForWords(wordIds: Set<string>): number {
  let total = 0
  for (const t of allTemplates()) total += countTemplate(t, wordIds)
  return total
}

/** Полный словарь одним множеством id (для константных тоталов) */
let allWordsSet: Set<string> | null = null
function allWordsIdSet(): Set<string> {
  if (!allWordsSet) allWordsSet = new Set(ALL_WORDS.map((w) => w.id))
  return allWordsSet
}

/** Тотал одного шаблона по всему словарю (константа шаблона).
 *  Раньше считался заново в phraseStats на каждый состав известных
 *  слов и в unlockKeys на каждый вызов — миллисекунды складывались
 *  в сотни на страницах «Возможности» и «Фразы». */
const templateTotalCache = new Map<string, number>()
function templateTotal(t: Template): number {
  const hit = templateTotalCache.get(t.id)
  if (hit !== undefined) return hit
  const total = countTemplate(t, allWordsIdSet())
  templateTotalCache.set(t.id, total)
  return total
}

/** Общий размер фразового корпуса (все слова во всех шаблонах).
 *  Кешируется на уровне модуля: SSR считает один раз за жизнь процесса. */
let totalCache: number | null = null
export function totalPhrases(): number {
  if (totalCache === null) {
    let total = 0
    for (const t of allTemplates()) total += templateTotal(t)
    totalCache = total
  }
  return totalCache
}

// ============================================================
// Проекции «выучишь X → будешь знать Y»
// ============================================================

export interface Opportunity {
  /** Слово, которое стоит выучить */
  word: Word
  /** Сколько НОВЫХ фраз откроется */
  newPhrases: number
  /** Сколько фраз будет всего после изучения */
  totalAfter: number
}

/**
 * Лучшие возможности: неизученные слова, отсортированные по тому,
 * сколько новых фраз они открывают. Основа страницы «Возможности».
 */
export function opportunities(progress: Progress, limit = 30): Opportunity[] {
  const known = knownSet(progress)
  const totals = opportunityGains(known)

  const list: Opportunity[] = []
  const current = phraseStats(progress).known
  for (const [wordId, gain] of totals) {
    const word = WORD_BY_ID.get(wordId)
    if (word && gain > 0 && !known.has(wordId)) {
      list.push({ word, newPhrases: gain, totalAfter: current + gain })
    }
  }
  // Сначала слова БЛИЖАЙШИХ уроков — то, что пользователь проходит
  // сейчас (просьба: в «выучите слово — откроются фразы» сначала
  // слова из ближайших уроков), внутри урока — по выигрышу фраз
  list.sort((a, b) => a.word.lesson - b.word.lesson || b.newPhrases - a.newPhrases)
  return list.slice(0, limit)
}

// ============================================================
// Кеш приростов «выучишь X → +Y» по составу известных слов
// ============================================================

/** Слово по id: O(1) вместо линейного поиска по словарю на каждый вызов */
const WORD_BY_ID: Map<string, Word> = new Map(ALL_WORDS.map((w) => [w.id, w]))

/** Приросты по каждому слову, агрегированные по всем шаблонам.
 *  Ключ кеша — состав известных слов: страницы вызывают
 *  opportunityFor для КАЖДОЙ карточки «Слова» (60 × пересчёт всех
 *  шаблонов = десятки секунд блокировки UI на телефоне), и после
 *  «Уже знал»/каждого ответа пересчитывали всё заново. Теперь
 *  полный проход по шаблонам — один на состав известных слов,
 *  дальше — lookup по Map. */
const gainsCache = new Map<string, Map<string, number>>()

function opportunityGains(known: Set<string>): Map<string, number> {
  const key = setKey(known)
  const hit = gainsCache.get(key)
  if (hit) return hit

  const templates = allTemplates()
  const totals = new Map<string, number>()
  for (const t of templates) {
    if (!templateReady(t, known)) continue
    for (const [wordId, gain] of gainsTemplate(t, known)) {
      totals.set(wordId, (totals.get(wordId) ?? 0) + gain)
    }
  }
  // Ограничиваем кеш: каждый состав известных слов — одна запись
  if (gainsCache.size > 20) gainsCache.clear()
  gainsCache.set(key, totals)
  return totals
}

/**
 * Проекция для конкретного слова: «выучишь «para» → +34 фразы».
 * Используется на страницах слов и уроках.
 */
export function opportunityFor(progress: Progress, wordId: string): Opportunity | null {
  const known = knownSet(progress)
  if (known.has(wordId)) return null
  const gain = opportunityGains(known).get(wordId) ?? 0
  if (gain <= 0) return null
  const current = phraseStats(progress).known
  return { word: WORD_BY_ID.get(wordId)!, newPhrases: gain, totalAfter: current + gain }
}

/**
 * Групповая проекция: «выучишь все предлоги → +N фраз».
 * Считает дельту от изучения всей группы слов разом.
 */
export function groupOpportunity(progress: Progress, words: Word[]): number {
  const known = knownSet(progress)
  const extended = new Set(known)
  for (const w of words) extended.add(w.id)
  const before = phrasesForWords(known)
  const after = phrasesForWords(extended)
  return after - before
}

// ============================================================
// «Ключи» к запертым шаблонам
// ============================================================

/** Один «ключ»: набор нехватаемых слов, открывающий группу шаблонов */
export interface UnlockKey {
  /** Слова, которых не хватает (нужно выучить все) */
  words: Word[]
  /** Сколько шаблонов откроется */
  templates: number
  /** Сколько фраз суммарно дадут эти шаблоны */
  potential: number
}

/**
 * Ключи к неактивным шаблонам: группирует их по набору нехватаемых
 * обязательных слов. Сначала — самые достижимые ключи (одно слово),
 * среди них — самые «богатые» по числу фраз. Подсказка вида
 * «выучите ser → откроется 4 шаблона, +22 000 фраз».
 */
/** Ключи: какими словами открываются пока запертые шаблоны.
 *  level — шаблоны A2 (уроки 40+) не считаются ключами, пока уровень
 *  A2 выключен: новый пользователь A1 должен видеть «выучи ser»,
 *  а не «выучи la semana pasada» (A2-гейт-маркеры) */
export function unlockKeys(progress: Progress, limit = 4, level: 'a1' | 'a2' = 'a1'): UnlockKey[] {
  const known = knownSet(progress)
  const groups = new Map<string, { ids: string[]; templates: number; potential: number }>()
  for (const t of allTemplates()) {
    if (level !== 'a2' && lessonLevel(t.lesson) !== 'a1') continue
    const missing = t.requires.filter((id) => !known.has(id))
    if (missing.length === 0) continue
    const key = [...missing].sort().join('+')
    const g = groups.get(key) ?? { ids: missing, templates: 0, potential: 0 }
    g.templates += 1
    g.potential += templateTotal(t)
    groups.set(key, g)
  }
  return [...groups.values()]
    .sort((a, b) => a.ids.length - b.ids.length || b.potential - a.potential)
    .slice(0, limit)
    .map((g) => ({ words: g.ids.map((id) => getWord(id)), templates: g.templates, potential: g.potential }))
}

// ============================================================
// Прогресс по частям речи и урокам
// ============================================================

export interface PosProgress {
  pos: PartOfSpeech
  label: { ru: string; es: string; icon: string }
  known: number
  total: number
}

/** Прогресс по частям речи (для колец на дашборде) */
export function progressByPos(progress: Progress): PosProgress[] {
  const known = knownSet(progress)
  const result: PosProgress[] = []
  for (const pos of Object.keys(POS_LABELS) as PartOfSpeech[]) {
    const words = ALL_WORDS.filter((w) => w.pos === pos)
    result.push({
      pos,
      label: POS_LABELS[pos],
      known: words.filter((w) => known.has(w.id)).length,
      total: words.length,
    })
  }
  return result
}

export interface LessonProgress {
  number: number
  titleRu: string
  titleEs: string
  hintRu: string
  known: number
  total: number
  /** Доля выученных слов, 0..1 */
  ratio: number
}

/** Прогресс по урокам (для страницы «Уроки»).
 *  opts.level — только уроки этого уровня (A1 по умолчанию:
 *  уроки A2 скрыты переключателем) */
export function progressByLessons(progress: Progress, level: 'a1' | 'a2' = 'a1'): LessonProgress[] {
  const known = knownSet(progress)
  return LESSONS.filter((lesson) => lessonLevel(lesson.number) === level).map((lesson) => {
    const words = wordsByLesson(lesson.number)
    const k = words.filter((w) => known.has(w.id)).length
    return {
      number: lesson.number,
      titleRu: lesson.titleRu,
      titleEs: lesson.titleEs,
      hintRu: lesson.hintRu,
      known: k,
      total: words.length,
      ratio: words.length ? k / words.length : 0,
    }
  })
}

/** Общий прогресс словаря, 0..1 */
export function overallProgress(progress: Progress): number {
  return knownWordsCount(progress) / WORD_COUNT
}

/** Сколько верных ответов осталось до «выучено» */
export function answersToKnown(progress: Progress, wordId: string): number {
  const wp = progress.words[wordId]
  if (!wp) return KNOWN_THRESHOLD
  return Math.max(0, KNOWN_THRESHOLD - wp.correct)
}
