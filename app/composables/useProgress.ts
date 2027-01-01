// ============================================================
// app/composables/useProgress.ts — состояние прогресса изучения.
//
// Хранение и синхронизация:
// 1. localStorage «vamos.progress» — мгновенное сохранение,
//    работа офлайн (PWA);
// 2. сервер (PUT /api/progress) — синхронизация между устройствами,
//    с дебаунсом и оффлайн-очередью (повтор при восстановлении сети);
// 3. слияние при загрузке: локальный и серверный прогресс
//    объединяются (максимум по ответам, объединение достижений).
// ============================================================

import { computed, ref } from 'vue'
import { emptyProgress, type ExamResult, type Progress, type SrsCard, type Word } from '#shared/types'
import {
  starExercise,
  starWord,
  unstarWord,
  likePhrase,
  hidePhrase,
  phraseStarKey,
  bumpSpokenPhrase,
  addPhraseFix,
  removePhraseFix,
} from '#shared/progress-core'
import type { Achievement } from '#shared/achievements'
import type { Exercise } from '#shared/practice'
import { touchStreak } from '#shared/streak'
import { bumpDaily, dailyAnswers, dailyGoal } from '#shared/daily'
// Кэп лога ошибок (адаптивные схемы концептов): одна константа с review.ts
import { ERROR_LOG_MAX } from '#shared/phrases/review'
import { srsReviewWord, bumpSrsNew } from '#shared/progress-core'
import { useT } from './useI18n'
import {
  applySpeechOutcome as applySpeechMeterOutcome,
  SPEECH_METER_MAX,
  type SpeechOutcome,
  type SpeechMeterResult,
} from '#shared/speech-meter'
import { authHeaders } from './useAuth'
import {
  addXp,
  applyChest,
  bumpDayCounts,
  ensureGamify,
  goalJustReached,
  levelUpBetween,
  mergeGamify,
  rollChest,
  spendFreezeForGap,
  XP_CORRECT,
  XP_WRONG,
  type ChestReward,
} from '#shared/gamify'
import { mergeExamRecords, applyExamResult, applyLessonTestResult, EXAM_BONUS_XP, type ExamId, type ExamOutcome } from '#shared/exam-core'

const LS_KEY = 'vamos.progress'

let loaded = false
const progressState = ref<Progress>(emptyProgress())
/** Прогресс прочитан (localStorage, синхронно в onMounted). Страницы
 *  показывают скелетоны, пока false — иначе SSR рисует пустой прогресс,
 *  и разметка «прыгает», когда настоящие данные подгружаются после
 *  гидратации */
const progressReady = ref(false)
/** Показать уведомления о новых достижениях */
const pendingToasts = ref<Achievement[]>([])
/** Ошибка последней синхронизации */
const syncError = ref<string | null>(null)
/** Идёт синхронизация */
const syncing = ref(false)

function lsGet(): Progress | null {
  try {
    if (typeof window === 'undefined') return null
    const raw = window.localStorage.getItem(LS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Progress
    const p = { ...emptyProgress(), ...parsed }
    // Ретро-миграция XP: у старых прогрессов поле не было — начисляем
    // задним числом по счётчикам ответов (полоса уровня не обнуляется)
    ensureGamify(p)
    return p
  } catch {
    return null
  }
}

function lsSet(progress: Progress): void {
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(progress))
  } catch {
    // приватный режим — игнорируем
  }
}

// ============================================================
// Мотивирующие сообщения (тосты) в момент успеха:
// — новый уровень: пересечение порога XP (levelUpBetween);
// — цель дня: пересечение целевого числа ответов сегодня.
// Показываются один раз в момент события — при ответе в практике,
// самооценке карточки «Повторения» и открытии сундука.
// ============================================================

/** Тост, если это событие — новый уровень или выполненная цель дня.
 *  Уровень важнее: за один ответ показываем одну вспышку */
function fireMotivation(before: Progress, after: Progress): void {
  if (typeof window === 'undefined') return
  const w = window as unknown as { __vamosToast?: (text: string, icon?: string) => void }
  if (!w.__vamosToast) return
  const t = useT()
  const levelUp = levelUpBetween(before.xp ?? 0, after.xp ?? 0)
  if (levelUp !== null) {
    // варианты подписи чередуются по номеру уровня — одно и то же
    // сообщение не надоедает
    const key = `game.levelUp${((levelUp % 4) + 1)}`
    w.__vamosToast(t(key, { n: levelUp }), 'medal')
    return
  }
  const goal = dailyGoal(after.settings)
  if (
    goalJustReached(dailyAnswers(before.daily), dailyAnswers(after.daily), goal)
  ) {
    const key = `game.goalDone${((dailyAnswers(after.daily) % 3) + 1)}`
    w.__vamosToast(t(key), 'circle-check')
  }
}

