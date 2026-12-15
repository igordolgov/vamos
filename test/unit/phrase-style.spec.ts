// ============================================================
// test/unit/phrase-style.spec.ts — стиль русских предложений.
//
// Регрессии жалоб пользователя на стиль генерируемых фраз:
// 1. Два указательных в одном предложении («Этот кубинец ищет
//    этого сына», «Этот мужчина несёт эту ручку», «этот автомобиль
//    быстрее этой рубашки») — не генерируются; подсчёт шаблона
//    совпадает с фактическим перечислением (правило точно).
// 2. Родные в дополнении без указательных: «вижу этого папу»,
//    «ищет этого сына», «с этой мамой» — нет; либо «сына», либо
//    «своего/моего сына».
// 3. Согласование русского глагола с подлежащим: «Люди не помогает»
//    нет (gente — исп. sg, по-русски «люди» — мн. ч.).
// 4. Партнёрские без притяжательного предикатом не бывают:
//    «Ella es novia/esposa», «Наша сестра — девушка» — нет.
// ============================================================

import { describe, it, expect } from 'vitest'
import { TEMPLATES, RELATIVE_NOUN_IDS, PARTNER_NOUN_IDS } from '../../shared/phrases/templates'
import { walkFills, enumerateTemplate, countTemplate, isDemoDet } from '../../shared/phrases/engine'
import { ALL_WORDS } from '../../shared/data/words'
import type { Word } from '../../shared/types'

const KNOWN = new Set(ALL_WORDS.map((w) => w.id))

/** Все формы «этот» и «тот» (пол совпадает с формой слова) */
const DEMO_RE =
  /\b(этот|эта|это|эти|этого|этой|эту|этим|этих|этой|того|той|тот|та|то|те|ту|тем|тех)\b/gi

/** Детерминированный ПСЧ (mulberry32) — как в gains-consistency */
function rng(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 14), 0x1a2b3c4d)) >>> 0
    return ((t ^ (t >>> 15)) >>> 0) / 4294967296
  }
}

/** Компактный словарь для точного перечисления: ключевые слова всех
 *  затронутых шаблонов, чтобы перечисление укладывалось в лимит */
function smallSet(): Set<string> {
  return new Set<string>([
    // местоимения-подлежащие
    'p-yo', 'p-tu', 'p-el', 'p-ella', 'p-nosotros', 'p-ellos', 'p-usted',
    // все определители (subject + object)
    'd-el', 'd-la', 'd-los', 'd-las', 'd-un', 'd-una', 'd-unos', 'd-unas',
    'p-mi', 'p-tu-pos', 'p-su', 'p-nuestro', 'p-este', 'p-ese', 'd-mucho', 'd-poco',
    // глаголы: личные + переносимые + ser/estar/hay
    'v-ser', 'v-estar', 'v-tener', 'v-hay', 'v-llevar', 'v-buscar', 'v-ver', 'v-ayudar',
    'prep-en',
    // подлежащие-люди (в т.ч. plural-only gente и национальность с «этим»)
    'n-padre', 'n-madre', 'n-hijo', 'n-gente', 'n-cubano', 'n-hombre',
    // родня в дополнении + «женщина» без запрета
    'n-hija', 'n-hermana', 'n-mujer',
    // вещи-дополнения
    'n-telefono', 'n-pluma', 'n-camisa', 'n-libro',
    // t-noun-estar-place: поверхности + места
    'n-cocina', 'n-escuela', 'n-bano', 'n-mesa',
    // t-compar-*: сравнительные + товары с ценой
    'adv-mas', 'adv-menos', 'a-mejor', 'a-peor', 'a-caro', 'a-barato', 'a-rapido',
    'n-dinero', 'n-carro', 'n-boleto', 'n-camiseta', 'n-peso',
  ])
}

/** Шаблоны с двумя дет-осями, где действует запрет двух указательных */
const DEMO_TPL_IDS = [
  't-noun-v-person',
  't-noun-v-do',
  't-noun-v-do-adj',
  't-noun-estar-place',
  't-compar-adj',
  't-compar-mejor',
  't-compar-tan-como',
]

