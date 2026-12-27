// ============================================================
// test/unit/goal-mode.spec.ts — «Собери сам по цели» (план Фаза 4,
// генеративное ядро): вес осей (cognitiveWeight), семантические
// отвлекающие (другой род/число/лицо), план банка плиток
// (guided/light/full), заливка первой сборки и карта целей.
// ============================================================

import { describe, it, expect } from 'vitest'
import { ALL_WORDS, getWord } from '../../shared/data/words'
import { allTemplates } from '../../shared/phrases/templates'
import {
  COGNITIVE_AXIS_MAX,
  axisWeight,
  hasHeavyAxis,
  type Fill,
  type Template,
  type Unit,
} from '../../shared/phrases/schema'
import {
  SEMANTIC_DISTRACTOR_MAX,
  semanticDistractors,
  goalBankPlan,
  goalExercise,
  buildDistractors,
  wordForms,
  tileWidthPx,
} from '../../shared/practice'
import { goalPool, goalFillFor } from '../../shared/phrases/constructor'
import type { Word } from '../../shared/types'

/** Слова уроков ≤ 20 — база «выученных» для тестов */
const known20 = new Set(ALL_WORDS.filter((w) => w.lesson <= 20).map((w) => w.id))

function tpl(id: string): Template {
  const t = allTemplates().find((x) => x.id === id)
  if (!t) throw new Error(`шаблон ${id} не найден`)
  return t
}

function wordsOf(ids: string[]): Word[] {
  return ids.map((id) => getWord(id))
}

describe('вес оси (cognitiveWeight, план Фаза 4)', () => {
  it('явный cognitiveWeight свободной оси перекрывает размер списка', () => {
    const unit: Unit = { kind: 'free', role: 'x', words: wordsOf(['p-yo', 'p-tu']), cognitiveWeight: 9 }
    expect(axisWeight(unit)).toBe(9)
  })

  it('без override — размер списка, с known — только выученные', () => {
    const unit: Unit = { kind: 'free', role: 'x', words: wordsOf(['p-yo', 'p-tu', 'p-el', 'p-ella']) }
    expect(axisWeight(unit)).toBe(4)
    // p-ella — урок 1, p-el — урок 1: все выучены в known20
    expect(axisWeight(unit, known20)).toBe(4)
    // узкий known: только yo и tú
    expect(axisWeight(unit, new Set(['p-yo', 'p-tu']))).toBe(2)
  })

  it('свободная ось со словами-функцией — заведомо тяжёлая', () => {
    const unit: Unit = { kind: 'free', role: 'x', words: () => [] }
    expect(axisWeight(unit)).toBeGreaterThan(COGNITIVE_AXIS_MAX)
  })

  it('именная группа — число существительных (с known — выученные)', () => {
    const unit: Unit = {
      kind: 'np',
      role: 'o',
      nouns: wordsOf(['n-libro', 'n-casa', 'n-mesa', 'n-calle', 'n-pluma', 'n-puerta', 'n-telefono']),
      number: 'sg',
      detSet: 'object',
      bareAuto: false,
      withAdj: false,
    }
    expect(axisWeight(unit)).toBe(7)
    expect(axisWeight(unit, new Set(['n-libro', 'n-casa']))).toBe(2)
  })

  it('hasHeavyAxis: настоящая ось больше порога — шаблон тяжёлый', () => {
    const unit: Unit = { kind: 'free', role: 'x', words: wordsOf(['p-yo', 'p-tu', 'p-el', 'p-ella', 'p-nosotros', 'p-usted', 'p-ustedes']) }
    const t = { ...tpl('t-pron-ser-adj'), units: [unit] }
    expect(hasHeavyAxis(t)).toBe(true)
    expect(hasHeavyAxis(t, new Set(['p-yo', 'p-tu']))).toBe(false)
  })

  it('у всех 10 целей карта goals: поле заполнено, шаблон не скрыт', () => {
    const goals = goalPool(allTemplates())
    expect(goals.length).toBeGreaterThanOrEqual(10)
    for (const g of goals) {
      expect(g.goal).toBeDefined()
      expect(g.goal!.ru.length).toBeGreaterThan(3)
      expect(g.goal!.es.length).toBeGreaterThan(3)
    }
    // цели — из Constructor'а: не скрытые, с уроком (порядок — от простого)
    const ids = goals.map((g) => g.id)
    expect(new Set(ids).size).toBe(ids.length)
    const lessons = goals.map((g) => g.lesson)
    expect([...lessons].sort((a, b) => a - b)).toEqual(lessons)
  })

  it('ключевые цели на месте (живые ситуации)', () => {
    const ids = goalPool(allTemplates()).map((g) => g.id)
    for (const id of [
      't-pron-v-do',
      't-pron-ser-adj',
      't-pron-estar-state',
      't-pron-tener-noun',
      't-pron-gustar-np',
      't-hay-noun',
      't-pron-modal-inf',
      't-pron-ir-a-inf',
      't-cafe-quiero',
      't-duele',
    ]) {
      expect(ids).toContain(id)
    }
  })
})

