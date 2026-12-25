// ============================================================
// shared/progress-core.ts — лёгкое ядро работы с прогрессом.
//
// ТОЛЬКО чистые функции над записью Progress: известные слова,
// пометки «уже выучил», лайки, нормализация ввода, SRS. Никаких
// импортов словаря, шаблонов фраз или движка упражнений — модуль
// входит в стартовый бандл каждой страницы и обязан оставаться
// крошечным. Тяжёлая часть (генератор упражнений, словарь,
// шаблоны) — в practice.ts/stats.ts, страницы грузят их лениво.
// ============================================================

import type { Progress, SrsCard } from './types'
import { isWordKnown } from './types'
import type { Exercise } from './practice'
import { todayIso } from './streak'

// ============================================================
// Известные слова
// ============================================================

// ============================================================
// Похвала-вариации (по мотивам Полиглота: «Bravo!», «Splendid!»…):
// испанские междометия вместо одной «¡Correcto!» — одни и те же слова
// для ru/es интерфейса (это изучаемый язык, не перевод интерфейса).
// Выбирается в момент ответа и хранится до следующего — не мигает.
// Определение — здесь (лёгкий модуль без словаря): QuizChoice
// импортирует похвалу статически, и словарь практики в чанк
// компонента не тянет; practice.ts реэкспортирует для совместимости.
// ============================================================
export const PRAISES: readonly string[] = ['¡Correcto!', '¡Bravo!', '¡Muy bien!', '¡Exacto!', '¡Perfecto!', '¡Genial!']

/** Похвала-вариации: одна и та же подряд не повторяется (запрос
 *  пользователя: «одинаковые сообщения отвлекают») — last исключается
 *  из мешка (память сессии — app/composables/useLeadMemory.ts) */
export function randomPraise(rand: () => number = Math.random, last?: string): string {
  const bag = last && PRAISES.length > 1 ? PRAISES.filter((p) => p !== last) : PRAISES
  return bag[Math.floor(rand() * bag.length)]!
}

/**
 * Множество известных слов из прогресса. Слово считается известным,
 * когда набран порог верных ответов — или когда пользователь отметил
 * «Уже знал» (слово считается выученным: идёт в процент уроков,
 * статистику и включается во фразы, как пройденное в уроках).
 */

export function knownSet(progress: Progress): Set<string> {
  const set = new Set<string>()
  for (const [id, wp] of Object.entries(progress.words)) {
    if (isWordKnown(wp)) set.add(id)
  }
  return set
}

/** Слова в процессе изучения (есть верные ответы, но ещё не выучено) */

export function inProgressWords(progress: Progress): string[] {
  return Object.entries(progress.words)
    .filter(([id, wp]) => !isWordKnown(wp) && wp.correct > 0)
    .map(([id]) => id)
}

// ============================================================
// «Уже выучил»: слово или фраза попадаются реже (не исчезают)
// ============================================================

/** Нормализованное предложение: ключ для пометки фраз */

