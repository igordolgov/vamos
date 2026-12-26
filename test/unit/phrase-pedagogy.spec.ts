// ============================================================
// test/unit/phrase-pedagogy.spec.ts — педагогические поля схемы
// (запрос «Педагогическая психология: что улучшить в schema.ts
// и templates.ts»):
// 1) коммуникативная функция у каждого шаблона (CEFR): резолвер
//    шаблон > группа; GROUP_FUNCTION покрывает все группы;
// 2) трудность независимо от урока (урок ≠ трудность, Vygotsky);
// 3) контрастные заметки и пары (Lado): id пар существуют,
//    у контрастной группы есть заметка;
// 4) worked example (Sweller/Renkl): guidedFill собирает каноничную
//    фразу из выученных слов и никогда не ломает сборку;
// 5) fading подсказок (stripRuHints): служебные скобки скрываются,
//    смысловые скобки переводов остаются.
// ============================================================

import { describe, it, expect } from 'vitest'
import { allTemplates } from '../../shared/phrases/templates'
import {
  GROUP_FUNCTION,
  PHRASE_FUNCTIONS,
  PHRASE_GROUPS,
  type Template,
} from '../../shared/phrases/schema'
import {
  constructorPools,
  templateFunction,
  templateSituation,
  templateDifficulty,
  generateWorkedExample,
  generateRandomPhrase,
  functionsOf,
  emptyBuffers,
} from '../../shared/phrases/constructor'
import { guidedFill } from '../../shared/phrases/engine'
import { stripRuHints } from '../../shared/phrases/ru'
import { ALL_WORDS } from '../../shared/data/words'

const templateOf = (id: string): Template => {
  const t = allTemplates().find((x) => x.id === id)
  if (!t) throw new Error(`нет шаблона ${id}`)
  return t
}

const KNOWN_ALL = new Set(ALL_WORDS.map((w) => w.id))
const KNOWN_EMPTY = new Set<string>()

const functionIds = new Set(PHRASE_FUNCTIONS.map((f) => f.id))

describe('коммуникативная функция (CEFR, раздел 7 ревью)', () => {
  it('GROUP_FUNCTION покрывает все группы фраз', () => {
    for (const g of PHRASE_GROUPS) expect(GROUP_FUNCTION[g], g).toBeDefined()
  })

  it('у каждого шаблона резолвится функция из PHRASE_FUNCTIONS', () => {
    for (const t of allTemplates()) {
      expect(functionIds.has(templateFunction(t)), `${t.id}: ${templateFunction(t)}`).toBe(true)
    }
  })

  it('свой function шаблона > функция группы', () => {
    // группа «модальные глаголы» → action, но ir a — планы
    expect(templateFunction(templateOf('t-pron-ir-a-inf'))).toBe('plans')
    expect(templateFunction(templateOf('t-vamos-a-inf'))).toBe('plans')
    expect(templateFunction(templateOf('t-vamos-a-place'))).toBe('plans')
    // группа «страны» → description, поездка в страну — планы
    expect(templateFunction(templateOf('t-pais-ir'))).toBe('plans')
    expect(templateFunction(templateOf('t-pais-ser-de'))).toBe('description')
    // группа «числа и время» → time, владение количеством — описание
    expect(templateFunction(templateOf('t-pron-tener-num'))).toBe('description')
    expect(templateFunction(templateOf('t-hace-tiempo'))).toBe('narration')
    // группа «цены и часы» → cafe, время на часах — time
    expect(templateFunction(templateOf('t-es-la-hora'))).toBe('time')
    expect(templateFunction(templateOf('t-cuesta-num'))).toBe('cafe')
    // распорядок дня: возвратные → routine по группе, almuerzo — то же
    expect(templateFunction(templateOf('t-refl-hora'))).toBe('routine')
    expect(templateFunction(templateOf('t-almuerzo-hora'))).toBe('routine')
  })

  it('functionsOf возвращает только представленные функции в порядке PHRASE_FUNCTIONS', () => {
    const pools = constructorPools('a1', KNOWN_ALL)
    const tiles = pools.statement.map((tpl) => ({ template: tpl }))
    const fns = functionsOf(tiles)
    expect(fns.length).toBeGreaterThan(0)
    const order = PHRASE_FUNCTIONS.map((f) => f.id)
    const idx = fns.map((f) => order.indexOf(f.id))
    expect([...idx].sort((a, b) => a - b)).toEqual(idx)
  })

  it('ситуация общения: шаблон > группа (кафе, здоровье, транспорт)', () => {
    expect(templateSituation(templateOf('t-cafe-quiero'))).toBe('cafe')
    expect(templateSituation(templateOf('t-duele'))).toBe('doctor')
    expect(templateSituation(templateOf('t-transport-ir'))).toBe('transport')
    expect(templateSituation(templateOf('t-pron-ser-prof'))).toBeUndefined()
  })
})

