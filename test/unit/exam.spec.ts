// ============================================================
// test/unit/exam.spec.ts — экзамен-режим (/exam):
// пул материала, гейты, набор типов вопросов, запись попытки,
// слияние при синке и бейджи «Экзамен сдан».
// ============================================================

import { describe, expect, it } from 'vitest'
import { emptyProgress, isWordKnown, type Progress } from '../../shared/types'
import {
  EXAM_PASS_PERCENT,
  EXAM_TIME_LIMITS,
  EXAM_TIMEOUT_NEXT_MS,
  applyExamResult,
  examPercent,
  mergeExamRecords,
} from '../../shared/exam-core'
import {
  EXAM_MIN_POOL,
  EXAM_QUESTIONS,
  examGate,
  examKindBag,
  examPool,
  lessonTestGate,
  lessonTestWords,
  lessonTestProgress,
  markLessonKnown,
} from '../../shared/exam'
import { applyLessonTestResult } from '../../shared/exam-core'
import { knownSet } from '../../shared/progress-core'
import { mergeProgress } from '../../app/composables/useProgress'
import { makeExercise } from '../../shared/practice'
import { ALL_WORDS, getWord } from '../../shared/data/words'
import { achievementContext, ACHIEVEMENTS } from '../../shared/achievements'
import { LESSONS } from '../../shared/data/lessons'

const NOW = 1_700_000_000_000
const A1_LAST = 39

/** Прогресс, где слова «встречались» (одна верная попытка) */
function withTouched(ids: string[], level: 'a1' | 'a2' | undefined = undefined): Progress {
  const p = emptyProgress()
  for (const id of ids) {
    p.words[id] = { correct: 1, wrong: 0 }
  }
  if (level) p.settings.level = level
  return p
}

const a1Words = ALL_WORDS.filter((w) => w.lesson <= A1_LAST)
const a2Words = ALL_WORDS.filter((w) => w.lesson > A1_LAST)

describe('exam pool и гейты', () => {
  it('пустой прогресс: гейт не пускает (empty)', () => {
    const gate = examGate(emptyProgress(), 'a1')
    expect(gate.ok).toBe(false)
    expect(gate.reason).toBe('empty')
    expect(gate.count).toBe(0)
  })

  it('мало материала: гейт требует минимум слов (few)', () => {
    const p = withTouched(a1Words.slice(0, 10).map((w) => w.id))
    const gate = examGate(p, 'a1')
    expect(gate.ok).toBe(false)
    expect(gate.reason).toBe('few')
    expect(gate.count).toBe(10)
  })

  it('достаточно материала A1: гейт открыт, пул — только уроки 1–39', () => {
    const p = withTouched(a1Words.slice(0, EXAM_MIN_POOL + 5).map((w) => w.id))
    const gate = examGate(p, 'a1')
    expect(gate.ok).toBe(true)
    expect(gate.count).toBe(EXAM_MIN_POOL + 5)
    const pool = examPool(p, 'a1')
    expect(pool.length).toBe(EXAM_MIN_POOL + 5)
    expect(pool.every((w) => w.lesson <= A1_LAST)).toBe(true)
  })

  it('экзамен A2 закрыт, пока уровень A2 не включён (level)', () => {
    const p = withTouched(a1Words.slice(0, EXAM_MIN_POOL + 5).map((w) => w.id))
    const gate = examGate(p, 'a2')
    expect(gate.ok).toBe(false)
    expect(gate.reason).toBe('level')
    // Включили уровень — гейт смотрит на материал
    const gate2 = examGate(withTouched(p.words ? Object.keys(p.words) : [], 'a2'), 'a2')
    expect(gate2.ok).toBe(true)
  })

  it('выученные слова A2 не просачиваются в пул экзамена A1', () => {
    const p = withTouched([
      ...a1Words.slice(0, EXAM_MIN_POOL).map((w) => w.id),
      ...a2Words.slice(0, 10).map((w) => w.id),
    ])
    // «Выучили» слова A2 (порог набран) — knownSet шире пула практики
    for (const id of a2Words.slice(0, 10).map((w) => w.id)) {
      p.words[id] = { correct: 2, wrong: 0 }
    }
    const pool = examPool(p, 'a1')
    expect(pool.length).toBe(EXAM_MIN_POOL)
    expect(pool.every((w) => w.lesson <= A1_LAST)).toBe(true)
  })
})

