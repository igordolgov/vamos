// ============================================================
// shared/speech.ts — нечёткая сверка ПРОИЗНЕСЁННОЙ фразы с ответом.
//
// Распознавание речи (Web Speech API) возвращает текст с особенностями:
// пунктуация (может добавить точку/знак вопроса), диакритика иногда
// теряется («sabados» вместо «sábados»), а говорящий может добавить или
// опустить местоимение-подлежащее («Yo los sábados escribo» — так тоже
// говорят). Сверка прощает ЭТО, но не прощает ошибку в слове, которую
// упражнение и учит: артикль (el vs los), форму глагола, порядок слов.
//
// Ещё две особенности распознавания, которые сверка прощает:
// цифры вместо слов («30» вместо «treinta» — движок любит числа)
// и путаницу в похожих по звуку словах (ahí ↔ allí).
//
// Чистые функции без браузера — юнит-тесты и переиспользование в davai.
// ============================================================

// ============================================================
// Числа: распознавание часто возвращает цифры («Tengo 30 años»
// вместо «Tengo treinta años») — сравнение с эталоном fails,
// хотя произнесено верно. Цифровые токены раскрываются в слова
// (es: до миллиона, ru: до 9999). Формы вывода — без диакритики,
// как у normalizePhrase/cleanToken (сверка идёт в очищенном виде).
// ============================================================

const ES_UNITS = [
  'cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho',
  'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciseis',
  'diecisiete', 'dieciocho', 'diecinueve', 'veinte',
]
const ES_TENS: Record<number, string> = {
  30: 'treinta', 40: 'cuarenta', 50: 'cincuenta',
  60: 'sesenta', 70: 'setenta', 80: 'ochenta', 90: 'noventa',
}
const ES_HUNDREDS: Record<number, string> = {
  100: 'cien', 200: 'doscientos', 300: 'trescientos', 400: 'cuatrocientos',
  500: 'quinientos', 600: 'seiscientos', 700: 'setecientos',
  800: 'ochocientos', 900: 'novecientos',
}

/** Число словами по-испански (без диакритики) или null — за пределами */
export function esNumberWords(n: number): string | null {
  if (!Number.isInteger(n) || n < 0) return null
  if (n === 1000000) return 'un millon'
  if (n > 999999) return null
  if (n < 21) return ES_UNITS[n]!
  if (n < 30) return 'veinti' + ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'][n - 21]!
  if (n < 100) {
    const tens = ES_TENS[Math.floor(n / 10) * 10]!
    const rest = n % 10
    return rest ? `${tens} y ${ES_UNITS[rest]}` : tens
  }
  if (n < 1000) {
    const head = n % 100 === 0 ? ES_HUNDREDS[n]! : `ciento ${esNumberWords(n % 100)}`
    return head
  }
  const thousands = Math.floor(n / 1000)
  const rest = n % 1000
  const head = thousands === 1 ? 'mil' : `${esNumberWords(thousands)} mil`
  return rest ? `${head} ${esNumberWords(rest)}` : head
}

const RU_UNITS = [
  'ноль', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь',
  'девять', 'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать',
  'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать',
]
const RU_TENS: Record<number, string> = {
  20: 'двадцать', 30: 'тридцать', 40: 'сорок', 50: 'пятьдесят',
  60: 'шестьдесят', 70: 'семьдесят', 80: 'восемьдесят', 90: 'девяносто',
}
const RU_HUNDREDS: Record<number, string> = {
  100: 'сто', 200: 'двести', 300: 'триста', 400: 'четыреста', 500: 'пятьсот',
  600: 'шестьсот', 700: 'семьсот', 800: 'восемьсот', 900: 'девятьсот',
}
const RU_THOUSAND_FORM: Record<number, [string, string]> = {
  // [тысяч-часть, форма слова «тысяча»]
  1: ['тысяча', ''], 2: ['две', 'тысячи'], 3: ['три', 'тысячи'], 4: ['четыре', 'тысячи'],
  5: ['пять', 'тысяч'], 6: ['шесть', 'тысяч'], 7: ['семь', 'тысяч'],
  8: ['восемь', 'тысяч'], 9: ['девять', 'тысяч'], 10: ['десять', 'тысяч'],
}

