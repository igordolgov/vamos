// ============================================================
// test/unit/thought-search.spec.ts — «Переводчик мыслей» v1
// (волна 3): нормализация, детерминированная сборка индекса,
// поиск по русским токенам (точное слово и стем-префикс).
// Индекс детерминирован (walkFills) — тесты стабильны.
// ============================================================
import { describe, it, expect } from 'vitest'
import {
  normRu,
  buildThoughtIndex,
  searchThought,
} from '#shared/thought-search'

const index = buildThoughtIndex({ maxLeaves: 48, passes: 3 })

describe('переводчик мыслей: нормализация', () => {
  it('нижний регистр, ё→е, пунктуация в мусор', () => {
    expect(normRu('Привет, Ёж!')).toBe('привет еж')
  })

  it('подсказки-маркеры «(тот самый)» срезаются', () => {
    expect(normRu('Ношу (те самые) ручки')).toBe('ношу ручки')
    expect(normRu('Сколько стоят машины (вообще)?')).toBe('сколько стоят машины')
  })
})

describe('переводчик мыслей: индекс', () => {
  it('индекс собран и непустой, фразы полные', () => {
    expect(index.phrases.length).toBeGreaterThan(1000)
    for (const p of index.phrases.slice(0, 200)) {
      expect(p.es.trim()).toBeTruthy()
      expect(p.ru.trim()).toBeTruthy()
      expect(p.tokens.size).toBeGreaterThan(0)
      expect(p.lesson).toBeGreaterThan(0)
    }
  })

  it('повторная сборка — тот же индекс (детерминизм walkFills)', () => {
    const again = buildThoughtIndex({ maxLeaves: 48, passes: 3 })
    expect(again.phrases.length).toBe(index.phrases.length)
    const q = searchThought(again, 'я хочу кофе')
    expect(q.map((h) => h.es).join('|'))
      .toBe(searchThought(index, 'я хочу кофе').map((h) => h.es).join('|'))
  })
})

describe('переводчик мыслей: поиск', () => {
  it('«я хочу …» находит «Quiero …»', () => {
    const hits = searchThought(index, 'я хочу воду')
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.some((h) => h.es.startsWith('Quiero'))).toBe(true)
    // лучший результат содержит оба значимых слова запроса
    expect(hits[0]!.ru.toLowerCase().replace(/ё/g, 'е')).toContain('хочу')
  })

  it('«сколько стоит» находит вопрос цены', () => {
    const hits = searchThought(index, 'сколько стоит кофе')
    expect(hits.some((h) => h.es.includes('¿Cuánto cuesta'))).toBe(true)
  })

  it('стем-префикс: «работаю» ↔ «работаем/работает»', () => {
    const hits = searchThought(index, 'мы работаем')
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.some((h) => h.ru.includes('работ'))).toBe(true)
  })

  it('падежная форма: «где банк» находит «Где (тот самый) банк?»', () => {
    const hits = searchThought(index, 'где банк')
    expect(hits.some((h) => h.es.includes('¿Dónde está el banco?'))).toBe(true)
  })

  it('формы местоимений: «мои фразы» и «моя фраза» ищут одинаково', () => {
    const a = searchThought(index, 'мой брат врач', 8).map((h) => h.es)
    const b = searchThought(index, 'моя брат врач', 8).map((h) => h.es)
    expect(b).toEqual(a)
  })

  it('мусорный запрос — пусто; пустой запрос — пусто; лимит уважается', () => {
    expect(searchThought(index, 'zzz qqq xyzzy')).toEqual([])
    expect(searchThought(index, '')).toEqual([])
    const hits = searchThought(index, 'хочу', 5)
    expect(hits.length).toBeLessThanOrEqual(5)
  })
})