/** Слияние локального и серверного прогресса (идемпотентно) */
export function mergeProgress(local: Progress, remote: Progress): Progress {
  const merged: Progress = {
    version: 1,
    words: { ...local.words },
    phrases: { ...local.phrases },
    starredPhrases: { ...local.starredPhrases },
    // Личные коллекции и пометки — БАЗА ОТ ЛОКАЛЬНОГО: раньше merge
    // начинал их только от remote, и пометки, которых сервер ещё
    // не видел (только что поставленные 👍/👎/✏️ до отправки),
    // терялись при чтении прогресса с сервера
    likedPhrases: { ...local.likedPhrases },
    hiddenPhrases: { ...local.hiddenPhrases },
    answers: { ...local.answers },
    streakDates: [...new Set([...local.streakDates, ...remote.streakDates])].sort().slice(-400),
    achievements: { ...local.achievements },
    settings: { ...remote.settings, ...local.settings },
    updatedAt: Math.max(local.updatedAt, remote.updatedAt),
  }
  // Слова: знания только растут — берём максимум верных и неверных ответов.
  // Это монотонное слияние: слово не может «разучиться» после синка,
  // даже если на другом устройстве было больше попыток с ошибками.
  for (const [id, wp] of Object.entries(remote.words)) {
    const l = merged.words[id]
    if (!l) {
      merged.words[id] = wp
    } else {
      merged.words[id] = {
        correct: Math.max(l.correct, wp.correct),
        wrong: Math.max(l.wrong, wp.wrong),
        knownAt:
          l.knownAt !== undefined && wp.knownAt !== undefined
            ? Math.min(l.knownAt, wp.knownAt)
            : (l.knownAt ?? wp.knownAt),
        // «Уже выучил» — как knownAt: остаётся после синхронизации
        star:
          l.star !== undefined && wp.star !== undefined
            ? Math.min(l.star, wp.star)
            : (l.star ?? wp.star),
      }
    }
  }
  // Фразы: максимум по числу практик
  for (const [key, pp] of Object.entries(remote.phrases)) {
    const l = merged.phrases[key]
    if (!l || l.practiced < pp.practiced) merged.phrases[key] = pp
  }
  // Отмеченные «уже выучил» фразы: объединяем, оставляя раннюю дату
  for (const [key, at] of Object.entries(remote.starredPhrases ?? {})) {
    if (!merged.starredPhrases) merged.starredPhrases = {}
    const l = merged.starredPhrases[key]
    if (l === undefined || at < l) merged.starredPhrases[key] = at
  }
  // Личная коллекция («нравится») и скрытые («не нравится»):
  // объединяем, оставляя раннюю дату
  for (const [key, at] of Object.entries(remote.likedPhrases ?? {})) {
    if (!merged.likedPhrases) merged.likedPhrases = {}
    const l = merged.likedPhrases[key]
    if (l === undefined || at < l) merged.likedPhrases[key] = at
  }
  for (const [key, at] of Object.entries(remote.hiddenPhrases ?? {})) {
    if (!merged.hiddenPhrases) merged.hiddenPhrases = {}
    const l = merged.hiddenPhrases[key]
    if (l === undefined || at < l) merged.hiddenPhrases[key] = at
  }
  // Исправления фраз: объединяем, при конфликте — более поздняя правка
  // (правка текста заменяет прежнюю, а не рассыпается на две)
  if (local.phraseFixes || remote.phraseFixes) {
    const fixes: Progress['phraseFixes'] = { ...(local.phraseFixes ?? {}) }
    for (const [key, fix] of Object.entries(remote.phraseFixes ?? {})) {
      const l = fixes[key]
      if (l === undefined || fix.ts >= l.ts) fixes[key] = fix
    }
    merged.phraseFixes = fixes
  }
  // Сказано вслух: счётчики произнесений — максимум (как ответы:
  // консервативно, без двойного счёта между устройствами).
  // Локальные ключи — база (иначе потерялись бы произнесения,
  // которых сервер ещё не видел)
  if (local.spokenPhrases || remote.spokenPhrases) {
    const spoken: Record<string, number> = { ...(local.spokenPhrases ?? {}) }
    for (const [key, count] of Object.entries(remote.spokenPhrases ?? {})) {
      spoken[key] = Math.max(spoken[key] ?? 0, count)
    }
    merged.spokenPhrases = spoken
  }
  // Шкала говорения: максимум по обеим сторонам (монотонно, без
  // двойного счёта — практика на двух устройствах не удваивает шкалу)
  if (local.speech || remote.speech) {
    merged.speech = {
      meter: Math.min(
        SPEECH_METER_MAX,
        Math.max(local.speech?.meter ?? 0, remote.speech?.meter ?? 0),
      ),
      streak: Math.max(local.speech?.streak ?? 0, remote.speech?.streak ?? 0),
    }
  }
  // Карточки «Повторения»: уровень — максимум (карточка не может
  // «откатиться» при синке); при равных уровнях — более ранний срок
  // повторения (покажем раньше — консервативнее для памяти)
  const lsrs = local.srs ?? {}
  const rsrs = remote.srs ?? {}
  if (Object.keys(lsrs).length || Object.keys(rsrs).length) {
    const srs: Record<string, SrsCard> = {}
    for (const [id, c] of Object.entries(rsrs)) srs[id] = { ...c }
    for (const [id, c] of Object.entries(lsrs)) {
      const r = srs[id]
      if (!r || c.box > r.box || (c.box === r.box && c.due < r.due)) srs[id] = { ...c }
    }
    merged.srs = srs
  }
  // «Спряжения»: статистика по осям — максимум по всем трём счётчикам
  // (монотонно, без двойного счёта между устройствами — как answers).
  // Максимум и для unresolved: если на другом устройстве время ещё не
  // разобрано, оно останется в списке после синка (консервативно —
  // лишняя тренировка, а не потерянная ошибка)
  if (local.conjAxes || remote.conjAxes) {
    const axes: NonNullable<Progress['conjAxes']> = { ...(local.conjAxes ?? {}) }
    for (const [id, st] of Object.entries(remote.conjAxes ?? {})) {
      const l = axes[id]
      axes[id] = l
        ? {
            correct: Math.max(l.correct, st.correct),
            wrong: Math.max(l.wrong, st.wrong),
            unresolved: Math.max(l.unresolved, st.unresolved),
          }
        : { ...st }
    }
    merged.conjAxes = axes
  }
  // SM-2-расписание фраз: по ключу выигрывает состояние с более поздним
  // сроком (nextReview) — расписание, ушедшее дальше по интервалам,
  // и есть более «продвинутое»; ошибка ставит срок = сейчас, поэтому
  // поздний срок никогда не теряет прогресс повторения
  if (local.phraseReviews || remote.phraseReviews) {
    const reviews: NonNullable<Progress['phraseReviews']> = { ...(local.phraseReviews ?? {}) }
    for (const [key, st] of Object.entries(remote.phraseReviews ?? {})) {
      const l = reviews[key]
      reviews[key] = !l || st.nextReview > l.nextReview ? { ...st } : l
    }
    merged.phraseReviews = reviews
  }
  // Лог ошибок: объединение обеих сторон по времени (новейшие ERROR_LOG_MAX):
  // схемы концептов («2 ошибки подряд») видят ошибки с обоих устройств.
  // Дубли одной попытки (одинаковые templateId+ts+errorType) — один раз
  if (local.errorLog || remote.errorLog) {
    const seen = new Set<string>()
    const all = [...(local.errorLog ?? []), ...(remote.errorLog ?? [])]
      .filter((e) => {
        const k = `${e.templateId}|${e.ts}|${e.errorType}`
        if (seen.has(k)) return false
        seen.add(k)
        return true
      })
      .sort((a, b) => a.ts - b.ts)
    merged.errorLog = all.slice(Math.max(0, all.length - ERROR_LOG_MAX))
  }
  // Дневная цель: у записи выигрывает более поздняя дата (продолжили
  // на другом устройстве); при равных датах — максимум (ответы только растут)
  const ld = local.daily
  const rd = remote.daily
  if (ld || rd) {
    if (!ld) merged.daily = rd
    else if (!rd) merged.daily = ld
    else if (ld.date === rd.date) merged.daily = { date: ld.date, count: Math.max(ld.count, rd.count) }
    else merged.daily = ld.date > rd.date ? ld : rd
  }
  // Дневная квота новых карточек — по тем же правилам, что и daily
  const lsnew = local.srsNew
  const rsnew = remote.srsNew
  if (lsnew || rsnew) {
    if (!lsnew) merged.srsNew = rsnew
    else if (!rsnew) merged.srsNew = lsnew
    else if (lsnew.date === rsnew.date) merged.srsNew = { date: lsnew.date, count: Math.max(lsnew.count, rsnew.count) }
    else merged.srsNew = lsnew.date > rsnew.date ? lsnew : rsnew
  }
  // Счётчики ответов: берём максимум (консервативно, без двойного счёта)
  merged.answers.correct = Math.max(local.answers.correct, remote.answers.correct)
  merged.answers.wrong = Math.max(local.answers.wrong, remote.answers.wrong)
  // Экзамены: лучший результат и число попыток — максимум, дата сдачи —
  // раннее (сданный экзамен не «рассыпается» при синке между устройствами)
  if (local.exams || remote.exams) {
    merged.exams = mergeExamRecords(local.exams, remote.exams)
  }
  // Зачёты по урокам — те же правила слияния, что у экзаменов
  // (сданный зачёт остаётся сданным даже при синке с устройством,
  // которое ещё не видело первую сдачу)
  if (local.lessonTests || remote.lessonTests) {
    merged.lessonTests = mergeExamRecords(local.lessonTests, remote.lessonTests)
  }
  // Геймификация: XP/бустер/заморозки — максимум, тепловая карта —
  // максимум по дням (монотонно, двойного счёта нет)
  mergeGamify(merged, local, remote)
  // Достижения: объединяем, оставляя раннюю дату
  for (const [id, at] of Object.entries(remote.achievements)) {
    const l = merged.achievements[id]
    if (!l || at < l) merged.achievements[id] = at
  }
  return merged
}