/** Число словами по-русски или null — за пределами (0…9999) */
export function ruNumberWords(n: number): string | null {
  if (!Number.isInteger(n) || n < 0 || n > 9999) return null
  if (n < 20) return RU_UNITS[n]!
  if (n < 100) {
    const tens = RU_TENS[Math.floor(n / 10) * 10]!
    const rest = n % 10
    return rest ? `${tens} ${RU_UNITS[rest]}` : tens
  }
  if (n < 1000) {
    const head = n % 100 === 0 ? RU_HUNDREDS[n]! : `${RU_HUNDREDS[Math.floor(n / 100) * 100]} ${ruNumberWords(n % 100)}`
    return head
  }
  const thousands = Math.floor(n / 1000)
  const rest = n % 1000
  const [word, form] = RU_THOUSAND_FORM[thousands]!
  const head = form ? `${word} ${form}` : word
  return rest ? `${head} ${ruNumberWords(rest)}` : head
}

/** Цифровые токены строки → слова («30» → «treinta»); прочие — как есть */
function expandNumberTokens(s: string, lang: 'es' | 'ru'): string {
  return s
    .split(' ')
    .map((tok) => {
      if (!/^\d+$/.test(tok)) return tok
      return (lang === 'es' ? esNumberWords(Number(tok)) : ruNumberWords(Number(tok))) ?? tok
    })
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Раскрытие цифр в сырой строке (для выравнивания слов, до токенизации) */
function expandNumbersRaw(s: string, lang: 'es' | 'ru'): string {
  return s
    .split(/\s+/)
    .map((tok) => {
      const core = tok.replace(/[¿?¡!.,;:"'«»()\[\]{}\-–—]/g, '')
      if (!/^\d+$/.test(core)) return tok
      return (lang === 'es' ? esNumberWords(Number(core)) : ruNumberWords(Number(core))) ?? tok
    })
    .filter(Boolean)
    .join(' ')
    .trim()
}

// ============================================================
// Валюты: распознавание часто сворачивает название валюты в символ
// и приклеивает его к числу («cien pesos» → «$100», «десять
// долларов» → «10 $», «пять евро» → «€5»). Символ — не пунктуация:
// без раскрытия «$100» никогда не совпадёт с «cien pesos».
// Раскрываем символ в число + слово валюты ЭТАЛОНА: какая валюта в
// кандидате («pesos», «dólares», «euros», «рублей»), такое слово и
// вставляем — в Мексике «$» значит и песо, и доллар, у ASR мнения
// нет, а у эталона есть. Без валюты в эталоне символ просто снимается.
// ============================================================

/** Валютные символы и коды, которые ASR вклеивает вместо слова */
const CURRENCY_SYM = /(?:us|mx|ar|ru)?[$€₽£]|\b(?:usd|mxn|eur|rub|ars)\b|\sруб(?=\s|$)/i

/** Стемы валютных слов: по ним находим слово валюты в эталоне */
const CURRENCY_STEMS: Record<'es' | 'ru', readonly string[]> = {
  es: ['peso', 'dolar', 'euro', 'rubl', 'centav'],
  ru: ['песо', 'доллар', 'евро', 'рубл', 'копе'],
}

/** Слово валюты эталона («pesos», «долларов») или null */
function currencyWordOf(candidate: string, lang: 'es' | 'ru'): string | null {
  for (const tok of candidate.split(' ')) {
    for (const stem of CURRENCY_STEMS[lang]!) {
      if (tok.startsWith(stem)) return tok
    }
  }
  return null
}

/**
 * Стемы валют, совместимых с символом/кодом: «€» — только евро,
 * «₽» — только рубли; голый «$» — и песо, и доллар (в Мексике
 * «$» значит оба), префиксные коды уточняют (US$ → доллары).
 * Символ не совместим с валютой эталона — раскрытия нет: «€10»
 * НЕ считается ответом «Diez dólares».
 */
function currencyStemsForSymbol(sym: string, lang: 'es' | 'ru'): readonly string[] {
  // Символьная часть совпадения без цифр и пробелов: «100 mxn» → «mxn»,
  // «US$100» → «us$», «€10» → «€»
  const t = sym.toLowerCase().replace(/[\d\s]/g, '')
  if (t.includes('€') || t.includes('eur')) return lang === 'ru' ? ['евро'] : ['euro']
  if (t.includes('₽') || t.includes('руб') || t.includes('rub')) return lang === 'ru' ? ['рубл'] : ['rubl']
  if (t.includes('£')) return lang === 'ru' ? ['фунт'] : ['libra']
  if (t.includes('us')) return lang === 'ru' ? ['доллар'] : ['dolar']
  if (t.includes('mx') || t.includes('ar')) return lang === 'ru' ? ['песо'] : ['peso']
  // Голый «$» — и песо, и доллар (в Мексике знак один)
  return lang === 'ru' ? ['песо', 'доллар'] : ['peso', 'dolar']
}

/**
 * Валютные символы/коды → число + слово валюты эталона:
 * «$100» → «100 pesos», «€10» → «10 euros», «100 руб» → «100 рублей».
 * Символ не совместим с валютой эталона — снимается без слова
 * («€10» против «Diez dólares» → «10» — совпадения нет).
 * Повтор слова валюты схлопывается («$100 pesos» → «100 pesos»).
 * Число остаётся цифрами — дальше раскроет expandNumberTokens.
 */
function expandCurrencyTokens(s: string, currency: string | null, lang: 'es' | 'ru'): string {
  if (!CURRENCY_SYM.test(s)) return s
  const word = currency ?? ''
  // Раскрытие токена: слово валюты — только при совместимости символа
  const repl = (m: string, n: string): string => {
    const ok = !word || currencyStemsForSymbol(m, lang).some((st) => word.startsWith(st))
    return `${n} ${ok ? word : ''}`
  }
  let out = s
  // символ/код ПЕРЕД числом: «$100», «$ 100», «US$100», «USD 10»
  out = out.replace(/(?:us|mx|ar|ru)?[$€₽£]\s*(\d+)/gi, repl)
  out = out.replace(/\b(?:usd|mxn|eur|rub|ars)\s*(\d+)\b/gi, repl)
  // число ПЕРЕД символом/кодом: «100 $», «10 €», «100 руб»
  out = out.replace(/(\d+)\s*(?:us|mx|ar|ru)?[$€₽£]/gi, repl)
  out = out.replace(/(\d+)\s*\b(?:usd|mxn|eur|rub|ars)\b/gi, repl)
  out = out.replace(/(\d+)\s+руб(?=\s|$)/gi, repl)
  if (word) {
    const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    out = out.replace(new RegExp(`(${esc})\\s+\\1`, 'g'), '$1')
  }
  return out.replace(/\s+/g, ' ').trim()
}

// ============================================================
// Похожие по звуку слова: распознавание смешивает их стабильно,
// человек же произносит правильное. Такие пары прощаются.
// Токены уже очищены (без диакритики) в местах сравнения.
// ============================================================
const CONFUSABLE_GROUPS: ReadonlyArray<readonly string[]> = [
  // es: наречия места — ahí/allí/allá распознавание путает постоянно
  ['ahi', 'alli', 'alla'],
  // es: род числительных — пол слова по цифре неизвестен
  ['un', 'uno', 'una'],
  ['veintiun', 'veintiuno', 'veintiuna'],
  ['doscientos', 'doscientas'],
  ['trescientos', 'trescientas'],
  ['cuatrocientos', 'cuatrocientas'],
  ['quinientos', 'quinientas'],
  ['seiscientos', 'seiscientas'],
  ['setecientos', 'setecientas'],
  ['ochocientos', 'ochocientas'],
  ['novecientos', 'novecientas'],
  // es: императивы-коротышки (жалоба: «не распознается слово pon,
  // haz»): левенштейн работает только от 5 букв, а движок достаривает
  // «е» в редком односложном «pon» («Pon el libro» → «Pone el libro»)
  ['pon', 'pone'],
  // es: «haz»/«has» — омофоны (в Латинской Америке оба «[ас]»), ASR
  // выбирает частотное «has»; «as» — тот же звук без «h»
  ['as', 'haz', 'has'],
  // ru: род числительных
  ['один', 'одна', 'одно'],
  ['два', 'две'],
]
const CONFUSABLE = new Map<string, readonly string[]>()
for (const g of CONFUSABLE_GROUPS) for (const tok of g) CONFUSABLE.set(tok, g)

/** Токены — одна группа похожих слов (ahí/allí, uno/una, один/одна…) */
function tokensConfusable(a: string, b: string): boolean {
  if (a === b) return true
  const g = CONFUSABLE.get(a)
  return !!g && g.includes(b)
}

/** Приведение фразы к сравнимому виду: нижний регистр, без диакритики
 *  (á→a, ñ→n), пунктуация → пробел, пробелы схлопнуты */
export function normalizePhrase(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,;:"'«»()\[\]{}\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Расстояние Левенштейна (короткие строки — DP на двух массивах) */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        prev[j]! + 1, // удаление
        cur[j - 1]! + 1, // вставка
        prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1), // замена
      )
    }
    prev = cur
  }
  return prev[b.length]!
}

