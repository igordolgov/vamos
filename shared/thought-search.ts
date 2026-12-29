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
// 5. РАЗНООБРАЗИЕ КОНСТРУКЦИЙ (v3, жалоба «всё равно однотипные»):
//    семья лечила дубли форм ОДНОЙ заливки, но выдачу по-прежнему
//    заполняла одна конструкция с разным наполнителем: запрос
//    «где банк» давал 24 × «¿Dónde está X?» (аэропорт, бар, парк…),
//    запрос «хочу воду» — 24 × «Yo quiero X» (арóс, café, libro…).
//    Причина: у всех таких фраз очки почти равны, а при равенстве
//    выигрывала близость длины — то есть всё та же короткая
//    конструкция. Теперь у фразы есть ключ КОНСТРУКЦИИ (шаблон +
//    глаголы заливки), и выдача идёт ROUND-ROBIN по конструкциям:
//    сначала лучший представитель каждой (по очкам), затем второй
//    у каждой, третий… Любое окно выдачи — разные конструкции:
//    «¿Dónde está el banco?», «Voy al banco», «Trabajo en el
//    banco», «Estoy en el banco», «Hay una mesa en el banco»…
//
// 6. IDF-ВЕСА (v3): очки совпадений умножаются на вес токена
//    запроса — log(1 + N / частота). Редкий токен («банк», «врач»)
//    отличает нужные фразы, частый («где», «я», «в») есть почти
//    везде — без весов запрос «где банк» заполняли фразы с «где»
//    («¿Dónde entras?», «¿Dónde vives?»), а не с банком.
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
// 7. ПОИСК ПО ВСЕМ СЛОВАМ ВМЕСТЕ + ИСКЛЮЧЕНИЯ (v4, жалобы «тормозит»
//    и «показывались только фразы, где слова вместе»):
//    индекс — ИНВЕРТИРОВАННЫЙ (токен → индексы фраз): кандидаты —
//    ПЕРЕСЕЧЕНИЕ постингов всех значимых токенов запроса (служебные
//    «я/мне/в/мой» не в счёт — формы же покрывает стем-расширение),
//    скоринг — только по кандидатам (десятки-сотни вместо всех 137k).
//    Фраза без хотя бы одного значимого токена — НЕ показывается:
//    «где банк» больше не разбавляется «¿Dónde está el aeropuerto?».
//    Слова запроса показываются ЧИПАМИ над выдачей; клик — исключить
//    слово из поиска («где банк» − «где» → все фразы о банке, не
//    только «¿Dónde está…?»). Токен без точных совпадений расширяется:
//    сначала стем-семейство (бакеты по префиксу 3 букв), затем нечёткое
//    (опечатки) — иначе AND невозможен («хачу» не в словаре).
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
import type { Word } from './types'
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
  /** Ключ «конструкции»: каркас фразы (шаблон + глаголы) без наполнителя */
  constr: string
}

