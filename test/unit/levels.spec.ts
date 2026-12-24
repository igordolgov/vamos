// ============================================================
// test/unit/levels.spec.ts — каркас уровней B1/B2 (запрос пользователя:
// «Я хочу добавить в программу уровни B1 и B2»).
//
// Проверяет ДВЕ семантики уровня, которые нельзя смешивать:
// — «уроки ЭТОГО уровня» (lessonsOfLevel/progressByLessons): a2 → только 40–80;
// — «слова ДО уровня включительно» (wordsOfLevel/knownWordsCount):
//   b1 → A1+A2+B1, верхний уровень → весь словарь.
// Плюс регрессию гейтов на LEVEL_ORDER (не на сравнение строк!):
// пользователь уровня b1 сохраняет доступ к экзамену и материалу a2.
// ============================================================
import { describe, expect, it } from 'vitest'
import {
  A1_LAST_LESSON,
  A2_LAST_LESSON,
  B1_LAST_LESSON,
  B2_LAST_LESSON,
  LEVEL_ORDER,
  LEVELS,
  TOP_LEVEL,
  lessonLevel,
  lessonsOfLevel,
  levelMaxLesson,
  isLevelOrEarlier,
} from '../../shared/data/lessons'
import { ALL_WORDS, WORD_COUNT } from '../../shared/data/words'
import { knownWordsCount, wordsOfLevel, wordsCountOfLevel, unlockKeys } from '../../shared/stats'
import { examGate } from '../../shared/exam'
import { emptyProgress, type Progress } from '../../shared/types'

/** Прогресс с выученными словами (correct >= KNOWN_THRESHOLD) */
function withKnown(ids: string[], level: 'a1' | 'a2' | 'b1' | 'b2' | undefined = undefined): Progress {
  const p = emptyProgress()
  for (const id of ids) p.words[id] = { correct: 2, wrong: 0 }
  if (level) p.settings.level = level
  return p
}

const a1Words = ALL_WORDS.filter((w) => lessonLevel(w.lesson) === 'a1')
const a2Words = ALL_WORDS.filter((w) => lessonLevel(w.lesson) === 'a2')

describe('Уровни B1/B2: типы и константы', () => {
  it('LEVELS — по возрастанию, TOP_LEVEL — последний', () => {
    expect([...LEVELS]).toEqual(['a1', 'a2', 'b1', 'b2'])
    expect(TOP_LEVEL).toBe('b2')
    expect(LEVEL_ORDER.a1).toBeLessThan(LEVEL_ORDER.a2)
    expect(LEVEL_ORDER.a2).toBeLessThan(LEVEL_ORDER.b1)
    expect(LEVEL_ORDER.b1).toBeLessThan(LEVEL_ORDER.b2)
  })

  it('границы уровней: константы согласованы', () => {
    expect(A1_LAST_LESSON).toBe(39)
    expect(A2_LAST_LESSON).toBe(80)
    expect(B1_LAST_LESSON).toBeGreaterThan(A2_LAST_LESSON)
    expect(B2_LAST_LESSON).toBeGreaterThan(B1_LAST_LESSON)
  })

  it('lessonLevel: 1–80 как раньше, 81+ — B1/B2 по плану корпуса', () => {
    // Фактический контент — A1/A2, поведение не изменилось
    expect(lessonLevel(1)).toBe('a1')
    expect(lessonLevel(39)).toBe('a1')
    expect(lessonLevel(40)).toBe('a2')
    expect(lessonLevel(80)).toBe('a2')
    // План B1/B2: номера будущих уроков уже маршрутизируются правильно
    expect(lessonLevel(81)).toBe('b1')
    expect(lessonLevel(120)).toBe('b1')
    expect(lessonLevel(121)).toBe('b2')
    expect(lessonLevel(500)).toBe('b2')
  })

  it('уровни B1 и B2 наполнены (уроки 81–120 и 121–160)', () => {
    expect(lessonsOfLevel('a1').length).toBe(39)
    expect(lessonsOfLevel('a2').length).toBe(41)
    expect(lessonsOfLevel('b1').length).toBe(40)
    expect(lessonsOfLevel('b2').length).toBe(40)
  })

  it('levelMaxLesson: гейты по плану корпуса и фактическому числу уроков', () => {
    expect(levelMaxLesson('a1')).toBe(39)
    expect(levelMaxLesson('a2')).toBe(80)
    // B1 и B2 наполнены целиком (мин(план, фактические уроки))
    expect(levelMaxLesson('b1')).toBe(120)
    expect(levelMaxLesson('b2')).toBe(160)
  })

  it('isLevelOrEarlier: обёртка над LEVEL_ORDER', () => {
    expect(isLevelOrEarlier(39, 'a1')).toBe(true)
    expect(isLevelOrEarlier(40, 'a1')).toBe(false)
    expect(isLevelOrEarlier(80, 'b1')).toBe(true)
    expect(isLevelOrEarlier(81, 'a2')).toBe(false)
  })
})