/** Местоимения-подлежащие: в речи добавляются и опускаются свободно
 *  (форма глагола однозначна) — свера их прощает */
const PRONOUNS: Record<'es' | 'ru', ReadonlySet<string>> = {
  es: new Set([
    'yo', 'tu', 'el', 'ella', 'usted', 'nosotros', 'nosotras',
    'vosotros', 'vosotras', 'ustedes', 'ellos', 'ellas',
  ]),
  ru: new Set(['я', 'ты', 'он', 'она', 'оно', 'мы', 'вы', 'они']),
}

/**
 * Местоимения с ОДНОЗНАЧНОЙ формой — прощаются в ЛЮБОЙ позиции фразы:
 * «¿Dónde está ella?» → «¿Dónde está?», «¿Dónde vive usted?» →
 * «¿Dónde vive?», по-русски «Где он работает?» → «Где работает?»
 * (и наоборот: местоимение добавлено лишним). «el» (él ↔ артикль el)
 * и «tu» (tú ↔ притяжательное tu) сюда НЕ входят: опущенный артикль
 * или притяжательное меняет смысл, а в первой позиции они и так
 * прощаются (см. ниже) — там ошибка распознавания вероятнее.
 */
const PRONOUNS_ANYWHERE: Record<'es' | 'ru', ReadonlySet<string>> = {
  es: new Set([
    'yo', 'ella', 'usted', 'nosotros', 'nosotras',
    'vosotros', 'vosotras', 'ustedes', 'ellos', 'ellas',
  ]),
  ru: new Set(['я', 'ты', 'он', 'она', 'оно', 'мы', 'вы', 'они']),
}

