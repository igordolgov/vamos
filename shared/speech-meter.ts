// ============================================================
// shared/speech-meter.ts — «шкала говорения» («Скажи вслух»).
//
// Накопительный индикатор уверенной устной речи 0..100. Цель —
// стимулировать желание говорить вслух и НЕ отпугнуть:
// — сказал верно сам, не слушая эталон → +3 (самостоятельная речь);
// — сказал верно, послушав эталон (повтор за диктором) → +1;
// — «Засчитать верно» (машина не поняла, человек сказал) и верный
//   набор с клавиатуры → +1 (голос был / письмо без голоса);
// — серия верных «без эталона»: каждые 3 подряд → ещё +1 бонус;
// — завершённая неудача («Показать ответ» после попыток, неверный
//   набор) → −(число неверных слов), не глубже −5 за попытку;
// — промежуточные несовпадения распознавания НЕ штрафуются
//   (микрофон ошибается сам — наказывать за него нельзя);
// — сдался, ни разу не сказав → 0 (не наказываем);
// — пол шкалы — 0, потолок — 100.
//
// Чистые функции без браузера — юнит-тесты и переиспользование
// в davai. Состояние живёт в Progress.speech (см. ./types).
// ============================================================

/** Пределы шкалы */
export const SPEECH_METER_MAX = 100

/** Награда: сказал верно, НЕ слушая эталон (самостоятельная речь) */
export const SPEECH_REWARD_SOLO = 3
/** Награда: сказал верно, послушав эталон (повтор за диктором) */
export const SPEECH_REWARD_REPEAT = 1
/** Награда: «Засчитать верно» (самооценка) или верный набор — не машинное совпадение голосом */
export const SPEECH_REWARD_SELF = 1
/** Бонус серии: каждые SPEECH_STREAK_EVERY верных «без эталона» подряд */
export const SPEECH_STREAK_EVERY = 3
export const SPEECH_STREAK_BONUS = 1
/** Потолок штрафа за одну попытку — длинная фраза не «разит» шкалу в ноль */
export const SPEECH_PENALTY_CAP = 5

/** Состояние шкалы (поле Progress.speech) */
export interface SpeechMeter {
  /** Шкала 0..100, целое */
  meter: number
  /** Текущая серия верных ответов «без эталона» (для бонуса серии) */
  streak: number
}

/** Чем закончилось упражнение «Скажи вслух» — для шкалы */
export type SpeechOutcome =
  | { kind: 'spoken'; listened: boolean } // распознано верно
  | { kind: 'self' } // «Засчитать верно» (сказал вслух, машина не поняла)
  | { kind: 'typed'; correct: boolean; wrongWords: number } // запасной путь с клавиатуры
  | { kind: 'failed'; wrongWords: number } // сдался после речевых попыток
  | { kind: 'failed-silent' } // сдался, ни разу не сказав

/** Итог применения исхода: новое состояние и дельта для анимации */
export interface SpeechMeterResult {
  meter: SpeechMeter
  /** На сколько изменилась шкала (0 — без изменения) */
  delta: number
  /** Перешли ли на новый уровень (для pop-анимации названия) */
  levelUp: boolean
}

/** Границы уровней шкалы: [0,25,50,75,100) — пятый уровень = 100 */
export const SPEECH_LEVEL_BOUNDS = [0, 25, 50, 75, 100] as const

/** Индекс уровня 0..4 по значению шкалы (за пределами — зажим) */
export function speechLevelIndex(meter: number): number {
  const m = Math.max(0, Math.min(SPEECH_METER_MAX, meter))
  let idx = 0
  for (let i = 0; i < SPEECH_LEVEL_BOUNDS.length; i++) {
    if (m >= SPEECH_LEVEL_BOUNDS[i]!) idx = i
  }
  return idx
}

const clampMeter = (v: number): number => Math.max(0, Math.min(SPEECH_METER_MAX, Math.round(v)))

/** Штраф за попытку: число неверных слов с потолком SPEECH_PENALTY_CAP */
function penaltyOf(wrongWords: number): number {
  return Math.min(SPEECH_PENALTY_CAP, Math.max(0, Math.round(wrongWords)))
}

/**
 * Применить исход упражнения к шкале. Возвращает НОВОЕ состояние
 * (предыдущее не мутируется), дельту и признак повышения уровня.
 */
export function applySpeechOutcome(
  prev: SpeechMeter | undefined,
  outcome: SpeechOutcome,
): SpeechMeterResult {
  const before: SpeechMeter = prev
    ? { meter: clampMeter(prev.meter), streak: Math.max(0, Math.round(prev.streak)) }
    : { meter: 0, streak: 0 }
  const beforeLevel = speechLevelIndex(before.meter)
  let meter = before.meter
  let streak = before.streak
  switch (outcome.kind) {
    case 'spoken':
      if (outcome.listened) {
        // Повтор за диктором: серия «самостоятельной речи» прерывается
        meter += SPEECH_REWARD_REPEAT
        streak = 0
      } else {
        meter += SPEECH_REWARD_SOLO
        streak += 1
        if (streak % SPEECH_STREAK_EVERY === 0) meter += SPEECH_STREAK_BONUS
      }
      break
    case 'self':
      meter += SPEECH_REWARD_SELF
      break
    case 'typed':
      if (outcome.correct) meter += SPEECH_REWARD_SELF
      else meter -= penaltyOf(outcome.wrongWords)
      break
    case 'failed':
      meter -= penaltyOf(outcome.wrongWords)
      streak = 0
      break
    case 'failed-silent':
      // ни одной попытки сказать — не наказываем и серию не рвём
      break
  }
  const next: SpeechMeter = { meter: clampMeter(meter), streak }
  return {
    meter: next,
    delta: next.meter - before.meter,
    levelUp: speechLevelIndex(next.meter) > beforeLevel,
  }
}
