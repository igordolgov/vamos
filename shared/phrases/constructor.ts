// ============================================================
// shared/phrases/constructor.ts — «Конструктор фраз»
// (страница /phrases, вкладка «Конструктор»; ТЗ v2.0).
//
// Концепция: пользователь выбирает тип предложения → шаблон →
// видит готовую случайную фразу, собранную из ВЫУЧЕННЫХ слов.
// Кнопка «Случайная сборка» генерирует новую фразу того же
// шаблона. Палитры слов нет — пользователь наблюдает паттерн
// в разных лексических вариациях (enriched input / input flooding).
//
// Как ТЗ ложится на существующий корпус:
// — «типы предложений» → PhraseKind шаблонов:
//   statement = 'aff', question = 'yesno' | 'qw', negative = 'neg';
// — «level gate» → урок шаблона и settings.level
//   (сравнение LEVEL_ORDER — как на всей странице фраз), в UI нет
//   if (level === 'A1'): рендерится то, что вернули фильтры;
// — «только выученные слова» → knownSet + countTemplate (порог
//   KNOWN_THRESHOLD = 2 НЕ дублируется — читается из хранилища);
// — «latam-only, без vos/vosotros» → гарантировано самим корпусом
//   (курс без vosotros, набор лиц 1s/2s/3s/1p/3p);
// — «слоты шаблона» → юниты комбинаторного шаблона (schema.ts),
//   templateSlots выводит подписи-«скелет» для плиток и экрана фразы;
// — «сгенерированная фраза» → sampleFill (случайное заполнение из
//   известных слов) + render/ru шаблона.
// ============================================================

import type { PartOfSpeech, Word } from '../types'
import type { Fill, PhraseKind, Template, Unit } from './schema'
import {
  GROUP_FUNCTION,
  GROUP_SITUATION,
  PHRASE_FUNCTIONS,
  PHRASE_GROUPS,
  PHRASE_TASKS,
  type PhraseFunctionId,
  type PhraseSituationId,
} from './schema'
import { countTemplate, guidedFill, sampleFill, templateReady } from './engine'
import { lessonLevel, LEVEL_ORDER, type LevelId } from '../data/lessons'
import { allTemplates } from './templates'
import { ALL_WORDS } from '../data/words'
import { wordForms } from '../practice'

// ============================================================
// Педагогические резолверы: функция / ситуация / трудность
// ============================================================

/**
 * Коммуникативная функция шаблона (CEFR): что учащийся сможет сделать.
 * Своя функция шаблона > типовая функция группы (грамматика остаётся
 * в group — она для сортировки и справки, не для выбора). Фильтр
 * «функция» в Конструкторе строится по этому резолверу.
 */
export function templateFunction(t: Template): PhraseFunctionId {
  return t.function ?? GROUP_FUNCTION[t.group as keyof typeof GROUP_FUNCTION] ?? 'description'
}

/** Ситуация общения (где фраза выживает): шаблон > группа */
export function templateSituation(t: Template): PhraseSituationId | undefined {
  return t.situation ?? GROUP_SITUATION[t.group as keyof typeof GROUP_SITUATION]
}

/**
 * Трудность шаблона независимо от урока (урок ≠ трудность: учащийся
 * может знать слова урока 5, но не знать урока 3). Явная difficulty
 * переопределяет урок — иначе гейт по уровню урока как раньше.
 */
export function templateDifficulty(t: Template): LevelId {
  return t.difficulty ?? lessonLevel(t.lesson)
}

/** Функции, представленные среди плиток, в порядке PHRASE_FUNCTIONS */
export function functionsOf(tiles: Array<{ template: Template }>): Array<{ id: PhraseFunctionId; ru: string; es: string }> {
  const present = new Set(tiles.map((x) => templateFunction(x.template)))
  return PHRASE_FUNCTIONS.filter((f) => present.has(f.id))
}

// ============================================================
// MasteryGate (mastery learning, Bloom): сложная конструкция
// открывается после прочного освоения базовой
// ============================================================