/** Токены совпали: равенство ИЛИ похожие по звуку слова (ahí/allí,
 *  uno/una) ИЛИ одна ошибка в длинном слове — распознавание часто
 *  теряет ударение или окончание («escrivo») */
function tokenMatches(a: string, b: string): boolean {
  if (a === b) return true
  if (tokensConfusable(a, b)) return true
  return a.length >= 5 && b.length >= 5 && levenshtein(a, b) <= 1
}

/**
 * Соответствует произнесённая фраза одному из допустимых ответов?
 * Возвращает совпавший ответ (строкой, как передан) или null.
 *
 * Терпимость: пунктуация и диакритика не важны; местоимение-подлежащее
 * добавлено/опущено (первая позиция — любая форма, остальные —
 * однозначные: ella/usted/… без él/tú, сливающихся с артиклем и
 * притяжательным); одна ошибка распознавания в слове ≥ 5 букв.
 * НЕ прощается: неверный артикль/предлог («el» vs «los»), неверная
 * форма короткого слова, перестановка слов, лишнее/пропущенное слово.
 */
export function spokenMatchesAnswer(
  spoken: string,
  candidates: string[],
  lang: 'es' | 'ru' = 'es',
): string | null {
  const sBase = normalizePhrase(spoken)
  if (!sBase) return null
  const hasCur = CURRENCY_SYM.test(sBase)
  const pronouns = PRONOUNS[lang]
  for (const cand of candidates) {
    const cNorm = normalizePhrase(cand)
    // Валюта: «$100» → «100 pesos» — слово валюты берём из кандидата
    const cur = hasCur ? currencyWordOf(cNorm, lang) : null
    const s = expandNumberTokens(hasCur ? expandCurrencyTokens(sBase, cur, lang) : sBase, lang)
    const c = expandNumberTokens(cNorm, lang)
    if (s === c) return cand
    const st = s.split(' ')
    const ct = c.split(' ')
    // Местоимение: произнесено лишним первым словом или опущено
    if (st.length === ct.length + 1 && pronouns.has(st[0]!)) st.shift()
    if (ct.length === st.length + 1 && pronouns.has(ct[0]!)) ct.shift()
    if (st.length === ct.length && st.length > 0 && st.every((tok, i) => tokenMatches(tok, ct[i]!))) {
      return cand
    }
    // Однозначные местоимения в ЛЮБОЙ позиции: опущены («¿Dónde está?»
    // против «¿Dónde está ella?») или добавлены («где он работает?»
    // против «где работает?»). Неоднозначные «el»/«tu» (артикль/
    // притяжательное) не прощаются — опущенный артикль это ошибка
    const pronAny = PRONOUNS_ANYWHERE[lang]
    const sP = st.filter((tok) => !pronAny.has(tok))
    const cP = ct.filter((tok) => !pronAny.has(tok))
    if (sP.length > 0 && sP.length === cP.length && sP.every((tok, i) => tokenMatches(tok, cP[i]!))) {
      return cand
    }
  }
  return null
}

