// ============================================================
// test/unit/feedback.spec.ts — вероятностная обратная связь
// (shared/feedback.ts): классификация промаха по разнице с
// эталоном и вероятностная подводка к верному ответу.
// ============================================================

import { describe, it, expect } from 'vitest'
import {
  classifyTypedDiff,
  pickWrongLead,
  scaffoldLevel,
  hintSuffix,
  hintMask,
  type AnswerDiff,
  type Scaffold,
} from '../../shared/feedback'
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
  it('ключи лестницы опор на обоих языках', () => {
    const keys = ['practice.hint', 'practice.hintMore', 'practice.hintLen', 'conj.hintEnding', 'conj.hintNoEnd']
    for (const k of keys) {
      expect(DICTS.ru[k]).toBeTruthy()
      expect(DICTS.es[k]).toBeTruthy()
    }
  })
})

describe('Лестница опор (ZPD, Волна 2)', () => {
  it('серия верных постепенно снимает опору: full → light → none', () => {
    expect(scaffoldLevel(0)).toBe<Scaffold>('full')
    expect(scaffoldLevel(1)).toBe<Scaffold>('full')
    expect(scaffoldLevel(2)).toBe<Scaffold>('light')
    expect(scaffoldLevel(3)).toBe<Scaffold>('light')
    expect(scaffoldLevel(4)).toBe<Scaffold>('none')
    expect(scaffoldLevel(10)).toBe<Scaffold>('none')
  })

  it('подсказка-окончание направляет, не раскрывая ответ', () => {
    expect(hintSuffix('habló')).toBe('-ó')
    expect(hintSuffix('hable')).toBe('-le')
    expect(hintSuffix('trabajará')).toBe('-á')
    // коротким словам — только последняя буква: две из трёх — это ответ
    expect(hintSuffix('soy')).toBe('-y')
    expect(hintSuffix('ir')).toBe('-r')
    expect(hintSuffix('')).toBe('')
  })

  it('маска показывает скелет формы: первая буква слова + точки', () => {
    expect(hintMask('habló')).toBe('H ••••')
    expect(hintMask('no hables')).toBe('N • H •••••')
    expect(hintMask('soy')).toBe('S ••')
    expect(hintMask('a')).toBe('A')
    expect(hintMask('  ')).toBe('')
  })
})
