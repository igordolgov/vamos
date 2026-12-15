// ============================================================
// test/unit/update-check.spec.ts — суточный троттлинг проверки
// обновлений (app/composables/useUpdateCheck.ts, чистая логика
// shouldCheckUpdate): первая проверка, интервал 24 ч, мусорные
// значения из localStorage, кастомный интервал.
// ============================================================

import { describe, it, expect } from 'vitest'
import {
  shouldCheckUpdate,
  UPDATE_CHECK_INTERVAL_MS,
} from '../../app/composables/useUpdateCheck'

const DAY = UPDATE_CHECK_INTERVAL_MS

describe('shouldCheckUpdate — ежедневная проверка обновлений', () => {
  it('первый запуск (не проверяли никогда) — проверяем сразу', () => {
    expect(shouldCheckUpdate(1_000_000, 0)).toBe(true)
    expect(shouldCheckUpdate(1_000_000, -5)).toBe(true)
    expect(shouldCheckUpdate(1_000_000, NaN)).toBe(true)
    expect(shouldCheckUpdate(1_000_000, Infinity)).toBe(true)
  })

  it('в пределах суток — не донимаем повторной проверкой', () => {
    const now = Date.now()
    expect(shouldCheckUpdate(now, now - DAY + 60_000)).toBe(false)
    expect(shouldCheckUpdate(now, now - 60_000)).toBe(false)
    expect(shouldCheckUpdate(now, now)).toBe(false)
  })

  it('прошли сутки — проверяем', () => {
    const now = Date.now()
    expect(shouldCheckUpdate(now, now - DAY)).toBe(true)
    expect(shouldCheckUpdate(now, now - DAY - 1)).toBe(true)
    expect(shouldCheckUpdate(now, now - 2 * DAY)).toBe(true)
  })

  it('мусорный интервал не вешает проверку (проверяем всегда)', () => {
    const now = Date.now()
    expect(shouldCheckUpdate(now, now, 0)).toBe(true)
    expect(shouldCheckUpdate(now, now, -1000)).toBe(true)
    expect(shouldCheckUpdate(now, now, NaN)).toBe(true)
  })

  it('кастомный интервал (час — как periodicSyncForUpdates)', () => {
    const now = Date.now()
    const HOUR = 60 * 60 * 1000
    expect(shouldCheckUpdate(now, now - HOUR + 1, HOUR)).toBe(false)
    expect(shouldCheckUpdate(now, now - HOUR, HOUR)).toBe(true)
  })

  it('суточный интервал — ровно 24 часа', () => {
    expect(DAY).toBe(24 * 60 * 60 * 1000)
  })
})