// ============================================================
// Выравнивание по словам: какое слово эталона произнесено верно
// (зелёная подсветка), какое нет (красная), какое лишнее.
// «Скажи то же самое» и панель «Распознано» в «Сборке»: видно,
// ЧТО именно распозналось не так, а не только «не совпало».
// ============================================================

export interface SpokenWord {
  /** Слово эталона (как в кандидате, до нормализации) */
  word: string
  /** true — слово произнесено (точно или с прощённой ошибкой распознавания) */
  ok: boolean
}

export interface SpokenCompareResult {
  /** Совпавший кандидат (как передан) или null */
  matched: string | null
  /** Слова эталона лучшего кандидата со статусом (подсветка) */
  words: SpokenWord[]
  /** Лишние слова из речи, которых нет в эталоне («+ perro») */
  extra: string[]
}

/** Слово для ВЫРАВНИВАНИЯ: нижний регистр, без диакритики и пунктуации
 *  (то же терпимое сравнение, что во всей фразе); валютный символ —
 *  не слово (остался без числа — не должен ломать выравнивание) */
function cleanToken(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,;:"'«»()\[\]{}\-–—$€₽£]/g, '')
}

/** Слово для ПОДСВЕТКИ: исходная форма, только знаки сняты («escribo.» →
 *  «escribo», «sábados» остаётся «sábados» с ударением) */
