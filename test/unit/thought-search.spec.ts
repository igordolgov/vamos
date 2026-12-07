// ============================================================
// test/unit/thought-search.spec.ts — «Переводчик мыслей» v2:
// нормализация, детерминированная сборка индекса, поиск по
// русским токенам (точное слово и стем-префикс), НЕЧЁТКИЙ поиск
// (опечатки, Дамерау–Левенштейн), ЯДРО ВЫЖИВАНИЯ (полный обход
// базовых сочетаний), дедупликация форм (семья) с выбором
// представителя по полярности запроса.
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

  it('подсказки-маркеры «(какой-то)» срезаются', () => {
    expect(normRu('Ношу (какие-то) ручки')).toBe('ношу ручки')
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
      expect(p.family).toContain('|')
      expect(['aff', 'neg', 'yesno', 'qw']).toContain(p.kind)
    }
  })

  it('повторная сборка — тот же индекс (детерминизм walkFills)', () => {
    const again = buildThoughtIndex({ maxLeaves: 48, passes: 3 })
    expect(again.phrases.length).toBe(index.phrases.length)
    const q = searchThought(again, 'я хочу кофе')
    expect(q.map((h) => h.es).join('|'))
      .toBe(searchThought(index, 'я хочу кофе').map((h) => h.es).join('|'))
  })

  it('ядро выживания: «хочу + вода» в индексе гарантированно', () => {
    const hit = index.phrases.find((p) => /quiero agua/i.test(p.es))
    expect(hit).toBeTruthy()
    expect(hit!.ru.toLowerCase()).toContain('хочу')
  })

  it('ядро выживания: «Necesito agua/ayuda» после расширения necesitar', () => {
    expect(index.phrases.some((p) => /necesito agua/i.test(p.es))).toBe(true)
    expect(index.phrases.some((p) => /necesito ayuda/i.test(p.es))).toBe(true)
  })
})

describe('переводчик мыслей: поиск', () => {
  it('«я хочу воду» — лучший результат «Yo quiero agua»', () => {
    const hits = searchThought(index, 'я хочу воду')
    expect(hits.length).toBeGreaterThan(0)
    expect(/quiero agua/i.test(hits[0]!.es)).toBe(true)
    expect(hits[0]!.ru.toLowerCase().replace(/ё/g, 'е')).toContain('хочу')
  })

  it('разнообразие: в выдаче нет двух форм одного выражения (семья уникальна)', () => {
    const hits = searchThought(index, 'я хочу воду')
    const families = hits.map((h) => h.family)
    expect(new Set(families).size).toBe(families.length)
    // и в целом не должно быть и «Quiero agua», и «No quiero agua»
    const aff = hits.some((h) => /quiero agua/i.test(h.es) && !/no /i.test(h.es))
    const neg = hits.some((h) => /no quiero agua/i.test(h.es))
    expect(aff && neg).toBe(false)
  })

  it('лимит по умолчанию 24 (после дедупликации — 24 разных выражения)', () => {
    const hits = searchThought(index, 'хочу')
    expect(hits.length).toBe(24)
    expect(new Set(hits.map((h) => h.family)).size).toBe(24)
  })

  it('полярность: «я не хочу воду» → отрицательная форма', () => {
    const hits = searchThought(index, 'я не хочу воду')
    expect(hits.length).toBeGreaterThan(0)
    expect(hits[0]!.kind).toBe('neg')
    expect(hits[0]!.ru.toLowerCase()).toContain('не')
    expect(/no quiero agua/i.test(hits[0]!.es)).toBe(true)
  })

  it('полярность: «где банк» → вопросительная форма', () => {
    const hits = searchThought(index, 'где банк')
    expect(hits.some((h) => h.es.includes('¿Dónde está el banco?'))).toBe(true)
    expect(hits[0]!.kind).toBe('qw')
  })

  it('нечёткий поиск: «хачу воду» находит «Yo quiero agua»', () => {
    const hits = searchThought(index, 'хачу воду')
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.some((h) => /quiero agua/i.test(h.es))).toBe(true)
  })

  it('нечёткий поиск: «превет» находит «Hola — Привет»', () => {
    const hits = searchThought(index, 'превет')
    expect(hits.some((h) => h.ru.includes('Привет'))).toBe(true)
  })

  it('синонимы словаря: «моя мама врач» находит фразы про мать', () => {
    const hits = searchThought(index, 'моя мама врач')
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.some((h) => h.ru.includes('мать'))).toBe(true)
  })

  it('стем-префикс: «работаю» ↔ «работаем/работает»', () => {
    const hits = searchThought(index, 'мы работаем')
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.some((h) => h.ru.includes('работ'))).toBe(true)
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