/** Загрузить прогресс (localStorage + сервер при наличии токена) */
export async function ensureLoaded(): Promise<void> {
  if (loaded && typeof window !== 'undefined') return
  const local = lsGet()
  if (local) progressState.value = local
  loaded = true
  // Синхронная часть готова — страницы могут заменить скелетоны контентом
  // (дальнейшее слияние с серверным прогрессом чисел почти не меняет)
  progressReady.value = true

  // Заморозка серии: если вчера пропущен, а заморозка есть в запасе —
  // спасаем день при первом заходе (см. gamify.spendFreezeForGap;
  // идемпотентно — после списания «вчера» активен)
  if (spendFreezeForGap(progressState.value)) {
    lsSet(progressState.value)
    scheduleSync()
  }

  // Пытаемся подтянуть серверный прогресс (если вошли)
  try {
    const res = await $fetch<{ ok: boolean; progress: Progress }>('/api/progress', {
      headers: authHeaders(),
    })
    const merged = mergeProgress(progressState.value, res.progress)
    progressState.value = merged
    lsSet(merged)
    syncError.value = null
  } catch {
    // Гость или сервер недоступен — работаем локально
  }

  // Прогрев тяжёлых модулей в простое (запрос пользователя: «проверь
  // программу на тормоза при нажатии на кнопки, панели»; замер
  // scripts/qa-clicks-perf.sh: ПЕРВЫЙ ответ сессии 202–290 мс, тёплые
  // ответы 20–30 мс). Причина: applyAnswer ждёт динамические чанки
  // '#shared/practice' + '#shared/achievements', а achievementContext
  // на холодных кешах делает полный проход phraseStats по всем 168
  // шаблонам. Прогрев в requestIdleCallback (fallback — таймер) платит
  // эту цену ПОКА пользователь читает первый экран, а не в обработчике
  // нажатия; флаг — один раз за жизнь страницы
  warmHeavyModules()
}

