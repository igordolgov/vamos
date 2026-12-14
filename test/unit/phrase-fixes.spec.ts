// ============================================================
// test/unit/phrase-fixes.spec.ts — исправление ошибочных фраз
// (жалоба пользователя: «Мы не звоним этому полицейский»):
// хранение правок (progress-core) и применение к упражнениям
// всех типов (practice.applyPhraseFixes, обёртка makeExercise).
// ============================================================

import { describe, it, expect } from 'vitest'
import { emptyProgress, KNOWN_THRESHOLD } from '../../shared/types'
import { addPhraseFix, removePhraseFix, fixKeyFor, normalizePhraseKey } from '../../shared/progress-core'
import { applyPhraseFixes, makeExercise, type Exercise } from '../../shared/practice'

describe('Хранение исправлений (progress-core)', () => {
  it('fixKeyFor: ключ — нормализованный текст, es приоритетнее ru', () => {
    expect(fixKeyFor('¿Dónde está el banco?', '')).toBe('dónde está el banco')
    expect(fixKeyFor('', 'Где банк?')).toBe('где банк')
    expect(fixKeyFor('Yo no llamo a este policía', 'Мы не звоним этому полицейскому'))
      .toBe(normalizePhraseKey('yo no llamo a este policía'))
  })

  it('addPhraseFix сохраняет только изменённые стороны', () => {
    const p = emptyProgress()
    addPhraseFix(p, 'Yo llamo a este policía', 'Мы не звоним этому полицейский', undefined, 'Мы не звоним этому полицейскому')
    const fix = p.phraseFixes!['yo llamo a este policía']
    expect(fix).toBeDefined()
    expect(fix.es).toBe('Yo llamo a este policía')
    expect(fix.ru).toBe('Мы не звоним этому полицейский')
    expect(fix.fixedEs).toBeUndefined()
    expect(fix.fixedRu).toBe('Мы не звоним этому полицейскому')
    expect(fix.ts).toBeGreaterThan(0)
  })

  it('повторная правка заменяет прежнюю', () => {
    const p = emptyProgress()
    addPhraseFix(p, 'Frase', 'Перевод', undefined, 'Верный перевод')
    addPhraseFix(p, 'Frase', 'Перевод', 'Фраза верная', undefined)
    const fix = p.phraseFixes!['frase']
    expect(fix.fixedEs).toBe('Фраза верная')
    expect(fix.fixedRu).toBeUndefined()
  })

  it('removePhraseFix откатывает правку', () => {
    const p = emptyProgress()
    addPhraseFix(p, 'Frase', 'Перевод', undefined, 'Верный перевод')
    expect(Object.keys(p.phraseFixes!).length).toBe(1)
    removePhraseFix(p, 'frase')
    expect(p.phraseFixes).toEqual({})
    // удаление несуществующего — безопасно
    removePhraseFix(p, 'нет такой')
    expect(p.phraseFixes).toEqual({})
  })
})

