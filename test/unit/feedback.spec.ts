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
  sessionSelfNote,
  type AnswerDiff,
  type Scaffold,
  type SelfRating,
} from '../../shared/feedback'
import { DICTS } from '../../shared/i18n'
import { PRAISES, randomPraise } from '../../shared/progress-core'

describe('Классификация промаха', () => {
  it('точное совпадение — exact (до фидбека не доходит, для полноты)', () => {
    expect(classifyTypedDiff('habló', ['habló'])).toBe<AnswerDiff>('exact')
    expect(classifyTypedDiff('  Habló. ', ['habló'])).toBe<AnswerDiff>('exact')
  })

  it('многоточие конструкций — не различие: «Me molesta que» = «me molesta que…» (скриншоты урока 83)', () => {
    // конструкторы хранятся с хвостовым «…» (U+2026); ответ без него
    // и с тремя обычными точками — тот же текст, класс exact, а не
    // «Почти — сверь окончание»
    expect(classifyTypedDiff('Me molesta que', ['me molesta que…'])).toBe<AnswerDiff>('exact')
    expect(classifyTypedDiff('siento que...', ['siento que…'])).toBe<AnswerDiff>('exact')
    expect(classifyTypedDiff('dudo que', ['dudo que…'])).toBe<AnswerDiff>('exact')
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

  it('одна и та же подводка подряд не повторяется: недавние исключаются из мешка', () => {
    // показанная «Ещё не закрепилось — повторим в конце» исключена:
    // остались метка и «сравни» — веса перенормированы на них
    expect(pickWrongLead('far', () => 0.1, ['feedback.softReturn'])).toBe('practice.answerWas')
    expect(pickWrongLead('far', () => 0.9, ['feedback.softReturn'])).toBe('feedback.softCompare')
    // две недавних — остаётся единственный кандидат, бросок ни при чём
    expect(pickWrongLead('far', Math.random, ['feedback.softReturn', 'feedback.softCompare'])).toBe('practice.answerWas')
    expect(pickWrongLead('far', Math.random, ['practice.answerWas', 'feedback.softCompare'])).toBe('feedback.softReturn')
    // исключены все три — мешок полный (защита от пустого bag)
    expect(pickWrongLead('far', () => 0.1, ['practice.answerWas', 'feedback.softReturn', 'feedback.softCompare'])).toBe('practice.answerWas')
  })

  it('похвала: одна и та же подряд не повторяется', () => {
    expect(randomPraise(() => 0)).toBe('¡Correcto!')
    const next = randomPraise(() => 0, '¡Correcto!')
    expect(next).not.toBe('¡Correcto!')
    expect(PRAISES).toContain(next)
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
    // Пунктуация — не буквы: в маску не попадает и точками не считается
    // (ответы-фразы «Активного перевода»: «Oye, ¿qué pasa?»)
    expect(hintMask('oye, ¿qué pasa?')).toBe('O •• Q •• P •••')
    expect(hintMask('¿me trae la cuenta?')).toBe('M • T ••• L • C •••••')
  })
})

describe('Самооценка сессии (SRL, Волна 3)', () => {
  it('«легко» с крепким результатом — подтверждение и планка вверх', () => {
    expect(sessionSelfNote('easy', 90)).toEqual({ key: 'srl.selfEasyHigh', bias: 'up' })
    expect(sessionSelfNote('easy', 80)).toEqual({ key: 'srl.selfEasyHigh', bias: 'up' })
    expect(sessionSelfNote('easy', 60)).toEqual({ key: 'srl.selfEasyMid', bias: 'up' })
  })

  it('«легко» с низкой точностью — бережная калибровка вниз, без приговора', () => {
    expect(sessionSelfNote('easy', 40)).toEqual({ key: 'srl.selfEasyLow', bias: 'down' })
  })

  it('«сложно» с крепким результатом — подтверждение роста, планку не трогаем', () => {
    expect(sessionSelfNote('hard', 90)).toEqual({ key: 'srl.selfHardHigh', bias: null })
  })

  it('«сложно» с прохладным результатом — защита самооценки и помягче', () => {
    expect(sessionSelfNote('hard', 60)).toEqual({ key: 'srl.selfHardMid', bias: 'down' })
    expect(sessionSelfNote('hard', 30)).toEqual({ key: 'srl.selfHardLow', bias: 'down' })
  })

  it('«в самый раз»: крепкий результат — держим темп, слабый — помягче', () => {
    expect(sessionSelfNote('ok', 70)).toEqual({ key: 'srl.selfOkGood', bias: null })
    expect(sessionSelfNote('ok', 50)).toEqual({ key: 'srl.selfOkTough', bias: 'down' })
  })

  it('все восемь калибровочных ключей существуют на обоих языках', () => {
    const ratings: SelfRating[] = ['easy', 'ok', 'hard']
    const keys = [...new Set(ratings.flatMap((r) => [30, 60, 90].map((p) => sessionSelfNote(r, p).key)))]
    expect(keys.length).toBe(8)
    for (const k of keys) {
      expect(DICTS.ru[k]).toBeTruthy()
      expect(DICTS.es[k]).toBeTruthy()
    }
  })

  it('ключи плана и честной метки на обоих языках', () => {
    const keys = [
      'srl.planConj',
      'srl.planActive',
      'srl.tagTitle',
      'srl.knew',
      'srl.guessed',
      'practice.guessQueued',
      'srl.rateTitle',
      'srl.rateEasy',
      'srl.rateOk',
      'srl.rateHard',
    ]
    for (const k of keys) {
      expect(DICTS.ru[k]).toBeTruthy()
      expect(DICTS.es[k]).toBeTruthy()
    }
  })
})
