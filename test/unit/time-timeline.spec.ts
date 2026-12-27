// ============================================================
// test/unit/time-timeline.spec.ts — цветовая линия времени
// (сводный план): единая шкала TENSE_ORDER, полнота разметки
// t.tense у шаблонов времён, резолвер tenseOfPhrase, блоки
// «timeline» в темах справочника про времена, i18n-подписи.
// ============================================================
import { describe, it, expect } from 'vitest'
import { allTemplates } from '../../shared/phrases/templates'
import { TENSE_ORDER, type TenseId } from '../../shared/phrases/schema'
import { tenseOfPhrase } from '../../shared/practice'
import { REFERENCE_TOPICS } from '../../shared/data/reference'
import { RU } from '../../shared/i18n/ru'
import { ES } from '../../shared/i18n/es'

/** Временные группы корпуса: у каждого шаблона — точки на шкале */
const TENSE_GROUPS = [
  'прошедшее время',
  'imperfecto',
  'будущее время',
  'perfecto compuesto',
  'два прошедших',
  'три прошедших',
]

describe('Линия времени: шкала', () => {
  it('пять точек в порядке оси времени: прошлое → presente → futuro', () => {
    expect(TENSE_ORDER).toEqual(['imperfecto', 'indefinido', 'perfecto', 'presente', 'futuro'])
  })

  it('у каждого шаблона временных групп есть tense; значения — из TENSE_ORDER', () => {
    const missing: string[] = []
    for (const t of allTemplates()) {
      if (!TENSE_GROUPS.includes(t.group)) continue
      if (!t.tense?.length) {
        missing.push(t.id)
        continue
      }
      for (const tense of t.tense) {
        expect(TENSE_ORDER).toContain(tense)
      }
    }
    expect(missing, 'шаблоны времён без tense').toEqual([])
  })

  it('вне временных групп tense только у ir a (будущее); subjuntivo — вне шкалы', () => {
    for (const t of allTemplates()) {
      if (t.tense && !TENSE_GROUPS.includes(t.group)) {
        // t-pron-ir-a-inf — план/будущее; остальным с tense вне групп не место
        expect(['t-pron-ir-a-inf', 't-perf-todavia-no']).toContain(t.id)
      }
    }
  })

  it('контрастные шаблоны подсвечивают пару времён', () => {
    expect(tenseOfPhrase('t-contr-imp-past|0.0.0|aff')).toEqual(['imperfecto', 'indefinido'])
    expect(tenseOfPhrase('t-contr-perf-indef|0.0.0.0.0|aff')).toEqual(['perfecto', 'indefinido'])
    expect(tenseOfPhrase('t-contr-antes-ahora|0.0.0|aff')).toEqual(['imperfecto', 'presente'])
  })

  it('tenseOfPhrase: одиночное время, вне шкалы и битый ключ — null', () => {
    expect(tenseOfPhrase('t-past-adv-bare|0.0.0|aff')).toEqual(['indefinido'])
    expect(tenseOfPhrase('t-imp-obj|0.0.0|aff')).toEqual(['imperfecto'])
    expect(tenseOfPhrase('t-fut-adv-bare|0.0.0|aff')).toEqual(['futuro'])
    // subjuntivo — не время на шкале
    expect(tenseOfPhrase('t-subj-want|0|aff')).toBeNull()
    expect(tenseOfPhrase('нет-такого|0|aff')).toBeNull()
    expect(tenseOfPhrase(undefined)).toBeNull()
  })
})

describe('Линия времени: справочник и подписи', () => {
  /** Темы справочника про времена — каждая открывается шкалой */
  const TIMELINE_TOPICS: Array<[string, TenseId[]]> = [
    ['ref-presente', ['presente']],
    ['ref-indefinido', ['indefinido']],
    ['ref-imperfecto', ['imperfecto']],
    ['ref-futuro', ['futuro']],
    ['ref-perfecto', ['perfecto']],
    ['ref-dos-pasados', ['imperfecto', 'indefinido']],
    ['ref-tres-pasados', ['perfecto', 'indefinido']],
  ]

  it('у каждой темы про времена есть блок timeline с корректной подсветкой', () => {
    for (const [id, hl] of TIMELINE_TOPICS) {
      const topic = REFERENCE_TOPICS.find((t) => t.id === id)
      expect(topic, id).toBeTruthy()
      const block = topic!.blocks.find((b) => b.kind === 'timeline')
      expect(block, `timeline-блок в ${id}`).toBeTruthy()
      if (block?.kind === 'timeline') expect(block.highlight).toEqual(hl)
    }
  })

  it('подсветки всех timeline-блоков справочника — валидные времена', () => {
    for (const topic of REFERENCE_TOPICS) {
      for (const b of topic.blocks) {
        if (b.kind === 'timeline' && b.highlight) {
          for (const tense of b.highlight) expect(TENSE_ORDER).toContain(tense)
        }
      }
    }
  })

  it('i18n: заголовок, примечание и метка каждого времени — в обеих локалях', () => {
    for (const dict of [RU, ES] as const) {
      expect(dict['timeline.title']).toBeTruthy()
      expect(dict['timeline.note']).toBeTruthy()
      for (const tense of TENSE_ORDER) {
        expect(dict[`timeline.t.${tense}`], `${tense} в ${dict === RU ? 'ru' : 'es'}`).toBeTruthy()
      }
    }
  })
})