/** Прогрев достижений и кешей подсчёта фраз — см. вызов в ensureLoaded */
let heavyWarmed = false
function warmHeavyModules(): void {
  if (heavyWarmed || typeof window === 'undefined') return
  heavyWarmed = true
  const idle = (cb: () => void): void => {
    const w = window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void }
    if (typeof w.requestIdleCallback === 'function') w.requestIdleCallback(cb, { timeout: 2000 })
    else setTimeout(cb, 600)
  }
  idle(() => {
    // Достижения + phraseStats: чанк парсится, кеш подсчёта фраз
    // (countCache) и внутренние мемоизаций countTemplate заполняются —
    // первый ответ сессии приходит на тёплые кеши
    void import('#shared/achievements')
      .then((a) => a.achievementContext(progressState.value))
      .catch(() => {
        // прогрев не влияет на работу — игнорируем ошибки (SSR/тесты)
      })
  })
}

/** Планировщик отложенной синхронизации (800 мс дебаунс) */
let syncTimer: ReturnType<typeof setTimeout> | null = null

function scheduleSync(): void {
  if (typeof window === 'undefined') return
  if (!window.localStorage.getItem('vamos.token')) return
  if (syncTimer) clearTimeout(syncTimer)
  syncTimer = setTimeout(flushSync, 800)
}

/** Отправить прогресс на сервер */
export async function flushSync(): Promise<void> {
  if (typeof window === 'undefined') return
  if (!window.localStorage.getItem('vamos.token')) return
  syncing.value = true
  try {
    await $fetch('/api/progress', {
      method: 'PUT',
      headers: authHeaders(),
      body: progressState.value,
    })
    syncError.value = null
  } catch {
    syncError.value = 'offline'
    // Повтор при восстановлении сети
    if (!window.__vamosOnlineHooked) {
      window.__vamosOnlineHooked = true
      window.addEventListener('online', () => void flushSync())
    }
  } finally {
    syncing.value = false
  }
}

