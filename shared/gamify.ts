// ============================================================
// shared/gamify.ts — XP, уровни, сундук и тепловая карта.
//
// ТОЛЬКО чистые функции над записью Progress — модуль входит в
// стартовый бандл каждой страницы и обязан оставаться крошечным
// (правило progress-core.ts). Тяжёлых импортов нет; все тексты
// интерфейса — в i18n.
//
// Механики (психология привычки, без перегруза интерфейса):
// — XP за каждое действие: верный ответ +5, неверный +1,
//   самооценка карточки «Повторения» — так же;
// — уровни как длинная прогрессия: уровень L требует суммарно
//   100·L·(L−1) XP (2-й — 200, 3-й — 600, 5-й — 2000, 10-й — 9000);
//   полоса показывает «ещё N XP до следующего уровня» — эффект
//   близости цели: люди ускоряются у финиша;
// — endowed progress: новый пользователь начинает с WELCOME_XP —
//   полоса заполнена на 20% («приветственный курс пройден»);
//   у старых пользователей XP начисляется задним числом по
//   счётчикам ответов (ensureGamify), полоса не обнуляется;
// — сундук в конце сессии: переменное подкрепление — случайный
//   бонус XP, бустер ×2 или заморозка серии;
// — тепловая карта занятий: день → сколько ответов (GitHub-стиль,
//   «не разрывай картину»), последние ~400 дней.
// ============================================================

import type { Progress } from './types'
import { todayIso } from './streak'

/** XP за верный ответ */
export const XP_CORRECT = 5

/** XP за неверный ответ: попытка всё равно шаг вперёд */
export const XP_WRONG = 1

/** Приветственный бонус: 20% первой полосы уровня (endowed progress) */
export const WELCOME_XP = 40

/** Базовый шаг уровней: суммарный XP уровня L = BASE·L·(L−1) */
export const LEVEL_BASE = 100

/** Высший уровень прогрессии (полоса всегда есть к чему расти) */
export const LEVEL_MAX = 50

/** Заморозок серии в запасе (максимум) */
export const FREEZE_MAX = 2

/** Ответов с бустером ×2 из одного сундука */
export const BOOST_ANSWERS = 10

/** Минимум ответов в сессии, за которую полагается сундук */
export const CHEST_MIN_ANSWERS = 6

/** Сколько дней хранится история (dayCounts, streakDates) */
export const HISTORY_DAYS = 400

// ============================================================
// Уровни
// ============================================================

/** Суммарный XP, нужный для достижения уровня level (2-й — 200…) */
export function xpForLevel(level: number): number {
  return LEVEL_BASE * level * (level - 1)
}

/** Уровень по накопленному XP: наибольший L с 100·L·(L−1) ≤ xp */
export function levelFromXp(xp: number): number {
  // 100·L·(L−1) ≤ xp  →  L ≤ (1 + √(1 + xp/25)) / 2
  const l = Math.floor((1 + Math.sqrt(1 + xp / 25)) / 2)
  return Math.max(1, Math.min(LEVEL_MAX, l))
}

/** Состояние полосы уровня для интерфейса */
export interface LevelState {
  /** Текущий уровень (1..LEVEL_MAX) */
  level: number
  /** Заполнение полосы текущего уровня: 0..1 */
  frac: number
  /** Сколько XP осталось до следующего уровня (эффект близости цели) */
  remaining: number
  /** Следующий уровень (level + 1) */
  next: number
  /** Достигнут высший уровень — полоса заполнена */
  maxed: boolean
}

export function levelState(xp: number): LevelState {
  const level = levelFromXp(xp)
  const floor = xpForLevel(level)
  const ceil = xpForLevel(level + 1)
  const remaining = Math.max(0, ceil - xp)
  return {
    level,
    frac: remaining === 0 ? 1 : Math.min(1, (xp - floor) / (ceil - floor)),
    remaining,
    next: level + 1,
    maxed: level >= LEVEL_MAX,
  }
}

/**
 * Ретро-миграция: у прогресса из старой версии xp не было — начисляем
 * задним числом по счётчикам ответов, чтобы полоса уровня отражала
 * уже проделанную работу. Инвариант: xp ≥ welcome + ответы; с ростом
 * ответов растёт и ретро-оценка — всегда засчитываем максимум.
 * Вызывается перед любой мутацией XP и при загрузке (идемпотентно).
 */
export function ensureGamify(p: Progress): void {
  const retro = WELCOME_XP + p.answers.correct * XP_CORRECT + p.answers.wrong * XP_WRONG
  p.xp = Math.max(p.xp ?? 0, retro)
}