describe('Стиль русских предложений', () => {
  it('затронутые шаблоны найдены (спек не сломался молча)', () => {
    for (const id of DEMO_TPL_IDS) {
      const t = TEMPLATES.find((x) => x.id === id)
      expect(t, id).toBeTruthy()
      const dep = t!.units.find(
        (u) => (u.kind === 'np' || u.kind === 'verbObj') && 'notDemonstrativeAs' in u && u.notDemonstrativeAs,
      ) as { notDemonstrativeAs?: string } | undefined
      expect(dep?.notDemonstrativeAs, `${id}: неDemonstrativeAs метка`).toBe('s')
    }
  })

  it('на малом словаре: перечисление == подсчёт, двойных указательных нет', () => {
    const small = smallSet()
    for (const id of DEMO_TPL_IDS) {
      const t = TEMPLATES.find((x) => x.id === id)!
      const total = countTemplate(t, small)
      if (total === 0) continue
      expect(total, `${id}: словарь достаточно мал`).toBeLessThan(400_000)
      const { phrases, total: enumTotal } = enumerateTemplate(t, small, 0, 400_000)
      expect(phrases.length, `${id}: перечисление == подсчёт`).toBe(enumTotal)
      expect(enumTotal).toBe(total)
      for (const p of phrases) {
        const demos = p.ru.match(DEMO_RE)
        expect(demos?.length ?? 0, `${id}: «${p.ru}»`).toBeLessThanOrEqual(1)
      }
    }
  })

  it('на полном словаре (выборка): двойных указательных нет', () => {
    for (const t of TEMPLATES) {
      const seen: string[] = []
      walkFills(t, KNOWN, (fill, kind) => {
        if (kind !== 'aff') return
        const ru = t.ru(fill, kind)
        const demos = ru.match(DEMO_RE)
        if (demos && demos.length >= 2 && seen.length < 5) seen.push(`${t.id}: ${ru}`)
      }, { maxLeaves: 40_000 })
      expect(seen, t.id).toEqual([])
    }
  })

  it('родные в дополнении не принимают указательные (выборка полного словаря)', () => {
    for (const id of ['t-pron-v-person', 't-noun-v-person', 't-pron-v-prep-np']) {
      const t = TEMPLATES.find((x) => x.id === id)!
      const bad: string[] = []
      walkFills(t, KNOWN, (fill, kind) => {
        if (kind !== 'aff') return
        const oNoun = fill['o#noun'] as Word | undefined
        const oDet = fill['o#det'] as Word | null | undefined
        if (oNoun && RELATIVE_NOUN_IDS.has(oNoun.id) && isDemoDet(oDet) && bad.length < 5) {
          bad.push(`${t.render(fill, kind)} ⟺ ${t.ru(fill, kind)}`)
        }
      }, { maxLeaves: 300_000 })
      expect(bad, id).toEqual([])
    }
  })

  it('«люди» согласуются с глаголом во мн. ч. (выборка полного словаря)', () => {
    const t = TEMPLATES.find((x) => x.id === 't-noun-v-person')!
    const bad: string[] = []
    walkFills(t, KNOWN, (fill, kind) => {
      if (kind !== 'aff') return
      const ru = t.ru(fill, kind)
      if (/\bлюди\b/i.test(ru) && /\b(помогает|ищет|видит|зовёт|знает|ждёт|берёт|несёт)\b/i.test(ru) && bad.length < 5) {
        bad.push(ru)
      }
    }, { maxLeaves: 1_500_000 })
    expect(bad).toEqual([])
  })

  it('партнёрские не бывают предикатом без притяжательного', () => {
    for (const id of ['t-pron-ser-prof', 't-noun-ser-prof']) {
      const t = TEMPLATES.find((x) => x.id === id)!
      const bad: string[] = []
      walkFills(t, KNOWN, (fill, kind) => {
        if (kind !== 'aff') return
        const n = fill.n as Word | undefined
        if (n && PARTNER_NOUN_IDS.has(n.id) && bad.length < 5) {
          bad.push(`${t.render(fill, kind)} ⟺ ${t.ru(fill, kind)}`)
        }
      }, { maxLeaves: 200_000 })
      expect(bad, id).toEqual([])
    }
  })

  it('жалобные фразы больше не генерируются (точные конструкции)', () => {
    const small = smallSet()
    for (const t of TEMPLATES) {
      const bad: string[] = []
      walkFills(t, small, (fill, kind) => {
        if (kind !== 'aff') return
        const es = t.render(fill, kind)
        const ru = t.ru(fill, kind)
        if (
          // «Nuestra hermana es novia» — предикат novia/esposo без poss
          /\bes (novio|novia|esposo|esposa|marido)\b/i.test(es) ||
          // «Люди не помогает» — gente + 3sg русского глагола
          (/\bлюди\b/i.test(ru) && /\b(помогает|ищет|видит|зовёт|знает|ждёт)\b/i.test(ru)) ||
          (demosOf(ru) >= 2)
        ) {
          if (bad.length < 5) bad.push(`${es} ⟺ ${ru}`)
        }
      }, { maxLeaves: 200_000 })
      expect(bad, t.id).toEqual([])
    }
  })

  it('t-compar-adj: «menos + размерное прилагательное» не генерируется '
    + '(жалоба: «Mi café es menos pequeño que el vino — Мой кофе менее маленький, чем вино»)', () => {
    const t = TEMPLATES.find((x) => x.id === 't-compar-adj')!
    const small = smallSet()
    const total = countTemplate(t, small)
    expect(total).toBeGreaterThan(0)
    const { phrases, total: enumTotal } = enumerateTemplate(t, small, 0, 400_000)
    // правило точное: перечисление == подсчёт и после запрета menos
    expect(enumTotal).toBe(total)
    expect(phrases.length).toBe(total)
    // размерные пары не сочетаются с menos ни в одном языке
    const bad = phrases.filter((p) =>
      /\bmenos (pequeño|grande|alto|bajo|corto|largo|rápido|lento|fuerte|débil|joven|barato)\b/i.test(p.es)
      || new RegExp('менее (маленьк|больш|высок|низк|коротк|длинн|быстр|медленн|сильн|слаб|молод|дешёв)', 'i').test(p.ru),
    )
    expect(bad.slice(0, 5)).toEqual([])
    // «menos» не исчез из урока: употребительные сочетания остаются
    // («menos caro» — «менее дорогой»)
    const kept = phrases.filter((p) => /\bmenos\b/i.test(p.es))
    expect(kept.length, 'menos-фразы в перечислении остались').toBeGreaterThan(0)
  })
})

function demosOf(ru: string): number {
  return ru.match(DEMO_RE)?.length ?? 0
}