/** Записать ответ на упражнение + streak + дневная цель; возвращает слова, ставшие выученными.
 *  errorKind — тип ошибки сборки (detectErrorKind в QuizBuild): попадает
 *  в лог ошибок progress.errorLog — триггер адаптивных схем концептов */
export async function applyAnswer(
  ex: Exercise,
  correct: boolean,
  errorKind?: import('#shared/phrases/schema').ErrorKind,
): Promise<Word[]> {
  const now = Date.now()
  const before = progressState.value
  // Тяжёлые модули (генератор упражнений со словарём и достижениями)
  // грузятся динамическим импортом — отдельным чанком после первого
  // ответа; модульный кеш делает повторные обращения мгновенными
  const [{ recordAnswer }, { evaluateAchievements }] = await Promise.all([
    import('#shared/practice'),
    import('#shared/achievements'),
  ])
  // recordAnswer мутирует прогресс — работаем на копии для реактивности
  const next: Progress = JSON.parse(JSON.stringify(progressState.value))
  const newly = recordAnswer(next, ex, correct, now, errorKind)
  next.streakDates = touchStreak(next, new Date(now))
  next.daily = bumpDaily(next.daily, new Date(now))
  // XP и тепловая карта: за каждый ответ — очки (верный +5, неверный +1,
  // бустер ×2) и +1 в день занятий; серия, дневная цель — как раньше
  addXp(next, correct ? XP_CORRECT : XP_WRONG)
  bumpDayCounts(next, new Date(now))
  next.updatedAt = now
  const achieved = evaluateAchievements(next, now)
  progressState.value = next
  lsSet(next)
  fireMotivation(before, next)
  if (achieved.length) pendingToasts.value = [...pendingToasts.value, ...achieved]
  scheduleSync()
  return newly
}

/**
 * Записать ПОПЫТКУ ЭКЗАМЕНА (/exam): лучший процент, число попыток,
 * дата первой сдачи. Экзамен — измерение, а не учёба: ответы НЕ
 * попадают в статистику слов и дневную цель, XP за верный ответ
 * не начисляется — только разовый бонус за ПЕРВУЮ сдачу порога
 * (см. EXAM_BONUS_XP) и продление серии дней (занятие было).
 * Достижения оцениваются тем же механизмом, что в applyAnswer.
 */
export async function recordExam(
  examId: ExamId,
  percent: number,
): Promise<ExamOutcome & { record: ExamResult }> {
  const now = Date.now()
  const before = progressState.value
  const next: Progress = JSON.parse(JSON.stringify(progressState.value))
  const outcome = applyExamResult(next, examId, percent, now, EXAM_BONUS_XP[examId] ?? 0)
  // Попытка экзамена — занятие: серия дней и тепловая карта продлеваются
  next.streakDates = touchStreak(next, new Date(now))
  bumpDayCounts(next, new Date(now))
  if (outcome.bonusXp > 0) addXp(next, outcome.bonusXp)
  next.updatedAt = now
  // Достижения («Экзамен сдан») — до записи состояния, как в applyAnswer
  const { evaluateAchievements } = await import('#shared/achievements')
  const achieved = evaluateAchievements(next, now)
  progressState.value = next
  lsSet(next)
  fireMotivation(before, next)
  if (achieved.length) pendingToasts.value = [...pendingToasts.value, ...achieved]
  scheduleSync()
  const record = next.exams?.[examId]
  return {
    ...outcome,
    record: record ?? { best: Math.round(percent), ts: now, attempts: 1 },
  }
}

/**
 * Записать попытку ЗАЧЁТА ПО УРОКУ (/exam?lesson=N) — «перепрыгнуть
 * урок с проверкой». Учёт попыток — как у экзамена (best/attempts/
 * passedAt), XP не начисляется (награда — сам переход). Первая сдача
 * порога (80%) отмечает все НЕИЗВЕСТНЫЕ слова урока «Уже знал»
 * (markLessonKnown) — ровно то, что обещает карточка зачёта.
 * Серия дней и тепловая карта продлеваются: попытка была занятием.
 */