/**
 * Начислить XP за ответ. Активный бустер удваивает начисление и
 * расходуется: каждый ответ с бустером −1 из счётчика BOOST_ANSWERS.
 */
export function addXp(p: Progress, base: number): void {
  ensureGamify(p)
  const boost = base > 0 && (p.game?.boost ?? 0) > 0 ? 2 : 1
  p.xp = (p.xp ?? 0) + base * boost
  if (boost === 2) {
    p.game = { ...(p.game ?? {}), boost: (p.game?.boost ?? 0) - 1 }
  }
}

// ============================================================
// Мотивирующие сообщения (тосты): новый уровень и цель дня.
// Чистые хелперы здесь — сами тосты показывает useProgress после
// applyAnswer / applySrsReview / claimChest.
// ============================================================

/**
 * Достигнут ли новый уровень: возвращает НОМЕР нового уровня, если
 * XP перевалил за порог следующего, иначе null. Момент пересечения
 * — самый мотивирующий: сообщение показывается сразу (тост).
 */
export function levelUpBetween(beforeXp: number, afterXp: number): number | null {
  const before = levelFromXp(beforeXp)
  const after = levelFromXp(afterXp)
  return after > before ? after : null
}

/**
 * Выполнена ли цель дня только что: раньше не выполнена — теперь
 * выполнена. Одна вспышка в момент пересечения, без повторов.
 */
export function goalJustReached(beforeCount: number, afterCount: number, goal: number): boolean {
  return beforeCount < goal && afterCount >= goal
}

// ============================================================
// Тепловая карта
// ============================================================

/**
 * Засчитать ответ в тепловую карту: день → +1. Хвост истории
 * обрезаем до HISTORY_DAYS — карта компактна (~400 чисел).
 */
export function bumpDayCounts(p: Progress, now: Date = new Date()): void {
  const today = todayIso(now)
  const counts = { ...(p.dayCounts ?? {}), [today]: (p.dayCounts?.[today] ?? 0) + 1 }
  const keys = Object.keys(counts).sort()
  if (keys.length > HISTORY_DAYS) {
    for (const k of keys.slice(0, keys.length - HISTORY_DAYS)) delete counts[k]
  }
  p.dayCounts = counts
}

/** Ячейка тепловой карты */
export interface HeatCell {
  /** День в формате ISO «2026-12-13» */
  iso: string
  /** Ответов в этот день */
  count: number
  /** Интенсивность 0..4 (0 — пусто, 4 — плотный день: цель ×2 и больше) */
  level: 0 | 1 | 2 | 3 | 4
  /** День будущего столбца текущей недели — рендерится пустым */
  future: boolean
}

/**
 * Уровень интенсивности. Шкала растянута на реальный диапазон дневных
 * усилий: раньше максимум наступал уже после одной тренировки (сессия
 * практики = 10 ответов), карта не отличала «заглянул на минуту» от
 * «плотный день» и гасила мотивацию чувством выполненного долга.
 * 1..9 — несколько упражнений, 10..19 — тренировка, 20..39 — дневная
 * цель (по умолчанию 20) выполнена, 40+ — двойная цель и больше.
 */
export function heatLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count >= 40) return 4
  if (count >= 20) return 3
  if (count >= 10) return 2
  if (count >= 1) return 1
  return 0
}

/** Ширина карты: колонок-недель (26 недель — полгода, как GitHub) */
export const HEATMAP_WEEKS = 26

/**
 * Ячейки тепловой карты — НЕДЕЛЬНЫМИ КОЛОНКАМИ по 7 дней
 * (понедельник..воскресенье), последний день — сегодня. Для дней,
 * где dayCounts ещё нет (старые записи), факт занятия берём из
 * streakDates с интенсивностью 1 — карта работает у всех.
 */
export function heatmapWeeks(
  p: Progress,
  now: Date = new Date(),
  weeks: number = HEATMAP_WEEKS,
): HeatCell[][] {
  const counts = p.dayCounts ?? {}
  const active = new Set(p.streakDates)
  const today = new Date(now)
  today.setHours(12, 0, 0, 0) // полдень: смена дат безопасна в любом поясе
  const start = new Date(today)
  start.setDate(start.getDate() - (weeks - 1) * 7)
  // Колонка начинается с понедельника
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  const columns: HeatCell[][] = []
  for (let w = 0; w < weeks; w++) {
    const col: HeatCell[] = []
    for (let d = 0; d < 7; d++) {
      const day = new Date(start)
      day.setDate(day.getDate() + w * 7 + d)
      const iso = todayIso(day)
      const future = day.getTime() > today.getTime()
      const count = future
        ? 0
        : (counts[iso] ?? (active.has(iso) ? 1 : 0))
      col.push({ iso, count, level: future ? 0 : heatLevel(count), future })
    }
    columns.push(col)
  }
  return columns
}