export function normalizePhraseKey(s: string): string {
  return s
    .toLowerCase()
    .replace(/[¿?¡!.,]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Ключ пометки для упражнения: фраза (если это фраза) или null */

export function phraseStarKey(ex: Exercise): string | null {
  if (ex.kind === 'build') {
    return ex.answerTiles ? normalizePhraseKey(ex.answerTiles.join(' ')) : null
  }
  if (ex.phraseKey && ex.questionEs) return normalizePhraseKey(ex.questionEs)
  return null
}

/**
 * Пометить упражнение «уже выучил»: фраза — по нормализованному
 * предложению (в практике фраза встречается реже), отдельное слово —
 * по его id (слово считается выученным — как кнопка «Уже знал»).
 * Пометка не влияет на счётчики ответов.
 */

export function starExercise(progress: Progress, ex: Exercise, now: number = Date.now()): void {
  const pkey = phraseStarKey(ex)
  if (pkey) {
    progress.starredPhrases = { ...progress.starredPhrases, [pkey]: now }
    return
  }
  for (const id of ex.wordIds) {
    const wp = progress.words[id] ?? { correct: 0, wrong: 0 }
    progress.words[id] = { ...wp, star: now }
  }
}

/**
 * «Уже знал» из словаря: пользователь подтвердил знание слова
 * прямо на странице «Слова». Слово считается выученным — идёт
 * в knownSet (статистика, процент уроков) и включается во фразы,
 * как пройденное в уроках. Счётчики ответов не меняются.
 */

export function starWord(progress: Progress, wordId: string, now: number = Date.now()): void {
  const wp = progress.words[wordId] ?? { correct: 0, wrong: 0 }
  progress.words[wordId] = { ...wp, star: now }
}

/** Снять пометку «уже знал»: счётчики и «выученность» сохраняются */

export function unstarWord(progress: Progress, wordId: string): void {
  const wp = progress.words[wordId]
  if (!wp?.star) return
  progress.words[wordId] = { correct: wp.correct, wrong: wp.wrong, knownAt: wp.knownAt }
}

// ============================================================
// «Нравится» / «не нравится» — личная реакция на фразу:
// 👍 — фраза в коллекции, в практике встречается ЧАЩЕ;
// 👎 — фраза вообще больше не показывается.
// ============================================================

/** Добавить фразу в личную коллекцию («нравится»): показывать чаще */

export function likePhrase(progress: Progress, ex: Exercise, now: number = Date.now()): string | null {
  const pkey = phraseStarKey(ex)
  if (!pkey) return null
  progress.likedPhrases = { ...(progress.likedPhrases ?? {}), [pkey]: now }
  // лайк снимает дизлайк: фаза «не нравится» → «нравится» возможна
  if (progress.hiddenPhrases?.[pkey]) {
    const hidden = { ...progress.hiddenPhrases }
    delete hidden[pkey]
    progress.hiddenPhrases = hidden
  }
  return pkey
}

/**
 * Лайк фразы по испанскому тексту (конструктор фраз: пользователь
 * сам собрал фразу и хочет сохранить её в коллекцию). Ключ —
 * нормализованный текст, как у likePhrase, поэтому «Мои фразы»
 * найдут перевод и счётчик произнесений из индекса.
 */
export function likePhraseText(progress: Progress, es: string, now: number = Date.now()): string | null {
  const pkey = normalizePhraseKey(es)
  if (!pkey) return null
  progress.likedPhrases = { ...(progress.likedPhrases ?? {}), [pkey]: now }
  if (progress.hiddenPhrases?.[pkey]) {
    const hidden = { ...progress.hiddenPhrases }
    delete hidden[pkey]
    progress.hiddenPhrases = hidden
  }
  return pkey
}

/** Скрыть фразу («не нравится»): вообще не показывать в практике */

export function hidePhrase(progress: Progress, ex: Exercise, now: number = Date.now()): string | null {
  const pkey = phraseStarKey(ex)
  if (!pkey) return null
  progress.hiddenPhrases = { ...(progress.hiddenPhrases ?? {}), [pkey]: now }
  // дизлайк снимает лайк (взаимоисключающие реакции)
  if (progress.likedPhrases?.[pkey]) {
    const liked = { ...progress.likedPhrases }
    delete liked[pkey]
    progress.likedPhrases = liked
  }
  return pkey
}

// ============================================================
// Исправление ошибочных фраз: пользователь правит неудачную
// фразу генератора прямо в Практике — исправление сохраняется
// в прогрессе, и фраза показывается исправленной (см. practice.
// applyPhraseFixes). Список исправлений и откат — в Настройках.
// ============================================================

/** Ключ исправления: нормализованный исходный текст (es или ru) */

export function fixKeyFor(es: string, ru: string): string {
  return normalizePhraseKey(es) || normalizePhraseKey(ru)
}

/** Сохранить исправление фразы (повторная правка заменяет прежнюю) */

export function addPhraseFix(
  progress: Progress,
  es: string,
  ru: string,
  fixedEs: string | undefined,
  fixedRu: string | undefined,
  now: number = Date.now(),
): string {
  const key = fixKeyFor(es, ru)
  progress.phraseFixes = {
    ...(progress.phraseFixes ?? {}),
    [key]: { es, ru, ...(fixedEs ? { fixedEs } : {}), ...(fixedRu ? { fixedRu } : {}), ts: now },
  }
  return key
}

/** Убрать исправление: фраза снова показывается как была */

export function removePhraseFix(progress: Progress, key: string): void {
  if (!progress.phraseFixes?.[key]) return
  const fixes = { ...progress.phraseFixes }
  delete fixes[key]
  progress.phraseFixes = fixes
}

// ============================================================
// «Сказано вслух» — речевой счётчик: фраза произнесена в микрофон
// и распознана верно (микрофон «Сборки фразы», кнопка «Сказать»
// на «Моих фразах»). Основа речевых достижений и счётчика
// «произнёс вслух N раз» в личной коллекции.
// ============================================================

/** Засчитать произнесение фразы вслух: ключ → +1 */

export function bumpSpokenPhrase(progress: Progress, key: string): void {
  progress.spokenPhrases = {
    ...(progress.spokenPhrases ?? {}),
    [key]: (progress.spokenPhrases?.[key] ?? 0) + 1,
  }
}

/** Сколько фраз произнесено вслух суммарно (Σ по всем фразам) */

export function spokenTotal(progress: Progress): number {
  let total = 0
  for (const count of Object.values(progress.spokenPhrases ?? {})) total += count
  return total
}

// ============================================================
// Нормализация испанского ввода («Активный перевод»)
// ============================================================

/** Нормализация испанского ввода для «Активного перевода»:
 *  нижний регистр, без ¿?¡!., запятой, диакритики и лишних пробелов —
 *  «telefono» = «teléfono» (клавиатура без ударений не ошибка).
 *  Запятая тоже не ошибка: эталон набора строится из плиток без
 *  пунктуации («habla despacio por favor»), а пользователь пишет
 *  фразу естественно — «Habla despacio, por favor» (скриншот:
 *  верный ответ с запятой был забракован — различие только в ней).
 *  Знаки заменяются ПРОБЕЛОМ: запятая без пробела не склеивает слова */

export function normalizeTyped(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[¿?¡!.,;:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// ============================================================
// SRS: интервальное повторение — чистая часть (без словаря)
// ============================================================

const DAY = 86_400_000

/** Максимальный уровень карточки (0..5) */

export const SRS_MAX_BOX = 5

/** Длина сессии карточек — как в практике, с запасом на повторения */

export const SRS_SESSION_LIMIT = 20

/** Новых карточек в день: порция, которой вводятся выученные слова,
 *  ещё не имеющие карточки. Без лимита все свежие карточки (у давнего
 *  пользователя — сотни) считались «к повторению» разом: сессия
 *  разгребала 20 из 400, и счётчик на дашборде «не уменьшался».
 *  С лимитом счётчик честен: столько, сколько реально можно пройти
 *  сегодня, после сессии он доходит до нуля до завтра */

export const SRS_NEW_PER_DAY = 10

/** Сколько новых карточек уже введено сегодня (0 — если запись вчерашняя) */

export function srsNewUsed(progress: Progress, now: Date = new Date()): number {
  return progress.srsNew?.date === todayIso(now) ? progress.srsNew.count : 0
}

/** Остаток дневной квоты новых карточек */

export function srsNewQuotaLeft(progress: Progress, now: Date = new Date()): number {
  return Math.max(0, SRS_NEW_PER_DAY - srsNewUsed(progress, now))
}

/** Засчитать введение одной новой карточки сегодня (как bumpDaily:
 *  смена дня сбрасывает счётчик). Вызывается, когда карточка слова
 *  создаётся впервые */

export function bumpSrsNew(
  current: Progress['srsNew'],
  now: Date = new Date(),
): NonNullable<Progress['srsNew']> {
  const today = todayIso(now)
  if (!current || current.date !== today) return { date: today, count: 1 }
  return { date: today, count: current.count + 1 }
}

/**
 * Интервал (в днях) до следующего показа после верного ответа —
 * по НОВОМУ уровню карточки: 1 → 1 день, 2 → 2, 3 → 4, 4 → 8,
 * 5 → 16. Сам интервал 32 дня не отсюда: он у карточки, которая
 * уже стоит на максимальном уровне и снова угадана (srsNext).
 */

export function srsIntervalDays(box: number): number {
  const table = [0, 1, 2, 4, 8, 16]
  return table[box] ?? 32
}

/**
 * Следующее состояние карточки после самооценки.
 * «Знаю» — уровень выше (кап на SRS_MAX_BOX) и интервал по новому
 * уровню; «Не помню» — уровень 0, срок = сейчас (повтор в этой же
 * сессии, а после неё — первым делом).
 */

export function srsNext(card: SrsCard, ok: boolean, now: number): SrsCard {
  if (!ok) return { box: 0, due: now }
  if (card.box >= SRS_MAX_BOX) return { box: SRS_MAX_BOX, due: now + 32 * DAY }
  const box = card.box + 1
  return { box, due: now + srsIntervalDays(box) * DAY }
}

/**
 * Применить самооценку к карточке слова (чистая функция над
 * записью srs): возвращает НОВУЮ запись — вызывающий код кладёт её
 * в прогресс, сохраняет и синхронизирует.
 */
export function srsReviewWord(
  srs: Record<string, SrsCard>,
  wordId: string,
  ok: boolean,
  now: number,
): Record<string, SrsCard> {
  const card = srs[wordId] ?? { box: 0, due: now }
  return { ...srs, [wordId]: srsNext(card, ok, now) }
}

/**
 * Сколько карточек к повторению прямо сейчас: просроченные + новые
 * (выученные слова без карточки) — но новые только в пределах дневной
 * квоты SRS_NEW_PER_DAY. Для бейджа на дашборде: после сессии счётчик
 * доходит до нуля, а не упирается в сотни «свежих» карточек
 */
export function srsDueCount(progress: Progress, now: number): number {
  const known = knownSet(progress)
  const srs = progress.srs ?? {}
  let due = 0
  let fresh = 0
  for (const id of known) {
    const card = srs[id]
    if (!card) fresh++
    else if (card.due <= now) due++
  }
  return due + Math.min(fresh, srsNewQuotaLeft(progress, new Date(now)))
}