/** Что вернул замок: порог не набран */
export interface TemplateLock {
  /** Базовый шаблон, чьё освоение открывает замок */
  prevId: string
  /** Сколько верных сборок нужно */
  threshold: number
  /** Сколько уже есть */
  have: number
}

/**
 * Замок шаблона по masteryGate: шаблон закрыт, пока у prevTemplateId
 * меньше threshold верных сборок (агрегат по progress.phrases — сумма
 * correct по вариантам из templateProgressOf). Открыт (null) — без
 * masteryGate или порог набран.
 */
export function templateLock(
  t: Template,
  mastery: Record<string, number> | undefined,
): TemplateLock | null {
  const g = t.masteryGate
  if (!g) return null
  const have = mastery?.[g.prevTemplateId] ?? 0
  return have >= g.threshold ? null : { prevId: g.prevTemplateId, threshold: g.threshold, have }
}

// ============================================================
// Карта коммуникативных задач (сводный план, слой B): «что я уже
// умею сказать». Прогресс — сумма верных сборок шаблонов задачи
// из TemplateProgress (новых счётчиков не нужно)
// ============================================================

/** Сколько верных сборок закрывают задачу */
export const TASK_DONE_OK = 6

/** Прогресс одной задачи карты */
export interface TaskProgress {
  id: string
  /** Верных сборок по всем шаблонам задачи */
  correct: number
  /** Задача закрыта (correct ≥ TASK_DONE_OK) */
  done: boolean
}

/**
 * Задачи шаблона: реестр PHRASE_TASKS (по входящим шаблонам) плюс
 * собственные taskIds шаблона — обе привязки дают одинаковый эффект.
 */
export function templateTasks(t: Template): string[] {
  const out: string[] = []
  for (const task of PHRASE_TASKS) {
    if (task.templates.includes(t.id) || (t.taskIds?.includes(task.id) ?? false)) out.push(task.id)
  }
  return out
}

/**
 * Прогресс задач карты: сумма correct по шаблонам задачи
 * (аргумент — «templateId → верных сборок», как masteryCounts
 * из templateProgressOf). Закрыта при correct ≥ TASK_DONE_OK.
 */
export function taskProgressOf(correctByTemplate: Record<string, number>): Record<string, TaskProgress> {
  const out: Record<string, TaskProgress> = {}
  for (const task of PHRASE_TASKS) {
    let correct = 0
    for (const tplId of task.templates) correct += correctByTemplate[tplId] ?? 0
    out[task.id] = { id: task.id, correct, done: correct >= TASK_DONE_OK }
  }
  return out
}

/** Тип предложения в конструкторе (ТЗ: statement | question | negative) */
export type ConstructorType = 'statement' | 'question' | 'negative'

/** Варианты шаблонов, обслуживающие тип предложения */
export const TYPE_KINDS: Record<ConstructorType, PhraseKind[]> = {
  statement: ['aff'],
  question: ['yesno', 'qw'],
  negative: ['neg'],
}

/** Шаблон поддерживает тип предложения? */
export function templateHasType(t: Template, type: ConstructorType): boolean {
  return TYPE_KINDS[type].some((k) => t.variants.includes(k))
}

/**
 * Какой вариант шаблона использовать для генерации. У вопросительного
 * предпочитаем «qw» (с вопросительным словом) — «yesno» остаётся
 * шаблонам без вопросительного слова.
 */
export function kindForType(t: Template, type: ConstructorType): PhraseKind | null {
  for (const k of TYPE_KINDS[type]) if (t.variants.includes(k)) return k
  return null
}

/**
 * Шаблоны без пилюль, которые не показываются в Конструкторе (ТЗ:
 * «убрать шаблоны без пилюль, кроме шаблонов времён»). Скрытие only в
 * Конструкторе: сами шаблоны остаются в allTemplates() — ID, прогресс
 * и практика не затрагиваются, счётчики движка не меняются.
 * Шаблоны времён и наклонений (past, subjuntivo, condicional…) сюда
 * не входят, даже если у них нет пилюль.
 */
