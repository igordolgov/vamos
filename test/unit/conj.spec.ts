// ============================================================
// test/unit/conj.spec.ts — дрилл спряжений «Спряжения» (kind 'conj',
// по мотивам Conjugato + Полиглота): оси и гейты, пулы по осям,
// формы совпадают с фразовыми хелперами курса, упражнение и его
// запись в статистику глагола, похвала-вариации.
// ============================================================

import { describe, expect, it } from 'vitest'
import { emptyProgress, type Progress } from '../../shared/types'
import {
  CONJ_AXES,
  conjAxesFor,
  conjExercise,
  conjForm,
  conjRuGloss,
  conjVerbSupports,
  conjVerbsForAxis,
  isIrregularVerb,
} from '../../shared/conj'
import { conditionalOf, pastOf, perfectOf, imperfectOf, futureOf, conjugate } from '../../shared/phrases/es'
import { PRAISES, randomPraise } from '../../shared/progress-core'
import { makeExercise, type Exercise } from '../../shared/practice'
import { ALL_WORDS, getWord } from '../../shared/data/words'
import { exerciseLesson, examLessonBreakdown } from '../../shared/exam'

const rand = () => 0.42 // детерминированный «жребий» для упражнений

/** Прогресс, где все слова до maxLesson «встречались» */
function touchedUpTo(maxLesson: number): Progress {
  const p = emptyProgress()
  for (const w of ALL_WORDS.filter((w) => w.lesson <= maxLesson)) {
    p.words[w.id] = { correct: 1, wrong: 0 }
  }
  return p
}

describe('оси и гейты дрилла', () => {
  it('каждая ось имеет гейт-урок, оси отсортированы по гейтам', () => {
    for (const a of CONJ_AXES) expect(a.gate).toBeGreaterThan(0)
    const gates = CONJ_AXES.map((a) => a.gate)
    expect([...gates].sort((x, y) => x - y)).toEqual(gates)
  })

  it('A1 (уроки 1–39): только настоящее и императивы урока 33', () => {
    const axes = conjAxesFor(39).map((a) => a.id)
    expect(axes).toContain('present')
    expect(axes).toContain('impT')
    expect(axes).toContain('impU')
    expect(axes).not.toContain('indefinido')
    expect(axes).not.toContain('condicional')
  })

  it('A2 (уроки 1–80): все оси открыты, включая condicional (77) и запрет (78)', () => {
    const axes = conjAxesFor(80).map((a) => a.id)
    expect(axes.length).toBe(CONJ_AXES.length)
    expect(axes).toContain('indefinido')
    expect(axes).toContain('imperfecto')
    expect(axes).toContain('futuro')
    expect(axes).toContain('perfecto')
    expect(axes).toContain('condicional')
    expect(axes).toContain('impNeg')
  })
})

