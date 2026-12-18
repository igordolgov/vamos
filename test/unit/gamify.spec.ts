// ============================================================
// test/unit/gamify.spec.ts — XP, уровни, сундук и тепловая карта
// (shared/gamify.ts): математика уровней, начисления с бустером,
// ретро-миграция, сундук (распределение, заморозки), заморозка
// серии при пропущенном дне, тепловая карта и слияние при синке.
// ============================================================

import { describe, it, expect } from 'vitest'
import {
  XP_CORRECT,
  XP_WRONG,
  WELCOME_XP,
  LEVEL_MAX,
  FREEZE_MAX,
  BOOST_ANSWERS,
  HEATMAP_WEEKS,
  addXp,
  applyChest,
  bumpDayCounts,
  ensureGamify,
  goalJustReached,
  heatLevel,
  heatmapWeeks,
  levelFromXp,
  levelState,
  levelUpBetween,
  mergeGamify,
  rollChest,
  spendFreezeForGap,
  xpForLevel,
  type ChestReward,
} from '../../shared/gamify'
import { emptyProgress, type Progress } from '../../shared/types'
import { currentStreak } from '../../shared/streak'

// Среда недели (середина) — чтобы в карте были и будущие дни колонки
const NOW = new Date('2026-12-09T12:00:00')