/** Индекс поиска: фразы с предвычисленными токенами */
export interface ThoughtIndex {
  phrases: Array<ThoughtHit & { tokens: Set<string> }>
  /** Ленивый кэш первого поиска: уникальные токены индекса */
  vocab?: Set<string>
  vocabList?: string[]
  /** Ленивый кэш: частота токена в индексе (для IDF-веса) */
  freq?: Map<string, number>
  /** Инвертированный индекс: токен → индексы фраз (возрастают) —
   *  AND-кандидаты через пересечение, вместо прохода всех фраз */
  postings?: Map<string, number[]>
  /** Префикс 3 буквы → токены словаря — стем-расширение без
   *  полного прохода словаря (общий префикс ≥3 ⇔ один бакет) */
  stemBuckets?: Map<string, string[]>
  /** Кэш нечётких карт между поисками («хачу» дважды — один Дамерау) */
  fuzzyCache?: Map<string, Map<string, number>>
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

/** Канон одного исходного токена запроса («моя» → «мой», «мама» → «мать») */
function canonOf(tk: string): string {
  const w = RU_FORM_BASE[tk] ?? tk
  return RU_SYNONYM[w] ?? w
}

/**
 * Служебные слова запроса, не требующиеся во «вместе»: местоимения
 * (в т.ч. падежные и притяжательные — формы покрывает canonOf),
 * предлоги и союзы. Запрос «я хочу воду» ищет фразы с «хочу»+«воду»
 * — и «Quiero agua», и «Yo quiero agua»; полярность НЕ служебная
 * («не» остаётся обязательным, иначе «я не хочу» показал бы и утверждения).
 */
const SKIP_AND_TOKENS: ReadonlySet<string> = new Set([
  'я', 'ты', 'он', 'она', 'оно', 'мы', 'вы', 'они',
  'мне', 'меня', 'тебе', 'тебя', 'ему', 'его', 'ей', 'её', 'нему',
  'нам', 'нас', 'вам', 'вас', 'им', 'их', 'нем', 'ней', 'них',
  'мой', 'твой', 'свой', 'наш', 'ваш',
  'в', 'на', 'с', 'со', 'к', 'ко', 'у', 'о', 'об', 'по', 'для',
  'от', 'до', 'за', 'из', 'при', 'про',
  'и', 'а', 'но', 'или', 'же', 'ли', 'бы',
])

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
 * Ключ «конструкции» заливки: каркас фразы без наполнителя —
 * шаблон + ФИНИТНЫЙ глагол (роль v). «Yo quiero agua», «Ella quiere
 * agua», «Yo quiero arroz» — одна конструкция (querer + дополнение);
 * «Yo bebo agua» — другая (beber); «¿Dónde está X?» — одна
 * конструкция для всех мест (estar фиксирован в шаблоне — роль v
 * пуста). Модальные связки — по модальному глаголу: «Я хочу
 * пить/есть/спать» — ОДНА конструкция (однотипный ряд даёт именно
 * модальный «хочу», а не инфинитив), «Я могу…» — другая.
 * Роль v2 (инфинитив/герундий) и служебные роли не входят:
 * они и есть наполнитель, по которому выдача была однотипной.
 */
function constructionKeyOf(templateId: string, fill: Fill): string {
  const v = fill['v']
  if (v && typeof v === 'object' && 'id' in v && (v as Word).pos === 'verb') {
    return `${templateId}|${(v as Word).id}`
  }
  return templateId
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
  'n-ruso', 'n-talla', 'n-clima', 'n-policia',
])

/**
 * Шаблоны выживания с поздним уроком: «Мне нужен (какой-то) врач /
 * такси» — урок necesitar (27) позже seed-диапазона (≤ 23), но
 * сочетания базовые — входят в seed-проходы наравне с ранними
 * шаблонами (иначе «Yo necesito un médico» зависит от везения
 * семплинга).
 */