export async function recordLessonTest(
  lesson: number,
  percent: number,
): Promise<ExamOutcome & { record: ExamResult; marked: number }> {
  const now = Date.now()
  const before = progressState.value
  const next: Progress = JSON.parse(JSON.stringify(progressState.value))
  const outcome = applyLessonTestResult(next, lesson, percent, now)
  // Отметка слов — только при первой сдаче: пересдача уже ничего
  // не отмечает (слова стали известными при первой)
  let marked = 0
  if (outcome.firstPass) {
    const { markLessonKnown } = await import('#shared/exam')
    marked = markLessonKnown(next, lesson, now).length
  }
  next.streakDates = touchStreak(next, new Date(now))
  bumpDayCounts(next, new Date(now))
  next.updatedAt = now
  const { evaluateAchievements } = await import('#shared/achievements')
  const achieved = evaluateAchievements(next, now)
  progressState.value = next
  lsSet(next)
  fireMotivation(before, next)
  if (achieved.length) pendingToasts.value = [...pendingToasts.value, ...achieved]
  scheduleSync()
  const record = next.lessonTests?.[String(lesson)]
  return {
    ...outcome,
    record: record ?? { best: Math.round(percent), ts: now, attempts: 1 },
    marked,
  }
}

/**
 * «Всё равно отметить выученными» — явный выбор пользователя перепрыгнуть
 * урок БЕЗ зачёта (запрос: «кнопка отметить все слова урока выученными»).
 * Та же отметка «Уже знал», что при сдаче зачёта; попытка зачёта не
 * записывается. Возвращает число помеченных слов (для тоста).
 */
export async function markLessonWordsKnown(lesson: number): Promise<number> {
  const now = Date.now()
  const next: Progress = JSON.parse(JSON.stringify(progressState.value))
  const { markLessonKnown } = await import('#shared/exam')
  const marked = markLessonKnown(next, lesson, now)
  next.updatedAt = now
  progressState.value = next
  lsSet(next)
  scheduleSync()
  return marked.length
}

/**
 * «Уже знал» из словаря: пометить или снять пометку у слова.
 * Пометка означает «слово выучено»: оно включается во фразы,
 * как пройденное в уроках. Счётчики ответов не меняются.
 */
export function setWordStar(wordId: string, starred: boolean): void {
  const now = Date.now()
  const next: Progress = JSON.parse(JSON.stringify(progressState.value))
  if (starred) starWord(next, wordId, now)
  else unstarWord(next, wordId)
  next.updatedAt = now
  progressState.value = next
  lsSet(next)
  scheduleSync()
}

/**
 * «Уже выучил»: пометить слово/фразу упражнения. Фраза в практике
 * будет попадаться реже; слово считается выученным — как «Уже знал».
 * Не меняет счётчики ответов.
 */
export function markAlreadyKnown(ex: Exercise): void {
  const now = Date.now()
  const next: Progress = JSON.parse(JSON.stringify(progressState.value))
  starExercise(next, ex, now)
  next.streakDates = touchStreak(next, new Date(now))
  next.updatedAt = now
  progressState.value = next
  lsSet(next)
  scheduleSync()
}

/**
 * Самооценка карточки «Повторения» («Знаю» / «Учить ещё»):
 * двигает карточку по уровням интервального повторения
 * (см. shared/srs.ts). Счётчики ответов не меняются — оценка
 * субъективная; серия дней и дневная цель при этом продлеваются.
 */
export function applySrsReview(wordId: string, ok: boolean): void {
  const now = Date.now()
  const before = progressState.value
  const next: Progress = JSON.parse(JSON.stringify(progressState.value))
  // Новая карточка (у слова её ещё не было) — тратит одну единицу
  // дневной квоты SRS_NEW_PER_DAY: порция новых карточек в день
  const isNewCard = !(next.srs ?? {})[wordId]
  next.srs = srsReviewWord(next.srs ?? {}, wordId, ok, now)
  if (isNewCard) next.srsNew = bumpSrsNew(next.srsNew, new Date(now))
  next.streakDates = touchStreak(next, new Date(now))
  next.daily = bumpDaily(next.daily, new Date(now))
  // Карточка «Повторения» — тоже занятие: XP (+5 верно / +1 нет) и +1
  // в тепловую карту, как ответ практики
  addXp(next, ok ? XP_CORRECT : XP_WRONG)
  bumpDayCounts(next, new Date(now))
  next.updatedAt = now
  progressState.value = next
  lsSet(next)
  fireMotivation(before, next)
  scheduleSync()
}

/**
 * «Нравится»: добавить фразу упражнения в личную коллекцию.
 * Возвращает ключ фразы (или null — не фразовое упражнение).
 * Не меняет счётчики ответов и серию дней.
 */
export function likeExercise(ex: Exercise): string | null {
  const next: Progress = JSON.parse(JSON.stringify(progressState.value))
  const key = likePhrase(next, ex, Date.now())
  if (!key) return null
  next.updatedAt = Date.now()
  progressState.value = next
  lsSet(next)
  scheduleSync()
  return key
}