describe('формы совпадают с хелперами курса (es.ts)', () => {
  it('present: conjugate, возвратные — с частицей', () => {
    expect(conjForm(getWord('v-hablar'), 'present', '1s')).toBe(conjugate(getWord('v-hablar'), '1s'))
    expect(conjForm(getWord('v-hablar'), 'present', '1s')).toBe('hablo')
    expect(conjForm(getWord('v-hablar'), 'present', '2s')).toBe('hablas')
  })

  it('indefinido: у неправильных — хранимые формы (tener → tuve)', () => {
    expect(conjForm(getWord('v-tener'), 'indefinido', '1s')).toBe('tuve')
    expect(conjForm(getWord('v-tener'), 'indefinido', '1s')).toBe(pastOf(getWord('v-tener'), '1s'))
  })

  it('imperfecto/futuro/condicional: совпадение с pastOf/futureOf/conditionalOf', () => {
    const v = getWord('v-comer')
    expect(conjForm(v, 'imperfecto', '1s')).toBe(imperfectOf(v, '1s'))
    expect(conjForm(v, 'futuro', '3p')).toBe(futureOf(v, '3p'))
    expect(conjForm(v, 'condicional', '1s')).toBe(conditionalOf(v, '1s'))
    // неправильная футурная основа tendr- → condicional tendría
    expect(conjForm(getWord('v-tener'), 'condicional', '1s')).toBe('tendría')
  })

  it('perfecto: haber + причастие, у неправильного причастия — увиденное (visto)', () => {
    expect(conjForm(getWord('v-comer'), 'perfecto', '1s')).toBe(perfectOf(getWord('v-comer'), '1s'))
    expect(conjForm(getWord('v-comer'), 'perfecto', '1s')).toBe('he comido')
    expect(conjForm(getWord('v-ver'), 'perfecto', '3p')).toBe('han visto')
  })

  it('возвратные: частица перед формой во всех осях (levantarse)', () => {
    const v = getWord('v-levantarse')
    expect(conjForm(v, 'present', '1s')).toBe('me levanto')
    expect(conjForm(v, 'indefinido', '1s')).toBe('me levanté')
    expect(conjForm(v, 'futuro', '1s')).toBe('me levantaré')
    // perfecto у возвратных не спрашивается (форма с частицей + haber)
    expect(conjVerbSupports(v, 'perfecto')).toBe(false)
    expect(conjVerbSupports(v, 'present')).toBe(true)
  })

  it('императивные оси — только хранимые формы (урок 33)', () => {
    const esperar = getWord('v-esperar')
    expect(conjForm(esperar, 'impT')).toBe('espera')
    expect(conjForm(esperar, 'impNeg')).toBe('esperes')
    expect(conjForm(esperar, 'impU')).toBe('espere')
    // у глагола без императива в данных ось не даётся
    const comer = getWord('v-comer')
    if (!comer.verb?.impT) expect(conjVerbSupports(comer, 'impT')).toBe(false)
  })
})

describe('пулы осей', () => {
  const source = ALL_WORDS.filter((w) => w.lesson <= 80)

  it('только глаголы (pos verb) и поддержка оси', () => {
    const pool = conjVerbsForAxis(source, 'present', false)
    expect(pool.length).toBeGreaterThan(0)
    expect(pool.every((w) => w.pos === 'verb' && w.verb)).toBe(true)
    // perfecto — только невозвратные (своя ось — свой пул)
    const pf = conjVerbsForAxis(source, 'perfecto', false)
    expect(pf.length).toBeGreaterThan(0)
    expect(pf.every((w) => conjVerbSupports(w, 'perfecto'))).toBe(true)
    expect(pf.every((w) => !w.verb?.refl)).toBe(true)
  })

  it('императивная ось — только глаголы с хранимой формой', () => {
    const pool = conjVerbsForAxis(source, 'impNeg', false)
    expect(pool.length).toBeGreaterThan(0)
    expect(pool.every((w) => w.verb?.impNeg)).toBe(true)
  })

  it('фильтр «Только неправильные» (Conjugato): ser/tener внутри, hablar вне', () => {
    const irr = conjVerbsForAxis(source, 'present', true)
    expect(irr.length).toBeGreaterThan(0)
    expect(irr.every(isIrregularVerb)).toBe(true)
    const ids = irr.map((w) => w.id)
    expect(ids).toContain('v-ser')
    expect(ids).toContain('v-tener')
    expect(ids).not.toContain('v-hablar')
    // стем-ченджеры (урок 76) — тоже «неправильные» для дрилла
    expect(ids).toContain('v-preferir')
  })
})

