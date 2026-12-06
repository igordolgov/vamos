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