/**
 * «Сказано вслух» в «Сборке фразы»: микрофон распознал ответ верно.
 * Счётчик произнесений +1; достижения оценит следующий applyAnswer
 * (onSpoken вызывается синхронно до onAnswered). Возвращает ключ
 * фразы (или null — не фразовое упражнение).
 */
export function speakExercise(ex: Exercise): string | null {
  const key = phraseStarKey(ex)
  if (!key) return null
  const next: Progress = JSON.parse(JSON.stringify(progressState.value))
  bumpSpokenPhrase(next, key)
  next.updatedAt = Date.now()
  progressState.value = next
  lsSet(next)
  scheduleSync()
  return key
}

/**
 * «Сказать» на странице «Мои фразы»: фраза произнесена вслух вне
 * сессии практики. Счётчик +1 и достижения оцениваются сразу
 * (ленивый импорт — как в applyAnswer).
 */
export async function bumpSpokenKey(key: string): Promise<void> {
  const { evaluateAchievements } = await import('#shared/achievements')
  const now = Date.now()
  const next: Progress = JSON.parse(JSON.stringify(progressState.value))
  bumpSpokenPhrase(next, key)
  next.updatedAt = now
  const achieved = evaluateAchievements(next, now)
  progressState.value = next
  lsSet(next)
  if (achieved.length) pendingToasts.value = [...pendingToasts.value, ...achieved]
  scheduleSync()
}

/**
 * Шкала говорения («Скажи вслух»): применить исход упражнения
 * (верно сам / за эталоном / самооценка / набор / сдался).
 * Возвращает { meter, delta, levelUp } — для полосы и анимации.
 * См. shared/speech-meter.ts — правила начисления.
 */
export function applySpeechOutcome(outcome: SpeechOutcome): SpeechMeterResult {
  const next: Progress = JSON.parse(JSON.stringify(progressState.value))
  const res = applySpeechMeterOutcome(next.speech, outcome)
  next.speech = res.meter
  next.updatedAt = Date.now()
  progressState.value = next
  lsSet(next)
  scheduleSync()
  return res
}

/**
 * «Не нравится»: скрыть фразу упражнения из практики.
 * Возвращает ключ фразы (или null). Счётчики не меняются.
 */
export function dislikeExercise(ex: Exercise): string | null {
  const next: Progress = JSON.parse(JSON.stringify(progressState.value))
  const key = hidePhrase(next, ex, Date.now())
  if (!key) return null
  next.updatedAt = Date.now()
  progressState.value = next
  lsSet(next)
  scheduleSync()
  return key
}

/**
 * «Исправить фразу»: сохранить пользовательскую правку неудачной
 * фразы генератора. С этого момента фраза показывается исправленной
 * (см. shared/practice.applyPhraseFixes); список правок — в Настройках.
 */
export function fixExercisePhrase(
  es: string,
  ru: string,
  fixedEs: string | undefined,
  fixedRu: string | undefined,
): void {
  const next: Progress = JSON.parse(JSON.stringify(progressState.value))
  addPhraseFix(next, es, ru, fixedEs, fixedRu, Date.now())
  next.updatedAt = Date.now()
  progressState.value = next
  lsSet(next)
  scheduleSync()
}

/** Убрать исправление фразы (Настройки → «Исправленные фразы») */
export function unfixPhrase(key: string): void {
  const next: Progress = JSON.parse(JSON.stringify(progressState.value))
  removePhraseFix(next, key)
  next.updatedAt = Date.now()
  progressState.value = next
  lsSet(next)
  scheduleSync()
}

/** Сохранить настройки в прогресс (и синхронизировать) */
export function setProgressSetting(
  key:
    | 'locale'
    | 'theme'
    | 'fontSize'
    | 'stagedBuild'
    | 'colorTiles'
    | 'autoNext'
    | 'conjMode'
    | 'conjAutoVoice'
    | 'buildAutoVoice'
    | 'cardAutoVoice'
    | 'choiceAutoVoice'
    | 'soundOn'
    | 'dailyGoal'
    | 'goalRingOn'
    | 'level'
    | 'reminderOn'
    | 'reminderTime'
    | 'listenRecallMs'
    | 'listenGapMs'
    | 'listenPattern'
    | 'listenRate'
    | 'listenShowText',
  value: string | boolean | number,
): void {
  // dailyGoal приходит из select строкой/числом — храним числом
  const stored = key === 'dailyGoal' ? Number(value) : value
  const next: Progress = {
    ...progressState.value,
    settings: { ...progressState.value.settings, [key]: stored as never },
    updatedAt: Date.now(),
  }
  progressState.value = next
  lsSet(next)
  scheduleSync()
}