describe('трудность независимо от урока (Vygotsky, раздел 4 ревью)', () => {
  it('пустая difficulty → уровень урока (как раньше)', () => {
    expect(templateDifficulty(templateOf('t-pron-v-do'))).toBe('a1')
    expect(templateDifficulty(templateOf('t-subj-want'))).toBe('b1')
    expect(templateDifficulty(templateOf('t-condperf'))).toBe('b2')
  })

  it('явная difficulty переопределяет урок', () => {
    const t = templateOf('t-pron-v-do')
    expect(templateDifficulty({ ...t, lesson: 45, difficulty: 'b1' })).toBe('b1')
    expect(templateDifficulty({ ...t, lesson: 45 })).toBe('a2')
  })
})

describe('контрастивные заметки и пары (Lado, раздел 5 ревью)', () => {
  it('все id в contrastWith существуют', () => {
    const ids = new Set(allTemplates().map((t) => t.id))
    for (const t of allTemplates()) {
      for (const w of t.contrastWith ?? []) expect(ids.has(w), `${t.id} → ${w}`).toBe(true)
    }
  })

  it('у шаблона с contrastGroup есть contrastNote', () => {
    for (const t of allTemplates()) {
      if (t.contrastGroup) expect(t.contrastNote, t.id).toBeDefined()
    }
  })

  it('ser/estar — одна контрастная группа с парными ссылками', () => {
    const serEstar = allTemplates().filter((t) => t.group === 'ser/estar')
    expect(serEstar.length).toBeGreaterThanOrEqual(8)
    for (const t of serEstar) {
      expect(t.contrastGroup).toBe('ser-estar')
      expect(t.contrastNote).toBeDefined()
    }
    // ser ↔ estar: пары ведут на противоположную сторону
    expect(templateOf('t-pron-ser-prof').contrastWith).toContain('t-pron-estar-state')
    expect(templateOf('t-pron-estar-state').contrastWith).toContain('t-pron-ser-adj')
    expect(templateOf('t-pron-estar-place').contrastWith).toContain('t-pais-ser-de')
  })

  it('пары прошедших времён и perfecto/indefinido размечены', () => {
    expect(templateOf('t-past-obj').contrastGroup).toBe('imperf-indef')
    expect(templateOf('t-imp-obj').contrastGroup).toBe('imperf-indef')
    expect(templateOf('t-contr-imp-past').contrastGroup).toBe('imperf-indef')
    expect(templateOf('t-perf-obj').contrastGroup).toBe('perf-indef')
    expect(templateOf('t-past-obj').contrastWith).toContain('t-imp-obj')
  })

  it('ключевые заметки про артикль, hay/tener и gustaría', () => {
    expect(templateOf('t-ser-un-np').contrastNote).toContain('не переводится')
    expect(templateOf('t-hay-noun').contrastNote).toContain('un/una/mucho/poco')
    expect(templateOf('t-pron-tener-noun').contrastWith).toContain('t-hay-noun')
    expect(templateOf('t-gustaria-inf').contrastWith).toContain('t-cafe-quiero')
    expect(templateOf('t-subj-want').contrastNote).toContain('чтобы')
  })
})