describe('набор типов вопросов', () => {
  it('фиксированная длина и раскладка: 6 выбор / 6 сборка / 4 аудио / 4 ввод', () => {
    const bag = examKindBag()
    expect(bag.length).toBe(EXAM_QUESTIONS)
    const counts: Record<string, number> = {}
    for (const k of bag) counts[k] = (counts[k] ?? 0) + 1
    expect(counts.choice).toBe(6)
    expect(counts.build).toBe(6)
    expect(counts.audio).toBe(4)
    expect(counts.active).toBe(4)
    // «Скажи вслух» в экзамене нет — микрофон несправедливый фактор
    expect(counts.say).toBeUndefined()
  })

  it('перемешан, а не склеен блоками', () => {
    // Детерминированный rand: перемешивание с равномерным рандомом
    // почти всегда рвёт монолитные блоки; проверяем отсутствие
    // 6 подряд идущих одинаковых типов
    for (let seed = 0; seed < 10; seed++) {
      let s = seed + 1
      const rand = () => {
        s = (s * 1103515245 + 12345) % 2147483648
        return s / 2147483648
      }
      const bag = examKindBag(rand)
      let run = 1
      for (let i = 1; i < bag.length; i++) {
        run = bag[i] === bag[i - 1] ? run + 1 : 1
        expect(run).toBeLessThanOrEqual(6)
      }
    }
  })
})

describe('процент и запись попытки', () => {
  it('examPercent: 16/20 = 80, округление к ближайшему, 0/0 = 0', () => {
    expect(examPercent(16, 4)).toBe(80)
    expect(examPercent(15, 5)).toBe(75)
    expect(examPercent(17, 3)).toBe(85)
    expect(examPercent(1, 2)).toBe(33)
    expect(examPercent(0, 0)).toBe(0)
  })

  it('порог 80% не взят (75%): попытка записана, passedAt нет', () => {
    const p = emptyProgress()
    const out = applyExamResult(p, 'a1', 75, NOW, 100)
    expect(out.passed).toBe(false)
    expect(out.firstPass).toBe(false)
    expect(out.bonusXp).toBe(0)
    expect(out.newBest).toBe(true)
    expect(p.exams?.a1).toEqual({ best: 75, ts: NOW, attempts: 1 })
    expect(p.exams?.a1?.passedAt).toBeUndefined()
  })

  it('порог взят впервые: passedAt, бонус XP', () => {
    const p = emptyProgress()
    applyExamResult(p, 'a1', 75, NOW, 100)
    const out = applyExamResult(p, 'a1', 80, NOW + 1000, 100)
    expect(out.passed).toBe(true)
    expect(out.firstPass).toBe(true)
    expect(out.bonusXp).toBe(100)
    expect(p.exams?.a1?.best).toBe(80)
    expect(p.exams?.a1?.passedAt).toBe(NOW + 1000)
    expect(p.exams?.a1?.attempts).toBe(2)
  })

  it('пересдача хуже порога: рекорд и дата сдачи не сбрасываются', () => {
    const p = emptyProgress()
    applyExamResult(p, 'a2', 90, NOW, 150)
    const out = applyExamResult(p, 'a2', 60, NOW + 5000, 150)
    expect(out.passed).toBe(false)
    // Порог уже был взят — второй бонус не начисляется
    expect(out.bonusXp).toBe(0)
    expect(out.newBest).toBe(false)
    expect(p.exams?.a2?.best).toBe(90)
    expect(p.exams?.a2?.passedAt).toBe(NOW)
    expect(p.exams?.a2?.attempts).toBe(2)
  })

  it('процент зажимается в 0..100', () => {
    const p = emptyProgress()
    applyExamResult(p, 'a1', 250, NOW, 100)
    expect(p.exams?.a1?.best).toBe(100)
    applyExamResult(p, 'a1', -10, NOW + 1, 100)
    expect(p.exams?.a1?.best).toBe(100)
  })
})

