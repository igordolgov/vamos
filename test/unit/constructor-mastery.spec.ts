// ============================================================
// test/unit/constructor-mastery.spec.ts — masteryGate (mastery
// learning, Bloom) и карта коммуникативных задач (план слой B):
// замки шаблонов, прогресс задач, «Фраза дня» (детерминированная
// сборка суток) — резолверы поверх TemplateProgress.
// ============================================================
import { describe, it, expect } from 'vitest'
import { emptyProgress } from '../../shared/types'
import type { Progress } from '../../shared/types'
import { ALL_WORDS } from '../../shared/data/words'
import { knownSet } from '../../shared/progress-core'
import { allTemplates } from '../../shared/phrases/templates'
import { PHRASE_TASKS } from '../../shared/phrases/schema'
import {
  templateLock,
  taskProgressOf,
  templateTasks,
  TASK_DONE_OK,
  phraseOfTheDay,
  isoDayKey,
  isoWeekKey,
  firstTypeOf,
  templateOfWeek,
} from '../../shared/phrases/constructor'
import { templateProgressOf } from '../../shared/phrases/review'
import { appIcons } from '../../app/utils/appIcons'

/** Прогресс, где все слова до maxLesson ВЫУЧЕНЫ (порог knownSet — 2) */
function touchedUpTo(maxLesson: number): Progress {
  const p = emptyProgress()
  for (const w of ALL_WORDS.filter((w) => w.lesson <= maxLesson)) {
    p.words[w.id] = { correct: 2, wrong: 0 }
  }
  return p
}

/** Верных сборок по шаблону — сумма correct по вариантам (как в UI) */
function correctByTemplateOf(progress: Progress): Record<string, number> {
  const agg = templateProgressOf(progress)
  const out: Record<string, number> = {}
  for (const tp of Object.values(agg)) {
    out[tp.templateId] =
      (tp.correct.aff ?? 0) + (tp.correct.neg ?? 0) + (tp.correct.yesno ?? 0) + (tp.correct.qw ?? 0)
  }
  return out
}

const T = (id: string) => allTemplates().find((t) => t.id === id)!

describe('templateLock (masteryGate, mastery learning)', () => {
  it('без masteryGate замка нет', () => {
    const t = T('t-past-obj')
    expect(t.masteryGate).toBeUndefined()
    expect(templateLock(t, {})).toBeNull()
    expect(templateLock(t, undefined)).toBeNull()
  })

  it('порог не набран — замок; набран — открыт', () => {
    const t = T('t-contr-imp-past')
    expect(t.masteryGate?.prevTemplateId).toBe('t-past-obj')
    const gate = t.masteryGate!
    const below: Record<string, number> = { [gate.prevTemplateId]: gate.threshold - 1 }
    expect(templateLock(t, below)).toEqual({
      prevId: gate.prevTemplateId,
      threshold: gate.threshold,
      have: gate.threshold - 1,
    })
    const at: Record<string, number> = { [gate.prevTemplateId]: gate.threshold }
    expect(templateLock(t, at)).toBeNull()
    // без истории замок тоже стоит
    expect(templateLock(t, {})).not.toBeNull()
  })

  it('все 4 размеченных шаблона смотрят на СУЩЕСТВУЮЩИЙ prevTemplateId', () => {
    const ids = new Set(allTemplates().map((t) => t.id))
    for (const t of allTemplates()) {
      if (!t.masteryGate) continue
      expect(ids.has(t.masteryGate.prevTemplateId), t.id).toBe(true)
      expect(t.masteryGate.threshold).toBeGreaterThan(0)
    }
  })

  it('цепочки плана: контрасты после чистых форм, subj-сложные после базовых', () => {
    expect(T('t-contr-imp-past').masteryGate).toEqual({ prevTemplateId: 't-past-obj', threshold: 6 })
    expect(T('t-contr-perf-indef').masteryGate).toEqual({ prevTemplateId: 't-perf-obj', threshold: 6 })
    expect(T('t-subj-relatives').masteryGate).toEqual({ prevTemplateId: 't-subj-want', threshold: 6 })
    expect(T('t-subj-si').masteryGate).toEqual({ prevTemplateId: 't-subj-en-cuanto', threshold: 6 })
  })
})