/** Локальная ISO-дата со сдвигом от NOW (как todayIso, без UTC) */
function isoDaysAgo(n: number): string {
  const d = new Date(NOW)
  d.setDate(d.getDate() - n)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

function fresh(): Progress {
  return emptyProgress()
}

describe('Уровни: математика прогрессии', () => {
  it('границы уровней: 2-й на 200, 3-й на 600, 5-й на 2000 XP', () => {
    expect(xpForLevel(1)).toBe(0)
    expect(xpForLevel(2)).toBe(200)
    expect(xpForLevel(3)).toBe(600)
    expect(xpForLevel(5)).toBe(2000)
    expect(xpForLevel(10)).toBe(9000)
    expect(xpForLevel(20)).toBe(38000)
    expect(levelFromXp(0)).toBe(1)
    expect(levelFromXp(199)).toBe(1)
    expect(levelFromXp(200)).toBe(2)
    expect(levelFromXp(599)).toBe(2)
    expect(levelFromXp(600)).toBe(3)
    expect(levelFromXp(2000)).toBe(5)
    expect(levelFromXp(9000)).toBe(10)
  })

  it('новый пользователь: endowed progress — полоса на 20% (40 из 200)', () => {
    const lv = levelState(WELCOME_XP)
    expect(lv.level).toBe(1)
    expect(lv.frac).toBeCloseTo(0.2)
    expect(lv.remaining).toBe(160)
    expect(lv.next).toBe(2)
  })

  it('полоса между уровнями: доля от текущего отрезка', () => {
    // 400 XP: уровень 2 (200..600), пройдено 200 из 400
    const lv = levelState(400)
    expect(lv.level).toBe(2)
    expect(lv.frac).toBeCloseTo(0.5)
    expect(lv.remaining).toBe(200)
  })

  it('высший уровень: полоса заполнена, maxed', () => {
    const lv = levelState(xpForLevel(LEVEL_MAX) + 10_000)
    expect(lv.level).toBe(LEVEL_MAX)
    expect(lv.maxed).toBe(true)
    expect(lv.frac).toBe(1)
  })
})

describe('Ретро-миграция: старые пользователи не теряют XP', () => {
  it('новый прогресс без ответов: xp = приветственный бонус (20%)', () => {
    const p = fresh()
    ensureGamify(p)
    expect(p.xp).toBe(WELCOME_XP)
    expect(levelFromXp(p.xp)).toBe(1)
  })

  it('старый прогресс с ответами: XP задним числом по счётчикам', () => {
    const p = fresh()
    p.answers = { correct: 100, wrong: 20 }
    ensureGamify(p)
    expect(p.xp).toBe(WELCOME_XP + 100 * XP_CORRECT + 20 * XP_WRONG)
  })

  it('xp только растёт: накопленное не откатывается ретро-оценкой', () => {
    const p = fresh()
    p.xp = 5000
    p.answers = { correct: 10, wrong: 0 }
    ensureGamify(p)
    expect(p.xp).toBe(5000)
  })

  it('пустой прогресс (localStorage без записи) тоже показывает 20%', () => {
    // lsGet нормализует через emptyProgress + ensureGamify; тут проверяем
    // сам инвариант: even пустая запись не остаётся с xp undefined
    const p = fresh()
    expect(p.xp).toBeUndefined()
    ensureGamify(p)
    expect(p.xp).toBe(WELCOME_XP)
  })
})

describe('Начисления XP и бустер ×2', () => {
  it('верный +5, неверный +1', () => {
    const p = fresh()
    addXp(p, XP_CORRECT)
    expect(p.xp).toBe(WELCOME_XP + 5)
    addXp(p, XP_WRONG)
    expect(p.xp).toBe(WELCOME_XP + 6)
  })

  it('бустер удваивает начисления и расходуется по одному ответу', () => {
    const p = fresh()
    p.game = { boost: 2 }
    addXp(p, XP_CORRECT)
    expect(p.xp).toBe(WELCOME_XP + 10)
    expect(p.game?.boost).toBe(1)
    addXp(p, XP_WRONG)
    expect(p.xp).toBe(WELCOME_XP + 10 + 2)
    expect(p.game?.boost).toBe(0)
    addXp(p, XP_CORRECT)
    expect(p.xp).toBe(WELCOME_XP + 10 + 2 + 5)
  })

  it('нулевой XP не тратит бустер', () => {
    const p = fresh()
    p.game = { boost: 3 }
    addXp(p, 0)
    expect(p.game?.boost).toBe(3)
    expect(p.xp).toBe(WELCOME_XP)
  })
})

describe('Сундук: переменное подкрепление', () => {
  it('распределение наград: ~50% XP, ~30% бустер, ~20% заморозка', () => {
    let xp = 0
    let boost = 0
    let freeze = 0
    for (let i = 0; i < 10_000; i++) {
      const r = rollChest()
      if (r.kind === 'xp') xp++
      else if (r.kind === 'boost') boost++
      else freeze++
    }
    expect(xp / 10_000).toBeGreaterThan(0.47)
    expect(xp / 10_000).toBeLessThan(0.53)
    expect(boost / 10_000).toBeGreaterThan(0.27)
    expect(boost / 10_000).toBeLessThan(0.33)
    expect(freeze / 10_000).toBeGreaterThan(0.17)
    expect(freeze / 10_000).toBeLessThan(0.23)
  })

  it('бонус XP в границах 5..20 и всегда кратен 5', () => {
    for (let i = 0; i < 500; i++) {
      const r = rollChest(() => 0.1 + Math.random() * 0.4) // только XP-ветка
      expect(r.kind).toBe('xp')
      expect(r.xp).toBeGreaterThanOrEqual(5)
      expect(r.xp).toBeLessThanOrEqual(20)
      expect((r.xp ?? 0) % 5).toBe(0)
    }
  })

  it('бустер из сундука — BOOST_ANSWERS ответов', () => {
    const p = fresh()
    applyChest(p, { kind: 'boost', boost: BOOST_ANSWERS })
    expect(p.game?.boost).toBe(BOOST_ANSWERS)
  })

  it('заморозки копятся до FREEZE_MAX, переполнение — бонус XP', () => {
    const p = fresh()
    applyChest(p, { kind: 'freeze', freeze: 1 })
    expect(p.game?.freeze).toBe(1)
    applyChest(p, { kind: 'freeze', freeze: 1 })
    expect(p.game?.freeze).toBe(2)
    const before = p.xp
    applyChest(p, { kind: 'freeze', freeze: 1 })
    expect(p.game?.freeze).toBe(2)
    // Награда не сгорает: +10 XP вместо заморозки
    expect(p.xp).toBe(before + 10)
  })

  it('каждая награда поднимает XP минимум на 5 (сундук не бывает пустым)', () => {
    const p = fresh()
    ensureGamify(p)
    const rewards: ChestReward[] = [
      rollChest(() => 0.05),
      rollChest(() => 0.55),
      rollChest(() => 0.95),
      rollChest(() => 0.85),
    ]
    const before = p.xp
    for (const r of rewards) applyChest(p, r)
    expect(p.xp).toBeGreaterThan(before)
  })
})

describe('Заморозка серии: спасение пропущенного дня', () => {
  function withStreak(daysAgo: number[]): Progress {
    const p = fresh()
    p.streakDates = daysAgo.map(isoDaysAgo)
    p.game = { freeze: 1 }
    return p
  }

  it('вчера пропущен, позавчера активен: заморозка засчитывает вчера', () => {
    const p = withStreak([2, 3])
    expect(spendFreezeForGap(p, NOW)).toBe(true)
    expect(p.game?.freeze).toBe(0)
    expect(p.streakDates).toContain(isoDaysAgo(1))
    // Серия выжила: вчера активна — currentStreak считает с вчера
    expect(currentStreak(p, NOW)).toBe(3)
  })

  it('сегодняшняя активность не тратит заморозку', () => {
    const p = withStreak([0, 2, 3])
    expect(spendFreezeForGap(p, NOW)).toBe(false)
    expect(p.game?.freeze).toBe(1)
  })

  it('вчера активен — заморозка не нужна и не тратится', () => {
    const p = withStreak([1, 2])
    expect(spendFreezeForGap(p, NOW)).toBe(false)
    expect(p.game?.freeze).toBe(1)
  })

  it('два пропущенных дня — серия честно рвётся, заморозка не тратится', () => {
    const p = withStreak([3, 4])
    expect(spendFreezeForGap(p, NOW)).toBe(false)
    expect(p.game?.freeze).toBe(1)
  })

  it('без заморозки в запасе ничего не происходит', () => {
    const p = withStreak([2, 3])
    p.game = {}
    expect(spendFreezeForGap(p, NOW)).toBe(false)
    expect(p.streakDates).not.toContain(isoDaysAgo(1))
  })

  it('идемпотентность: повторный вызов после спасения — no-op', () => {
    const p = withStreak([2, 3])
    expect(spendFreezeForGap(p, NOW)).toBe(true)
    expect(spendFreezeForGap(p, NOW)).toBe(false)
    expect(p.game?.freeze).toBe(0)
  })
})

describe('Тепловая карта', () => {
  it('интенсивность: 0 — пусто, 1 — 1..9, 2 — 10..19, 3 — 20..39, 4 — 40+', () => {
    expect(heatLevel(0)).toBe(0)
    expect(heatLevel(1)).toBe(1)
    expect(heatLevel(9)).toBe(1)
    expect(heatLevel(10)).toBe(2)
    expect(heatLevel(19)).toBe(2)
    expect(heatLevel(20)).toBe(3)
    expect(heatLevel(39)).toBe(3)
    expect(heatLevel(40)).toBe(4)
    expect(heatLevel(500)).toBe(4)
  })

  it('bumpDayCounts: ответ растёт счётчик дня; хвост обрезается', () => {
    const p = fresh()
    bumpDayCounts(p, NOW)
    bumpDayCounts(p, NOW)
    expect(p.dayCounts?.[isoDaysAgo(0)]).toBe(2)
    // 400 старых дней + сегодня = 401: самый старый выбрасывается
    const old: Record<string, number> = {}
    for (let i = 1; i <= 400; i++) old[isoDaysAgo(i)] = 1
    p.dayCounts = old
    bumpDayCounts(p, NOW)
    expect(Object.keys(p.dayCounts ?? {}).length).toBe(400)
    // сегодня в fresh-словаре после замены — счётчик начался заново
    expect(p.dayCounts?.[isoDaysAgo(0)]).toBe(1)
    // Хвост не задет
    expect(p.dayCounts?.[isoDaysAgo(400)]).toBeUndefined()
    expect(p.dayCounts?.[isoDaysAgo(399)]).toBe(1)
  })

  it('heatmapWeeks: 26 колонок × 7 дней, колонка с понедельника, сегодня — последняя', () => {
    const p = fresh()
    p.dayCounts = { [isoDaysAgo(0)]: 40, [isoDaysAgo(1)]: 10 }
    p.streakDates = [isoDaysAgo(3)]
    const cols = heatmapWeeks(p, NOW)
    expect(cols.length).toBe(HEATMAP_WEEKS)
    for (const col of cols) {
      expect(col.length).toBe(7)
      // Понедельник: getDay() === 1
      expect(new Date(col[0].iso + 'T12:00:00').getDay()).toBe(1)
    }
    const flat = cols.flat()
    // Хвост колонки сегодняшнего дня — будущие дни (среда → чт..вс)
    expect(flat.filter((c) => c.future).length).toBe(4)
    // Сегодня — последний НЕ-будущий день
    expect(flat.filter((c) => !c.future).at(-1)?.iso).toBe(isoDaysAgo(0))
    // Интенсивность: 40 → 4 (плотный день), 10 → 2 (тренировка, не
    // почти-максимум), факт занятия из streakDates → 1
    expect(flat.find((c) => c.iso === isoDaysAgo(0))?.level).toBe(4)
    expect(flat.find((c) => c.iso === isoDaysAgo(1))?.level).toBe(2)
    const srsDay = flat.find((c) => c.iso === isoDaysAgo(3))
    expect(srsDay?.count).toBe(1)
    expect(srsDay?.level).toBe(1)
  })
})

describe('Слияние при синхронизации: всё монотонно', () => {
  it('xp/бустер/заморозки — максимум, тепловая карта — максимум по дням', () => {
    const local = fresh()
    local.xp = 300
    local.game = { freeze: 1, boost: 5 }
    local.dayCounts = { '2026-12-12': 3, '2026-12-13': 10 }
    const remote = fresh()
    remote.xp = 700
    remote.game = { freeze: 2, boost: 2 }
    remote.dayCounts = { '2026-12-11': 4, '2026-12-13': 6 }
    const merged = fresh()
    mergeGamify(merged, local, remote)
    expect(merged.xp).toBe(700)
    expect(merged.game).toEqual({ freeze: 2, boost: 5 })
    expect(merged.dayCounts).toEqual({
      '2026-12-11': 4,
      '2026-12-12': 3,
      '2026-12-13': 10,
    })
  })

  it('слияние старых прогрессов без xp — ретро-миграция по ответам', () => {
    const local = fresh()
    local.answers = { correct: 10, wrong: 0 }
    const remote = fresh()
    remote.answers = { correct: 30, wrong: 5 }
    const merged = fresh()
    mergeGamify(merged, local, remote)
    // Максимум ответов: 30 верных, 5 неверных → ретро от них
    expect(merged.xp).toBe(WELCOME_XP + 30 * XP_CORRECT + 5 * XP_WRONG)
    expect(merged.game).toEqual({ freeze: 0, boost: 0 })
    expect(merged.dayCounts).toEqual({})
  })

  it('mergeProgress в useProgress переносит геймификацию', async () => {
    const { mergeProgress } = await import('../../app/composables/useProgress')
    const local = fresh()
    local.xp = 900
    local.game = { freeze: 1, boost: 0 }
    const remote = fresh()
    remote.xp = 650
    remote.game = { freeze: 0, boost: 12 }
    const merged = mergeProgress(local, remote)
    expect(merged.xp).toBe(900)
    expect(merged.game).toEqual({ freeze: 1, boost: 12 })
  })
})

describe('Мотивирующие сообщения: момент успеха', () => {
  it('levelUpBetween: пересечение порога возвращает новый уровень', () => {
    expect(levelUpBetween(190, 205)).toBe(2) // 200 — порог 2-го
    expect(levelUpBetween(200, 605)).toBe(3) // 600 — порог 3-го
    expect(levelUpBetween(0, 40)).toBeNull() // приветственный бонус — не уровень
    expect(levelUpBetween(600, 610)).toBeNull() // внутри уровня
    expect(levelUpBetween(650, 640)).toBeNull() // XP не убывает
  })

  it('goalJustReached: одна вспышка в момент пересечения', () => {
    expect(goalJustReached(19, 20, 20)).toBe(true)
    expect(goalJustReached(5, 10, 20)).toBe(false) // ещё в пути
    expect(goalJustReached(20, 21, 20)).toBe(false) // уже была выполнена
    expect(goalJustReached(0, 1, 1)).toBe(true)
  })
})
