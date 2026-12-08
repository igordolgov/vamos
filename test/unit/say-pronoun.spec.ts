// ============================================================
// test/unit/say-pronoun.spec.ts — «Скажи вслух»: пропущенное
// подлежащее-местоимение не отменяет верный ответ (жалоба:
// «не засчитывается за верный ответ, если я не сказал
// местоимение — но по смыслу всё было понятно и без него»).
//
// Два слоя терпимости:
// 1) сверка речи (shared/speech.ts) — однозначные формы
//    (ella/usted/…) прощаются в любой позиции;
// 2) варианты упражнения (sayExercise) — для микрофона вариант
//    с опущенным ЛЮБЫМ подлежащим (в том числе él/tú, чьи формы
//    совпадают с артиклем/притяжательным и потому не прощаются
//    «вслепую»); набор с клавиатуры остаётся строгим.
// ============================================================

import { describe, expect, it } from 'vitest'
import { sayExercise } from '../../shared/practice'
import { getWord } from '../../shared/data/words'
import { PERSON_QUALITY_ADJECTIVES } from '../../shared/phrases/templates'
import { spokenCompare } from '../../shared/speech'
import type { Fill } from '../../shared/phrases/schema'

describe('Скажи вслух: опущенное подлежащее-местоимение', () => {
  // «¿Dónde estuvo él?» — местоимение ПОСЛЕ глагола: «вслепую» сверка
  // его не прощает (él = «el» артикля), нужен вариант упражнения
  it('él после глагола: вариант для микрофона есть, для набора — нет', () => {
    const fill: Fill = { s: getWord('p-el') }
    const ex = sayExercise(fill, 't-qw-donde-estar-past', 'qw')
    expect(ex.answerEs).toBe('¿Dónde estuvo él?')
    expect(ex.altAnswers).toContain('dónde estuvo')
    // письмо строго: опущенный él не поощряем
    expect(ex.altTypeAnswers ?? []).not.toContain('dónde estuvo')
    // сквозной путь QuizSay: распознано «¿Dónde estuvo?» — принято
    const candidates = [ex.answerEs ?? '', ...(ex.altAnswers ?? [])]
    expect(spokenCompare('¿Dónde estuvo?', candidates).matched).not.toBeNull()
  })

  it('usted после глагола («¿Dónde vive usted?»): и в сверке, и в вариантах', () => {
    // однозначная форма — сверка речи прощает и без вариантов упражнения
    expect(spokenCompare('¿Dónde vive?', ['¿Dónde vive usted?']).matched).not.toBeNull()
  })

  it('tú перед глаголом: однозначная форма — вариант и для микрофона, и для набора', () => {
    const adj = PERSON_QUALITY_ADJECTIVES[0]!
    const fill: Fill = { s: getWord('p-tu'), adj }
    const ex = sayExercise(fill, 't-pron-ser-adj', 'aff')
    const dropped = ex.altAnswers?.find((a) => !a.startsWith('tu ') && a.startsWith('eres '))
    expect(dropped).toBeTruthy()
    // eres — форма только у tú: в письме пропуск допустим как раньше
    expect(ex.altTypeAnswers).toContain(dropped)
  })

  it('él перед глаголом («Él es alto»): для микрофона вариант есть, для набора — нет', () => {
    const adj = PERSON_QUALITY_ADJECTIVES[0]!
    const fill: Fill = { s: getWord('p-el'), adj }
    const ex = sayExercise(fill, 't-pron-ser-adj', 'aff')
    expect(ex.answerEs).toBe(`Él es ${adj.adj!.m}`)
    expect(ex.altAnswers).toContain(`es ${adj.adj!.m}`)
    expect(ex.altTypeAnswers ?? []).not.toContain(`es ${adj.adj!.m}`)
  })
})
