// ============================================================
// test/unit/speech-match.spec.ts — нечёткая сверка произнесённой
// фразы с ответом (shared/speech.ts): без диакритики/пунктуации,
// ± местоимение-подлежащее, одна ошибка распознавания в длинном
// слове; артикль/порядок слов/лишнее слово НЕ прощаются.
// ============================================================
import { describe, it, expect } from 'vitest'
import { normalizePhrase, levenshtein, spokenMatchesAnswer } from '../../shared/speech'

describe('normalizePhrase', () => {
  it('нижний регистр + диакритика убрана', () => {
    expect(normalizePhrase('Los Sábados')).toBe('los sabados')
    expect(normalizePhrase('Miércoles')).toBe('miercoles')
    expect(normalizePhrase('Año')).toBe('ano')
  })

  it('пунктуация → пробел, пробелы схлопнуты', () => {
    expect(normalizePhrase('¿Cuánto cuesta el pan?')).toBe('cuanto cuesta el pan')
    expect(normalizePhrase('Los sábados escribo.')).toBe('los sabados escribo')
    expect(normalizePhrase('  dos   palabras  ')).toBe('dos palabras')
  })
})

describe('levenshtein', () => {
  it('базовые расстояния', () => {
    expect(levenshtein('escribo', 'escribo')).toBe(0)
    expect(levenshtein('escrivo', 'escribo')).toBe(1)
    expect(levenshtein('el', 'los')).toBe(3)
    expect(levenshtein('', 'abc')).toBe(3)
  })
})

describe('spokenMatchesAnswer — принятые фразы', () => {
  const ANSWER = ['los sábados escribo']

  it('точное совпадение с пунктуацией и диакритикой', () => {
    expect(spokenMatchesAnswer('Los sábados escribo.', ANSWER)).toBe('los sábados escribo')
  })

  it('распознавание потеряло ударение', () => {
    expect(spokenMatchesAnswer('los sabados escribo', ANSWER)).toBe('los sábados escribo')
  })

  it('лишнее местоимение-подлежащее («Yo…»)', () => {
    expect(spokenMatchesAnswer('Yo los sábados escribo', ANSWER)).toBe('los sábados escribo')
  })

  it('опущено местоимение-подлежащее', () => {
    expect(spokenMatchesAnswer('quiero hablar', ['yo quiero hablar'])).toBe('yo quiero hablar')
    expect(spokenMatchesAnswer('tu eres alto', ['eres alto'])).toBe('eres alto')
  })

  it('одна ошибка распознавания в слове от 5 букв («escrivo»)', () => {
    expect(spokenMatchesAnswer('los sábados escrivo', ANSWER)).toBe('los sábados escribo')
  })

  it('совпадение с alt-вариантом', () => {
    const cands = ['los sábados escribo', 'los sábados yo escribo']
    expect(spokenMatchesAnswer('los sábados yo escribo', cands)).toBe('los sábados yo escribo')
  })

  it('русский язык: местоимение ± (lang=ru)', () => {
    expect(spokenMatchesAnswer('работаю', ['я работаю'], 'ru')).toBe('я работаю')
    expect(spokenMatchesAnswer('я работаю', ['работаю'], 'ru')).toBe('работаю')
  })
})

describe('spokenMatchesAnswer — отклонённые фразы', () => {
  const ANSWER = ['los sábados escribo']

  it('неверный артикль (ошибка, которую упражнение учит)', () => {
    expect(spokenMatchesAnswer('El sábado escribo', ANSWER)).toBeNull()
  })

  it('лишнее слово — не местоимение', () => {
    expect(spokenMatchesAnswer('los sábados muy escribo', ANSWER)).toBeNull()
  })

  it('перестановка слов', () => {
    expect(spokenMatchesAnswer('los escribo sábados', ANSWER)).toBeNull()
  })

  it('другой день недели', () => {
    expect(spokenMatchesAnswer('los domingos escribo', ANSWER)).toBeNull()
  })

  it('пустая/мусорная строка', () => {
    expect(spokenMatchesAnswer('', ANSWER)).toBeNull()
    expect(spokenMatchesAnswer('???', ANSWER)).toBeNull()
  })

  it('короткое слово не прощается (el ≠ en)', () => {
    expect(spokenMatchesAnswer('en sábados escribo', ANSWER)).toBeNull()
  })
})