export const CONSTRUCTOR_HIDDEN_IDS: ReadonlySet<string> = new Set([
  't-qw-que-hora',
  't-qw-que-tiempo',
  't-tiempo-bueno',
  't-llueve-nieva',
  't-cafe-cuenta',
  't-trae-cuenta',
  't-podria-pagar',
  't-qw-donde',
  't-qw-como-estar',
  't-qw-cuantos-anos',
  't-qw-que-duele',
  't-saludo',
  't-cortesia',
  't-hola-que-tal',
  't-bien-gracias',
  't-mucho-gusto-preg',
  't-se-dice-que',
])

/**
 * Пулы шаблонов по типам предложения. Шаблон проходит фильтр, если:
 * 1) уровень урока шаблона ≤ уровня пользователя (level gate);
 * 2) все requires выучены (только выученные слова);
 * 3) в шаблоне есть хоть одна собираемая фраза (countTemplate > 0).
 * Сортировка — педагогический приоритет: урок, длина паттерна, id
 * (короткие простые паттерны первыми — ТЗ byPedagogicalPriority).
 */
export function constructorPools(
  level: LevelId,
  known: Set<string>,
): Record<ConstructorType, Template[]> {
  const maxOrder = LEVEL_ORDER[level]
  const master = allTemplates()
    .filter((t) => !CONSTRUCTOR_HIDDEN_IDS.has(t.id))
    // Зона ближайшего развития (Vygotsky): трудность шаблона — это
    // не обязательно его урок (урок ≠ трудность); explicit difficulty
    // переопределяет lessonLevel (см. templateDifficulty)
    .filter((t) => LEVEL_ORDER[templateDifficulty(t)] <= maxOrder)
    .filter((t) => t.requires.every((id) => known.has(id)))
    .filter((t) => countTemplate(t, known) > 0)
    .sort(
      (a, b) =>
        a.lesson - b.lesson ||
        a.units.length - b.units.length ||
        a.id.localeCompare(b.id),
    )
  const res: Record<ConstructorType, Template[]> = {
    statement: [],
    question: [],
    negative: [],
  }
  for (const t of master) {
    for (const type of Object.keys(res) as ConstructorType[]) {
      if (templateHasType(t, type)) res[type].push(t)
    }
  }
  return res
}

// ============================================================
// Слоты: подписи-«скелет» шаблона для плиток и экрана фразы
// ============================================================

/** Подписи осей по роли свободной оси (когда слова оси — функция
 *  от заполнения и часть речи первого слова не узнать) */
const ROLE_LABELS: Record<string, string> = {
  s: 'Кто',
  v: 'Действие',
  io: 'Кому',
  adv: 'Обстоятельство',
  m: 'Степень',
  num: 'Сколько',
  pais: 'Страна',
  a: 'Признак',
  x: 'Кто/Что',
  wx: 'Кто/Что',
}

const POS_LABELS: Record<PartOfSpeech, string> = {
  pronoun: 'Кто',
  noun: 'Кто/Что',
  verb: 'Действие',
  adjective: 'Какой',
  adverb: 'Обстоятельство',
  number: 'Сколько',
  question: 'Вопрос',
  determiner: 'Определитель',
  preposition: 'Предлог',
  conjunction: 'Союз',
  construction: 'Конструкция',
}

function axisLabel(unit: Extract<Unit, { kind: 'free' }>): string {
  if (Array.isArray(unit.words) && unit.words.length > 0) {
    return POS_LABELS[unit.words[0]!.pos] ?? ROLE_LABELS[unit.role] ?? unit.role
  }
  return ROLE_LABELS[unit.role] ?? unit.role
}

/**
 * Схема слотов шаблона — подписи по юнитам в порядке перечисления:
 * «[Кто] → [Действие] → [Что]». Служебные внутренние роли
 * (определитель, число, прилагательное именной группы) не показываются —
 * они часть «Кто/Что», как артикль в чанке «el arroz» (ТЗ: артикль
 * и предлог инкапсулированы в чанк).
 */