const SURVIVAL_TEMPLATE_IDS = new Set(['t-pron-necesitar-np'])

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
  /** Верхняя граница seed-прохода: полный проход по ядру дорог —
   *  тестам хватает малого бюджета (по умолчанию — полный) */
  seedMaxLeaves?: number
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
    seedMaxLeaves: opts.seedMaxLeaves ?? 50000,
    // 96/8 против 120/12: выдача на 18 эталонных запросах совпадает
    // один в один (tmp-compare-thought), а сборка — 9,6 с вместо 14,5
    maxLeaves: opts.maxLeaves ?? 96,
    passes: opts.passes ?? 8,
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
      constr: constructionKeyOf(t.id, fill),
      tokens: tokensOf(ru),
    })
  }

  // Seed — выживательный диапазон уроков: шаблоны «хочу/нужно/есть +
  // предмет», «мой X — Y» с ПОЛНЫМ обходом ядра (бюджет ≥ seed-пространства
  // → stride 1 → ни одна базовая комбинация не теряется). Поздние времена
  // (прошедшее, будущее, императив) и оси больших чисел не входят —
  // их покрывает семплинг по всему словарю.
  if (t.lesson <= ctx.seedLessonMax || SURVIVAL_TEMPLATE_IDS.has(t.id)) {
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
 *
 * РЕЗУЛЬТАТ КЭШИРУЕТСЯ: страница /thoughts при каждом входе монтируется
 * заново, но сборка индекса (сотни тысяч заливок, ~10 с CPU) нужна
 * только одна за жизнь открытого приложения — повторный вход на
 * страницу выдаёт готовый индекс мгновенно, без пересборки (жалоба
 * пользователя «тормозит Переводчик мыслей»). Перезагрузка страницы
 * пересобирает — сборка идёт в фоне и первый поиск дождётся её.
 */
let cachedBuild: Promise<ThoughtIndex> | null = null

export function buildThoughtIndexAsync(
  opts: BuildOptions & { chunk?: number } = {},
): Promise<ThoughtIndex> {
  if (!cachedBuild) {
    cachedBuild = buildThoughtIndexOnce(opts)
  }
  return cachedBuild
}

async function buildThoughtIndexOnce(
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

// ============================================================
// Кэш индекса: сессия + IndexedDB
//
// Сборка индекса (сотни тысяч заливок, ~10 с CPU) нужна только
// одна за жизнь открытого приложения. Два уровня кэша:
// (1) СЕССИЯ — getThoughtIndexAsync мемоизирует промис на уровне
//     модуля: сколько бы раз страница ни монтировалась, сборка
//     выполняется один раз на сессию.
// (2) СЕССИИ — готовый индекс сохраняется в IndexedDB под ключом-
//     версией (хэш определений шаблонов и словаря + формат
//     снапшота). Первая загрузка следующей сессии читает готовый
//     индекс за десятки миллисекунд вместо полной сборки.
//     Изменились шаблоны или словарь — версия другая: снимок
//     игнорируется, строится и сохраняется новый.
// В Node/SSR (indexedDB нет) постоянный кэш просто не используется.
// Ошибки хранилища (приватный режим, переполнение квоты) не должны
// ломать страницу: все операции IDB разрешаются в null/void.
// ============================================================

/** Формат снапшота: менять при изменении полей ThoughtHit или
 *  способа индексации (tokensOf) — снимки старого формата
 *  игнорируются по версии */
const INDEX_SNAPSHOT_FORMAT = 1

const IDB_NAME = 'vamos-cache'
const IDB_STORE = 'thought-index'

let versionCache: string | null = null

/**
 * Версия индекса: хэш определений шаблонов (юниты, варианты,
 * requires) и словаря. Любое изменение осей или лексики меняет
 * версию — устаревший снимок IndexedDB не подмешивается.
 * render/ru — функции, JSON их не сериализует: их изменения
 * ловит константа INDEX_SNAPSHOT_FORMAT.
 */
export function thoughtIndexVersion(): string {
  if (versionCache) return versionCache
  let payload = `fmt${INDEX_SNAPSHOT_FORMAT};t${TEMPLATES.length};w${ALL_WORDS.length};`
  try {
    payload += JSON.stringify(TEMPLATES) + JSON.stringify(ALL_WORDS)
  } catch {
    // Циклические ссылки и пр. — дешёвый фолбэк: id/уроки шаблонов и id слов
    payload +=
      TEMPLATES.map((t) => `${t.id}:${t.lesson}:${t.variants.join('')}`).join(',') +
      '|' +
      ALL_WORDS.map((w) => w.id).join(',')
  }
  let h1 = 0x811c9dc5
  let h2 = 0x01000193
  for (let i = 0; i < payload.length; i++) {
    const c = payload.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0
    h2 = Math.imul(h2 + c, 0x85ebca6b) >>> 0
  }
  versionCache = `ti-${h1.toString(36)}-${h2.toString(36)}`
  return versionCache
}

const KIND_CODE: Record<PhraseKind, string> = { aff: 'a', neg: 'n', yesno: 'y', qw: 'q' }
const KIND_OF_CODE: Record<string, PhraseKind> = { a: 'aff', n: 'neg', y: 'yesno', q: 'qw' }

/**
 * Снимок индекса для IndexedDB: колонки вместо объектов — компактнее
 * и быстрее разбирается. lesson/group не хранятся — выводятся из
 * templateId по текущим шаблонам (версия гарантирует, что шаблон
 * существует). Токены не хранятся — восстанавливаются tokensOf(ru)
 * детерминированно.
 */
export interface ThoughtIndexSnapshot {
  v: string
  n: number
  es: string[]
  ru: string[]
  tid: string[]
  kind: string[]
  family: string[]
  constr: string[]
}

/** Снимок индекса (для сохранения и для тестов) */
export function thoughtIndexSnapshot(index: ThoughtIndex, v: string): ThoughtIndexSnapshot {
  const n = index.phrases.length
  const s: ThoughtIndexSnapshot = { v, n, es: [], ru: [], tid: [], kind: [], family: [], constr: [] }
  for (const p of index.phrases) {
    s.es.push(p.es)
    s.ru.push(p.ru)
    s.tid.push(p.templateId)
    s.kind.push(KIND_CODE[p.kind])
    s.family.push(p.family)
    s.constr.push(p.constr)
  }
  return s
}

/**
 * Восстановить индекс из снимка (токены выводятся заново).
 * Возвращает null, если снимок битый или чужой (шаблон из другой
 * версии, длины колонок не сходятся) — caller строит индекс заново.
 */
export function thoughtIndexFromSnapshot(s: ThoughtIndexSnapshot): ThoughtIndex | null {
  if (!s || typeof s.n !== 'number' || s.n <= 0) return null
  if (
    s.es.length !== s.n || s.ru.length !== s.n || s.tid.length !== s.n ||
    s.kind.length !== s.n || s.family.length !== s.n || s.constr.length !== s.n
  ) {
    return null
  }
  const meta = new Map<string, { lesson: number; group: string }>()
  for (const t of TEMPLATES) meta.set(t.id, { lesson: t.lesson, group: t.group })
  const phrases: ThoughtIndex['phrases'] = []
  for (let i = 0; i < s.n; i++) {
    const tid = s.tid[i]!
    const m = meta.get(tid)
    if (!m) return null
    phrases.push({
      es: s.es[i]!,
      ru: s.ru[i]!,
      templateId: tid,
      lesson: m.lesson,
      group: m.group,
      kind: KIND_OF_CODE[s.kind[i]!] ?? 'aff',
      family: s.family[i]!,
      constr: s.constr[i]!,
      tokens: tokensOf(s.ru[i]!),
    })
  }
  return { phrases }
}

function idbAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null
  } catch {
    return false
  }
}