describe('semanticDistractors (род/число/лицо, desirable difficulty)', () => {
  it('формы прилагательного — другой род/число к «simpático»', () => {
    const t = tpl('t-pron-ser-adj')
    const fill: Fill = { s: getWord('p-yo'), adj: getWord('a-simpatico') }
    const answer = ['soy', 'simpático']
    const d = semanticDistractors(t, fill, answer, known20)
    expect(d.length).toBeGreaterThan(0)
    expect(d.length).toBeLessThanOrEqual(SEMANTIC_DISTRACTOR_MAX)
    // ни одна отвлекающая не совпадает с ответом
    for (const tile of d) expect(answer).not.toContain(tile)
    // и это формы слов заполнения (или кураторские t.distractors)
    const forms = new Set([...wordForms(getWord('a-simpatico')), ...wordForms(getWord('p-yo'))])
    for (const tile of d) expect(forms.has(tile)).toBe(true)
    // другой род/число: simpática/simpáticos/simpáticas — что-то из них есть
    expect(d.some((x) => ['simpática', 'simpáticos', 'simpáticas'].includes(x))).toBe(true)
  })

  it('формы глагола — другое лицо к «hablo» (свободная ось v)', () => {
    const t = tpl('t-pron-v-do')
    const fill: Fill = { s: getWord('p-yo'), v: getWord('v-comer'), 'o#noun': getWord('n-pan') }
    const answer = ['yo', 'como', 'pan']
    const d = semanticDistractors(t, fill, answer, known20)
    // у comer есть формы 2s/3s — «не то лицо» в пуле
    const verbForms = wordForms(getWord('v-comer'))
    const wrongPerson = d.filter((x) => verbForms.includes(x) && !answer.includes(x))
    expect(wrongPerson.length).toBeGreaterThan(0)
    for (const tile of d) expect(answer).not.toContain(tile)
  })

  it('кураторские t.distractors: чужие получатели для gustar, не выученные — мимо', () => {
    const t = tpl('t-pron-gustar-np')
    const fill: Fill = { io: getWord('p-me'), 'o#noun': getWord('n-musica'), 'o#det': getWord('d-la'), 'o#num': 'sg', 'o#adj': null }
    const answer = ['me', 'gusta', 'la', 'música']
    const d = semanticDistractors(t, fill, answer, known20)
    // свой io (me) не попал; чужие получатели (te/le/les/nos) — есть,
    // покаSEMANTIC_DISTRACTOR_MAX позволяет
    expect(d).not.toContain('me')
    const curated = ['te', 'le', 'les', 'nos'].filter((x) => d.includes(x))
    expect(curated.length).toBeGreaterThan(0)
    // дубликат без ударения ответа («musica») не просачивается
    expect(d).not.toContain('musica')
    // невыученный кураторский id отфильтрован known
    const dStrict = semanticDistractors(t, fill, answer, new Set(['v-gustar']))
    for (const tile of dStrict) expect(['te', 'le', 'les', 'nos']).not.toContain(tile)
  })

  it('кураторский id должен существовать в словаре (инвариант данных)', () => {
    for (const t of allTemplates()) {
      for (const id of t.distractors ?? []) {
        expect(getWord(id), `${t.id}: distractor ${id}`).toBeDefined()
      }
    }
  })
})

describe('goalBankPlan (progressive disclosure по уровню и освоению)', () => {
  it('A1/A2 — errorless: guided независимо от освоения', () => {
    const g = tpl('t-pron-gustar-np')
    expect(goalBankPlan(g, 0, 'a1', known20)).toBe('guided')
    expect(goalBankPlan(g, 5, 'a2', known20)).toBe('guided')
  })

  it('B1+, первая сборка шаблона с тяжёлой осью — guided (ось свёрнута)', () => {
    const g = tpl('t-pron-gustar-np')
    expect(hasHeavyAxis(g, known20)).toBe(true)
    expect(goalBankPlan(g, 0, 'b1', known20)).toBe('guided')
  })

  it('B1+, первая сборка лёгкого шаблона — light (2 отвлекающих)', () => {
    const t = tpl('t-pron-estar-state')
    // узкий known: оси не тяжёлые (≤ 6 доступных вариантов)
    const small = new Set(['v-estar', 'p-yo', 'a-cansado', 'a-cansada', 'a-cansados', 'a-cansadas'])
    expect(hasHeavyAxis(t, small)).toBe(false)
    expect(goalBankPlan(t, 0, 'b1', small)).toBe('light')
  })

  it('после первой успешной сборки — full (оси раскрыты)', () => {
    const g = tpl('t-pron-gustar-np')
    expect(goalBankPlan(g, 1, 'b1', known20)).toBe('full')
    expect(goalBankPlan(g, 7, 'b2', known20)).toBe('full')
  })
})