describe('слияние экзаменов при синке', () => {
  it('best/attempts — максимум, ts — позднее, passedAt — раннее', () => {
    const merged = mergeExamRecords(
      { a1: { best: 85, ts: NOW, attempts: 3, passedAt: NOW } },
      { a1: { best: 70, ts: NOW + 999, attempts: 5 } },
    )
    expect(merged.a1).toEqual({ best: 85, ts: NOW + 999, attempts: 5, passedAt: NOW })
  })

  it('ключи обеих сторон объединяются', () => {
    const merged = mergeExamRecords(
      { a1: { best: 80, ts: NOW, attempts: 1, passedAt: NOW } },
      { a2: { best: 55, ts: NOW + 1, attempts: 2 } },
    )
    expect(merged.a1?.best).toBe(80)
    expect(merged.a2?.best).toBe(55)
  })
})

describe('mergeProgress переносит экзамены', () => {
  it('локальный и серверный рекорды сливаются монотонно', () => {
    const local = emptyProgress()
    local.exams = { a1: { best: 85, ts: NOW, attempts: 2, passedAt: NOW } }
    const remote = emptyProgress()
    remote.exams = { a1: { best: 60, ts: NOW + 10, attempts: 4 } }
    const merged = mergeProgress(local, remote)
    expect(merged.exams?.a1?.best).toBe(85)
    expect(merged.exams?.a1?.attempts).toBe(4)
    expect(merged.exams?.a1?.passedAt).toBe(NOW)
  })
})

describe('лимиты времени на вопрос', () => {
  it('у каждого типа вопроса экзамена есть лимит — спокойный (10–60 с)', () => {
    // Мешок типов экзамена покрывает все 4 типа — лимит есть у каждого
    for (const kind of examKindBag()) {
      const limit = EXAM_TIME_LIMITS[kind as keyof typeof EXAM_TIME_LIMITS]
      expect(limit).toBeGreaterThanOrEqual(10)
      expect(limit).toBeLessThanOrEqual(60)
    }
    // Узнавание (выбор из 4) — быстрее производства и набора:
    // лимит в 2–3 раза больше медианного времени ответа
    expect(EXAM_TIME_LIMITS.choice).toBeLessThan(EXAM_TIME_LIMITS.build)
    expect(EXAM_TIME_LIMITS.choice).toBeLessThan(EXAM_TIME_LIMITS.active)
    expect(EXAM_TIME_LIMITS.audio).toBeLessThan(EXAM_TIME_LIMITS.active)
  })

  it('автопереход после «время вышло» — 3 с: успеть прочитать ответ', () => {
    expect(EXAM_TIMEOUT_NEXT_MS).toBe(3000)
  })
})

describe('фразовый материал экзамена строго в диапазоне', () => {
  it('makeExercise(build, maxLesson: 39) не использует слова A2', () => {
    // Выучены и слова A1, и слова A2 — сборка с maxLesson 39 должна
    // использовать только материал 1–39 (проверяем словоIds упражнения)
    const p = emptyProgress()
    for (const w of [...a1Words.slice(0, 60), ...a2Words.slice(0, 40)]) {
      p.words[w.id] = { correct: 2, wrong: 0 }
    }
    let checked = 0
    for (let i = 0; i < 30; i++) {
      const ex = makeExercise('build', p, Math.random, { maxLesson: A1_LAST })
      if (!ex) continue
      const lessons = ex.wordIds.map((id) => getWord(id)?.lesson ?? Infinity)
      expect(lessons.every((l) => l <= A1_LAST)).toBe(true)
      checked++
    }
    expect(checked).toBeGreaterThan(0)
  })
})