function idbOpen(): Promise<IDBDatabase | null> {
  if (!idbAvailable()) return Promise.resolve(null)
  return new Promise((resolve) => {
    let req: IDBOpenDBRequest
    try {
      req = indexedDB.open(IDB_NAME, 1)
    } catch {
      resolve(null)
      return
    }
    req.onupgradeneeded = () => {
      try {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE)
      } catch {}
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => resolve(null)
    req.onblocked = () => resolve(null)
  })
}

async function idbGetSnapshot(key: string): Promise<ThoughtIndexSnapshot | null> {
  const db = await idbOpen()
  if (!db) return null
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly')
      const req = tx.objectStore(IDB_STORE).get(key)
      req.onsuccess = () => resolve((req.result as ThoughtIndexSnapshot | undefined) ?? null)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

async function idbPutSnapshot(key: string, snap: ThoughtIndexSnapshot): Promise<void> {
  const db = await idbOpen()
  if (!db) return
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).put(snap, key)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
      tx.onabort = () => resolve()
    } catch {
      resolve()
    }
  })
}

/** Мемоизация сборки на уровне модуля — страница монтируется
 *  сколько угодно раз, индекс строится один раз на сессию */
let sessionIndex: Promise<ThoughtIndex> | null = null

async function loadOrBuildIndex(opts: BuildOptions): Promise<ThoughtIndex> {
  const v = thoughtIndexVersion()
  const snap = await idbGetSnapshot(v)
  if (snap && snap.v === v) {
    const restored = thoughtIndexFromSnapshot(snap)
    if (restored && restored.phrases.length > 0) return restored
  }
  const index = await buildThoughtIndexAsync(opts)
  void idbPutSnapshot(v, thoughtIndexSnapshot(index, v))
  return index
}

