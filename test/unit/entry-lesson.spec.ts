// ============================================================
// test/unit/entry-lesson.spec.ts — входной урок практики:
// с чего начинается обучение, когда встречавшегося материала нет.
// Изолированный файл: движок чувствителен к порядку инициализации
// модулей в одном spec-файле (см. make-exercise.spec.ts).
// Зеркало davai (фикс «практика для новичка»): у новичка все плитки
// практики запускались DISABLED — глухой тупик при первом входе.
// ============================================================

import { describe, it, expect } from 'vitest'
import { emptyProgress } from '../../shared/types'
import { ALL_WORDS } from '../../shared/data/words'
import { entryLesson, makeExercise } from '../../shared/practice'

describe('entryLesson — входной урок для новичка', () => {
  it('пустой прогресс → урок 1', () => {
    expect(entryLesson(emptyProgress())).toBe(1)
  })

  it('урок 1 выучен → следующий вход — урок 2', () => {
    // entryLesson смотрит knownSet (порог KNOWN_THRESHOLD): тронутые,
    // но не выученные слова оставляют вход на том же уроке — их и надо
    // дотренировать. Переход происходит после выучивания урока
    const p = emptyProgress()
    for (const w of ALL_WORDS.filter((w) => w.lesson <= 1)) {
      p.words[w.id] = { correct: 2, wrong: 0 }
    }
    expect(entryLesson(p)).toBe(2)
    // а «тронутый, но не выученный» урок 1 остаётся входным
    const t = emptyProgress()
    for (const w of ALL_WORDS.filter((w) => w.lesson <= 1)) {
      t.words[w.id] = { correct: 1, wrong: 0 }
    }
    expect(entryLesson(t)).toBe(1)
  })

  it('весь словарь выучен → 0 (вход не нужен)', () => {
    const p = emptyProgress()
    for (const w of ALL_WORDS) {
      p.words[w.id] = { correct: 2, wrong: 0, knownAt: 1 }
    }
    expect(entryLesson(p)).toBe(0)
  })

  it('фундамент фикса: сессия собирается по словам входного урока даже у новичка', () => {
    // Раньше пустой пул означал мгновенное «Итоги 0/0» и заблокированные
    // плитки. Меню практики теперь стартует с lesson = entryLesson,
    // а pickPool урока принимает и не встречавшиеся слова
    const entry = entryLesson(emptyProgress())
    const ex = makeExercise('choice', emptyProgress(), Math.random, { lesson: entry })
    expect(ex).not.toBeNull()
    expect(ex!.kind).toBe('choice')
    expect(ex!.options.length).toBe(4)
    for (const id of ex!.wordIds) {
      const w = ALL_WORDS.find((x) => x.id === id)!
      expect(w.lesson).toBe(entry)
    }
  })
})
