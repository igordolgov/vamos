// ============================================================
// test/unit/practice-bag.spec.ts — «мешок без возврата» (usedWordIds)
// и подсказка малого пула (practiceHint). Изолированный файл: движок
// чувствителен к порядку инициализации модулей в одном spec-файле.
// ============================================================

import { describe, it, expect } from 'vitest'
import { emptyProgress } from '../../shared/types'
import { getWord } from '../../shared/data/words'
import { makeExercise, practiceHint, lessonPool, PRACTICE_HINT_THRESHOLD, SESSION_MIN_LENGTH, sessionLength } from '../../shared/practice'

/** Всегда 0 — детерминированный выбор первого элемента */
const zero = () => 0

describe('Мешок без возврата (opts.usedWordIds)', () => {
  it('выбирает только неиспользованные слова, пока они есть', () => {
    const p = emptyProgress()
    const pool = ['p-yo', 'p-tu', 'p-usted'].map(getWord)
    const ex = makeExercise('choice', p, zero, {
      pool,
      usedWordIds: new Set(['p-yo']),
    })
    expect(ex).not.toBeNull()
    // rand=0 → первый элемент мешка: «p-yo» использовано — не выбирается
    expect(ex!.wordIds).not.toContain('p-yo')
    expect(ex!.wordIds).toContain('p-tu')
  })

  it('когда мешок исчерпан — второй круг по всему пулу', () => {
    const p = emptyProgress()
    const pool = ['p-yo', 'p-tu', 'p-usted'].map(getWord)
    const ex = makeExercise('choice', p, zero, {
      pool,
      usedWordIds: new Set(['p-yo', 'p-tu', 'p-usted']),
    })
    expect(ex).not.toBeNull()
    // Все слова использованы — мешок пуст, откат на весь пул
    expect(ex!.wordIds).toContain('p-yo')
  })

  it('без usedWordIds поведение прежнее — выбор из всего пула', () => {
    const p = emptyProgress()
    const pool = ['p-yo', 'p-tu', 'p-usted'].map(getWord)
    const ex = makeExercise('choice', p, zero, { pool })
    expect(ex).not.toBeNull()
    expect(ex!.wordIds).toContain('p-yo')
  })
})

describe('Подсказка малого пула (practiceHint)', () => {
  it('малый пул — счётчик и входной урок, который его пополнит', () => {
    const p = emptyProgress()
    for (const id of ['p-yo', 'p-tu', 'p-usted']) {
      p.words[id] = { correct: 1, wrong: 0 }
    }
    expect(practiceHint(p)).toEqual({ count: 3, lesson: 1 })
  })

  it('пул от порога — подсказки нет', () => {
    const p = emptyProgress()
    const enough = lessonPool(1).slice(0, PRACTICE_HINT_THRESHOLD)
    for (const id of enough) p.words[id] = { correct: 2, wrong: 0 }
    expect(practiceHint(p)).toBeNull()
  })

  it('пустой пул — подсказки нет (новичку показывается баннер входного урока)', () => {
    expect(practiceHint(emptyProgress())).toBeNull()
  })
})

describe('Адаптивная длина сессии (sessionLength, P2)', () => {
  it('пул 3 слова — сессия 6 (минимум, а не 3 и не 10)', () => {
    const p = emptyProgress()
    for (const id of ['p-yo', 'p-tu', 'p-usted']) {
      p.words[id] = { correct: 1, wrong: 0 }
    }
    expect(sessionLength(p)).toBe(SESSION_MIN_LENGTH)
    expect(sessionLength(p)).toBe(6)
  })

  it('пул 7 слов — сессия равна пулу (все слова по разу)', () => {
    const p = emptyProgress()
    const seven = lessonPool(1).slice(0, 7)
    for (const w of seven) p.words[w.id] = { correct: 1, wrong: 0 }
    expect(sessionLength(p)).toBe(7)
  })

  it('пул от 10 — сессия 10 (прежняя длина)', () => {
    const p = emptyProgress()
    const enough = lessonPool(1).slice(0, PRACTICE_HINT_THRESHOLD)
    for (const w of enough) p.words[w.id] = { correct: 2, wrong: 0 }
    expect(sessionLength(p)).toBe(10)
  })

  it('слабые слова: сессия проходит ВЕСЬ список (max = длина списка)', () => {
    const p = emptyProgress()
    // 30 слабых слов: обычная сессия ограничена PRACTICE_HINT_THRESHOLD,
    // слабая — список целиком («мешок без возврата»), без среза
    // (запрос пользователя: тренировка — все слова из списка)
    const weak = lessonPool(1)
      .concat(lessonPool(2), lessonPool(3), lessonPool(4), lessonPool(5))
      .slice(0, 30)
    for (const w of weak) p.words[w.id] = { correct: 0, wrong: 1 }
    expect(sessionLength(p, { pool: weak }, weak.length)).toBe(weak.length)
    // Малый список не срезается и не сжимается: формула practice.vue
    // max = max(длина списка, SESSION_MIN_LENGTH) — сессия не короче 6
    const few = weak.slice(0, 4)
    expect(sessionLength(p, { pool: few }, Math.max(few.length, SESSION_MIN_LENGTH))).toBe(
      SESSION_MIN_LENGTH,
    )
  })

  it('режим урока: дубли недоученных не удлиняют сессию (уникальные слова)', () => {
    const p = emptyProgress()
    // урок 12 (cuanto/cual + ничего больше после переноса чисел — P5):
    // пул урока дублируется в pickPool, но уникальных слов — 2 → сессия 6
    expect(sessionLength(p, { lesson: 12 })).toBe(SESSION_MIN_LENGTH)
    expect(sessionLength(p, { lesson: 12 })).toBeLessThan(10)
  })

  it('заданный пул (слабые слова) учитывается с дедупликацией', () => {
    const p = emptyProgress()
    const weak = ['p-yo', 'p-tu', 'p-yo'].map(getWord) // дубль в пуле слабых
    expect(sessionLength(p, { pool: weak })).toBe(SESSION_MIN_LENGTH)
  })
})
