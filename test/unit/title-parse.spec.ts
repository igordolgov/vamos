// ============================================================
// test/unit/title-parse.spec.ts — разбор названий конструкций
// конструктора на пилюли (shared/phrases/title-parsed.ts,
// запрос пользователя: «части речи в виде раскрашенных пилюль…
// главное чтобы всё вмещалось в одну строку»):
// 1) инвариант реконструкции по всем шаблонам — при разборе
//    не теряется ни один символ названия;
// 2) части речи — свои цвета (та же легенда, что у собранной
//    фразы: глагол красный, существительное синее…);
// 3) семантические слоты — серые (подставится слово);
// 4) фиксированные слова и пометы — без пилюли.
// ============================================================

import { describe, it, expect } from 'vitest'
import { parseTemplateTitle, type TitlePartKind } from '../../shared/phrases/title-parsed'
import { allTemplates } from '../../shared/phrases/templates'

const kinds = (title: string): TitlePartKind[] => parseTemplateTitle(title).map((p) => p.kind)

const texts = (title: string): string[] => parseTemplateTitle(title).map((p) => p.text)

describe('parseTemplateTitle', () => {
  it('инвариант: склейка частей без пробелов восстанавливает название (все шаблоны)', () => {
    for (const t of allTemplates()) {
      const rebuilt = parseTemplateTitle(t.title)
        .map((p) => p.text)
        .join('')
        .replace(/\s+/g, '')
      expect(rebuilt, t.title).toBe(t.title.replace(/\s+/g, ''))
      // ни одна часть не пустая и не состоит из пробелов
      for (const p of parseTemplateTitle(t.title)) expect(p.text.trim().length).toBeGreaterThan(0)
    }
  })

  it('в структурных названиях (кириллица вне помет) есть пилюля — POS или слот', () => {
    // шесть фиксированных формул без подставляемых слотов: часть
    // речи там нет — глосса/помет или готовая фраза целиком
    const NO_PILL = new Set([
      'llover / nevar (дождь, снег)',
      'погода (indefinido)',
      'приветствие: Hola',
      'вежливое слово: Gracias',
      'ответ: Bien, gracias',
      'dije que + condicional (будущее в прошлом)',
    ])
    for (const t of allTemplates()) {
      if (!/[а-яё]/i.test(t.title) || NO_PILL.has(t.title)) continue
      const ks = kinds(t.title)
      expect(ks.some((k) => k !== 'plain' && k !== 'sep'), t.title).toBe(true)
    }
  })

  it('пример пользователя: «существит. + estar + en + место» — синяя пилюля и серый слот', () => {
    expect(kinds('существит. + estar + en + место')).toEqual([
      'noun',
      'sep',
      'plain',
      'sep',
      'plain',
      'sep',
      'slot',
    ])
    expect(texts('существит. + estar + en + место')).toEqual([
      'существит.',
      '+',
      'estar',
      '+',
      'en',
      '+',
      'место',
    ])
  })

  it('пары ser/estar не спутать: местоимение — янтарная, прилагат. — фиолетовая', () => {
    expect(kinds('местоимение + ser + прилагат. + существит.')).toEqual([
      'pronoun',
      'sep',
      'plain',
      'sep',
      'adj',
      'sep',
      'noun',
    ])
  })

  it('глагольные формы — красные: инфинитив, возвратный, модальный, повелительное, причастие', () => {
    expect(kinds('местоимение + возвратный глагол + a la(s) + час')).toEqual([
      'pronoun',
      'sep',
      'verb',
      'sep',
      'plain',
      'sep',
      'slot',
    ])
    expect(kinds('местоимение + модальный глагол + инфинитив')).toEqual([
      'pronoun',
      'sep',
      'verb',
      'sep',
      'verb',
    ])
    expect(kinds('No + повелительное (Вы) + наречие')).toEqual([
      'plain',
      'sep',
      'verb',
      'sep',
      'adverb',
    ])
    expect(kinds('местоимение + haber + причастие + существит.')).toEqual([
      'pronoun',
      'sep',
      'plain',
      'sep',
      'verb',
      'sep',
      'noun',
    ])
    expect(kinds('местоимение + tener + числительное + существит.')).toEqual([
      'pronoun',
      'sep',
      'plain',
      'sep',
      'noun',
      'sep',
      'noun',
    ])
  })

  it('«наречие образа действия» — длинная метка раньше «наречие»', () => {
    expect(kinds('местоимение + глагол + наречие образа действия')).toEqual([
      'pronoun',
      'sep',
      'verb',
      'sep',
      'adverb',
    ])
  })

  it('пометы остаются вне пилюли: (e → ie), (заказ), вопросительный знак', () => {
    expect(texts('местоимение + preferir + существит. (e → ie)')).toEqual([
      'местоимение',
      '+',
      'preferir',
      '+',
      'существит.',
      ' (e → ie)',
    ])
    expect(kinds('pido + существит. (заказ)')).toEqual(['plain', 'sep', 'noun', 'plain'])
    expect(texts('¿Dónde está + существит.?')).toEqual([
      '¿Dónde está',
      '+',
      'существит.',
      '?',
    ])
    // квалификатор после повелительного — вне пилюли
    expect(texts('повелительное (ты), без дополнения')).toEqual([
      'повелительное (ты)',
      ', без дополнения',
    ])
  })

  it('граница метки: «глагол» не матчится внутри русских слов', () => {
    // выдуманное слово с корнем «глагол» не разбивается на пилюлю
    expect(kinds('глаголоведение')).toEqual(['slot'])
  })

  it('чисто испанские названия — без пилюль', () => {
    expect(kinds('Hola, ¿qué tal?')).toEqual(['plain'])
    expect(kinds('La cuenta, por favor')).toEqual(['plain'])
    expect(kinds('Mucho gusto + ¿cómo te llamas?')).toEqual(['plain', 'sep', 'plain'])
  })
})
