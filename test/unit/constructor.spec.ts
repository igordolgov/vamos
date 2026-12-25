// ============================================================
// test/unit/constructor.spec.ts — конструктор фраз и фильтр
// «вариант»:
// 1) countTemplate/enumerateTemplate с подмножеством kinds
//    (исправление «меню вариантов не работает»: фильтр ведёт
//    подсчёт и перечисление только по выбранным вариантам);
// 2) constructorOptions — варианты шагов конструктора;
// 3) sampleFillSteps — случайная сборка по шагам;
// 4) конструктор (ТЗ v2.0): тип предложения → шаблон → случайная
//    фраза из выученных слов (shared/phrases/constructor.ts):
//    пулы по типам, слоты, генератор с буферами недавних.
// ============================================================

import { describe, it, expect } from 'vitest'
import { allTemplates } from '../../shared/phrases/templates'
import {
  countTemplate,
  enumerateTemplate,
  constructorOptions,
  sampleFillSteps,
  unitHeadRole,
  unitWays,
  CONSTRUCTOR_SOFT_WAYS,
} from '../../shared/phrases/engine'
import {
  constructorPools,
  countOfKind,
  emptyBuffers,
  generateRandomPhrase,
  groupsOf,
  kindForType,
  pushRecent,
  templateHasType,
  templateSlots,
  MAX_RECENT_PHRASES,
  MAX_RECENT_WORDS,
} from '../../shared/phrases/constructor'
import { PHRASE_GROUPS } from '../../shared/phrases/schema'
import type { Fill, PhraseKind, Template } from '../../shared/phrases/schema'
import type { LevelId } from '../../shared/data/lessons'
import { ALL_WORDS } from '../../shared/data/words'
import type { Word, GramNumber } from '../../shared/types'

const ALL = new Set(ALL_WORDS.map((w) => w.id))

const byId = (id: string): Template => allTemplates().find((t) => t.id === id)!
const templateOf = byId

/** Множество слов после первых N уроков */
function lessons(n: number): Set<string> {
  return new Set(ALL_WORDS.filter((w) => w.lesson <= n).map((w) => w.id))
}