describe('бейджи «Экзамен сдан»', () => {
  it('контекст достижений видит сданные экзамены', () => {
    const p = emptyProgress()
    expect(achievementContext(p).examsPassed).toEqual([])
    applyExamResult(p, 'a1', 85, NOW, 100)
    const ctx = achievementContext(p)
    expect(ctx.examsPassed).toEqual(['a1'])
  })

  it('exam-a1: проверка срабатывает только на сданный порог', () => {
    const p = emptyProgress()
    const badge = ACHIEVEMENTS.find((a) => a.id === 'exam-a1')!
    let ctx = achievementContext(p)
    expect(badge.check(ctx)).toBe(false)
    applyExamResult(p, 'a1', 70, NOW, 100) // порог не взят
    ctx = achievementContext(p)
    expect(badge.check(ctx)).toBe(false)
    applyExamResult(p, 'a1', 85, NOW + 1, 100) // взят
    ctx = achievementContext(p)
    expect(badge.check(ctx)).toBe(true)
  })

  it('курс LESSONS покрывает урок 80 — экзамен A2 проверяет весь диапазон', () => {
    expect(LESSONS.length).toBeGreaterThanOrEqual(80)
  })
})

// ============================================================
// Зачёт по уроку (/exam?lesson=N) — «перепрыгнуть урок с проверкой»:
// сдача порога отмечает незнакомые слова урока «Уже знал»
// ============================================================

describe('зачёт по уроку: гейт и материал', () => {
  it('пул зачёта — ВСЕ слова урока, включая не встречавшиеся (в отличие от экзамена уровня)', () => {
    const p = emptyProgress()
    const words = lessonTestWords(41)
    expect(words.length).toBeGreaterThan(0)
    // Прогресс пустой — а пул зачёта полон: зачёт проверяет знание ВПЕРЁД
    expect(words.every((w) => w.lesson === 41)).toBe(true)
    const gate = lessonTestGate(p, 41)
    expect(gate.ok).toBe(true)
    expect(gate.unknown).toBe(words.length)
    expect(gate.total).toBe(words.length)
  })

  it('несуществующий урок — пул пуст, гейт закрыт', () => {
    const p = emptyProgress()
    expect(lessonTestWords(9999)).toEqual([])
    expect(lessonTestGate(p, 9999).ok).toBe(false)
  })

  it('все слова известны — гейт закрыт: отмечать нечего', () => {
    const p = emptyProgress()
    for (const w of lessonTestWords(41)) {
      p.words[w.id] = { correct: 5, wrong: 0 } // выше порога KNOWN_THRESHOLD
    }
    const gate = lessonTestGate(p, 41)
    expect(gate.ok).toBe(false)
    expect(gate.unknown).toBe(0)
  })

  it('упражнения зачёта собираются на ЧИСТОМ прогрессе (материал урока, все 4 типа)', () => {
    // Зачёт — для человека, который ещё ничего не отвечал. Генерация
    // идёт на синтетическом прогрессе (lessonTestProgress): сдавая
    // зачёт по уроку N, человек заявляет знание материала до N —
    // связки префикса известны, фразы собираются. Слова вопросов —
    // только урока зачёта и раньше
    const p = lessonTestProgress(emptyProgress(), 41)
    for (const kind of examKindBag()) {
      let built = 0
      for (let i = 0; i < 6; i++) {
        const ex = makeExercise(kind, p, Math.random, { lesson: 41 })
        if (!ex) continue
        for (const id of ex.wordIds) expect(getWord(id)?.lesson).toBeLessThanOrEqual(41)
        built++
      }
      expect(built).toBeGreaterThan(0)
    }
  })

  it('lessonTestProgress: префикс урока известен, база не мутирует', () => {
    const base = emptyProgress()
    const synthetic = lessonTestProgress(base, 41)
    // База не тронута, синтетика содержит слова префикса с порогом
    expect(Object.keys(base.words).length).toBe(0)
    const prefix = ALL_WORDS.filter((w) => w.lesson <= 41)
    for (const w of prefix) {
      expect(synthetic.words[w.id]?.correct).toBe(2)
      expect(isWordKnown(synthetic.words[w.id])).toBe(true)
    }
    // Слова после урока не затронуты
    const future = ALL_WORDS.find((w) => w.lesson > 41)
    expect(future && synthetic.words[future.id]).toBeUndefined()
  })
})

