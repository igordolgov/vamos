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
// Чистые функции без браузера — юнит-тесты и переиспользование в davai.
// ============================================================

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

/** Токены совпали: равенство ИЛИ одна ошибка в длинном слове —
 *  распознавание часто теряет ударение или окончание («escrivo») */
function tokenMatches(a: string, b: string): boolean {
  if (a === b) return true
  return a.length >= 5 && b.length >= 5 && levenshtein(a, b) <= 1
}

/**
 * Соответствует произнесённая фраза одному из допустимых ответов?
 * Возвращает совпавший ответ (строкой, как передан) или null.
 *
 * Терпимость: пунктуация и диакритика не важны; местоимение-подлежащее
 * добавлено/опущено; одна ошибка распознавания в слове ≥ 5 букв.
 * НЕ прощается: неверный артикль/предлог («el» vs «los»), неверная
 * форма короткого слова, перестановка слов, лишнее/пропущенное слово.
 */
export function spokenMatchesAnswer(
  spoken: string,
  candidates: string[],
  lang: 'es' | 'ru' = 'es',
): string | null {
  const s = normalizePhrase(spoken)
  if (!s) return null
  const pronouns = PRONOUNS[lang]
  for (const cand of candidates) {
    const c = normalizePhrase(cand)
    if (s === c) return cand
    const st = s.split(' ')
    const ct = c.split(' ')
    // Местоимение: произнесено лишним первым словом или опущено
    if (st.length === ct.length + 1 && pronouns.has(st[0]!)) st.shift()
    if (ct.length === st.length + 1 && pronouns.has(ct[0]!)) ct.shift()
    if (st.length !== ct.length || st.length === 0) continue
    if (st.every((tok, i) => tokenMatches(tok, ct[i]!))) return cand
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
 *  (то же терпимое сравнение, что во всей фразе) */
function cleanToken(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,;:"'«»()\[\]{}\-–—]/g, '')
}

/** Слово для ПОДСВЕТКИ: исходная форма, только знаки сняты («escribo.» →
 *  «escribo», «sábados» остаётся «sábados» с ударением) */
function displayToken(s: string): string {
  return s.replace(/[¿?¡!.,;:"'«»()\[\]{}\-–—]/g, '')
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
): { words: SpokenWord[]; extra: string[] } {
  // Пары (исходное слово, очищенное): чисто пунктуационные токены
  // («(той самой)» после предлога) выпадают из сравнения, но не
  // ломают соответствие индексов
  const expTokens = expected.split(/\s+/).filter(Boolean)
  const spkTokens = spoken.split(/\s+/).filter(Boolean)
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
    const { words, extra } = alignSpokenWords(matched, spoken)
    return { matched, words: words.map((w) => ({ ...w, ok: true })), extra }
  }
  // Лучший кандидат — по числу совпавших слов выравнивания
  let best: { words: SpokenWord[]; extra: string[]; hits: number } | null = null
  for (const cand of candidates) {
    const { words, extra } = alignSpokenWords(cand, spoken)
    const hits = words.filter((w) => w.ok).length
    if (!best || hits > best.hits) best = { words, extra, hits }
  }
  return { matched: null, words: best?.words ?? [], extra: best?.extra ?? [] }
}