// ============================================================
// Сундук: переменное подкрепление
// ============================================================

export type ChestKind = 'xp' | 'boost' | 'freeze'

/** Награда сундука */
export interface ChestReward {
  kind: ChestKind
  /** Бонус XP (kind = 'xp') */
  xp?: number
  /** Ответов с бустером ×2 (kind = 'boost') */
  boost?: number
  /** Заморозок серии (kind = 'freeze') */
  freeze?: number
}

/**
 * Случайная награда сундука: 50% — бонус XP (5..20), 30% — бустер
 * ×2 на BOOST_ANSWERS ответов, 20% — заморозка серии. rnd подставляется
 * в тестах; по умолчанию Math.random.
 */
export function rollChest(rnd: () => number = Math.random): ChestReward {
  const r = rnd()
  if (r < 0.5) return { kind: 'xp', xp: [5, 10, 15, 20][Math.floor(rnd() * 4)] }
  if (r < 0.8) return { kind: 'boost', boost: BOOST_ANSWERS }
  return { kind: 'freeze', freeze: 1 }
}

/**
 * Применить награду сундука к прогрессу. Заморозок в запасе уже
 * FREEZE_MAX — награда не сгорает: сундук превращается в бонус XP
 * (не punishing, а всё равно приятно).
 */
export function applyChest(p: Progress, reward: ChestReward): void {
  ensureGamify(p)
  if (reward.kind === 'xp') {
    p.xp = (p.xp ?? 0) + (reward.xp ?? 0)
    return
  }
  if (reward.kind === 'boost') {
    p.game = { ...(p.game ?? {}), boost: (p.game?.boost ?? 0) + (reward.boost ?? 0) }
    return
  }
  const freeze = (p.game?.freeze ?? 0) + (reward.freeze ?? 0)
  if (freeze <= FREEZE_MAX) {
    p.game = { ...(p.game ?? {}), freeze }
  } else {
    p.xp = (p.xp ?? 0) + 10
  }
}

// ============================================================
// Заморозка серии
// ============================================================

/** Дата со сдвигом на N дней (локальный ISO) */
function shiftedIso(now: Date, shiftDays: number): string {
  const d = new Date(now)
  d.setDate(d.getDate() + shiftDays)
  return todayIso(d)
}

/**
 * Заморозка серии: если вчера не занимался, а позавчера серия была
 * активна — списываем 1 заморозку и засчитываем «вчера» как день
 * занятий. Серия не рвётся после пропущенного дня (стикер-мотивация:
 * потери сильнее приобретения — заморозка спасает накопленное).
 * Вызывается при загрузке прогресса; идемпотентно: после списания
 * вчерашний день активен, повторного списания не будет.
 * Два пропущенных дня подряд (серия кончилась позавчера) — честно
 * рвутся: заморозка спасает только один день.
 */
export function spendFreezeForGap(p: Progress, now: Date = new Date()): boolean {
  if ((p.game?.freeze ?? 0) <= 0) return false
  const dates = new Set(p.streakDates)
  const yesterday = shiftedIso(now, -1)
  const before = shiftedIso(now, -2)
  if (dates.has(todayIso(now)) || !dates.has(before) || dates.has(yesterday)) return false
  dates.add(yesterday)
  p.streakDates = [...dates].sort().slice(-HISTORY_DAYS)
  p.game = { ...(p.game ?? {}), freeze: (p.game?.freeze ?? 0) - 1 }
  return true
}

// ============================================================
// Синхронизация между устройствами
// ============================================================

/**
 * Слияние геймификации при синке (правило useProgress.mergeProgress —
 * монотонно, без двойного счёта): XP, бустер и заморозки — максимум
 * из двух устройств; тепловая карта — максимум по каждому дню.
 * Ретро-миграция считается до максимума: у старого прогресса с одного
 * устройства xp появится даже если оба store были без него.
 */
export function mergeGamify(merged: Progress, local: Progress, remote: Progress): void {
  ensureGamify(local)
  ensureGamify(remote)
  merged.xp = Math.max(local.xp ?? 0, remote.xp ?? 0)
  merged.game = {
    freeze: Math.max(local.game?.freeze ?? 0, remote.game?.freeze ?? 0),
    boost: Math.max(local.game?.boost ?? 0, remote.game?.boost ?? 0),
  }
  const counts: Record<string, number> = { ...(local.dayCounts ?? {}) }
  for (const [iso, c] of Object.entries(remote.dayCounts ?? {})) {
    counts[iso] = Math.max(counts[iso] ?? 0, c)
  }
  merged.dayCounts = counts
}
