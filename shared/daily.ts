// ============================================================
// shared/daily.ts — дневная цель (например, 20 ответов в день).
//
// Счётчик ответов за сегодня живёт в прогрессе (daily: {date, count})
// и сбрасывается на следующий день. Ответ = любой ответ в практике
// и оценка карточки «Повторения» — цель мотивирует заниматься
// каждый день любым способом.
// Синхронизация: у записи выигрывает более поздняя дата (продолжили
// на другом устройстве); при равных датах — максимум (ответы
// только растут, как и суммарные счётчики).
// ============================================================

import type { Progress } from './types'
import { todayIso } from './streak'

/** Цель по умолчанию: 20 ответов в день */
export const DEFAULT_DAILY_GOAL = 20

/** Допустимые значения цели (настройки) */
export const DAILY_GOAL_OPTIONS = [10, 20, 30, 50, 100]

/** Ответы за сегодня: 0, если запись вчерашняя или её нет */
export function dailyAnswers(daily: Progress['daily'], now: Date = new Date()): number {
  if (!daily || daily.date !== todayIso(now)) return 0
  return daily.count
}

/** Цель пользователя (или 20 по умолчанию) */
export function dailyGoal(settings: Progress['settings']): number {
  return settings.dailyGoal ?? DEFAULT_DAILY_GOAL
}

/**
 * Засчитать один ответ сегодня. Вызывается после каждого ответа
 * в практике и каждой оценки карточки. Возвращает запись для
 * прогресса (смена дня сбрасывает счётчик).
 */
export function bumpDaily(
  current: Progress['daily'],
  now: Date = new Date(),
): NonNullable<Progress['daily']> {
  const today = todayIso(now)
  if (!current || current.date !== today) return { date: today, count: 1 }
  return { date: today, count: current.count + 1 }
}

/** Прогресс цели для кольца: 0..1 (не больше 1 — кольцо не «переполняется») */
export function goalFraction(progress: Progress, now: Date = new Date()): number {
  const goal = dailyGoal(progress.settings)
  if (goal <= 0) return 1
  return Math.min(dailyAnswers(progress.daily, now) / goal, 1)
}
