// ============================================================
// shared/thought-search.ts — «Переводчик мыслей» v2 (волна 3).
//
// Пользователь пишет мысль ПО-РУССКИ, находим фразы курса,
// которые её выражают. Индекс — детерминированная выборка фраз
// генератора (walkFills с бюджетом листьев на шаблон, несколько
// проходов с offset — покрывают разные слова на осях).
//
// Поиск:
// 1. Точное слово (длинные дороже коротких) либо общий префикс
//    от 4 букв («стоит» ↔ «стоят», «куплю» ↔ «купить»).
// 2. НЕЧЁТКИЙ поиск (v2): токены запроса, которых нет в словаре
//    индекса, сопоставляются по расстоянию Дамерау–Левенштейна
//    (опечатки, перестановки букв: «хачу» → «хочу», «превет» →
//    «привет»). Допуск — 1 для слов 4–5 букв, 2 для слов от 6
//    букв; короткие (служебные) слова опечаткам не соответствуют,
//    иначе «не» матчилось бы с «на»/«он». Нечёткое совпадение
//    даёт меньше очков — поднимается только когда точных/стемовых
//    совпадений у фразы нет.
// 3. РАЗНООБРАЗИЕ (v2): все варианты одной ЗАЛИВКИ шаблона
//    (утверждение/отрицание/вопрос — «Quiero agua» / «No quiero
//    agua» / «¿Quieres agua?») имеют один ключ «семьи» (шаблон +
//    все слова заливки с ролями и числом). В выдаче семья
//    представлена ОДНОЙ формой, выбранной по полярности запроса:
//    «я не хочу…» → отрицание, «где…/сколько…» → вопрос, иначе
//    утверждение. Один слот результата = одно РАЗНОЕ выражение.
//
// 4. ЯДРО ВЫЖИВАНИЯ (v2): stride-семплинг не гарантирует конкретную
//    комбинацию «хочу + вода» — она могла не попасть в выборку.
//    Поэтому добавлены seed-проходы с ОГРАНИЧЕННЫМ known: все слова,
//    кроме не-ядровых существительных (остаются только ~80 самых
//    нужных — уроки ≤ 22: люди, время, места, деньги, еда, вода).
//    Меньший словарь → меньше subtree → stride 1 при достаточном
//    бюджете → ПОЛНЫЙ обход «местоимения × все глаголы × ядро
//    существительных»: базовые сочетания не могут потеряться.
//    Дедупликация через seen — пересечения с обычными проходами
//    безвредны. У seed-проходов СВОЙ suffixCache (иначе кэш от
//    ограниченного known отравил бы обычные проходы).
//
// Сортировка — совпадения, близость длины фразы к запросу, урок.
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
import type { Fill, PhraseKind } from './phrases/schema'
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
  /** Форма фразы: утверждение / отрицание / да-нет вопрос / вопросительное слово */
  kind: PhraseKind
  /** Ключ «семьи»: одно выражение во всех своих формах (для дедупликации выдачи) */
  family: string
}

/** Индекс поиска: фразы с предвычисленными токенами */
export interface ThoughtIndex {
  phrases: Array<ThoughtHit & { tokens: Set<string> }>
  /** Ленивый кэш первого поиска: уникальные токены индекса */
  vocab?: Set<string>
  vocabList?: string[]
}

/**
 * Нормализация строки для поиска: нижний регистр, ё→е, срез
 * подсказок-маркеров «(какой-то)», пунктуация → пробелы.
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

/**
 * Синонимы словаря: варианты ru[1..] ведут к канонической форме ru[0]
 * («мама» → «мать», «папа» → «отец») — строится автоматически из
 * словаря. Маппинг применяется к запросу И к фразам симметрично,
 * поэтому сопоставление не нарушается: обе стороны переводят
 * «врач» в один и тот же канонический токен.
 */
const RU_SYNONYM: Record<string, string> = (() => {
  const m: Record<string, string> = {}
  for (const w of ALL_WORDS) {
    const base = normRu(w.ru[0] ?? '')
    if (!base || base.includes(' ')) continue
    for (const r of w.ru.slice(1)) {
      const v = normRu(r)
      if (v && !v.includes(' ') && !(v in m)) m[v] = base
    }
  }
  return m
})()

/**
 * Токены с нормализацией форм и синонимов: «мои фразы» и «мой фраза»
 * ищут одинаково, «моя мама врач» находит «Моя мать — врач».
 */
function tokensOf(s: string): Set<string> {
  const out = new Set<string>()
  for (const tk of normRu(s).split(' ')) {
    const w = RU_FORM_BASE[tk] ?? tk
    out.add(RU_SYNONYM[w] ?? w)
  }
  return out
}