export function templateSlots(t: Template): string[] {
  const out: string[] = []
  for (const u of t.units) {
    switch (u.kind) {
      case 'free':
        out.push(axisLabel(u))
        break
      case 'np':
        out.push('Кто/Что')
        break
      case 'verbObj':
        out.push('Действие', 'Что')
        break
      case 'verbPrep':
        out.push('Действие', 'Где / с кем')
        break
      case 'npDep':
        out.push('Кто/Что', 'Какой')
        break
      case 'anchorDep':
        out.push('Кто/Что', 'Какой')
        break
    }
  }
  // «Действие» рядом с «Действие» (модальный + инфинитив) не дублируем
  const dedup = out.filter((s, i) => i === 0 || s !== out[i - 1])
  // Фиксированные фразы без юнитов (Hola, Buenas tardes…) — шаблон целиком:
  // подпись-слот одна, «Фраза»
  return dedup.length > 0 ? dedup : ['Фраза']
}

// ============================================================
// Счётчики
// ============================================================

/** Плитка экрана 2: шаблон + счётчик фраз выбранного типа.
 *  Название плитки — грамотная формула template.title
 *  («сущ. + estar + en + место»), она различает шаблоны —
 *  обобщённые слоты на плитках больше не нужны */
export interface ConstructorTile {
  template: Template
  count: number
}

/** Число фраз шаблона ОДНОГО варианта — точный подсчёт движком
 *  (countTemplate ведёт счёт только по переданным вариантам) */
export function countOfKind(t: Template, known: Set<string>, kind: PhraseKind): number {
  if (!t.variants.includes(kind)) return 0
  return countTemplate(t, known, [kind])
}

/**
 * Группы, представленные среди плиток шаблонов, в учебном порядке
 * (порядок PHRASE_GROUPS). Служит фильтру «группа» на экране 2 —
 * бывший фильтр вкладки «Все» (объединение вкладок: выбор варианта
 * — плитки типа, выбор группы — этот фильтр, список фраз — экран 3).
 */
export function groupsOf(tiles: Array<{ template: Template }>): string[] {
  const present = new Set(tiles.map((t) => t.template.group))
  return PHRASE_GROUPS.filter((g) => present.has(g))
}

// ============================================================
// Случайная фраза + буферы недавних (ТЗ п. 8)
// ============================================================

/** Токен фразы для цветовой подсветки слотов: текст и класс роли
 *  (.word-tile--* в main.css — та же легенда, что у «Сборки фразы») */
export interface PhraseToken {
  text: string
  cls: string
}

/** Цвет токена по роли слова — как POS_COLOR в QuizBuild */
const TOKEN_COLOR: Partial<Record<PartOfSpeech, string>> = {
  verb: 'verb',
  noun: 'noun',
  adjective: 'adj',
  preposition: 'prep',
  determiner: 'prep',
  pronoun: 'pronoun',
  adverb: 'adverb',
}

/**
 * Разложить испанскую фразу на токены с классом роли. Слова фразы
 * резолвятся по формам слов заполнения (+requires+вопросительное
 * слово); служебные склейки («no», «¿…?») остаются нейтральными —
 * отрицание и пунктуация серые, как плитки .word-tile--none.
 */
export function phraseTokens(es: string, words: Word[]): PhraseToken[] {
  const posOf = new Map<string, PartOfSpeech>()
  for (const w of words) {
    for (const f of wordForms(w)) if (!posOf.has(f)) posOf.set(f, w.pos)
  }
  return es
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const bare = tok.toLowerCase().replace(/[¿?¡!.,;:]/g, '')
      const pos = posOf.get(bare)
      const color = pos ? TOKEN_COLOR[pos] : undefined
      return { text: tok, cls: color ? `word-tile--${color}` : '' }
    })
}

