// ============================================================
// test/unit/feedback.spec.ts — вероятностная обратная связь
// (shared/feedback.ts): классификация промаха по разнице с
// эталоном и вероятностная подводка к верному ответу.
// ============================================================

import { describe, it, expect } from 'vitest'
import { classifyTypedDiff, pickWrongLead, type AnswerDiff } from '../../shared/feedback'
import { DICTS } from '../../shared/i18n'

describe('Классификация промаха', () => {
  it('точное совпадение — exact (до фидбека не доходит, для полноты)', () => {
    expect(classifyTypedDiff('habló', ['habló'])).toBe<AnswerDiff>('exact')
    expect(classifyTypedDiff('  Habló. ', ['habló'])).toBe<AnswerDiff>('exact')
  })

  it('расходятся только ударения — accent', () => {
    expect(classifyTypedDiff('camino', ['caminó'])).toBe<AnswerDiff>('accent')
    expect(classifyTypedDiff('levantate', ['levántate'])).toBe<AnswerDiff>('accent')
  })

  it('основа совпадает, расходится конец — ending (окончание несёт лицо/время)', () => {
    expect(classifyTypedDiff('hablo', ['hable'])).toBe<AnswerDiff>('ending')
    expect(classifyTypedDiff('vivo', ['vive'])).toBe<AnswerDiff>('ending')
    expect(classifyTypedDiff('quiere', ['quiero'])).toBe<AnswerDiff>('ending')
    // запретная ось: ввод с частицей «no» против эталона без неё
    expect(classifyTypedDiff('no hablo', ['hable', 'no hable'])).toBe<AnswerDiff>('ending')
  })

  it('мульти-слово: различается одно слово на концах — ending', () => {
    expect(classifyTypedDiff('buenas tardes', ['buenos tardes'])).toBe<AnswerDiff>('ending')
    expect(classifyTypedDiff('muchos años', ['mucho años'])).toBe<AnswerDiff>('ending')
  })

  it('малая правка не на хвосте — near («пара букв не сходится»)', () => {
    // дифтонг основы: dormo → duermo, encuentro → encontro
    expect(classifyTypedDiff('dormo', ['duermo'])).toBe<AnswerDiff>('near')
    expect(classifyTypedDiff('encuentro', ['encontro'])).toBe<AnswerDiff>('near')
  })

  it('далёкий текст — far: направляющей нет, тон выбирает подводка', () => {
    expect(classifyTypedDiff('eres', ['soy'])).toBe<AnswerDiff>('far')
    expect(classifyTypedDiff('tengo', ['tiene'])).toBe<AnswerDiff>('far')
    expect(classifyTypedDiff('perro', ['gato'])).toBe<AnswerDiff>('far')
    expect(classifyTypedDiff('', ['hable'])).toBe<AnswerDiff>('far')
  })

  it('берётся самый информативный класс из допустимых эталонов', () => {
    // против 'hable' — ending, против 'hablo'-в-другом-лице тоже;
    // далёкий эталон не портит класс
    expect(classifyTypedDiff('hablas', ['hable', 'habla'])).toBe<AnswerDiff>('ending')
    expect(classifyTypedDiff('camino', ['caminó', 'perdón'])).toBe<AnswerDiff>('accent')
  })
})

describe('Вероятностная подводка к верному ответу', () => {
  it('направляющие классы показываются всегда — не случайны', () => {
    for (let i = 0; i < 20; i++) {
      expect(pickWrongLead('ending', Math.random)).toBe('feedback.diffEnding')
      expect(pickWrongLead('near', Math.random)).toBe('feedback.diffNear')
    }
  })

  it('без классификации — вероятностный тон: метка / мягкая / сравнение', () => {
    expect(pickWrongLead('far', () => 0.1)).toBe('practice.answerWas')
    expect(pickWrongLead('far', () => 0.49)).toBe('practice.answerWas')
    expect(pickWrongLead('far', () => 0.5)).toBe('feedback.softReturn')
    expect(pickWrongLead('far', () => 0.74)).toBe('feedback.softReturn')
    expect(pickWrongLead('far', () => 0.75)).toBe('feedback.softCompare')
    expect(pickWrongLead('far', () => 0.9)).toBe('feedback.softCompare')
    expect(pickWrongLead('accent', () => 0.3)).toBe('practice.answerWas')
  })
})

describe('Словари: ключи подводок на обоих языках', () => {
  it('ru и es содержат все ключи feedback.*', () => {
    const keys = ['feedback.diffEnding', 'feedback.diffNear', 'feedback.softReturn', 'feedback.softCompare']
    for (const k of keys) {
      expect(DICTS.ru[k]).toBeTruthy()
      expect(DICTS.es[k]).toBeTruthy()
    }
  })
})
