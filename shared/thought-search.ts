// ============================================================
// shared/thought-search.ts — «Переводчик мыслей» v1 (волна 3).
//
// Дешёвая версия: пользователь пишет мысль ПО-РУССКИ, находим
// фразы курса, которые её выражают. Индекс — детерминированная
// выборка фраз генератора (walkFills с бюджетом листьев на
// шаблон: пространство комбинаторики обходится с шагом, все
// варианты aff/neg/qw), поиск — по нормализованным русским
// токенам: точное слово либо общий префикс от 4 букв («стоит» ↔
// «стоят», «куплю» ↔ «купить»). Сортировка — по числу совпавших
// слов, затем по близости длины фразы к запросу и по уроку.
//
// Почему walkFills, а не sampleFill: заливка «наудачу» строит
// ПОЛНЫЕ массивы опций np-юнита (существительные × артикли ×
// прилагательные — десятки тысяч объектов) на каждую заливку —
// сборка индекса занимала ~50 с. walkFills спускается по
// ограниченному пути — ~2 с на весь индекс, и выборка
// детерминирована (одинаковые результаты тестов между запусками).
//
// Модуль тяжёлый (тянет словарь и шаблоны) — страницей
// импортируется динамически, индекс строится один раз на сессию.
// ============================================================
import { TEMPLATES } from './phrases/templates'
import { walkFills } from './phrases/engine'
import { ALL_WORDS } from './data/words'

/** Вариант перевода мысли: испанская фраза + русский + источник */
export interface ThoughtHit {
  es: string
  ru: string
  templateId: string
  lesson: number
  group: string
}

/** Индекс поиска: фразы с предвычисленными токенами */
export interface ThoughtIndex {
  phrases: Array<ThoughtHit & { tokens: Set<string> }>
}

/**
 * Нормализация строки для поиска: нижний регистр, ё→е, срез
 * подсказок-маркеров «(тот самый)», пунктуация → пробелы.
 */
export function normRu(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .join(' ')
}

/**
 * Построить индекс: для каждого шаблона — не более maxLeaves
 * заливок (шаг обхода покрывает всё пространство понемногу),
 * для каждой — все варианты шаблона (утверждение/отрицание/вопрос).
 * Дубликаты фраз убираются.
 */
export function buildThoughtIndex(opts: { maxLeaves?: number } = {}): ThoughtIndex {
  const maxLeaves = opts.maxLeaves ?? 80
  const known = new Set(ALL_WORDS.map((w) => w.id))
  const seen = new Set<string>()
  const phrases: ThoughtIndex['phrases'] = []

  for (const t of TEMPLATES) {
    walkFills(
      t,
      known,
      (fill, kind) => {
        let es: string
        let ru: string
        try {
          es = t.render(fill, kind)
          ru = t.ru(fill, kind)
        } catch {
          return
        }
        if (!es.trim() || !ru.trim()) return
        const key = es + '\n' + ru
        if (seen.has(key)) return
        seen.add(key)
        phrases.push({
          es,
          ru,
          templateId: t.id,
          lesson: t.lesson,
          group: t.group,
          tokens: new Set(normRu(ru).split(' ')),
        })
      },
      { maxLeaves },
    )
  }
  return { phrases }
}

/**
 * Оценка совпадения запроса с фразой: сумма по токенам запроса —
 * точное слово (длинные дороже коротких) или общий префикс от 4 букв
 * (стем: «стоит» ↔ «стоят», «пишу» ↔ «пишет»).
 */
function phraseScore(queryTokens: string[], tokens: Set<string>): number {
  let score = 0
  for (const qt of queryTokens) {
    if (tokens.has(qt)) {
      score += qt.length >= 3 ? 3 : 1
      continue
    }
    // стем-префикс: не менее 4 общих букв с начала слова
    let best = 0
    for (const pt of tokens) {
      const m = Math.min(qt.length, pt.length)
      if (m >= 4 && (pt.startsWith(qt) || qt.startsWith(pt))) {
        best = Math.max(best, 2)
        if (best === 2) break
      }
    }
    score += best
  }
  return score
}

/**
 * Поиск мысли: топ совпадений по числу совпавших слов; при равенстве
 * — ближе по длине фразы к длине запроса, затем по уроку.
 */
export function searchThought(
  index: ThoughtIndex,
  query: string,
  limit = 12,
): ThoughtHit[] {
  const queryTokens = normRu(query).split(' ')
  if (queryTokens.length === 0) return []

  const scored: Array<{ hit: ThoughtHit; score: number; len: number }> = []
  for (const p of index.phrases) {
    const score = phraseScore(queryTokens, p.tokens)
    if (score > 0) {
      const { tokens: _tokens, ...hit } = p
      scored.push({ hit, score, len: p.tokens.size })
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    const target = queryTokens.length
    return Math.abs(a.len - target) - Math.abs(b.len - target)
      || a.hit.lesson - b.hit.lesson
      || a.hit.es.localeCompare(b.hit.es)
  })

  return scored.slice(0, limit).map((s) => s.hit)
}