/**
 * Индекс переводчика мыслей с двухуровневым кэшем. Сессия:
 * промис мемоизирован на уровне модуля — повторные вызовы (в т.ч.
 * после перемонтирования страницы) возвращают тот же индекс без
 * пересборки. Между сессиями: снимок в IndexedDB под версией
 * индекса — первая загрузка сессии читает готовый индекс вместо
 * секундной сборки; изменился словарь/шаблоны — снимок игнорируется
 * и после сборки сохраняется новый. В Node/SSR остаётся только
 * мемоизация. Опции учитываются только при первом вызове сессии.
 */
export function getThoughtIndexAsync(opts: BuildOptions = {}): Promise<ThoughtIndex> {
  if (!sessionIndex) sessionIndex = loadOrBuildIndex(opts)
  return sessionIndex
}

/** Длина общего префикса двух слов с начала */
function commonPrefix(a: string, b: string): number {
  const n = Math.min(a.length, b.length)
  let i = 0
  while (i < n && a[i] === b[i]) i++
  return i
}

/**
 * Русские формы глаголов словаря: «пишу», «пишет», «работаю»…
 * Стем-правило для глагольных форм допускает длинные суффиксы
 * (1–2 буквы), для остальных слов — только короткие (≤1), иначе
 * «банк» стем-матчил бы «банан» (общий «бан», остатки 1 и 2).
 */
const VERB_RU_FORMS: ReadonlySet<string> = (() => {
  const s = new Set<string>()
  for (const w of ALL_WORDS) {
    const vb = w.verb
    if (w.pos !== 'verb' || !vb) continue
    if (vb.ruInf) s.add(normRu(vb.ruInf))
    for (const f of vb.ruForms ?? []) s.add(normRu(f))
    for (const f of vb.ruFut ?? []) s.add(normRu(f))
    const p = vb.ruPast
    if (p) for (const v of [p.m, p.f, p.pl, p.n]) if (v) s.add(normRu(v))
  }
  return s
})()

/**
 * Стем-совпадение двух слов: общий префикс от 4 букв — «вода» ↔ «воду»,
 * «работаю» ↔ «работаем»; либо от 3 букв — для глагольных форм
 * остатки до 2 букв («пишу» ↔ «пишет», «дом» ↔ «дома»), для прочих
 * слов только до 1 («вода» ↔ «воду», но не «банк» ↔ «банан»:
 * остаток «ан» слишком длинный).
 */