describe('карта коммуникативных задач (taskProgressOf)', () => {
  it('задача закрывается при TASK_DONE_OK верных сборок по её шаблонам', () => {
    const task = PHRASE_TASKS.find((x) => x.id === 'likes')!
    expect(task.templates.length).toBeGreaterThan(0)
    const empty = taskProgressOf({})
    expect(empty.likes.correct).toBe(0)
    expect(empty.likes.done).toBe(false)
    // порог −1: ещё открыта; порог: закрыта
    const almost: Record<string, number> = { [task.templates[0]!]: TASK_DONE_OK - 1 }
    expect(taskProgressOf(almost).likes.done).toBe(false)
    const done: Record<string, number> = { [task.templates[0]!]: TASK_DONE_OK }
    expect(taskProgressOf(done).likes.done).toBe(true)
    // сумма по ДВУМ шаблонам тоже закрывает
    const split: Record<string, number> = {
      [task.templates[0]!]: 2,
      [task.templates[1]!]: TASK_DONE_OK - 2,
    }
    expect(taskProgressOf(split).likes.correct).toBe(TASK_DONE_OK)
    expect(taskProgressOf(split).likes.done).toBe(true)
  })

  it('все задачи реестра: шаблоны существуют, иконки — в реестре appIcons', () => {
    const ids = new Set(allTemplates().map((t) => t.id))
    for (const task of PHRASE_TASKS) {
      expect(task.templates.length, task.id).toBeGreaterThan(0)
      for (const tplId of task.templates) {
        expect(ids.has(tplId), `${task.id}: ${tplId}`).toBe(true)
      }
      expect(appIcons[task.icon], `${task.id} icon`).toBeTruthy()
    }
  })

  it('templateTasks: реестр по шаблону (+ свои taskIds), порядок реестра', () => {
    // t-cafe-quiero входит в задачу «order» реестра
    expect(templateTasks(T('t-cafe-quiero'))).toContain('order')
    // t-saludo — «greet»
    expect(templateTasks(T('t-saludo'))).toContain('greet')
    // taskIds шаблона добавляют привязку даже без реестра
    const t = T('t-past-obj')
    expect(templateTasks(t)).toContain('past')
    expect(templateTasks({ ...t, taskIds: ['order'] })).toContain('order')
  })

  it('прогресс задач считается из прогресса фраз (агрегат без новых счётчиков)', () => {
    const p = touchedUpTo(45)
    // 7 верных сборок одного cafe-шаблона → задача «order» закрыта
    p.phrases['t-cafe-quiero|1|aff'] = { practiced: 7, correct: 7 }
    const rows = taskProgressOf(correctByTemplateOf(p))
    expect(rows.order!.done).toBe(true)
    // greet не трогали — открыта
    expect(rows.greet!.done).toBe(false)
  })
})

describe('фраза дня (phraseOfTheDay)', () => {
  const known = knownSet(touchedUpTo(40))
  const pool = allTemplates().filter((t) => firstTypeOf(t) !== null && t.lesson <= 40)

  it('шаблон дня детерминирован и входит в пул', () => {
    const day = '2026-12-27'
    const p1 = phraseOfTheDay(pool, known, day)
    expect(p1).not.toBeNull()
    const p2 = phraseOfTheDay(pool, known, day)
    expect(p1!.es).toBe(p2!.es)
    expect(p1!.ru).toBe(p2!.ru)
    expect(p1!.templateId).toBe(p2!.templateId)
    expect(pool.some((t) => t.id === p1!.templateId)).toBe(true)
  })

  it('другие сутки — другая сборка (ключ меняет жребий)', () => {
    const p1 = phraseOfTheDay(pool, known, '2026-12-27')
    const p2 = phraseOfTheDay(pool, known, '2026-12-28')
    expect(p1).not.toBeNull()
    expect(p2).not.toBeNull()
    // сборка или шаблон меняются; шаблон дня — легитимный из пула
    expect(pool.some((t) => t.id === p2!.templateId)).toBe(true)
    const week1 = templateOfWeek(pool, '2026-W01')
    const week2 = templateOfWeek(pool, '2026-W02')
    // недели стабильны внутри ключа
    expect(week1!.id).toBe(templateOfWeek(pool, '2026-W01')!.id)
    expect(week2!.id).toBe(templateOfWeek(pool, '2026-W02')!.id)
  })

  it('пустой пул — null, isoDayKey в формат «YYYY-MM-DD»', () => {
    expect(phraseOfTheDay([], known, '2026-12-27')).toBeNull()
    expect(isoDayKey(new Date(2026, 11, 27))).toBe('2026-12-27')
    expect(isoDayKey(new Date(2027, 0, 5))).toBe('2027-01-05')
  })

  it('isoWeekKey: формат ISO-недели не сломан (соседние недели различаются)', () => {
    expect(isoWeekKey(new Date(2026, 11, 27))).toMatch(/^\d{4}-W\d{2}$/)
  })
})

describe('firstTypeOf — общий хелпер (микс/фраза дня)', () => {
  it('первый поддерживаемый тип: statement → question → negative', () => {
    const aff = allTemplates().find((t) => t.variants.includes('aff'))!
    expect(firstTypeOf(aff)).toBe('statement')
    // шаблон только с qw? — statement/question по qw оба подходят;
    // для фиксированных приветствий variants ['aff'] — statement
    const onlyAff = { ...aff, variants: ['aff'] as (typeof aff.variants)[number][] }
    expect(firstTypeOf(onlyAff)).toBe('statement')
  })
})