/** Сгенерированная фраза (ТЗ GeneratedPhrase) */
export interface GeneratedPhrase {
  /** Идентичность: templateId + id слов заполнения + вариант */
  id: string
  templateId: string
  kind: PhraseKind
  es: string
  ru: string
  /** id слов заполнения — для буфера недавних слов */
  wordIds: string[]
  /** Токены с ролями — для подсветки слотов */
  tokens: PhraseToken[]
  /** Схема слотов шаблона («Кто → Действие → Что») */
  slots: string[]
}

/** Ключ заполнения — как phraseKeyWithIndexes движка (движок приватный) */
export function phraseIdOf(t: Template, fill: Fill, kind: PhraseKind): string {
  const ids = Object.values(fill)
    .filter((v): v is Word => !!v && typeof v === 'object' && 'id' in v)
    .map((w) => w.id)
    .sort()
  return `${t.id}|${ids.join(',')}|${kind}`
}

function fillWordIds(fill: Fill): string[] {
  const ids: string[] = []
  for (const v of Object.values(fill)) {
    if (v && typeof v === 'object' && 'id' in v && !ids.includes(v.id)) ids.push(v.id)
  }
  return ids
}

function buildGenerated(t: Template, fill: Fill, kind: PhraseKind): GeneratedPhrase {
  const wordIds = fillWordIds(fill)
  const extra: Word[] = []
  for (const id of t.requires) {
    const w = wordById(id)
    if (w) extra.push(w)
  }
  if (t.questionWord) extra.push(t.questionWord)
  const words = [...fillWords(fill), ...extra.filter((w) => !wordIds.includes(w.id))]
  const es = t.render(fill, kind)
  return {
    id: phraseIdOf(t, fill, kind),
    templateId: t.id,
    kind,
    es,
    ru: t.ru(fill, kind),
    wordIds,
    tokens: phraseTokens(es, words),
    slots: templateSlots(t),
  }
}

function fillWords(fill: Fill): Word[] {
  const out: Word[] = []
  for (const v of Object.values(fill)) {
    if (v && typeof v === 'object' && 'id' in v && !out.some((w) => w.id === v.id)) {
      out.push(v as Word)
    }
  }
  return out
}

/** Слово словаря по id — для requires-слов фразы (p-nada, v-ser…) и
 *  вопросительного слова: они не в заполнении, но в тексте фразы */
function wordById(id: string): Word | undefined {
  return ALL_WORDS.find((w) => w.id === id)
}

// ============================================================
// Буферы недавних фраз/слов (ТЗ п. 8.4): максимум 3 id фраз и
// 15 id слов, FIFO. Без буфера кнопка «Случайная сборка» при
// маленьком пуле выдавала бы одни и те же фразы.
// ============================================================

export const MAX_RECENT_PHRASES = 3
export const MAX_RECENT_WORDS = 15

export interface RecentBuffers {
  phraseIds: string[]
  wordIds: string[]
}

export function emptyBuffers(): RecentBuffers {
  return { phraseIds: [], wordIds: [] }
}

export function pushRecent(buf: RecentBuffers, phrase: GeneratedPhrase): void {
  buf.phraseIds = [...buf.phraseIds, phrase.id].slice(-MAX_RECENT_PHRASES)
  buf.wordIds = [...buf.wordIds, ...phrase.wordIds].slice(-MAX_RECENT_WORDS)
}

/**
 * Случайная фраза шаблона из выученных слов. Жёсткий запрет — фраза
 * из буфера недавних (не показывается дважды подряд и в окне 3);
 * мягкое предпочтение — слова, не встречавшиеся в последних фразах
 * (попытки до тех пор, пока не найдётся «свежее» заполнение или не
 * кончатся попытки). null — шаблон не собирается.
 */
