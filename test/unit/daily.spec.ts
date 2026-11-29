// ============================================================
// test/unit/daily.spec.ts — дневная цель: счётчик ответов за
// сегодня, сброс на следующий день, порог цели, слияние при
// синхронизации между устройствами.
// ============================================================

import { describe, it, expect } from 'vitest'
import {
  DEFAULT_DAILY_GOAL,
  DAILY_GOAL_OPTIONS,
  bumpDaily,
  dailyAnswers,
  dailyGoal,
  goalFraction,
} from '../../shared/daily'
import { mergeProgress } from '../../app/composables/useProgress'
import { emptyProgress, type Progress } from '../../shared/types'

const TODAY = new Date('2026-11-29T12:00:00')
const YESTERDAY = new Date('2026-11-28T12:00:00')

describe('Дневная цель: счётчик за сегодня', () => {
  it('первый ответ сегодня: {сегодня, 1}', () => {
    expect(bumpDaily(undefined, TODAY)).toEqual({ date: '2026-11-29', count: 1 })
  })

  it('каждый ответ растёт счётчик того же дня', () => {
    let d = bumpDaily(undefined, TODAY)
    d = bumpDaily(d, TODAY)
    d = bumpDaily(d, TODAY)
    expect(d).toEqual({ date: '2026-11-29', count: 3 })
  })

  it('на следующий день счётчик сбрасывается', () => {
    const d = bumpDaily({ date: '2026-11-28', count: 17 }, TODAY)
    expect(d).toEqual({ date: '2026-11-29', count: 1 })
  })

  it('dailyAnswers: сегодня — счётчик, вчера/нет записи — 0', () => {
    expect(dailyAnswers({ date: '2026-11-29', count: 7 }, TODAY)).toBe(7)
    expect(dailyAnswers({ date: '2026-11-28', count: 7 }, TODAY)).toBe(0)
    expect(dailyAnswers(undefined, TODAY)).toBe(0)
  })

  it('цель: 20 по умолчанию, из настроек — своё; кольцо не переполняется', () => {
    expect(DEFAULT_DAILY_GOAL).toBe(20)
    expect(DAILY_GOAL_OPTIONS).toEqual([10, 20, 30, 50, 100])
    expect(dailyGoal({})).toBe(20)
    expect(dailyGoal({ dailyGoal: 50 })).toBe(50)
    const p = { ...emptyProgress(), settings: { dailyGoal: 20 }, daily: { date: '2026-11-29', count: 25 } } as Progress
    expect(goalFraction(p, TODAY)).toBe(1)
    const half = { ...emptyProgress(), settings: {}, daily: { date: '2026-11-29', count: 10 } } as Progress
    expect(goalFraction(half, TODAY)).toBe(0.5)
  })
})

describe('Дневная цель: слияние при синхронизации', () => {
  const base = (): Progress => ({ ...emptyProgress(), updatedAt: 1 })

  it('локал без daily, remote с daily — берём remote', () => {
    const local = base()
    const remote = { ...base(), daily: { date: '2026-11-29', count: 5 } }
    expect(mergeProgress(local, remote).daily).toEqual({ date: '2026-11-29', count: 5 })
  })

  it('равные даты — максимум счётчика (без двойного счёта)', () => {
    const local = { ...base(), daily: { date: '2026-11-29', count: 12 } }
    const remote = { ...base(), daily: { date: '2026-11-29', count: 8 } }
    expect(mergeProgress(local, remote).daily).toEqual({ date: '2026-11-29', count: 12 })
  })

  it('разные даты — побеждает более поздняя (продолжили на другом устройстве)', () => {
    const local = { ...base(), daily: { date: '2026-11-28', count: 20 } }
    const remote = { ...base(), daily: { date: '2026-11-29', count: 3 } }
    expect(mergeProgress(local, remote).daily).toEqual({ date: '2026-11-29', count: 3 })
    // и наоборот: локал «сегодня» (29-е), remote «вчера» (28-е) — поздняя дата снова wins
    expect(mergeProgress(remote, local).daily).toEqual({ date: '2026-11-29', count: 3 })
  })
})