/**
 * Ключ «семьи» заливки: шаблон + все слова заливки С ролями и
 * числом (role=noun#num=sg). Без kind — поэтому утверждение,
 * отрицание и вопрос одной заливки попадают в одну семью.
 * Число включено: «книга» и «книги» — разные выражения.
 */
function familyKeyOf(templateId: string, fill: Record<string, unknown>): string {
  const parts: string[] = []
  for (const [k, v] of Object.entries(fill)) {
    if (v && typeof v === 'object' && 'id' in v) parts.push(`${k}=${(v as { id: string }).id}`)
    else parts.push(`${k}=${String(v ?? '')}`)
  }
  parts.sort()
  return `${templateId}|${parts.join(',')}`
}

/**
 * Выживательные существительные из поздних уроков: такси, автобус,
 * аптека, лекарства, счёт, меню, помощь, билет, деньги (песо/доллар),
 * имя, вопрос/ответ, проблема, испанский/русский язык, размер, погода.
 * По урокам они стоят поздно (31–59), но для переводчика мысли
 * «мне нужно такси» критичны — попадают в ядро seed-проходов по ID.
 */
const SURVIVAL_NOUN_IDS = new Set([
  'n-taxi', 'n-bus', 'n-farmacia', 'n-medicina', 'n-dolor', 'n-dentista',
  'n-cuenta', 'n-menu', 'n-ayuda', 'n-boleto', 'n-peso', 'n-dolar',
  'n-problema', 'n-pregunta', 'n-respuesta', 'n-nombre', 'n-espanol',
  'n-ruso', 'n-talla', 'n-clima',
])

/**
 * Ядро выживания: самые нужные существительные курса (уроки ≤ 22 —
 * люди, время, места, деньги, еда, вода — плюс SURVIVAL_NOUN_IDS).
 * Крупные числа (урок 34+) исключаются: ось чисел раздувает шаблоны
 * «у меня есть N…»/«живу здесь N лет», а «два брата» покрывает суть.
 * Seed-проходы строят индекс только на этом ядре, но со ВСЕМИ
 * глаголами и местоимениями — базовые сочетания («Quiero agua»,
 * «Necesito un médico», «Mi madre es médica») попадают в индекс
 * гарантированно, а не «повезёт-не-повезёт» при stride-семплинге.
 */
function buildSeedKnown(): Set<string> {
  const core = new Set(
    ALL_WORDS.filter(
      (w) =>
        (w.pos === 'noun' && (w.lesson <= 22 || SURVIVAL_NOUN_IDS.has(w.id))) ||
        (w.pos === 'number' && w.lesson <= 22),
    ).map((w) => w.id),
  )
  return new Set(
    ALL_WORDS.filter((w) => core.has(w.id) || (w.pos !== 'noun' && w.pos !== 'number')).map((w) => w.id),
  )
}

export interface BuildOptions {
  maxLeaves?: number
  passes?: number
}

/** Внутренний контекст сборки индекса (общий для sync/async версий) */
interface BuildCtx {
  known: Set<string>
  seedKnown: Set<string>
  seedLessonMax: number
  seedMaxLeaves: number
  maxLeaves: number
  passes: number
  seen: Set<string>
  phrases: ThoughtIndex['phrases']
  suffixCache: Map<string, number[]>
  seedSuffixCache: Map<string, number[]>
}

function makeBuildCtx(opts: BuildOptions): BuildCtx {
  return {
    known: new Set(ALL_WORDS.map((w) => w.id)),
    seedKnown: buildSeedKnown(),
    seedLessonMax: 23,
    seedMaxLeaves: 50000,
    maxLeaves: opts.maxLeaves ?? 120,
    passes: opts.passes ?? 12,
    seen: new Set<string>(),
    phrases: [],
    suffixCache: new Map<string, number[]>(),
    seedSuffixCache: new Map<string, number[]>(),
  }
}

