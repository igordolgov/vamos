// ============================================================
// test/unit/speech-align.spec.ts — выравнивание произнесённой
// фразы по словам (shared/speech.ts): какое слово эталона
// произнесено (зелёная подсветка), какое нет (красная), какое
// лишнее. «Скажи то же самое», панель «Распознано» в «Сборке».
// ============================================================
import { describe, it, expect } from 'vitest'
import { alignSpokenWords, spokenCompare } from '../../shared/speech'

describe('alignSpokenWords', () => {
  it('точное совпадение: все слова зелёные, лишних нет', () => {
    const { words, extra } = alignSpokenWords('Los sábados escribo', 'Los sábados escribo.')
    expect(words).toEqual([
      { word: 'Los', ok: true },
      { word: 'sábados', ok: true },
      { word: 'escribo', ok: true },
    ])
    expect(extra).toEqual([])
  })

  it('лишнее местоимение-подлежащее: слова эталона зелёные, «yo» — лишнее', () => {
    const { words, extra } = alignSpokenWords('los sábados escribo', 'Yo los sábados escribo')
    expect(words.every((w) => w.ok)).toBe(true)
    expect(extra).toEqual(['Yo'])
  })

  it('опущено местоимение: DP отмечает «yo» пропущенным (не совпало)', () => {
    const { words } = alignSpokenWords('yo quiero hablar', 'quiero comer')
    expect(words).toEqual([
      { word: 'yo', ok: false },
      { word: 'quiero', ok: true },
      { word: 'hablar', ok: false },
    ])
  })

  it('ошибка распознавания в длинном слове (≥5 букв) — прощена, слово зелёное', () => {
    const { words } = alignSpokenWords('yo escribo', 'yo escrivo')
    expect(words.every((w) => w.ok)).toBe(true)
  })

  it('перепутано короткое слово (артикль) — красное, не прощается', () => {
    const { words, extra } = alignSpokenWords('cuanto cuesta el pan', 'cuanto cuesta la pan')
    expect(words.find((w) => w.word === 'el')?.ok).toBe(false)
    expect(words.find((w) => w.word === 'pan')?.ok).toBe(true)
    expect(extra).toEqual(['la'])
  })

  it('перестановка слов: часть зелёных, но фраза не совпала', () => {
    const { words } = alignSpokenWords('los sábados escribo', 'escribo los sábados')
    const okCount = words.filter((w) => w.ok).length
    expect(okCount).toBeGreaterThanOrEqual(2)
    expect(okCount).toBeLessThan(3)
  })

  it('пропущено слово в середине — оно красное, соседние зелёные', () => {
    const { words } = alignSpokenWords('no me gusta el café', 'no me gusta café')
    expect(words.map((w) => w.ok)).toEqual([true, true, true, false, true])
  })

  it('лишнее слово не-местоимение в середине', () => {
    const { words, extra } = alignSpokenWords('quiero hablar', 'quiero no hablar')
    expect(words.every((w) => w.ok)).toBe(true)
    expect(extra).toEqual(['no'])
  })

  it('пустая речь: все слова эталона красные', () => {
    const { words, extra } = alignSpokenWords('los sábados escribo', '')
    expect(words.every((w) => !w.ok)).toBe(true)
    expect(extra).toEqual([])
  })

  it('русский: прощённая ошибка в длинном слове', () => {
    const { words } = alignSpokenWords('я работаю в школе', 'я работаю в школк')
    expect(words.every((w) => w.ok)).toBe(true)
  })

  it('цифры в речи раскрыты в слова: «30» совпадает с «treinta»', () => {
    const { words } = alignSpokenWords('tengo treinta años', 'tengo 30 años')
    expect(words.map((w) => w.word)).toEqual(['tengo', 'treinta', 'años'])
    expect(words.every((w) => w.ok)).toBe(true)
  })

  it('ahí/allí — зелёная подсветка при путанице', () => {
    const { words } = alignSpokenWords('el banco está allí', 'el banco está ahí')
    expect(words.every((w) => w.ok)).toBe(true)
  })
})

describe('spokenCompare', () => {
  const CANDIDATES = ['los sábados escribo', 'yo escribo los sábados']

  it('совпадение: matched + все слова зелёные', () => {
    const r = spokenCompare('Los sábados escribo.', CANDIDATES)
    expect(r.matched).toBe('los sábados escribo')
    expect(r.words.every((w) => w.ok)).toBe(true)
    expect(r.extra).toEqual([])
  })

  it('не совпало: слова лучшего кандидата с красными', () => {
    const r = spokenCompare('los sábados leo', CANDIDATES)
    expect(r.matched).toBe(null)
    expect(r.words.find((w) => w.word === 'escribo')?.ok).toBe(false)
    expect(r.words.find((w) => w.word === 'los')?.ok).toBe(true)
  })

  it('несовпадение выбирает лучшего кандидата по числу совпавших слов', () => {
    const r = spokenCompare('yo escribo los lunes', CANDIDATES)
    expect(r.matched).toBe(null)
    // у «yo escribo los sábados» совпадает 3 слова, у «los sábados escribo» — 2
    expect(r.words.map((w) => w.word)).toEqual(['yo', 'escribo', 'los', 'sábados'])
    expect(r.words.find((w) => w.word === 'sábados')?.ok).toBe(false)
    expect(r.extra).toEqual(['lunes'])
  })

  it('совпадение при цифрах в речи («Cuesta 30 dólares»)', () => {
    const r = spokenCompare('Cuesta 30 dolares', ['Cuesta treinta dólares'])
    expect(r.matched).toBe('Cuesta treinta dólares')
    expect(r.words.every((w) => w.ok)).toBe(true)
    expect(r.extra).toEqual([])
  })
})
