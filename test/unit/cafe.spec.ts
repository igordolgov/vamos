// ============================================================
// test/unit/cafe.spec.ts — урок 39 «В кафе и магазине»:
// сценарные фразы «Quiero un café», «Pido un menú», «¿Tiene agua?»,
// «La cuenta, por favor»; изоляция сценарных слов от общих пулов.
// ============================================================

import { describe, it, expect } from 'vitest'
import {
  allTemplates,
  GENERIC_NOUNS,
  SCENARIO_NOUN_IDS,
  CAFE_ORDER_NOUNS,
} from '../../shared/phrases/templates'
import { enumerateTemplate } from '../../shared/phrases/engine'
import { getWord, ALL_WORDS } from '../../shared/data/words'
import type { Fill, PhraseKind } from '../../shared/phrases/schema'

const T = (id: string) => {
  const t = allTemplates().find((x) => x.id === id)
  expect(t, 'шаблон ' + id).toBeTruthy()
  return t!
}

const phrase = (id: string, fill: Fill, kind: PhraseKind = 'aff') => {
  const t = T(id)
  return { es: t.render(fill, kind), ru: t.ru(fill, kind) }
}

const orderFill = (nounId: string, detId: string | null) =>
  ({
    'o#noun': getWord(nounId),
    ...(detId ? { 'o#det': getWord(detId) } : {}),
  }) as unknown as Fill

describe('Урок 39: словарь сценария', () => {
  it('cuenta и menú на месте (урок 39)', () => {
    expect(getWord('n-cuenta').lesson).toBe(39)
    expect(getWord('n-cuenta').gender).toBe('f')
    expect(getWord('n-menu').lesson).toBe(39)
    expect(getWord('n-menu').gender).toBe('m')
    expect(getWord('n-menu').es).toBe('menú')
  })

  it('сценарные слова изолированы от общих пулов («Busco la cuenta» — нет)', () => {
    const genericIds = new Set(GENERIC_NOUNS.map((w) => w.id))
    for (const id of SCENARIO_NOUN_IDS) {
      expect(genericIds.has(id), id + ' в GENERIC_NOUNS').toBe(false)
    }
  })

  it('пул заказа — еда, напитки и menú; без сценарных «служебных» слов', () => {
    const ids = CAFE_ORDER_NOUNS.map((w) => w.id)
    expect(ids).toContain('n-cafe')
    expect(ids).toContain('n-menu')
    expect(ids).not.toContain('n-cuenta') // cuenta только в фиксированной фразе
    // пул состоит только из food/drink + menú
    const odd = CAFE_ORDER_NOUNS.filter(
      (w) => w.id !== 'n-menu' && w.nounClass !== 'food' && w.nounClass !== 'drink',
    )
    expect(odd.map((w) => w.id)).toEqual([])
  })
})

describe('Сценарные шаблоны кафе/магазина', () => {
  it('Quiero un café — заказ с un/una (урок 39, группа «кафе и магазин»)', () => {
    const t = T('t-cafe-quiero')
    expect(t.lesson).toBe(39)
    expect(t.group).toBe('кафе и магазин')
    expect(phrase('t-cafe-quiero', orderFill('n-cafe', 'd-un'))).toEqual({
      es: 'Quiero un café',
      ru: 'Я хочу (какой-то) кофе',
    })
    expect(phrase('t-cafe-quiero', orderFill('n-cerveza', 'd-una'))).toEqual({
      es: 'Quiero una cerveza',
      ru: 'Я хочу (какое-то) пиво',
    })
  })

  it('Quiero: отрицание без артикля и предложение («¿Quieres un café?»)', () => {
    // в отрицании un/una отпадает (правило генерического отрицания):
    // «Я не хочу кофе» → «No quiero café»
    expect(phrase('t-cafe-quiero', orderFill('n-cafe', 'd-un'), 'neg')).toEqual({
      es: 'No quiero café',
      ru: 'Я не хочу кофе',
    })
    expect(phrase('t-cafe-quiero', orderFill('n-cafe', 'd-un'), 'yesno')).toEqual({
      es: '¿Quieres un café?',
      ru: 'Хочешь (какой-то) кофе?',
    })
  })

  it('Pido un menú — pedir (e→i) в заказе; «меню» — с.р. в подсказке', () => {
    expect(phrase('t-cafe-pido', orderFill('n-menu', 'd-un'))).toEqual({
      es: 'Pido un menú',
      ru: 'Я заказываю (какое-то) меню',
    })
    expect(phrase('t-cafe-pido', orderFill('n-cafe', 'd-un'), 'neg')).toEqual({
      es: 'No pido café',
      ru: 'Я не заказываю кофе',
    })
  })

  it('подсказка согласуется с русским родом, не с испанским: un menú → «(какое-то)»', () => {
    // el menú — м.р. в испанском, но «меню» — с.р. по-русски:
    // «Хочешь (какое-то) меню?», не «(какой-то)»
    expect(phrase('t-cafe-quiero', orderFill('n-menu', 'd-un'), 'yesno')).toEqual({
      es: '¿Quieres un menú?',
      ru: 'Хочешь (какое-то) меню?',
    })
    expect(getWord('n-menu').ruGender).toBe('n')
  })

  it('¿Tiene agua? — вопрос без артикля, «У вас есть …?»', () => {
    const t = T('t-cafe-tiene')
    expect(t.variants).toEqual(['yesno'])
    expect(phrase('t-cafe-tiene', orderFill('n-agua', null), 'yesno')).toEqual({
      es: '¿Tiene agua?',
      ru: 'У вас есть вода?',
    })
    expect(phrase('t-cafe-tiene', orderFill('n-menu', null), 'yesno')).toEqual({
      es: '¿Tiene menú?',
      ru: 'У вас есть меню?',
    })
    expect(phrase('t-cafe-tiene', orderFill('n-pan', null), 'yesno')).toEqual({
      es: '¿Tiene pan?',
      ru: 'У вас есть хлеб?',
    })
  })

  it('La cuenta, por favor — фиксированная фраза', () => {
    const t = T('t-cafe-cuenta')
    expect(t.units).toEqual([])
    expect(t.variants).toEqual(['aff'])
    expect(phrase('t-cafe-cuenta', {} as Fill)).toEqual({
      es: 'La cuenta, por favor',
      ru: 'Счёт, пожалуйста',
    })
  })

  it('в заказе нет el/la и количества; un/una — только вне отрицания', () => {
    // detFilter пропускает только неопределённый артикль — проверяем
    // перечислением: утверждение/вопрос содержат un/una, ни el/la/mucho;
    // отрицание — голая форма («No quiero café»)
    const known = new Set(ALL_WORDS.map((w) => w.id))
    const { phrases } = enumerateTemplate(T('t-cafe-quiero'), known, 0, 2000)
    expect(phrases.length).toBeGreaterThan(0)
    for (const p of phrases) {
      const neg = /^No\s/.test(p.es)
      expect(/\b(un|una)\b/.test(p.es), p.es).toBe(!neg)
      expect(/\b(el|la|los|las|mucho|poco)\b/.test(p.es), p.es).toBe(false)
    }
  })
})