describe('упражнение conj и запись ответа', () => {
  it('conjExercise: wordIds = глагол, typeAnswer — форма, ось и лицо проставлены', () => {
    const ex = conjExercise(getWord('v-preferir'), 'present', rand)
    expect(ex).not.toBeNull()
    expect(ex!.kind).toBe('conj')
    expect(ex!.wordIds).toEqual(['v-preferir'])
    expect(ex!.questionEs).toBe('preferir')
    expect(ex!.conjAxis).toBe('present')
    expect(ex!.conjPerson).toBeDefined()
    expect(ex!.typeAnswer).toBe(ex!.answerEs!.toLowerCase())
    // лицо из латиноамериканского набора: vosotros не спрашивается
    expect(['1s', '2s', '3s', '1p', '3p']).toContain(ex!.conjPerson)
  })

  it('императивное упражнение — без лица (форма одна)', () => {
    const ex = conjExercise(getWord('v-esperar'), 'impU', rand)
    expect(ex).not.toBeNull()
    expect(ex!.conjPerson).toBeUndefined()
    expect(ex!.answerEs).toBe('espere')
    // в typeAnswer нет «no» — частицу рисует компонент (запрет)
    const neg = conjExercise(getWord('v-esperar'), 'impNeg', rand)
    expect(neg!.typeAnswer).toBe('esperes')
    expect(neg!.typeAnswer!.startsWith('no ')).toBe(false)
  })

  it('makeExercise conj: пул — только встречавшийся материал уровня', () => {
    const p = touchedUpTo(39)
    const ex = makeExercise('conj', p, Math.random, { maxLesson: 39 })
    expect(ex).not.toBeNull()
    expect(ex!.kind).toBe('conj')
    const verb = getWord(ex!.wordIds[0]!)
    expect(verb.lesson).toBeLessThanOrEqual(39)
    // будущих осей на A1 не будет
    expect(['present', 'impT', 'impU']).toContain(ex!.conjAxis)
  })

  it('makeExercise conj: выбранная ось чипом соблюдается', () => {
    const p = touchedUpTo(80)
    for (let i = 0; i < 5; i++) {
      const ex = makeExercise('conj', p, Math.random, { maxLesson: 80, conjAxis: 'futuro' })
      expect(ex).not.toBeNull()
      expect(ex!.conjAxis).toBe('futuro')
    }
  })

  it('makeExercise conj: фильтр неправильных — глаголы неправильные', () => {
    const p = touchedUpTo(80)
    const ex = makeExercise('conj', p, Math.random, { maxLesson: 80, conjAxis: 'present', conjIrregular: true })
    expect(ex).not.toBeNull()
    expect(isIrregularVerb(getWord(ex!.wordIds[0]!))).toBe(true)
  })

  it('русская глосса формы: presente «ты» из ruForms, indefinido из ruPast', () => {
    const hablar = getWord('v-hablar')
    expect(conjRuGloss(hablar, 'present', '2s')).toBe('говоришь')
    const tener = getWord('v-tener')
    // ruPast = [м.р., ж.р., мн.ч.]: yo → м.р. («имел»), они → мн.ч. («имели»)
    expect(conjRuGloss(tener, 'indefinido', '1s')).toBe('имел')
    expect(conjRuGloss(tener, 'indefinido', '3p')).toBe('имели')
  })
})

describe('разбор экзамена по урокам (Полиглот)', () => {
  it('exerciseLesson: старший урок слов упражнения', () => {
    const word = ALL_WORDS.find((w) => w.pos === 'verb' && w.lesson > 0)!
    expect(exerciseLesson({ kind: 'choice', options: [], answerIndex: -1, wordIds: [word.id] })).toBe(word.lesson)
    const two = ALL_WORDS.filter((w) => w.pos === 'noun').slice(0, 2)
    expect(exerciseLesson({ kind: 'build', options: [], answerIndex: -1, wordIds: two.map((w) => w.id) })).toBe(
      Math.max(two[0]!.lesson, two[1]!.lesson),
    )
    // неизвестный id не ломает
    expect(exerciseLesson({ kind: 'choice', options: [], answerIndex: -1, wordIds: ['no-such-id'] })).toBe(0)
  })

  it('examLessonBreakdown: только темы с ошибками, сортировка по промахам', () => {
    const stats = {
      4: { correct: 2, wrong: 1 },
      40: { correct: 0, wrong: 3 },
      74: { correct: 3, wrong: 0 },
      50: { correct: 1, wrong: 2 },
    }
    const list = examLessonBreakdown(stats)
    expect(list.map((s) => s.lesson)).toEqual([40, 50, 4])
    expect(list.every((s) => s.wrong > 0)).toBe(true)
  })
})

describe('похвала-вариации (Полиглот)', () => {
  it('набор междометий не пуст и жребий возвращает элемент набора', () => {
    expect(PRAISES.length).toBeGreaterThanOrEqual(5)
    expect(PRAISES).toContain('¡Correcto!')
    for (let i = 0; i < 30; i++) {
      expect(PRAISES).toContain(randomPraise())
    }
  })
})
