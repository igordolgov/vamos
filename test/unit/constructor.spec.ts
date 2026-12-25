// ============================================================
// test/unit/constructor.spec.ts — конструктор фраз и фильтр
// «вариант»:
// 1) countTemplate/enumerateTemplate с подмножеством kinds
//    (исправление «меню вариантов не работает»: фильтр ведёт
//    подсчёт и перечисление только по выбранным вариантам);
// 2) constructorOptions — варианты шагов конструктора;
// 3) sampleFillSteps — случайная сборка по шагам;
// 4) likePhraseText — 👍 собранной фразы по тексту.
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
import type { Fill, PhraseKind, Template } from '../../shared/phrases/schema'
import { ALL_WORDS } from '../../shared/data/words'
import { likePhraseText } from '../../shared/progress-core'
import { emptyProgress } from '../../shared/types'
import type { Word, GramNumber } from '../../shared/types'

const ALL = new Set(ALL_WORDS.map((w) => w.id))

const byId = (id: string): Template => allTemplates().find((t) => t.id === id)!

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

describe('likePhraseText (конструктор → «Мои фразы»)', () => {
  it('нормализует ключ, снимает дизлайк', () => {
    const p = emptyProgress()
    p.hiddenPhrases = { 'tengo una casa': 1 }
    const key = likePhraseText(p, '¿Tengo una casa?')
    expect(key).toBe('tengo una casa')
    expect(p.likedPhrases?.['tengo una casa']).toBeGreaterThan(0)
    expect(p.hiddenPhrases?.['tengo una casa']).toBeUndefined()
  })

  it('пустой текст — без ключа', () => {
    const p = emptyProgress()
    expect(likePhraseText(p, '¿¿')).toBeNull()
    expect(p.likedPhrases ?? {}).toEqual({})
  })
})