export function generateRandomPhrase(
  t: Template,
  known: Set<string>,
  kind: PhraseKind,
  recent: RecentBuffers,
  rand: () => number = Math.random,
  maxAttempts = 24,
): GeneratedPhrase | null {
  if (!kind || !t.variants.includes(kind) || !templateReady(t, known)) return null
  let best: { fill: Fill; overlap: number } | null = null
  for (let i = 0; i < maxAttempts; i++) {
    const fill = sampleFill(t, known, rand)
    if (!fill) return null
    const id = phraseIdOf(t, fill, kind)
    if (recent.phraseIds.includes(id)) continue
    const overlap = fillWordIds(fill).filter((w) => recent.wordIds.includes(w)).length
    if (!best || overlap < best.overlap) best = { fill, overlap }
    if (best.overlap === 0) break
  }
  return best ? buildGenerated(t, best.fill, kind) : null
}

/**
 * Разобранный пример шаблона (worked example, Sweller — novices first):
 * первая встреча с шаблоном в Конструкторе собирает каноничную фразу из
 * t.guidedDefaults («yo», «casa», «libro»), дальше — случайные сборки
 * (fading: подсказка убирается, остаётся problem solving). Слова примера
 * не выучены или ось не совпадает → ось случайна; примера нет вовсе →
 * null (вызывающий падает на generateRandomPhrase).
 */
export function generateWorkedExample(
  t: Template,
  known: Set<string>,
  kind: PhraseKind,
  rand: () => number = Math.random,
): GeneratedPhrase | null {
  if (!kind || !t.variants.includes(kind) || !templateReady(t, known)) return null
  if (!t.guidedDefaults) return null
  const fill = guidedFill(t, t.guidedDefaults, known, rand)
  return fill ? buildGenerated(t, fill, kind) : null
}

// ============================================================
// «Собери сам по цели» (сводный план, Фаза 4 — генеративное ядро):
// карта коммуникативных целей и заливка первой сборки
// ============================================================

/**
 * Карта целей «Собери сам»: шаблоны с t.goal среди играбельных
 * (замки и скрытые уже отфильтрованы вызывающим). Порядок — по уроку
 * (от простого к сложному; объединение пулов типов перемешивало уроки).
 */
export function goalPool(playable: Template[]): Template[] {
  return playable
    .filter((t) => !!t.goal)
    .sort((a, b) => a.lesson - b.lesson || a.id.localeCompare(b.id))
}

/**
 * Заливка фразы цели: на ПЕРВОЙ сборке шаблона (верных сборок ещё нет)
 * — каноничный пример t.guidedDefaults (worked example, как в практике:
 * guidedFillFor); дальше — случайные заливки из выученных слов (fading
 * guidance). Слова примера не выучены — guidedFill сам деградирует ось;
 * примера нет вовсе — обычный сэмплинг (дет-фильтры движка — errorless
 * на A1/A2: битых комбинаций не бывает).
 */
export function goalFillFor(
  t: Template,
  known: Set<string>,
  builds: number,
  rand: () => number = Math.random,
): Fill | null {
  if (builds === 0 && t.guidedDefaults) {
    const fill = guidedFill(t, t.guidedDefaults, known, rand)
    if (fill) return fill
  }
  return sampleFill(t, known, rand)
}

// ============================================================
// Естественность, «Микс шаблонов» и «Шаблон недели»
// (сводный план, слои E/F: интерливинг и автономия выбора)
// ============================================================

/** Порог фильтра «только частотные»: шаблоны ниже скрываются */
export const NATURALNESS_MIN = 3

/**
 * Естественность шаблона (1–5): явная naturalness > по умолчанию 4
 * (корпус собран из живых конструкций; ниже помечаются только
 * редкие/книжные комбинации — разметка корпуса ведётся постепенно).
 */
export function templateNaturalness(t: Template): number {
  return t.naturalness ?? 4
}

/**
 * Микс шаблонов (план, слой E, п.3.1): выбрать шаблон для следующей
 * фразы сессии. Жёсткое ограничение — не более 2 фраз подряд из одного
 * шаблона (если кроме «последних двух» ничего нет — разрешаем любой);
 * мягкий вес — шаблоны, встречавшиеся чаще, выпадают реже
 * (w = 1 / (1 + recentCount)). Пустой пул → null.
 */