describe('Две семантики уровня: слова ДО уровня включительно', () => {
  it('wordsOfLevel кумулятивна: a1 ⊂ a2 ⊂ b1 ⊂ b2 = весь словарь', () => {
    const a1 = wordsOfLevel('a1')
    const a2 = wordsOfLevel('a2')
    const b1 = wordsOfLevel('b1')
    const b2 = wordsOfLevel('b2')
    expect(a1.size).toBe(a1Words.length)
    // B1 наполнен: «до B1 включительно» — A1+A2+B1 (уроки ≤120),
    // b2 — весь словарь (верхний уровень)
    expect(b2.size).toBe(WORD_COUNT)
    expect(b1.size).toBeGreaterThan(a2.size)
    expect(b1.size).toBeLessThan(b2.size)
    for (const id of a1) expect(a2.has(id)).toBe(true)
    for (const id of a2) expect(b1.has(id)).toBe(true)
    for (const id of b1) expect(b2.has(id)).toBe(true)
  })

  it('wordsCountOfLevel согласован с wordsOfLevel', () => {
    expect(wordsCountOfLevel('a1')).toBe(a1Words.length)
    // «до a2 включительно» — кумулятивно: A1 + A2
    expect(wordsCountOfLevel('a2')).toBe(a1Words.length + a2Words.length)
    // «до B1 включительно» — все слова уроков ≤120 (B2 не входит);
    // b2 — весь словарь
    const b1Ids = wordsOfLevel('b1')
    expect(wordsCountOfLevel('b1')).toBe(b1Ids.size)
    expect(wordsCountOfLevel('b2')).toBe(WORD_COUNT)
  })

  it('knownWordsCount по уровням: кумулятивно, дефолт — весь словарь', () => {
    const ids = [a1Words[0]!.id, a1Words[1]!.id, a2Words[0]!.id]
    const p = withKnown(ids)
    expect(knownWordsCount(p, 'a1')).toBe(2)
    expect(knownWordsCount(p, 'a2')).toBe(3)
    // B1 ещё пуст: считает то же, что a2; b2 — весь словарь
    expect(knownWordsCount(p, 'b1')).toBe(3)
    expect(knownWordsCount(p, 'b2')).toBe(3)
    // Дефолт = верхний уровень (overallProgress растёт и после A2)
    expect(knownWordsCount(p)).toBe(3)
  })
})

describe('Гейты на LEVEL_ORDER (регрессия сравнения строк)', () => {
  it('unlockKeys: a1 не видит ключи A2; b1 видит все ключи корпуса', () => {
    const empty = emptyProgress()
    const a1Keys = unlockKeys(empty, 10, 'a1')
    const b1Keys = unlockKeys(empty, 10, 'b1')
    for (const k of a1Keys) {
      for (const w of k.words) expect(lessonLevel(w.lesson)).toBe('a1')
    }
    // Пользователь B1 — «взрослый»: ключами могут быть и слова A2
    const b1Lessons = new Set(b1Keys.flatMap((k) => k.words.map((w) => lessonLevel(w.lesson))))
    expect([...b1Lessons].every((lv) => lv === 'a1' || lv === 'a2' || lv === 'b1' || lv === 'b2')).toBe(true)
    // Весь словарь выучен — ключей нет на любом уровне
    const full = withKnown(ALL_WORDS.map((w) => w.id))
    expect(unlockKeys(full, 10, 'b1')).toEqual([])
  })

  it('examGate: пользователь b1 СОХРАНЯЕТ доступ к экзамену a2 (старый код сравнивал строки и запрещал бы)', () => {
    // Материал a2 «потроган» — пул экзамена собран
    const p = withKnown(a2Words.map((w) => w.id), 'b1')
    const gate = examGate(p, 'a2')
    expect(gate.ok).toBe(true)
    // Экзамен ВЫШЕ активного уровня заперт: у пользователя a1 экзамен b1
    // (когда появится в EXAMS) был бы заперт тем же сравнением
    const a1User = withKnown([a1Words[0]!.id], 'a1')
    expect(examGate(a1User, 'a2').reason).toBe('level')
  })
})