/** Детерминированный rand (mulberry32) — стабильность тестов */
function seeded(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Равенство значений шага (Word-объекты — одинаковые экземпляры движка) */
function sameValues(
  a: Record<string, Word | GramNumber | null>,
  b: Record<string, Word | GramNumber | null>,
): boolean {
  const ka = Object.keys(a)
  if (ka.length !== Object.keys(b).length) return false
  return ka.every((k) => a[k] === b[k])
}

describe('Фильтр вариантов (kinds)', () => {
  const tpl = byId('t-pron-tener-noun')

  it('сумма счётов по вариантам равна полному счёту', () => {
    const full = countTemplate(tpl, ALL)
    expect(full).toBeGreaterThan(0)
    const sum = (['aff', 'neg', 'yesno'] as PhraseKind[]).reduce(
      (acc, k) => acc + countTemplate(tpl, ALL, [k]),
      0,
    )
    expect(sum).toBe(full)
  })

  it('перечисление возвращает только выбранный вариант, total согласован', () => {
    const { phrases, total } = enumerateTemplate(tpl, ALL, 0, 1_000_000, ['neg'])
    expect(total).toBe(countTemplate(tpl, ALL, ['neg']))
    expect(phrases.length).toBe(total)
    expect(phrases.length).toBeGreaterThan(0)
    for (const p of phrases) expect(p.kind).toBe('neg')
    // отрицание действительно в фразе: «no» перед глаголом
    expect(phrases[0]!.es).toContain(' no ')
  })

  it('выбор одного из трёх вариантов уменьшает счёт (фильтр не «пустышка»)', () => {
    const full = countTemplate(tpl, ALL)
    expect(countTemplate(tpl, ALL, ['aff'])).toBeLessThan(full)
  })

  it('подсчёт согласован с перечислением: малый шаблон — до конца', () => {
    for (const id of ['t-pron-ser-prof', 't-pron-tener-noun']) {
      const t = byId(id)
      const { phrases, total } = enumerateTemplate(t, ALL, 0, 300_000, ['aff'])
      expect(phrases.length).toBe(total)
      expect(total).toBe(countTemplate(t, ALL, ['aff']))
      for (const p of phrases) expect(p.kind).toBe('aff')
    }
  })

  it('большой шаблон: total = count даже когда перечисление ограничено лимитом', () => {
    const t = byId('t-pron-v-do')
    const cap = 50_000
    const { phrases, total } = enumerateTemplate(t, ALL, 0, cap, ['aff'])
    expect(total).toBe(countTemplate(t, ALL, ['aff']))
    expect(total).toBeGreaterThan(cap)
    expect(phrases.length).toBe(cap)
  })
})

describe('Конструктор: constructorOptions', () => {
  it('варианты шага 0 имеют непустые подписи без «undefined»', () => {
    for (const t of allTemplates()) {
      const opts = constructorOptions(t, 0, {}, ALL)
      if (opts.length === 0) continue
      for (const o of opts) {
        expect(o.es.length).toBeGreaterThan(0)
        expect(o.ru.length).toBeGreaterThan(0)
        expect(o.es).not.toContain('undefined')
        expect(o.ru).not.toContain('undefined')
        expect(Object.keys(o.values).length).toBeGreaterThan(0)
      }
    }
  })

  it('подписи зависят от предыдущих шагов (np-прилагательное согласовано)', () => {
    // шаблон с np-осью и прилагательными: на шаге предмета подписи
    // — готовые именные группы («una casa pequeña»), а не слова
    const t = byId('t-pron-v-do')
    let fill: Fill = {}
    // шаг 0 — подлежащее-местоимение; шаг с np найдём по типу юнита
    const opts0 = constructorOptions(t, 0, fill, ALL)
    expect(opts0.length).toBeGreaterThan(0)
    fill = { ...fill, ...opts0[0]!.values }
    const npIdx = t.units.findIndex((u) => u.kind === 'np')
    if (npIdx > 0) {
      const opts = constructorOptions(t, npIdx, fill, ALL)
      expect(opts.length).toBeGreaterThan(0)
      for (const o of opts) {
        expect(o.es.split(' ').length).toBeGreaterThanOrEqual(2)
      }
    }
  })

  it('полная сборка по шагам рендерит испанскую и русскую фразу', () => {
    for (const id of ['t-pron-tener-noun', 't-pron-v-do', 't-pron-ser-prof']) {
      const t = byId(id)
      let fill: Fill = {}
      for (let i = 0; i < t.units.length; i++) {
        const opts = constructorOptions(t, i, fill, ALL)
        expect(opts.length).toBeGreaterThan(0)
        fill = { ...fill, ...opts[0]!.values }
      }
      const es = t.render(fill, 'aff')
      const ru = t.ru(fill, 'aff')
      expect(es.length).toBeGreaterThan(0)
      expect(ru.length).toBeGreaterThan(0)
      expect(es).not.toContain('undefined')
      expect(ru).not.toContain('undefined')
    }
  })
})

describe('Конструктор: sampleFillSteps', () => {
  it('шаги 1:1 с осями, совпадают с вариантами движка (с учётом лимитов) и рендерятся', () => {
    const templates = allTemplates().slice(0, 30)
    for (const t of templates) {
      const steps = sampleFillSteps(t, ALL, () => 0.5)
      if (!steps) continue
      expect(steps.length).toBe(t.units.length)
      let fill: Fill = {}
      for (let i = 0; i < steps.length; i++) {
        const unit = t.units[i]!
        const role = unitHeadRole(unit)
        // тяжёлая ось: шаг содержит выбранное слово — совпадение ищем
        // в списке деталей именно этого слова (как в random() конструктора)
        const heavy = unit.kind !== 'free' && unitWays(unit, ALL, fill) > CONSTRUCTOR_SOFT_WAYS
        const head = (steps[i]![role] as Word | undefined) ?? (fill[role] as Word | undefined)
        const list = !heavy
          ? constructorOptions(t, i, fill, ALL)
          : constructorOptions(t, i, fill, ALL, { onlyHead: head!.id, perHead: 4, maxTotal: 400 })
        const match = list.find((o) => sameValues(o.values, steps[i]!))
        expect(match).toBeTruthy()
        fill = { ...fill, ...steps[i]! }
      }
      expect(t.render(fill, t.variants[0]!).length).toBeGreaterThan(0)
    }
  }, 60_000)

  it('тяжёлая ось не строит полный перебор (быстро и ограничено)', () => {
    const t = byId('t-noun-ser-adj')
    const t0 = Date.now()
    const steps = sampleFillSteps(t, ALL, () => 0.5)
    expect(steps).toBeTruthy()
    expect(steps!.length).toBe(t.units.length)
    expect(Date.now() - t0).toBeLessThan(5_000)
  }, 20_000)
})

describe('Конструктор (ТЗ v2.0): типы, пулы, слоты, генератор', () => {
  it('statement = aff, question = yesno/qw, negative = neg', () => {
    const t = templateOf('t-ser-un-np') // ['aff', 'neg', 'yesno']
    expect(templateHasType(t, 'statement')).toBe(true)
    expect(templateHasType(t, 'question')).toBe(true)
    expect(templateHasType(t, 'negative')).toBe(true)
    const qw = templateOf('t-qw-donde-estar-place') // только 'qw'
    expect(templateHasType(qw, 'statement')).toBe(false)
    expect(templateHasType(qw, 'question')).toBe(true)
    expect(templateHasType(qw, 'negative')).toBe(false)
  })

  it('kindForType предпочитает qw у вопросов с вопросительным словом', () => {
    expect(kindForType(templateOf('t-ser-un-np'), 'question')).toBe('yesno')
    expect(kindForType(templateOf('t-qw-donde-estar-place'), 'question')).toBe('qw')
    expect(kindForType(templateOf('t-ser-un-np'), 'statement')).toBe('aff')
    expect(kindForType(templateOf('t-ser-un-np'), 'negative')).toBe('neg')
  })

  it('пулы: уровень гейтит шаблоны, requires обязателен, сортировка по уроку', () => {
    const poolsA1 = constructorPools('a1' as LevelId, lessons(39))
    for (const pool of Object.values(poolsA1)) {
      for (const t of pool) expect(t.lesson).toBeLessThanOrEqual(39)
    }
    const poolsB1 = constructorPools('b1' as LevelId, lessons(120))
    expect(poolsB1.statement.find((t) => t.lesson >= 81)).toBeDefined()
    // t-pron-v-nada требует p-nada (урок 30)
    expect(constructorPools('a2' as LevelId, lessons(29)).negative.some((t) => t.id === 't-pron-v-nada')).toBe(false)
    expect(constructorPools('a2' as LevelId, lessons(30)).negative.some((t) => t.id === 't-pron-v-nada')).toBe(true)
    const stmt = poolsA1.statement
    for (let i = 1; i < stmt.length; i++) {
      expect(stmt[i - 1]!.lesson).toBeLessThanOrEqual(stmt[i]!.lesson)
    }
    // пустой known — пустые пулы (конструктор ждёт выученных слов)
    const empty = constructorPools('a1' as LevelId, new Set())
    expect(empty.statement.length).toBe(0)
    expect(empty.question.length).toBe(0)
    expect(empty.negative.length).toBe(0)
  })

  it('схемы слотов: «Кто/Что → Действие → Что», без дублей подряд, «Фраза» у fixed', () => {
    expect(templateSlots(templateOf('t-noun-v-do'))).toEqual(['Кто/Что', 'Действие', 'Что'])
    const bare = templateSlots(templateOf('t-pron-v-bare'))
    expect(bare[0]).toBe('Кто')
    expect(bare[1]).toBe('Действие')
    for (const t of allTemplates()) {
      const slots = templateSlots(t)
      expect(slots.length).toBeGreaterThan(0)
      for (let i = 1; i < slots.length; i++) expect(slots[i]).not.toBe(slots[i - 1])
    }
  })

  it('названия конструкций: у всех шаблонов, непустые, уникальные (различают плитки)', () => {
    const titles = new Set<string>()
    for (const t of allTemplates()) {
      expect(t.title.length).toBeGreaterThan(3)
      expect(t.title).not.toContain('undefined')
      expect(titles.has(t.title)).toBe(false)
      titles.add(t.title)
    }
    expect(titles.size).toBe(allTemplates().length)
  })

  it('пример пользователя: «существит. + estar + en + место» — t-noun-estar-place', () => {
    // 4-я плитка на скриншоте (обобщённый слот «Кто/Что») — это
    // конструкция сущ. + estar + en + где: название различает её
    // от «местоимение + estar + en + место» и от «¿Dónde está + существит.?»;
    // сокращения развёрнуты («существит.», не «сущ.») — запрос
    // пользователя про пилюли частей речи
    expect(templateOf('t-noun-estar-place').title).toBe('существит. + estar + en + место')
    expect(templateOf('t-pron-estar-place').title).toBe('местоимение + estar + en + место')
    expect(templateOf('t-qw-donde-estar-place').title).toBe('¿Dónde está + существит.?')
  })

  it('countOfKind = countTemplate по одному варианту, чужой вариант — 0', () => {
    const known = lessons(26)
    for (const id of ['t-ser-un-np', 't-pron-v-do', 't-noun-v-do']) {
      const t = templateOf(id)
      expect(countOfKind(t, known, 'aff')).toBe(countTemplate(t, known, ['aff']))
      expect(countOfKind(t, known, 'neg')).toBe(countTemplate(t, known, ['neg']))
    }
    expect(countOfKind(templateOf('t-pron-v-nada'), lessons(30), 'aff')).toBe(0)
  })

  it('фраза валидна: render совпадает с токенами, слова выучены, роли расставлены', () => {
    const t = templateOf('t-noun-v-do')
    const known = lessons(20)
    const p = generateRandomPhrase(t, known, 'aff', emptyBuffers(), seeded(7))
    expect(p).not.toBeNull()
    expect(p!.kind).toBe('aff')
    expect(p!.ru.length).toBeGreaterThan(0)
    for (const id of p!.wordIds) expect(known.has(id)).toBe(true)
    expect(p!.tokens.map((x) => x.text).join(' ')).toBe(p!.es)
    expect(p!.tokens.some((x) => x.cls.includes('word-tile--'))).toBe(true)
    expect(p!.slots).toEqual(templateSlots(t))
  })

  it('приёмка ТЗ п. 17.2: 5 сборок — 5 разных фраз, ≥3 разных глагола', () => {
    const t = templateOf('t-noun-v-do')
    const known = lessons(20)
    const recent = emptyBuffers()
    const ids: string[] = []
    const verbs = new Set<string>()
    const rand = seeded(42)
    for (let i = 0; i < 5; i++) {
      const p = generateRandomPhrase(t, known, 'aff', recent, rand)
      expect(p).not.toBeNull()
      expect(ids).not.toContain(p!.id) // ни одной повторной фразы
      ids.push(p!.id)
      const v = p!.wordIds.find((id) => id.startsWith('v-'))
      if (v) verbs.add(v)
      pushRecent(recent, p!)
    }
    expect(new Set(ids).size).toBe(5)
    expect(verbs.size).toBeGreaterThanOrEqual(3)
  })

  it('никогда не повторяет фразу дважды подряд (серия 12)', () => {
    const t = templateOf('t-pron-v-bare')
    const known = lessons(20)
    const recent = emptyBuffers()
    const rand = seeded(1234)
    let prev: string | null = null
    for (let i = 0; i < 12; i++) {
      const p = generateRandomPhrase(t, known, 'yesno', recent, rand)
      expect(p).not.toBeNull()
      expect(p!.id).not.toBe(prev)
      prev = p!.id
      pushRecent(recent, p!)
    }
  })

  it('буферы: максимум 3 id фраз и 15 id слов (FIFO)', () => {
    const t = templateOf('t-pron-v-bare')
    const known = lessons(20)
    const recent = emptyBuffers()
    const rand = seeded(99)
    for (let i = 0; i < 6; i++) {
      const p = generateRandomPhrase(t, known, 'aff', recent, rand)
      if (!p) continue
      pushRecent(recent, p)
      expect(recent.phraseIds.length).toBeLessThanOrEqual(MAX_RECENT_PHRASES)
      expect(recent.wordIds.length).toBeLessThanOrEqual(MAX_RECENT_WORDS)
    }
    expect(recent.phraseIds.length).toBeGreaterThan(0)
  })

  it('неизвестный вариант / неготовый шаблон — null', () => {
    const t = templateOf('t-pron-v-nada')
    expect(generateRandomPhrase(t, lessons(29), 'neg', emptyBuffers())).toBeNull() // p-nada не выучен
    expect(generateRandomPhrase(t, lessons(30), 'aff', emptyBuffers())).toBeNull() // нет варианта aff
  })

  it('токены отрицания: «no» без роли, глагол и существительное окрашены', () => {
    const t = templateOf('t-noun-v-do')
    const known = lessons(20)
    const p = generateRandomPhrase(t, known, 'neg', emptyBuffers(), seeded(5))!
    // при существительном-подлежащем отрицание стоит перед глаголом:
    // «El hombre no tiene un coche» (а не в начале фразы)
    const noIdx = p.tokens.findIndex((x) => x.text.toLowerCase() === 'no')
    expect(noIdx).toBeGreaterThan(0)
    expect(p.tokens[noIdx]!.cls).toBe('') // серая обводка word-tile--none
    expect(p.tokens.some((x) => x.cls.includes('verb'))).toBe(true)
    expect(p.tokens.some((x) => x.cls.includes('noun'))).toBe(true)
  })

  it('отрицание «No» в начале ser-шаблона — токен без роли', () => {
    const t = templateOf('t-ser-un-np')
    const known = lessons(20)
    const p = generateRandomPhrase(t, known, 'neg', emptyBuffers(), seeded(5))!
    expect(p.es.startsWith('No ')).toBe(true)
    expect(p.tokens[0]!.text).toBe('No')
    expect(p.tokens[0]!.cls).toBe('')
    expect(p.tokens.some((x) => x.cls.includes('verb'))).toBe(true)
    expect(p.tokens.some((x) => x.cls.includes('noun'))).toBe(true)
  })

  it('вопросительная фраза содержит вопросительное слово', () => {
    const t = templateOf('t-qw-donde-estar-place')
    const known = lessons(26)
    const p = generateRandomPhrase(t, known, 'qw', emptyBuffers(), seeded(11))
    expect(p).not.toBeNull()
    expect(p!.es.startsWith('¿')).toBe(true)
    expect(p!.tokens.some((x) => /d[óo]nde/i.test(x.text))).toBe(true)
  })
})

describe('groupsOf — фильтр группы на экране шаблонов (бывшая вкладка «Все»)', () => {
  it('возвращает только группы, представленные среди плиток, в порядке PHRASE_GROUPS', () => {
    const pools = constructorPools('a1', lessons(26))
    const tiles = pools.statement.map((t) => ({ template: t }))
    const groups = groupsOf(tiles)
    expect(groups.length).toBeGreaterThan(0)
    for (const g of groups) {
      expect(tiles.some((x) => x.template.group === g)).toBe(true)
    }
    // порядок — как в PHRASE_GROUPS (учебный): индексы возрастают
    const all = PHRASE_GROUPS
    const idxs = groups.map((g) => all.indexOf(g as never))
    for (let i = 1; i < idxs.length; i++) expect(idxs[i]!).toBeGreaterThan(idxs[i - 1]!)
  })

  it('пустые плитки — пустой список групп', () => {
    expect(groupsOf([])).toEqual([])
  })
})
