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
 * Формы одного слова сводятся к базовой форме — иначе «моя мама»
 * не находит «Моя мама» только из-за числа/падежа определителя.
 * Только служебные слова (притяжательные, указательные, тот/та);
 * значимые слова покрывает стем-сравнение.
 */
const RU_FORM_BASE: Record<string, string> = {
  моя: 'мой', мою: 'мой', моё: 'мой', мои: 'мой', моего: 'мой', моей: 'мой', моем: 'мой',
  твоя: 'твой', твою: 'твой', твоё: 'твой', твои: 'твой', твоего: 'твой', твоей: 'твой', твоем: 'твой',
  своя: 'свой', свою: 'свой', своё: 'свой', свои: 'свой', своего: 'свой', своей: 'свой', своем: 'свой',
  наша: 'наш', нашу: 'наш', наши: 'наш', нашей: 'наш', нашем: 'наш', нашего: 'наш',
  ваша: 'ваш', вашу: 'ваш', ваши: 'ваш', вашей: 'ваш', вашем: 'ваш', вашего: 'ваш',
  эта: 'этот', это: 'этот', эти: 'этот', этого: 'этот', этой: 'этот', этом: 'этот', этим: 'этот',
  та: 'тот', ту: 'тот', те: 'тот', того: 'тот', той: 'тот', том: 'тот', тем: 'тот', тех: 'тот',
}

/** Токены с нормализацией форм: «мои фразы» и «мой фраза» ищут одинаково */
function tokensOf(s: string): Set<string> {
  const out = new Set<string>()
  for (const tk of normRu(s).split(' ')) out.add(RU_FORM_BASE[tk] ?? tk)
  return out
}

/**
 * Построить индекс: для каждого шаблона — несколько проходов walkFills
 * с разными offset (по maxLeaves заливок на проход). Один проход с
 * большим stride берёт на верхней оси всегда первую опцию (местоимение,
 * глагол) — проходы с разными offset покрывают разные слова на осях,
 * это чинит «переводчик находит очень мало фраз» (аудит). Для каждой
 * заливки — все варианты шаблона (утверждение/отрицание/вопрос).
 * Дубликаты фраз убираются.
 */
export function buildThoughtIndex(opts: { maxLeaves?: number; passes?: number } = {}): ThoughtIndex {
  const maxLeaves = opts.maxLeaves ?? 96
  const passes = opts.passes ?? 8
  const known = new Set(ALL_WORDS.map((w) => w.id))
  const seen = new Set<string>()
  const phrases: ThoughtIndex['phrases'] = []
  const suffixCache = new Map<string, number[]>()

  for (const t of TEMPLATES) {
    for (let r = 0; r < passes; r++) {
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
            tokens: tokensOf(ru),
          })
        },
        // thin — det/adj прорежены, поэтому при том же бюджете в выборку
        // попадает больше разных существительных (вода/банк/книга)
        { maxLeaves, offset: r * 7, suffixCache, thin: 2 },
      )
    }
  }
  return { phrases }
}

/** Длина общего префикса двух слов с начала */
function commonPrefix(a: string, b: string): number {
  const n = Math.min(a.length, b.length)
  let i = 0
  while (i < n && a[i] === b[i]) i++
  return i
}

/**
 * Стем-совпадение двух слов: общий префикс от 4 букв — «вода» ↔ «воду»,
 * «работаю» ↔ «работаем»; либо от 3 букв, если после него остатки короткие
 * (не более 2 букв с каждой стороны) — «дом» ↔ «дома», но не
 * «вода» ↔ «водить» (остаток «ить» слишком длинный).
 */
function stemMatch(a: string, b: string): boolean {
  const c = commonPrefix(a, b)
  if (c >= 4) return true
  return c >= 3 && a.length - c <= 2 && b.length - c <= 2
}

/**
 * Оценка совпадения запроса с фразой: сумма по токенам запроса —
 * точное слово (длинные дороже коротких) или стем-совпадение (см. stemMatch).
 */
function phraseScore(queryTokens: string[], tokens: Set<string>): number {
  let score = 0
  for (const qt of queryTokens) {
    if (tokens.has(qt)) {
      score += qt.length >= 3 ? 3 : 1
      continue
    }
    let best = 0
    for (const pt of tokens) {
      if (stemMatch(qt, pt)) {
        best = 2
        break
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
  const queryTokens = [...tokensOf(query)]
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