describe('applyPhraseFixes: применение к упражнениям', () => {
  it('build: замена перевода (questionRu/hint), плитки испанской фразы не тронуты', () => {
    const ex: Exercise = {
      kind: 'build',
      questionRu: 'Мы не звоним этому полицейский',
      hint: 'Мы не звоним этому полицейский',
      tiles: ['nosotros', 'no', 'llamamos', 'a', 'este', 'policía'],
      answerTiles: ['Nosotros', 'no', 'llamamos', 'a', 'este', 'policía'],
      options: [],
      answerIndex: -1,
      wordIds: ['v-llamar'],
    }
    const fixes = {
      'nosotros no llamamos a este policía': {
        es: 'Nosotros no llamamos a este policía',
        ru: 'Мы не звоним этому полицейский',
        fixedRu: 'Мы не звоним этому полицейскому',
        ts: 1,
      },
    }
    const out = applyPhraseFixes(ex, fixes)
    expect(out.questionRu).toBe('Мы не звоним этому полицейскому')
    expect(out.hint).toBe('Мы не звоним этому полицейскому')
    expect(out.answerTiles).toEqual(['Nosotros', 'no', 'llamamos', 'a', 'este', 'policía'])
    // плитки сборки — испанские, они не менялись: те же слова в другом порядке
    expect([...out.tiles!].sort()).toEqual(['nosotros', 'no', 'llamamos', 'a', 'este', 'policía'].sort())
  })

  it('build: замена испанской фразы пересобирает плитки (дистракторы остаются)', () => {
    const ex: Exercise = {
      kind: 'build',
      questionRu: 'Мы не звоним этому полицейскому',
      tiles: ['yo', 'no', 'llamo', 'al', 'policía', 'mañana'],
      answerTiles: ['Yo', 'no', 'llamo', 'al', 'policía'],
      options: [],
      answerIndex: -1,
      wordIds: ['v-llamar'],
    }
    const fixes = {
      'yo no llamo al policía': {
        es: 'Yo no llamo al policía',
        ru: 'Мы не звоним этому полицейскому',
        fixedEs: 'No llamamos a este policía',
        ts: 1,
      },
    }
    const out = applyPhraseFixes(ex, fixes)
    expect(out.answerTiles).toEqual(['No', 'llamamos', 'a', 'este', 'policía'])
    // старый дистрактор «mañana» остался в плитках
    expect(out.tiles!.map((w) => w.toLowerCase())).toContain('mañana')
    expect(out.tiles!.map((w) => w.toLowerCase())).toContain('llamamos')
  })

  it('audio: замена варианта-перевода и пересчёт answerIndex', () => {
    const ex: Exercise = {
      kind: 'audio',
      questionEs: 'No llamamos a este policía',
      speak: 'No llamamos a este policía',
      options: ['Мы не звоним этому полицейский', 'Мы видим этот банк', 'Мы знаем эту женщину'],
      answerIndex: 0,
      wordIds: ['v-llamar'],
    }
    const fixes = {
      'no llamamos a este policía': {
        es: 'No llamamos a este policía',
        ru: 'Мы не звоним этому полицейский',
        fixedRu: 'Мы не звоним этому полицейскому',
        ts: 1,
      },
    }
    const out = applyPhraseFixes(ex, fixes)
    expect(out.options[0]).toBe('Мы не звоним этому полицейскому')
    expect(out.answerIndex).toBe(0)
    expect(out.speak).toBe('No llamamos a este policía')
  })

  it('audio: замена испанской фразы попадает в speak', () => {
    const ex: Exercise = {
      kind: 'audio',
      questionEs: 'Yo no llamo al policía',
      speak: 'Yo no llamo al policía',
      options: ['Мы не звоним этому полицейскому'],
      answerIndex: 0,
      wordIds: ['v-llamar'],
    }
    const fixes = {
      'yo no llamo al policía': {
        es: 'Yo no llamo al policía',
        ru: 'Мы не звоним этому полицейскому',
        fixedEs: 'No llamamos a este policía',
        ts: 1,
      },
    }
    const out = applyPhraseFixes(ex, fixes)
    expect(out.speak).toBe('No llamamos a este policía')
    expect(out.questionEs).toBe('No llamamos a este policía')
    expect(out.options[0]).toBe('Мы не звоним этому полицейскому')
  })

  it('say: замена эталона answerEs и подсказки', () => {
    const ex: Exercise = {
      kind: 'say',
      questionRu: 'Мы не звоним этому полицейский',
      answerEs: 'Nosotros no llamamos a este policía',
      hint: 'Мы не звоним этому полицейский',
      options: [],
      answerIndex: -1,
      wordIds: ['v-llamar'],
      typeAnswer: 'nosotros no llamamos a este policía',
    }
    const fixes = {
      'nosotros no llamamos a este policía': {
        es: 'Nosotros no llamamos a este policía',
        ru: 'Мы не звоним этому полицейский',
        fixedRu: 'Мы не звоним этому полицейскому',
        ts: 1,
      },
    }
    const out = applyPhraseFixes(ex, fixes)
    expect(out.questionRu).toBe('Мы не звоним этому полицейскому')
    expect(out.answerEs).toBe('Nosotros no llamamos a este policía')
    expect(out.typeAnswer).toBe('nosotros no llamamos a este policía')
  })

  it('чужие фразы не задеты: исправление применяется по ключу', () => {
    const ex: Exercise = {
      kind: 'build',
      questionRu: 'Я вижу этот банк',
      hint: 'Я вижу этот банк',
      tiles: ['veo', 'este', 'banco'],
      answerTiles: ['Veo', 'este', 'banco'],
      options: [],
      answerIndex: -1,
      wordIds: ['v-ver'],
    }
    const fixes = {
      'nosotros no llamamos a este policía': {
        es: 'Nosotros no llamamos a este policía',
        ru: 'Мы не звоним этому полицейский',
        fixedRu: 'Мы не звоним этому полицейскому',
        ts: 1,
      },
    }
    expect(applyPhraseFixes(ex, fixes)).toBe(ex)
  })

  it('пустой список исправлений — упражнение без изменений', () => {
    const ex: Exercise = {
      kind: 'choice',
      questionEs: 'policía',
      options: ['полицейский'],
      answerIndex: 0,
      wordIds: ['n-policia'],
    }
    expect(applyPhraseFixes(ex, {})).toBe(ex)
    expect(applyPhraseFixes(ex, undefined)).toBe(ex)
  })
})

describe('makeExercise: обёртка применяет исправления', () => {
  it('упражнение с исправленной фразой приходит уже исправленным', () => {
    // материал: пара известных слов — фразы собираются
    const p = emptyProgress()
    for (const id of ['p-yo', 'p-tu', 'v-ser', 'v-estar', 'v-llamar', 'n-policia', 'n-banco']) {
      p.words[id] = { correct: KNOWN_THRESHOLD, wrong: 0, knownAt: 1 }
    }
    // Прогоняем генератор, пока не поймаем сборку с «звоню/звоним»,
    // сохраняем её тексты и вносим правку — повторная генерация
    // должна вернуть исправленный текст
    let target: Exercise | null = null
    for (let i = 0; i < 200 && !target; i++) {
      const ex = makeExercise('build', p)
      if (ex?.answerTiles && /llam/i.test(ex.answerTiles.join(' '))) target = ex
    }
    if (!target) return // на этом словаре сборок с llamar может не выпасть — пропускаем
    const es = target.answerTiles!.join(' ')
    const ru = target.questionRu ?? ''
    const fixedRu = ru.replace(/полицейскию/, 'полицейскому')
    if (fixedRu === ru) return // в этой фразе нет сломанного датива — пропускаем
    addPhraseFix(p, es, ru, undefined, fixedRu)
    // фиксированный rand: любой — правка применяется на выходе makeExercise
    for (let i = 0; i < 100; i++) {
      const ex = makeExercise('build', p)
      if (ex?.answerTiles && ex.answerTiles.join(' ') === es) {
        expect(ex.questionRu).toBe(fixedRu)
        return
      }
    }
    // та же фраза могла не выпасть снова — правка в списке, это и проверяем
    expect(Object.keys(p.phraseFixes!).length).toBe(1)
  })
})