/** Обработка одного шаблона: seed-проход по ядру + обычные проходы-семплы */
function walkTemplate(t: (typeof TEMPLATES)[number], ctx: BuildCtx): void {
  // Колбэк заливки общий для seed- и обычных проходов: рендер,
  // дедупликация по тексту и запись в индекс
  const visitFill = (fill: Fill, kind: PhraseKind): void => {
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
    if (ctx.seen.has(key)) return
    ctx.seen.add(key)
    ctx.phrases.push({
      es,
      ru,
      templateId: t.id,
      lesson: t.lesson,
      group: t.group,
      kind,
      family: familyKeyOf(t.id, fill),
      tokens: tokensOf(ru),
    })
  }

  // Seed — выживательный диапазон уроков: шаблоны «хочу/нужно/есть +
  // предмет», «мой X — Y» с ПОЛНЫМ обходом ядра (бюджет ≥ seed-пространства
  // → stride 1 → ни одна базовая комбинация не теряется). Поздние времена
  // (прошедшее, будущее, императив) и оси больших чисел не входят —
  // их покрывает семплинг по всему словарю.
  if (t.lesson <= ctx.seedLessonMax) {
    walkFills(
      t,
      ctx.seedKnown,
      visitFill,
      { maxLeaves: ctx.seedMaxLeaves, offset: 0, suffixCache: ctx.seedSuffixCache, thin: 2 },
    )
  }
  for (let r = 0; r < ctx.passes; r++) {
    walkFills(
      t,
      ctx.known,
      visitFill,
      // thin — det/adj прорежены, поэтому при том же бюджете в выборку
      // попадает больше разных существительных (вода/банк/книга)
      { maxLeaves: ctx.maxLeaves, offset: r * 7, suffixCache: ctx.suffixCache, thin: 2 },
    )
  }
}

/**
 * Построить индекс (синхронно): для каждого шаблона — сначала seed-проход
 * по ядру выживания (полный обход ядра), затем несколько проходов walkFills
 * по всему словарю с разными offset (по maxLeaves заливок на проход).
 * Один проход с большим stride берёт на верхней оси всегда первую опцию
 * (местоимение, глагол) — проходы с разными offset покрывают разные
 * слова на осях, это чинит «переводчик находит очень мало фраз» (аудит).
 * Для каждой заливки — все варианты шаблона (утверждение/отрицание/
 * вопрос), в выдаче семья сводится к одной форме (см. searchThought).
 * Дубликаты фраз убираются.
 */
export function buildThoughtIndex(opts: BuildOptions = {}): ThoughtIndex {
  const ctx = makeBuildCtx(opts)
  for (const t of TEMPLATES) walkTemplate(t, ctx)
  return { phrases: ctx.phrases }
}

/**
 * Асинхронная сборка индекса: тот же алгоритм и тот же результат, но
 * поток возвращается браузеру между группами шаблонов — страница не
 * подвисает, «Готовлю поиск…» честно отражает состояние. Запускается
 * страницей сразу после монтирования, к первому запросу индекс обычно
 * уже готов.
 */
export async function buildThoughtIndexAsync(
  opts: BuildOptions & { chunk?: number } = {},
): Promise<ThoughtIndex> {
  const chunk = opts.chunk ?? 6
  const ctx = makeBuildCtx(opts)
  for (let i = 0; i < TEMPLATES.length; i++) {
    walkTemplate(TEMPLATES[i]!, ctx)
    if (i % chunk === chunk - 1) await new Promise((resolve) => setTimeout(resolve, 0))
  }
  return { phrases: ctx.phrases }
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
 * Расстояние Дамерау–Левенштейна (OSA: с перестановкой соседних букв —
 * самый частый вид опечатки на клавиатуре) с ранним выходом: если даже
 * минимум текущей строки уже больше допуска, возвращаем max + 1.
 */
function editDistanceAtMost(a: string, b: string, max: number): number {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev2: number[] | null = null
  let prev: number[] = new Array(b.length + 1)
  for (let j = 0; j <= b.length; j++) prev[j] = j
  for (let i = 1; i <= a.length; i++) {
    const cur: number[] = [i]
    let rowMin = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let d = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + cost)
      if (
        i > 1 && j > 1 &&
        a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] &&
        prev2
      ) {
        d = Math.min(d, prev2[j - 2]! + 1)
      }
      cur.push(d)
      if (d < rowMin) rowMin = d
    }
    if (rowMin > max) return max + 1
    prev2 = prev
    prev = cur
  }
  return prev[b.length]!
}

/** Допуск опечаток для длины слова: короткие слова не матчим (см. шапку) */
function fuzzyTolerance(qt: string): number {
  if (qt.length >= 6) return 2
  if (qt.length >= 4) return 1
  return 0
}

/**
 * Нечёткая карта для одного токена запроса: токены словаря, отличающиеся
 * не более чем на допуск (замена/вставка/удаление/перестановка букв).
 */
function fuzzyMapFor(qt: string, vocabList: string[]): Map<string, number> {
  const maxDist = fuzzyTolerance(qt)
  const out = new Map<string, number>()
  if (maxDist === 0) return out
  for (const tok of vocabList) {
    if (tok === qt) continue
    if (Math.abs(tok.length - qt.length) > maxDist) continue
    const d = editDistanceAtMost(qt, tok, maxDist)
    if (d <= maxDist) out.set(tok, d)
  }
  return out
}

