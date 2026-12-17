// ============================================================
// test/unit/practice-bag.spec.ts — «мешок без возврата» (usedWordIds)
// и подсказка малого пула (practiceHint). Изолированный файл: движок
// чувствителен к порядку инициализации модулей в одном spec-файле.
// ============================================================

import { describe, it, expect } from 'vitest'
import { emptyProgress } from '../../shared/types'
import { getWord } from '../../shared/data/words'
import { makeExercise, practiceHint, lessonPool, PRACTICE_HINT_THRESHOLD } from '../../shared/practice'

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