describe('зачёт по уроку: запись попытки', () => {
  it('порог не взят: попытка записана, passedAt нет, XP не начисляется', () => {
    const p = emptyProgress()
    const out = applyLessonTestResult(p, 41, 75, NOW)
    expect(out.passed).toBe(false)
    expect(out.firstPass).toBe(false)
    expect(out.bonusXp).toBe(0)
    expect(p.lessonTests?.['41']).toEqual({ best: 75, ts: NOW, attempts: 1 })
    expect(p.lessonTests?.['41']?.passedAt).toBeUndefined()
  })

  it('сдача впервые: passedAt; награда зачёта — отметка слов (вне ядра)', () => {
    const p = emptyProgress()
    applyLessonTestResult(p, 41, 60, NOW)
    const out = applyLessonTestResult(p, 41, 85, NOW + 1000)
    expect(out.passed).toBe(true)
    expect(out.firstPass).toBe(true)
    expect(out.bonusXp).toBe(0)
    expect(p.lessonTests?.['41']?.best).toBe(85)
    expect(p.lessonTests?.['41']?.passedAt).toBe(NOW + 1000)
  })

  it('пересдача хуже: рекорд и дата сдачи не сбрасываются', () => {
    const p = emptyProgress()
    applyLessonTestResult(p, 41, 90, NOW)
    const out = applyLessonTestResult(p, 41, 50, NOW + 5000)
    expect(out.passed).toBe(false)
    expect(out.firstPass).toBe(false)
    expect(out.newBest).toBe(false)
    expect(p.lessonTests?.['41']?.best).toBe(90)
    expect(p.lessonTests?.['41']?.passedAt).toBe(NOW)
    expect(p.lessonTests?.['41']?.attempts).toBe(2)
  })

  it('пересдача выше рекорда: best растёт, passedAt остаётся первым', () => {
    const p = emptyProgress()
    applyLessonTestResult(p, 41, 80, NOW)
    applyLessonTestResult(p, 41, 95, NOW + 5000)
    expect(p.lessonTests?.['41']?.best).toBe(95)
    expect(p.lessonTests?.['41']?.passedAt).toBe(NOW)
  })
})

describe('зачёт по уроку: отметка слов «Уже знал»', () => {
  it('отмечаются только НЕИЗВЕСТНЫЕ слова урока; повтор — ноль новых', () => {
    const p = emptyProgress()
    const words = lessonTestWords(41)
    // Два слова пользователь уже знает (порог и звёздочка) —
    // отмечаются остальные
    p.words[words[0]!.id] = { correct: 5, wrong: 0 }
    p.words[words[1]!.id] = { correct: 0, wrong: 0, star: NOW }
    const marked = markLessonKnown(p, 41, NOW + 1000)
    expect(marked.length).toBe(words.length - 2)
    // Все слова урока теперь известны, у отмеченных — звёздочка
    expect(lessonTestGate(p, 41).ok).toBe(false)
    expect(p.words[words[2]!.id]?.star).toBe(NOW + 1000)
    // Повторная отметка (пересдача/второй клик) — ни одного нового слова
    expect(markLessonKnown(p, 41, NOW + 2000).length).toBe(0)
  })

  it('слова урока после отметки — в knownSet (статистика уроков, фразы, SRS)', () => {
    const p = emptyProgress()
    const words = lessonTestWords(41)
    markLessonKnown(p, 41, NOW)
    const known = knownSet(p)
    for (const w of words) expect(known.has(w.id)).toBe(true)
  })
})

describe('mergeProgress переносит зачёты', () => {
  it('те же правила слияния, что у экзаменов: сданный зачёт не «рассыпается»', () => {
    const local = emptyProgress()
    local.lessonTests = { '41': { best: 90, ts: NOW, attempts: 2, passedAt: NOW } }
    const remote = emptyProgress()
    remote.lessonTests = { '41': { best: 65, ts: NOW + 10, attempts: 3 } }
    const merged = mergeProgress(local, remote)
    expect(merged.lessonTests?.['41']?.best).toBe(90)
    expect(merged.lessonTests?.['41']?.attempts).toBe(3)
    expect(merged.lessonTests?.['41']?.passedAt).toBe(NOW)
  })
})