function stemMatch(a: string, b: string): boolean {
  const c = commonPrefix(a, b)
  if (c >= 4) return true
  if (c < 3) return false
  const ra = a.length - c
  const rb = b.length - c
  if (VERB_RU_FORMS.has(a) || VERB_RU_FORMS.has(b)) return ra <= 2 && rb <= 2
  return ra <= 1 && rb <= 1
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
 * База умножается на IDF-вес токена запроса: редкий в индексе
 * токен («банк», «врач») весомее частого («где», «я», «в») —
 * иначе запрос «где банк» заполняют фразы с «где»
 * («¿Dónde entras?»), а не с банком.
 */
function phraseScore(
  queryTokens: string[],
  tokens: Set<string>,
  fuzzy: ReadonlyMap<string, ReadonlyMap<string, number>>,
  weights: ReadonlyMap<string, number>,
): number {
  let score = 0
  for (const qt of queryTokens) {
    let base = 0
    if (tokens.has(qt)) {
      base = qt.length >= 3 ? 3 : 1
    } else {
      for (const pt of tokens) {
        if (stemMatch(qt, pt)) {
          base = 2
          break
        }
      }
      if (base === 0) {
        const m = fuzzy.get(qt)
        if (m) {
          for (const pt of tokens) {
            const d = m.get(pt)
            if (d !== undefined) {
              base = d === 1 ? 1.5 : 1
              break
            }
          }
        }
      }
    }
    if (base > 0) score += base * (weights.get(qt) ?? 1)
  }
  return score
}

/** Вопросительные слова запроса — сигнал показывать вопросительную форму семьи */
const QW_TOKENS = new Set([
  'где', 'когда', 'сколько', 'как', 'почему', 'зачем', 'отчего', 'куда',
  'откуда', 'что', 'кто', 'какой', 'какая', 'какое', 'какие', 'чей', 'чья', 'чьи',
])

/**
 * Поиск мысли: показываем ТОЛЬКО фразы, где есть ВСЕ значимые слова
 * запроса вместе (v4, просьба пользователя). Служебные слова
 * («я», «мне», «мой», предлоги) не считаются обязательными — иначе
 * «я хочу воду» отсекало бы «Quiero agua»; «не» — обязательно
 * (полярность). Слова-чипы запроса можно исключить из поиска
 * (exclude — исходные слова запроса после normRu).
 *
 * Скорость: инвертированный индекс (токен → индексы фраз) — кандидаты
 * это пересечение постингов, скоринг только по кандидатам; полного
 * прохода всех фраз больше нет.
 *
 * Дедупликация по семье (v2): одно выражение — одна форма. Какая
 * именно — решает полярность запроса: есть «не»/«нет» → отрицание,
 * начинается с вопросительного слова → вопрос, иначе утверждение.
 *
 * Разнообразие конструкций (v3): выдача ROUND-ROBIN по конструкциям
 * (шаблон + глагол) — любое окно выдачи содержит разные каркасы.
 * Лимит по умолчанию 24.
 */
export function searchThought(
  index: ThoughtIndex,
  query: string,
  limit = 24,
  exclude: ReadonlySet<string> = new Set(),
): ThoughtHit[] {
  // Исходные токены запроса (чипы исключают ИМЕННО их)
  const rawTokens = normRu(query).split(' ').filter(Boolean)
  if (rawTokens.length === 0) return []

  // Канонические токены без исключённых — для СКОРИНГА и полярности:
  // «мне нужен врач» поднимает «Мне нужен…» среди форм одного каркаса
  const queryTokens = [...new Set(rawTokens.filter((raw) => !exclude.has(raw)).map(canonOf))]
  // Значимые токены — для AND «все слова вместе» (служебные — вне фильтра)
  const activeTokens = queryTokens.filter((t) => !SKIP_AND_TOKENS.has(t))
  if (activeTokens.length === 0) return []

  // Ленивые структуры поиска: словарь, частоты, постинги, стем-бакеты
  if (!index.vocabList) {
    const vocab = new Set<string>()
    const freq = new Map<string, number>()
    const postings = new Map<string, number[]>()
    for (let i = 0; i < index.phrases.length; i++) {
      for (const tk of index.phrases[i]!.tokens) {
        vocab.add(tk)
        freq.set(tk, (freq.get(tk) ?? 0) + 1)
        const list = postings.get(tk)
        if (list) list.push(i)
        else postings.set(tk, [i])
      }
    }
    const buckets = new Map<string, string[]>()
    for (const tk of vocab) {
      if (tk.length < 3) continue
      const key = tk.slice(0, 3)
      const list = buckets.get(key)
      if (list) list.push(tk)
      else buckets.set(key, [tk])
    }
    index.vocab = vocab
    index.vocabList = [...vocab]
    index.freq = freq
    index.postings = postings
    index.stemBuckets = buckets
    index.fuzzyCache = new Map()
  }

  // Нечёткие карты: только для токенов, которых нет в словаре (опечатки),
  // с кэшем между поисками — Дамерау по словарю недёшев
  const fuzzy = new Map<string, Map<string, number>>()
  for (const qt of queryTokens) {
    if (index.vocab!.has(qt)) continue
    const cached = index.fuzzyCache!.get(qt)
    if (cached) {
      fuzzy.set(qt, cached)
      continue
    }
    const m = fuzzyMapFor(qt, index.vocabList!)
    if (m.size) {
      index.fuzzyCache!.set(qt, m)
      fuzzy.set(qt, m)
    }
  }

  /**
   * Индексы фраз токена запроса с РАСШИРЕНИЕМ: точный токен плюс
   * стем-семейство (словоформы: «банк» → «банке»); если точного нет —
   * только стем; нет и стема — нечёткое семейство (опечатки «хачу» →
   * «хочу»). null = токен вообще не представлен — AND невозможен.
   */
  const tokenIds = (qt: string): number[] | null => {
    const exact = index.postings!.get(qt) ?? []
    let ids = [...exact]
    if (qt.length >= 3) {
      const bucket = index.stemBuckets!.get(qt.slice(0, 3)) ?? []
      for (const tok of bucket) {
        if (tok !== qt && stemMatch(qt, tok)) ids.push(...(index.postings!.get(tok) ?? []))
      }
    }
    if (ids.length === 0) {
      const m = fuzzy.get(qt)
      if (m) {
        for (const tok of m.keys()) ids.push(...(index.postings!.get(tok) ?? []))
      }
    }
    if (ids.length === 0) return exact.length ? exact : null
    ids.sort((a, b) => a - b)
    return ids
  }

  // AND-кандидаты: пересечение постингов всех значимых токенов
  let candIds: number[] | null = null
  for (const qt of activeTokens) {
    const ids = tokenIds(qt)
    if (!ids || ids.length === 0) return []
    if (!candIds) {
      candIds = ids
      continue
    }
    // пересечение двух отсортированных списков
    const merged: number[] = []
    let a = 0
    let b = 0
    while (a < candIds.length && b < ids.length) {
      const x = candIds[a]!
      const y = ids[b]!
      if (x === y) {
        merged.push(x)
        a++
        b++
      } else if (x < y) a++
      else b++
    }
    candIds = merged
    if (candIds.length === 0) return []
  }
  if (!candIds || candIds.length === 0) return []

  // IDF-вес токенов запроса: log(1 + N / (1 + частота)) — редкий
  // токен отличает нужные фразы, частый есть почти везде.
  // Вопросительные слова — исключение: qw-шаблонов мало, поэтому
  // в ИНДЕКСЕ «где» реже «банка», и без потолка запрос «где банк»
  // начинался с «¿Dónde estás?» (вес «где»), а не с фраз о банке.
  // Для служебного слова потолок 2.5 — вес содержательного токена.
  const N = index.phrases.length
  const weights = new Map<string, number>()
  for (const qt of queryTokens) {
    const w = Math.log(1 + N / (1 + (index.freq!.get(qt) ?? 0)))
    weights.set(qt, QW_TOKENS.has(qt) ? Math.min(w, 2.5) : w)
  }

  // Полярность запроса → приоритет формы внутри семьи (по активным словам)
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
  for (const i of candIds) {
    const p = index.phrases[i]!
    const score = phraseScore(queryTokens, p.tokens, fuzzy, weights)
    if (score > 0) {
      scored.push({ hit: p, score, len: p.tokens.size })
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

  // Round-robin по конструкциям: группы в порядке лучшего очка,
  // внутри группы — по очкам; кандидат = (номер в группе, очки).
  const groups = new Map<string, Array<{ score: number; len: number; hit: ThoughtHit }>>()
  for (const s of best) {
    const g = groups.get(s.hit.constr)
    if (g) g.push({ score: s.score, len: s.len, hit: s.hit })
    else groups.set(s.hit.constr, [{ score: s.score, len: s.len, hit: s.hit }])
  }
  const cands: Array<{ round: number; score: number; len: number; hit: ThoughtHit }> = []
  for (const g of groups.values()) {
    g.forEach((s, i) => cands.push({ round: i, score: s.score, len: s.len, hit: s.hit }))
  }
  const target = queryTokens.length
  cands.sort(
    (a, b) =>
      a.round - b.round ||
      b.score - a.score ||
      Math.abs(a.len - target) - Math.abs(b.len - target) ||
      a.hit.lesson - b.hit.lesson ||
      a.hit.es.localeCompare(b.hit.es),
  )

  return cands.slice(0, limit).map((c) => c.hit)
}