export function pickMixTemplate(
  pool: Template[],
  recent: string[],
  rand: () => number = Math.random,
): Template | null {
  if (pool.length === 0) return null
  // Жёсткое окно «≤ 2 подряд»: исключаем шаблоны из двух последних
  const window = recent.slice(-2)
  const hard = pool.filter((t) => !window.includes(t.id))
  const candidates = hard.length > 0 ? hard : pool
  const counts = new Map<string, number>()
  for (const id of recent) counts.set(id, (counts.get(id) ?? 0) + 1)
  // Взвешенная жеребьёвка: свежие шаблоны тяжелее
  const weights = candidates.map((t) => 1 / (1 + (counts.get(t.id) ?? 0)))
  const total = weights.reduce((a, b) => a + b, 0)
  let r = rand() * total
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i]!
    if (r <= 0) return candidates[i]!
  }
  return candidates[candidates.length - 1]!
}

/**
 * «Шаблон недели» (план, слой B, п.2.1): один выделенный шаблон недели
 * среди доступных. Выбор ДЕТЕРМИНИРОВАННЫЙ и стабильный в течение
 * недели — hash(weekKey + templateId) % список, чтобы у всех сессий
 * недели он совпадал и не прыгал при смене уровня/словаря.
 * Пустой пул → null.
 */
export function templateOfWeek(pool: Template[], weekKey: string): Template | null {
  if (pool.length === 0) return null
  let best: { t: Template; h: number } | null = null
  for (const t of pool) {
    const h = strHash(`${weekKey}#${t.id}`)
    if (!best || h > best.h) best = { t, h }
  }
  return best?.t ?? null
}

/** ISO-неделя ключом «2026-W05»: смена недели меняет шаблон недели */
export function isoWeekKey(d: Date = new Date()): string {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const day = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7)
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

const DAY_MS = 86_400_000

/** Стабильный 32-битный hash строки (FNV-1a) — для «шаблона недели» */
function strHash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

// ============================================================
// «Фраза дня» (сводный план, слой B): детерминированная фраза
// суток + кнопка «Поделиться». Шаблон — hash(dayKey + id) (как
// «шаблон недели», ключ — сутки), заполнение — seeded PRNG: у всех
// сессий дня (и после перезагрузки) фраза одна и та же
// ============================================================

/** Ключ суток «2026-12-27» (локальная дата — день меняется в полночь) */
export function isoDayKey(d: Date = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Детерминированный PRNG (mulberry32) от строкового seed */
export function seededRandom(seed: string): () => number {
  let h = strHash(seed) || 1
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let x = Math.imul(h ^ (h >>> 15), 1 | h)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

/** Первый поддерживаемый шаблоном тип предложения
 *  (statement → question → negative) — для фразы дня и микса */
export function firstTypeOf(t: Template): ConstructorType | null {
  for (const type of ['statement', 'question', 'negative'] as ConstructorType[]) {
    if (templateHasType(t, type)) return type
  }
  return null
}

/**
 * Фраза дня: кандидаты по убыванию hash суток (как «шаблон недели»,
 * ключ — сутки), берётся ПЕРВЫЙ, который реально собирается из
 * выученных слов (requires/countTemplate) — жребий стабилен весь день:
 * заполнение seeded PRNG, буферы пусты (буферы сессии не влияют).
 * null — пул пуст или не собрался ни один кандидат.
 */
export function phraseOfTheDay(
  pool: Template[],
  known: Set<string>,
  dayKey: string,
): GeneratedPhrase | null {
  const ranked = pool
    .map((t) => ({ t, h: strHash(`${dayKey}#${t.id}`) }))
    .sort((a, b) => b.h - a.h)
    .slice(0, 12)
  for (const { t } of ranked) {
    const type = firstTypeOf(t)
    const kind = type ? kindForType(t, type) : null
    if (!kind) continue
    const p = generateRandomPhrase(t, known, kind, emptyBuffers(), seededRandom(`day:${dayKey}:${t.id}`))
    if (p) return p
  }
  return null
}