/** Размер шрифта → базовый rem-размер (масштабирует весь rem-based UI) */
const FONT_SIZE_STYLE: Record<'s' | 'm' | 'l', string> = {
  s: '87.5%', // ~14px при базовых 16
  m: '', // обычный — сбрасываем инлайн-стиль
  l: '112.5%', // ~18px
}

/**
 * Применить размер шрифта из настроек прогресса.
 * Вызывается при старте (layout onMounted — прогресс уже прочитан
 * из localStorage синхронной частью ensureLoaded) и при смене в настройках.
 */
export function applyFontSize(): void {
  if (typeof document === 'undefined') return
  const size = progressState.value.settings.fontSize ?? 'm'
  document.documentElement.style.fontSize = FONT_SIZE_STYLE[size]
}

/** Полный сброс прогресса */
export function resetProgress(): void {
  progressState.value = emptyProgress()
  lsSet(progressState.value)
  scheduleSync()
}

// ============================================================
// Импорт/экспорт прогресса (файл JSON)
// ============================================================

/** Результат импорта файла прогресса */
export interface ImportResult {
  ok: boolean
  /** Понятное описание ошибки (уже на языке интерфейса не переводим — technical) */
  error?: 'parse' | 'format'
}

/** Дата для имени файла экспорта: 2026-11-28 */
function exportDate(): string {
  return new Date().toISOString().slice(0, 10)
}

/** JSON прогресса для файла экспорта (vamos-progress-YYYY-MM-DD.json) */
export function exportProgressJson(): string {
  return JSON.stringify(progressState.value, null, 2)
}

/** Имя файла экспорта с сегодняшней датой */
export function exportFileName(): string {
  return `vamos-progress-${exportDate()}.json`
}

/**
 * Импорт прогресса из строки JSON (содержимое файла экспорта).
 * Формат проверяется структурой: version 1, словарь слов, счётчики ответов.
 * Импорт ЗАМЕНЯЕТ текущий прогресс (это восстановление из файла),
 * после чего прогресс сохраняется и синхронизируется.
 */
export function importProgressJson(raw: string): ImportResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'parse' }
  }
  if (typeof parsed !== 'object' || parsed === null) return { ok: false, error: 'format' }
  const p = parsed as Record<string, unknown>
  const looksLikeProgress =
    p.version === 1 &&
    typeof p.words === 'object' &&
    p.words !== null &&
    typeof p.answers === 'object' &&
    p.answers !== null
  if (!looksLikeProgress) return { ok: false, error: 'format' }

  // Дозаполняем недостающие поля дефолтами (файл мог быть со старой версии)
  const restored: Progress = { ...emptyProgress(), ...(parsed as Progress) }
  restored.updatedAt = Date.now()
  progressState.value = restored
  lsSet(restored)
  applyFontSize() // размер шрифта мог прийти из файла
  scheduleSync()
  return { ok: true }
}

/** Съесть уведомления о достижениях (вызывается тостером) */
export function consumeToasts(): Achievement[] {
  const list = pendingToasts.value
  pendingToasts.value = []
  return list
}

/**
 * Сундук в конце сессии: случайная награда (переменное подкрепление) —
 * бонус XP / бустер ×2 / заморозка серии. Награда применяется к
 * прогрессу, сохраняется и синхронизируется. Возвращает её для показа.
 */
export function claimChest(rnd: () => number = Math.random): ChestReward {
  const reward = rollChest(rnd)
  const now = Date.now()
  const before = progressState.value
  const next: Progress = JSON.parse(JSON.stringify(progressState.value))
  applyChest(next, reward)
  next.updatedAt = now
  progressState.value = next
  lsSet(next)
  // бонус XP сундука тоже может закрыть уровень — тост в момент награды
  fireMotivation(before, next)
  scheduleSync()
  return reward
}

// ============================================================
// Вычисляемые значения для интерфейса
// ============================================================

export function useProgress() {
  return {
    progress: computed(() => progressState.value),
    progressReady,
    syncError,
    syncing,
    ensureLoaded,
    applyAnswer,
    recordExam,
    recordLessonTest,
    markLessonWordsKnown,
    claimChest,
    setProgressSetting,
    resetProgress,
    flushSync,
    consumeToasts,
    setWordStar,
    likeExercise,
    dislikeExercise,
    fixExercisePhrase,
    unfixPhrase,
    speakExercise,
    bumpSpokenKey,
    applySpeechOutcome,
    exportProgressJson,
    exportFileName,
    importProgressJson,
  }
}

// Расширение окна для оффлайн-хука (избегаем any в типах)
declare global {
  interface Window {
    __vamosOnlineHooked?: boolean
  }
}