function displayToken(s: string): string {
  return s.replace(/[¿?¡!.,;:"'«»()\[\]{}\-–—$€₽£]/g, '')
}

/**
 * Выравнивание эталона и произнесённой фразы по словам: DP (как
 * Левенштейн, но «совпадение» — tokenMatches: ±1 ошибка в слове
 * от 5 букв). Возвращает статусы слов эталона и лишние слова речи.
 * Слова в ответе — исходные (с диакритикой), сравнение — очищенное.
 * Размеры крошечные (фразы до ~12 слов) — квадратичный DP излишен.
 */
export function alignSpokenWords(
  expected: string,
  spoken: string,
  lang: 'es' | 'ru' = 'es',
): { words: SpokenWord[]; extra: string[] } {
  // Пары (исходное слово, очищенное): чисто пунктуационные токены
  // («(какой-то)» после предлога) выпадают из сравнения, но не
  // ломают соответствие индексов. Цифры заранее раскрыты в слова
  // («30» → «treinta») — подсветка осмысленна и для цифр в речи;
  // валютный символ речи раскрыт в слово валюты эталона («$100» →
  // «cien pesos») — подсветка честная и для валют
  const cur = currencyWordOf(normalizePhrase(expected), lang)
  const expTokens = expandNumbersRaw(expected, lang).split(/\s+/).filter(Boolean)
  const spkTokens = expandNumbersRaw(expandCurrencyTokens(spoken, cur, lang), lang).split(/\s+/).filter(Boolean)
  const expPairs = expTokens.map((w) => ({ word: displayToken(w), clean: cleanToken(w) })).filter((p) => p.clean)
  const spkPairs = spkTokens.map((w) => ({ word: displayToken(w), clean: cleanToken(w) })).filter((p) => p.clean)
  const ct = expPairs.map((p) => p.clean)
  const st = spkPairs.map((p) => p.clean)
  const n = ct.length
  const m = st.length
  // dp[i][j] — максимум совпавших слов для ct[:i] и st[:j]
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      dp[i]![j] = Math.max(
        dp[i - 1]![j]!, // слово эталона пропущено
        dp[i]![j - 1]!, // лишнее слово в речи
        dp[i - 1]![j - 1]! + (tokenMatches(ct[i - 1]!, st[j - 1]!) ? 1 : 0),
      )
    }
  }
  // Обратный ход: собираем статусы
  const words: SpokenWord[] = new Array(n)
  const extra: string[] = []
  let i = n
  let j = m
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && tokenMatches(ct[i - 1]!, st[j - 1]!) && dp[i]![j] === dp[i - 1]![j - 1]! + 1) {
      words[i - 1] = { word: expPairs[i - 1]!.word, ok: true }
      i--
      j--
    } else if (i > 0 && dp[i]![j] === dp[i - 1]![j]!) {
      words[i - 1] = { word: expPairs[i - 1]!.word, ok: false }
      i--
    } else {
      extra.unshift(spkPairs[j - 1]!.word)
      j--
    }
  }
  return { words: words.map((w, k) => w ?? { word: expPairs[k]!.word, ok: false }), extra }
}

/**
 * Полная сверка речи с ответами: совпадение + выравнивание слов
 * лучшего кандидата. Лучший — с максимумом совпавших слов (когда
 * ни один кандидат не принят, подсветка всё равно осмысленна).
 */
export function spokenCompare(
  spoken: string,
  candidates: string[],
  lang: 'es' | 'ru' = 'es',
): SpokenCompareResult {
  const matched = spokenMatchesAnswer(spoken, candidates, lang)
  if (matched) {
    const { words, extra } = alignSpokenWords(matched, spoken, lang)
    return { matched, words: words.map((w) => ({ ...w, ok: true })), extra }
  }
  // Лучший кандидат — по числу совпавших слов выравнивания
  let best: { words: SpokenWord[]; extra: string[]; hits: number } | null = null
  for (const cand of candidates) {
    const { words, extra } = alignSpokenWords(cand, spoken, lang)
    const hits = words.filter((w) => w.ok).length
    if (!best || hits > best.hits) best = { words, extra, hits }
  }
  return { matched: null, words: best?.words ?? [], extra: best?.extra ?? [] }
}