describe('goalExercise (упражнение цели на механике «Сборки фразы»)', () => {
  const g = tpl('t-pron-gustar-np')

  it('guided — банк без отвлекающих: ровно слова фразы', () => {
    const fill = { io: getWord('p-me'), 'o#noun': getWord('n-musica'), 'o#det': getWord('d-la'), 'o#num': 'sg', 'o#adj': null } as Fill
    const ex = goalExercise(g, fill, 'aff', 'guided', Math.random, undefined, known20)
    expect(ex).not.toBeNull()
    expect(ex!.kind).toBe('build')
    expect(ex!.answerTiles).toEqual(['Me', 'gusta', 'la', 'música'])
    expect([...ex!.tiles].sort()).toEqual([...ex!.answerTiles.map((w) => w.toLowerCase())].sort())
    // фраза с phraseKey — applyAnswer пишется как обычная сборка
    expect(ex!.phraseKey).toContain('t-pron-gustar-np')
  })

  it('full — в пуле есть семантические отвлекающие', () => {
    const fill = { io: getWord('p-me'), 'o#noun': getWord('n-musica'), 'o#det': getWord('d-la'), 'o#num': 'sg', 'o#adj': null } as Fill
    const ex = goalExercise(g, fill, 'aff', 'full', Math.random, undefined, known20)
    expect(ex).not.toBeNull()
    const extras = ex!.tiles.filter((w) => !ex!.answerTiles.map((a) => a.toLowerCase()).includes(w))
    expect(extras.length).toBeGreaterThan(0)
    // часть отвлекающих — семантические (формы слов фразы или кураторские)
    const semantic = semanticDistractors(g, fill, ex!.answerTiles, known20)
    expect(semantic.length).toBeGreaterThan(0)
  })

  it('kind вне шаблона — null (у t-hay-noun нет вопроса-yesno... есть neg)', () => {
    const hay = tpl('t-hay-noun')
    const fill = { 'o#noun': getWord('n-libro'), 'o#det': getWord('d-un'), 'o#num': 'sg', 'o#adj': null } as Fill
    expect(goalExercise(hay, fill, 'yesno', 'guided')).toBeNull()
    expect(goalExercise(hay, fill, 'neg', 'guided', Math.random, undefined, known20)).not.toBeNull()
  })
})

describe('goalFillFor (worked example на первой сборке)', () => {
  it('первая сборка — каноничный пример t.guidedDefaults', () => {
    const g = tpl('t-pron-gustar-np')
    const fill = goalFillFor(g, known20, 0)
    expect(fill).not.toBeNull()
    const es = g.render(fill!, 'aff')
    expect(es).toBe('Me gusta la música')
  })

  it('после первой успешной сборки — случайная заливка (fading)', () => {
    const g = tpl('t-pron-gustar-np')
    // заливка валидна: render и ru не падают, слова из known
    const fill = goalFillFor(g, known20, 1)
    expect(fill).not.toBeNull()
    expect(g.render(fill!, 'aff').length).toBeGreaterThan(0)
    expect(g.ru(fill!, 'aff').length).toBeGreaterThan(0)
  })

  it('guidedDefaults целей указывают на слова осей (инвариант данных)', () => {
    for (const id of ['t-pron-v-do', 't-pron-ser-adj', 't-pron-estar-state', 't-pron-tener-noun', 't-pron-gustar-np', 't-hay-noun', 't-pron-modal-inf', 't-pron-ir-a-inf', 't-cafe-quiero']) {
      const t = tpl(id)
      expect(t.guidedDefaults, id).toBeDefined()
      for (const wordId of Object.values(t.guidedDefaults!)) {
        expect(getWord(wordId), `${id}: ${wordId}`).toBeDefined()
      }
    }
  })
})

describe('buildDistractors: семантические идут первыми, бюджет соблюдён', () => {
  it('extra попадает в пул и не дублирует ответ', () => {
    const answer = ['yo', 'como', 'pan']
    const d = buildDistractors(answer, 100, Math.random, known20, ['pan', 'comida', 'leche'])
    expect(d).not.toContain('pan')
    expect(d).toContain('comida')
    expect(d).toContain('leche')
  })

  it('maxN ограничивает пул (light — 2, guided — 0)', () => {
    const answer = ['yo', 'como', 'pan']
    expect(buildDistractors(answer, 100, Math.random, known20, [], 2).length).toBeLessThanOrEqual(2)
    expect(buildDistractors(answer, 100, Math.random, known20, [], 0)).toEqual([])
  })

  it('бюджет ширины двух строк соблюдён с семантическими extra', () => {
    const answer = ['yo', 'como', 'pan', 'y', 'queso', 'también']
    const d = buildDistractors(answer, 100, Math.random, known20, ['comida', 'leche', 'queso', 'agua'])
    const width = [...answer, ...d].reduce((s, w) => s + tileWidthPx(w), 0)
    // первые 2 отвлекающие всегда, остальные — в пределах бюджета
    expect(d.length).toBeGreaterThanOrEqual(2)
    if (d.length > 2) {
      const first2 = 2
      const widthFirst2 = [...answer, ...d.slice(0, first2)].reduce((s, w) => s + tileWidthPx(w), 0)
      expect(widthFirst2).toBeLessThanOrEqual(2 * 344)
      expect(width).toBeLessThanOrEqual(2 * 344)
    }
  })
})