/**
 * Оценка совпадения запроса с фразой: сумма по токенам запроса —
 * точное слово (длинные дороже коротких) > стем-совпадение >
 * нечёткое совпадение (опечатка: 1 замена — 1.5, 2 — 1).
 */
function phraseScore(
  queryTokens: string[],
  tokens: Set<string>,
  fuzzy: ReadonlyMap<string, ReadonlyMap<string, number>>,
): number {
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
    if (best === 0) {
      const m = fuzzy.get(qt)
      if (m) {
        for (const pt of tokens) {
          const d = m.get(pt)
          if (d !== undefined) {
            best = d === 1 ? 1.5 : 1
            break
          }
        }
      }
    }
    score += best
  }
  return score
}

/** Вопросительные слова запроса — сигнал показывать вопросительную форму семьи */
const QW_TOKENS = new Set([
  'где', 'когда', 'сколько', 'как', 'почему', 'зачем', 'отчего', 'куда',
  'откуда', 'что', 'кто', 'какой', 'какая', 'какое', 'какие', 'чей', 'чья', 'чьи',
])

/**
 * Поиск мысли: топ совпадений по числу совпавших слов; при равенстве
 * — ближе по длине фразы к длине запроса, затем по уроку.
 *
 * Дедупликация по семье (v2): одно выражение — одна форма. Какая
 * именно — решает полярность запроса: есть «не»/«нет» → отрицание,
 * начинается с вопросительного слова → вопрос, иначе утверждение.
 * Лимит по умолчанию 24: после дедупликации это 24 РАЗНЫХ выражения.
 */
export function searchThought(
  index: ThoughtIndex,
  query: string,
  limit = 24,
): ThoughtHit[] {
  const queryTokens = [...tokensOf(query)]
  if (queryTokens.length === 0) return []

  // Ленивый словарь токенов индекса — база нечёткого поиска
  if (!index.vocabList) {
    const vocab = new Set<string>()
    for (const p of index.phrases) for (const tk of p.tokens) vocab.add(tk)
    index.vocab = vocab
    index.vocabList = [...vocab]
  }

  // Нечёткие карты: только для токенов, которых нет в словаре (опечатки)
  const fuzzy = new Map<string, Map<string, number>>()
  for (const qt of queryTokens) {
    if (index.vocab!.has(qt)) continue
    const m = fuzzyMapFor(qt, index.vocabList)
    if (m.size) fuzzy.set(qt, m)
  }

  // Полярность запроса → приоритет формы внутри семьи
  const hasNeg = queryTokens.includes('не') || queryTokens.includes('нет')
  const hasQw = queryTokens.some((tk) => QW_TOKENS.has(tk))
  const KIND_PRIORITY: PhraseKind[][] = [
    ['qw', 'aff', 'neg', 'yesno'],
    ['neg', 'aff', 'yesno', 'qw'],
    ['aff', 'neg', 'yesno', 'qw'],
  ]
  const priority = hasQw ? KIND_PRIORITY[0]! : hasNeg ? KIND_PRIORITY[1]! : KIND_PRIORITY[2]!
  const kindRank = (k: PhraseKind): number => {
    const i = priority.indexOf(k)
    return i === -1 ? priority.length : i
  }

  const scored: Array<{ hit: ThoughtHit; score: number; len: number }> = []
  for (const p of index.phrases) {
    const score = phraseScore(queryTokens, p.tokens, fuzzy)
    if (score > 0) {
      const { tokens: _tokens, ...hit } = p
      scored.push({ hit, score, len: p.tokens.size })
    }
  }

  // Дедупликация по семье: «Quiero agua» / «No quiero agua» /
  // «¿Quieres agua?» — одна семья, показываем одну форму
  const byFamily = new Map<string, { hit: ThoughtHit; score: number; len: number }>()
  for (const s of scored) {
    const cur = byFamily.get(s.hit.family)
    if (!cur) {
      byFamily.set(s.hit.family, s)
      continue
    }
    const rk = kindRank(s.hit.kind)
    const ck = kindRank(cur.hit.kind)
    if (rk < ck || (rk === ck && s.hit.es.length < cur.hit.es.length)) {
      byFamily.set(s.hit.family, s)
    }
  }

  const best = [...byFamily.values()]
  best.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    const target = queryTokens.length
    return Math.abs(a.len - target) - Math.abs(b.len - target)
      || a.hit.lesson - b.hit.lesson
      || a.hit.es.localeCompare(b.hit.es)
  })

  return best.slice(0, limit).map((s) => s.hit)
}
