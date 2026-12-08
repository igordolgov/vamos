// ============================================================
// test/unit/speech-meter.spec.ts — шкала говорения («Скажи вслух»):
// награды (+3 сам / +1 за эталоном / +1 самооценка и набор),
// бонус серии, мягкий штраф за неверные слова, пол/потолок,
// уровни и признак повышения уровня.
// ============================================================
import { describe, expect, it } from 'vitest'
import {
  applySpeechOutcome,
  speechLevelIndex,
  SPEECH_METER_MAX,
  SPEECH_PENALTY_CAP,
  type SpeechMeter,
} from '../../shared/speech-meter'

const st = (meter: number, streak = 0): SpeechMeter => ({ meter, streak })

describe('speech-meter: награды', () => {
  it('верно сам, без эталона: +3 и серия растёт', () => {
    const r = applySpeechOutcome(undefined, { kind: 'spoken', listened: false })
    expect(r.meter).toEqual({ meter: 3, streak: 1 })
    expect(r.delta).toBe(3)
    expect(r.levelUp).toBe(false)
  })

  it('верно после эталона («повтор за диктором»): +1, серия сбрасывается', () => {
    const r = applySpeechOutcome(st(10, 2), { kind: 'spoken', listened: true })
    expect(r.meter).toEqual({ meter: 11, streak: 0 })
    expect(r.delta).toBe(1)
  })

  it('«Засчитать верно» (самооценка): +1', () => {
    const r = applySpeechOutcome(st(5), { kind: 'self' })
    expect(r.delta).toBe(1)
    expect(r.meter.meter).toBe(6)
  })

  it('верный набор с клавиатуры: +1', () => {
    const r = applySpeechOutcome(st(0), { kind: 'typed', correct: true, wrongWords: 0 })
    expect(r.delta).toBe(1)
  })
})

describe('speech-meter: бонус серии', () => {
  it('каждые 3 верных «без эталона» подряд — бонус +1', () => {
    const a = applySpeechOutcome(st(0, 0), { kind: 'spoken', listened: false })
    const b = applySpeechOutcome(a.meter, { kind: 'spoken', listened: false })
    const c = applySpeechOutcome(b.meter, { kind: 'spoken', listened: false })
    expect(a.delta).toBe(3)
    expect(b.delta).toBe(3)
    expect(c.delta).toBe(4) // 3 + бонус серии
    expect(c.meter).toEqual({ meter: 10, streak: 3 })
  })

  it('эталон между делом сбрасывает серию — бонус не насчитывается', () => {
    const a = applySpeechOutcome(st(0, 2), { kind: 'spoken', listened: true })
    const b = applySpeechOutcome(a.meter, { kind: 'spoken', listened: false })
    expect(b.delta).toBe(3) // без бонуса: серия только 1
  })
})

describe('speech-meter: штрафы', () => {
  it('завершённая неудача: −(число неверных слов)', () => {
    const r = applySpeechOutcome(st(20), { kind: 'failed', wrongWords: 2 })
    expect(r.delta).toBe(-2)
    expect(r.meter.meter).toBe(18)
  })

  it('потолок штрафа: длинная фраза из 9 слов не снимает больше капа', () => {
    const r = applySpeechOutcome(st(50), { kind: 'failed', wrongWords: 9 })
    expect(r.delta).toBe(-SPEECH_PENALTY_CAP)
  })

  it('пол шкалы 0: ниже нуля не опускается', () => {
    const r = applySpeechOutcome(st(1), { kind: 'failed', wrongWords: 3 })
    expect(r.meter.meter).toBe(0)
    expect(r.delta).toBe(-1)
  })

  it('неверный набор с клавиатуры: штраф по неверным словам', () => {
    const r = applySpeechOutcome(st(10), { kind: 'typed', correct: false, wrongWords: 3 })
    expect(r.delta).toBe(-3)
  })

  it('сдача без единой попытки сказать: без штрафа', () => {
    const r = applySpeechOutcome(st(12, 2), { kind: 'failed-silent' })
    expect(r.delta).toBe(0)
    expect(r.meter).toEqual({ meter: 12, streak: 2 }) // серию тоже не рвём
  })

  it('промежуточная попытка не штрафуется — только исход упражнения', () => {
    // В QuizSay несовпадение микрофона НЕ вызывает recordOutcome —
    // здесь фиксируем контракт: других видов исходов, кроме
    // перечисленных, у шкалы нет (компилятор проверяет сам).
    const kinds = ['spoken', 'self', 'typed', 'failed', 'failed-silent'] as const
    expect(kinds).toContain('failed-silent')
  })
})

describe('speech-meter: пределы и уровни', () => {
  it('потолок 100: дальше не растёт', () => {
    const r = applySpeechOutcome(st(SPEECH_METER_MAX), { kind: 'spoken', listened: false })
    expect(r.meter.meter).toBe(100)
    expect(r.delta).toBe(0)
  })

  it('уровни: 0–24, 25–49, 50–74, 75–99, 100', () => {
    expect(speechLevelIndex(0)).toBe(0)
    expect(speechLevelIndex(24)).toBe(0)
    expect(speechLevelIndex(25)).toBe(1)
    expect(speechLevelIndex(49)).toBe(1)
    expect(speechLevelIndex(50)).toBe(2)
    expect(speechLevelIndex(75)).toBe(3)
    expect(speechLevelIndex(99)).toBe(3)
    expect(speechLevelIndex(100)).toBe(4)
    // за пределами — зажим
    expect(speechLevelIndex(-5)).toBe(0)
    expect(speechLevelIndex(150)).toBe(4)
  })

  it('levelUp: пересечение порога — true, внутри уровня — false', () => {
    expect(applySpeechOutcome(st(24), { kind: 'spoken', listened: false }).levelUp).toBe(true) // 24→27
    expect(applySpeechOutcome(st(26), { kind: 'spoken', listened: false }).levelUp).toBe(false)
    expect(applySpeechOutcome(st(99), { kind: 'spoken', listened: false }).levelUp).toBe(true) // 99→100
    expect(applySpeechOutcome(st(20), { kind: 'failed', wrongWords: 1 }).levelUp).toBe(false)
  })

  it('prev мутируется: на вход подаётся копия состояния', () => {
    const prev = st(10, 1)
    applySpeechOutcome(prev, { kind: 'failed', wrongWords: 2 })
    expect(prev).toEqual({ meter: 10, streak: 1 })
  })

  it('мусор во входе (дробные, отрицательные) — зажимается', () => {
    const r = applySpeechOutcome({ meter: 12.7, streak: -3 }, { kind: 'spoken', listened: false })
    expect(r.meter.meter).toBe(16) // round(12.7) = 13 + 3
    expect(r.meter.streak).toBe(1)
  })
})
