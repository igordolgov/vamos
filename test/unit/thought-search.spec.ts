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
  getThoughtIndexAsync,
  thoughtIndexVersion,
  thoughtIndexSnapshot,
  thoughtIndexFromSnapshot,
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
    const hit = index.phrases.find((p) => /\bquiero agua\b/i.test(p.es))
    expect(hit).toBeTruthy()
    expect(hit!.ru.toLowerCase()).toContain('хочу')
  })

  it('ядро выживания: «Necesito agua/ayuda» после расширения necesitar', () => {
    expect(index.phrases.some((p) => /necesito agua/i.test(p.es))).toBe(true)
    expect(index.phrases.some((p) => /necesito ayuda/i.test(p.es))).toBe(true)
  })

  it('ядро выживания: «Necesito un médico / un taxi» (лица и транспорт)', () => {
    const medico = index.phrases.find((p) => /necesito un médico/i.test(p.es))
    expect(medico).toBeTruthy()
    expect(medico!.ru).toContain('нужен')
    expect(index.phrases.some((p) => /necesito un taxi/i.test(p.es))).toBe(true)
    // только неопределённый артикль — определённое лицо потребовало бы «a»
    expect(index.phrases.some((p) => /necesito (el|la) (médico|dentista)/i.test(p.es))).toBe(false)
  })

  it('у каждой фразы есть ключ конструкции: одна заливка — один ключ, разные глаголы — разные', () => {
    const quererAgua = index.phrases.filter((p) => /\bquiero agua\b/i.test(p.es))
    const beboAgua = index.phrases.filter((p) => /bebo agua/i.test(p.es))
    expect(quererAgua.length).toBeGreaterThan(0)
    expect(beboAgua.length).toBeGreaterThan(0)
    // все формы одной заливки (aff/neg/yesno) — одна конструкция
    expect(new Set(quererAgua.map((p) => p.constr)).size).toBe(1)
    // другой глагол — другая конструкция
    expect(quererAgua[0]!.constr).not.toBe(beboAgua[0]!.constr)
    // все места одного шаблона «¿Dónde está X?» — одна конструкция
    const donde = index.phrases.filter((p) => p.templateId === 't-qw-donde-estar-place')
    expect(new Set(donde.map((p) => p.constr)).size).toBe(1)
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

  it('разнообразие конструкций: «я хочу воду» — только фразы со всеми словами, и не одна конструкция', () => {
    const hits = searchThought(index, 'я хочу воду')
    expect(hits.length).toBeGreaterThan(0)
    // v4 AND: КАЖДАЯ фраза выдачи содержит «хочу» и «воду» (или их формы —
    // стем-семейство «хоч…»/«вод…»: «Хочешь воду?» тоже про «я хочу воду»)
    const byText = new Map(index.phrases.map((p) => [p.es + '|' + p.ru, p]))
    for (const h of hits) {
      const p = byText.get(h.es + '|' + h.ru)!
      expect(p).toBeTruthy()
      expect([...p.tokens].some((t) => t.startsWith('хоч'))).toBe(true)
      expect([...p.tokens].some((t) => t.startsWith('вод'))).toBe(true)
    }
    // round-robin: не одна конструкция, ни одна не занимает все слоты
    expect(new Set(hits.map((h) => h.constr)).size).toBeGreaterThanOrEqual(2)
    const counts = new Map<string, number>()
    for (const h of hits) counts.set(h.constr, (counts.get(h.constr) ?? 0) + 1)
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(12)
  })

  it('AND: «где банк» — только фразы, где оба слова вместе', () => {
    const hits = searchThought(index, 'где банк')
    expect(hits.length).toBeGreaterThan(0)
    expect(hits[0]!.es).toContain('¿Dónde está el banco?')
    // все результаты — с обоими словами: никаких «¿Dónde está el aeropuerto?»
    const byText = new Map(index.phrases.map((p) => [p.es + '|' + p.ru, p]))
    for (const h of hits) {
      const p = byText.get(h.es + '|' + h.ru)!
      expect(p.tokens.has('где')).toBe(true)
      expect([...p.tokens].some((t) => t.startsWith('банк'))).toBe(true)
    }
  })

  it('чипы-исключения: «где банк» без «где» — другие конструкции о банке', () => {
    const hits = searchThought(index, 'где банк', 24, new Set(['где']))
    expect(hits.length).toBeGreaterThan(0)
    // уже не только вопросительные с «где» — все фразы о банке
    expect(hits.some((h) => h.es.includes('¿Dónde está el banco?'))).toBe(true)
    const rest = hits.slice(1)
    expect(rest.some((h) => h.templateId !== 't-qw-donde-estar-place')).toBe(true)
    // но всё равно только о банке
    const byText = new Map(index.phrases.map((p) => [p.es + '|' + p.ru, p]))
    for (const h of hits) {
      const p = byText.get(h.es + '|' + h.ru)!
      expect([...p.tokens].some((t) => t.startsWith('банк'))).toBe(true)
    }
  })

  it('выживание: «мне нужен врач» → «Necesito un médico» в топе', () => {
    const hits = searchThought(index, 'мне нужен врач')
    expect(hits.length).toBeGreaterThan(0)
    expect(/necesito un médico/i.test(hits[0]!.es)).toBe(true)
  })

  it('выживание: «мне нужно такси» → «Necesito un taxi» в топе', () => {
    const hits = searchThought(index, 'мне нужно такси')
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.slice(0, 3).some((h) => /necesito un taxi/i.test(h.es))).toBe(true)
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

describe('переводчик мыслей: кэш индекса', () => {
  const small = { maxLeaves: 24, passes: 2, seedMaxLeaves: 300 }

  it('getThoughtIndexAsync мемоизирует промис: повторный вызов с другими опциями — тот же индекс', async () => {
    const a = await getThoughtIndexAsync(small)
    const b = await getThoughtIndexAsync({ maxLeaves: 999, passes: 20, seedMaxLeaves: 9999 })
    expect(b).toBe(a)
    expect(a.phrases.length).toBeGreaterThan(0)
    // поля фразы полные — восстановление из снимка строит то же самое
    const p = a.phrases[0]!
    expect(p.templateId).toBeTruthy()
    expect(p.lesson).toBeGreaterThan(0)
    expect(p.family).toBeTruthy()
    expect(p.constr).toBeTruthy()
    expect(p.tokens.size).toBeGreaterThan(0)
  })

  it('снимок: восстановленный индекс ищет так же, как собранный (токены выведены заново)', () => {
    const src = buildThoughtIndex(small)
    const snap = thoughtIndexSnapshot(src, thoughtIndexVersion())
    const restored = thoughtIndexFromSnapshot(snap)
    expect(restored).not.toBeNull()
    expect(restored!.phrases.length).toBe(src.phrases.length)
    // токены, семья и конструкция восстановлены: поиск и дедупликация работают
    // (запрос — содержательный токен первой фразы: у микро-индекса маленький
    // бюджет, «я хочу воду» может не попасть в выборку — важна ПАРИТЕТНОСТЬ)
    const q = [...src.phrases[0]!.tokens].find((tk) => tk.length >= 4) ?? 'вода'
    const a = searchThought(restored!, q)
    const b = searchThought(src, q)
    expect(a.map((h) => h.es)).toEqual(b.map((h) => h.es))
    expect(a.length).toBeGreaterThan(0)
    const famA = new Set(a.map((h) => h.family))
    expect(famA.size).toBe(a.length)
  })

  it('битый снимок (длины колонок не сходятся) и чужой (шаблон из другой версии) — null', () => {
    const src = buildThoughtIndex(small)
    const snap = thoughtIndexSnapshot(src, 'v')
    expect(thoughtIndexFromSnapshot({ ...snap, n: 5 })).toBeNull()
    expect(thoughtIndexFromSnapshot({ ...snap, tid: snap.tid.map(() => 't-nope') })).toBeNull()
    expect(thoughtIndexFromSnapshot(null as never)).toBeNull()
  })

  it('версия индекса стабильна и меняется при смене формата', () => {
    expect(thoughtIndexVersion()).toBe(thoughtIndexVersion())
    expect(thoughtIndexVersion()).toMatch(/^ti-/)
  })
})