describe('worked example: guidedFill (Sweller/Renkl, разделы 2–3 ревью)', () => {
  it('каноничные фразы из guidedDefaults', () => {
    const p1 = generateWorkedExample(templateOf('t-ser-un-np'), KNOWN_ALL, 'aff')!
    expect(p1!.es).toBe('Es un libro')
    expect(p1!.wordIds).toContain('n-libro')

    const p2 = generateWorkedExample(templateOf('t-pron-estar-place'), KNOWN_ALL, 'aff')!
    expect(p2!.es).toBe('Yo estoy en casa')

    const p3 = generateWorkedExample(templateOf('t-pron-estar-state'), KNOWN_ALL, 'aff')!
    expect(p3!.es).toBe('Yo estoy cansado')

    const p4 = generateWorkedExample(templateOf('t-pron-tener-noun'), KNOWN_ALL, 'aff')!
    expect(p4!.es).toBe('Yo tengo una llave')

    const p5 = generateWorkedExample(templateOf('t-pron-ser-prof'), KNOWN_ALL, 'aff')!
    expect(p5!.es).toBe('Yo soy maestro')

    const p6 = generateWorkedExample(templateOf('t-pron-gustar-np'), KNOWN_ALL, 'aff')!
    expect(p6!.wordIds).toContain('n-musica')
    expect(p6!.wordIds).toContain('p-me')
  })

  it('guided не ломает сборку: слово примера не выучено → ось из известного', () => {
    const t = templateOf('t-ser-un-np')
    const known = new Set(['v-ser', 'n-casa'])
    const fill = guidedFill(t, t.guidedDefaults!, known)
    if (fill) {
      const noun = fill['o#noun'] as { id: string }
      expect(noun.id).toBe('n-casa') // единственный известный из оси
    }
    const p = generateWorkedExample(t, known, 'aff')
    if (p) expect(p.wordIds).not.toContain('n-libro')
  })

  it('слово примера вне оси → ось случайна из известных', () => {
    const t = templateOf('t-ser-un-np')
    const fill = guidedFill(t, { 'o#noun': 'n-perro' }, KNOWN_ALL)!
    const noun = fill['o#noun'] as { id: string }
    expect(noun.id).not.toBe('n-perro')
    expect(['n-casa', 'n-mesa', 'n-libro', 'n-llave']).toContain(noun.id)
  })

  it('без guidedDefaults и без выученных слов — null (вызывающий падает на случайную сборку)', () => {
    expect(generateWorkedExample(templateOf('t-qw-que-hora'), KNOWN_ALL, 'qw')).toBeNull()
    expect(generateWorkedExample(templateOf('t-pron-v-prep-np'), KNOWN_ALL, 'aff')).toBeNull()
    expect(generateWorkedExample(templateOf('t-ser-un-np'), KNOWN_EMPTY, 'aff')).toBeNull()
  })

  it('после worked example случайная сборка продолжает работать (буферы не ломаются)', () => {
    const t = templateOf('t-pron-estar-place')
    const recent = emptyBuffers()
    const p = generateWorkedExample(t, KNOWN_ALL, 'aff')!
    expect(p.id).toBeTruthy()
    const p2 = generateRandomPhrase(t, KNOWN_ALL, 'aff', recent)
    expect(p2).not.toBeNull()
    expect(p2!.id).not.toBe(p.id)
  })
})

describe('fading подсказок: stripRuHints (раздел 2 ревью)', () => {
  it('служебные скобки скрываются', () => {
    expect(stripRuHints('Вы (вежл.) работаете')).toBe('Вы работаете')
    expect(stripRuHints('Она ждёт (какой-то) автобус')).toBe('Она ждёт автобус')
    expect(stripRuHints('Суп горячий (сейчас)')).toBe('Суп горячий')
    expect(stripRuHints('(la) mesa')).toBe('mesa')
    expect(stripRuHints('(un) libro')).toBe('libro')
    expect(stripRuHints('вижу его (вин. п)')).toBe('вижу его')
    expect(stripRuHints('курица (мн. ч)')).toBe('курица')
  })

  it('смысловые скобки переводов остаются', () => {
    expect(stripRuHints('курица (мясо)')).toBe('курица (мясо)')
    expect(stripRuHints('быть (постоянный признак)')).toBe('быть (постоянный признак)')
    expect(stripRuHints('zumo (Испания)')).toBe('zumo (Испания)')
    expect(stripRuHints('день (после обеда)')).toBe('день (после обеда)')
  })
})
