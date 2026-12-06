// ============================================================
// test/unit/carry-number.spec.ts — согласование числа переносимого
// дополнения с подлежащим (жалоба: «Его отцы носят ту ручку —
// всё носят одну ручку?», «Наши друзья не носят (тот самый)
// телефон — все носят один телефон?»). Несколько человек не несут
// ОДИН предмет: для пар v-llevar × переносимое (matchPairs) число
// дополнения следует за числом подлежащего (matchNumberRole).
// ============================================================

import { describe, expect, it } from 'vitest'
import { TEMPLATES } from '../../shared/phrases/templates'
import { LLEVAR_CARRY_NOUNS } from '../../shared/phrases/collocations'
import { countTemplate, enumerateTemplate, gainsTemplate, sampleFill } from '../../shared/phrases/engine'
import { ALL_WORDS } from '../../shared/data/words'
import type { Template } from '../../shared/phrases/schema'

const ALL = new Set(ALL_WORDS.map((w) => w.id))
const T = (id: string): Template => {
  const t = TEMPLATES.find((x) => x.id === id)
  expect(t, `шаблон ${id} существует`).toBeTruthy()
  return t as Template
}
const CARRY_TIED = ['n-llave', 'n-telefono', 'n-libro', 'n-pluma', 'n-lapiz', 'n-computadora', 'n-carta']

/** Малый словарь: полное перечисление за разумное время */
const SMALL = new Set([
  'p-yo', 'p-ellos', 'p-usted', 'p-el', 'p-ella', 'p-nosotros',
  'n-padre', 'n-amigo', 'n-mujer',
  'v-llevar', 'v-buscar', 'v-comer', 'v-tener', 'v-limpiar', 'v-recordar',
  'n-telefono', 'n-pluma', 'n-dinero', 'n-camisa', 'n-libro', 'n-comida', 'n-casa',
  'd-el', 'd-la', 'd-los', 'd-las', 'd-un', 'd-una', 'd-unos', 'd-unas',
  'd-ese', 'p-mi', 'p-su', 'a-nuevo', 'v-estar', 'cstr-estar-gerundio',
])

function phrases(id: string, known: Set<string>) {
  return enumerateTemplate(T(id), known, 0, 1_000_000).phrases
}

describe('Согласование числа переносимого дополнения', () => {
  const TIE_TEMPLATES = ['t-noun-v-do', 't-pron-v-do', 't-pron-v-do-adj', 't-pron-estar-gerund']

  it('пар согласования заданы у всех шаблонов с переносимым у llevar', () => {
    for (const id of TIE_TEMPLATES) {
      const unit = T(id).units.find((u) => u.kind === 'verbObj')
      expect(unit && unit.kind === 'verbObj' && unit.matchNumberRole === 's', id).toBe(true)
      for (const id2 of CARRY_TIED) {
        expect(unit && unit.kind === 'verbObj' && unit.matchPairs?.has(`v-llevar|${id2}`), `${id}: ${id2}`).toBe(true)
      }
      // dinero — масса («несут деньги» естественно и в ед.ч.)
      expect(unit && unit.kind === 'verbObj' && unit.matchPairs?.has('v-llevar|n-dinero'), 'dinero').toBe(false)
    }
  })

  it('count == enumerate для шаблонов с согласованием (малый словарь)', () => {
    for (const id of TIE_TEMPLATES) {
      const t = T(id)
      const { phrases: list, total } = enumerateTemplate(t, SMALL, 0, 1_000_000)
      expect(total, id).toBe(countTemplate(t, SMALL))
      expect(list.length, id).toBe(total)
    }
  })

  it('count == enumerate на среднем словаре', () => {
    for (const id of TIE_TEMPLATES) {
      const t = T(id)
      // у каждого шаблона свой фронтир (герундий — урок 26): берём
      // первый словарь, где шаблон активен и перечисление полное
      let checked = false
      for (const n of [6, 8, 10, 12, 14, 16, 20, 26, 30, 32, 40]) {
        const known = new Set(ALL_WORDS.filter((w) => w.lesson <= n).map((w) => w.id))
        const c = countTemplate(t, known)
        if (c === 0) continue
        if (c > 500_000) break
        const { phrases: list, total } = enumerateTemplate(t, known, 0, 500_000)
        expect(total, `${id} ≤${n}`).toBe(c)
        expect(list.length, `${id} ≤${n}`).toBe(c)
        checked = true
        break
      }
      expect(checked, id).toBe(true)
    }
  })

  it('мн. подлежащее + переносимое → дополнение во мн.ч. (ES)', () => {
    // t-noun-v-do: подлежащее-существительное («Его отцы…»)
    const noun = phrases('t-noun-v-do', SMALL)
    expect(
      noun.filter((p) => /(padres|amigos) (no )?llevan (el|un|ese|mi) (teléfono|pluma|libro)\b/.test(p.es)),
      'ед. переносимое при мн. подлежащем не генерируется',
    ).toHaveLength(0)
    expect(noun.some((p) => /padres (no )?llevan (esos|los|unos|mis) (teléfonos|plumas|libros)\b/.test(p.es))).toBe(true)
    // t-pron-v-do: местоимение-подлежащее («Они…»)
    const pron = phrases('t-pron-v-do', SMALL)
    expect(
      pron.filter((p) => /^(Ellos|Ellas|Nosotros|Ustedes) (no )?llevan (el|un|ese|mi) (teléfono|pluma|libro)\b/.test(p.es)),
    ).toHaveLength(0)
    expect(pron.some((p) => p.es === 'Ellos llevan los teléfonos')).toBe(true)
    // герундий: «Están llevando los teléfonos»
    const ger = phrases('t-pron-estar-gerund', SMALL)
    expect(
      ger.filter((p) => /^(Ellos|Ellas|Nosotros|Ustedes) están llevando (el|un|ese|mi) (teléfono|pluma|libro)\b/.test(p.es)),
    ).toHaveLength(0)
    expect(ger.some((p) => /están llevando los teléfonos/.test(p.es))).toBe(true)
  })

  it('ед. подлежащее сохраняет ед. дополнение: «Yo llevo el teléfono»', () => {
    const pron = phrases('t-pron-v-do', SMALL)
    expect(pron.some((p) => p.es === 'Yo llevo el teléfono')).toBe(true)
  })

  it('dinero (масса) и camisa (форма на всех) не согласуются', () => {
    const pron = phrases('t-pron-v-do', SMALL)
    expect(pron.some((p) => /Ellos (no )?llevan el dinero/.test(p.es))).toBe(true)
    const noun = phrases('t-noun-v-do', SMALL)
    expect(noun.some((p) => /llevan (no )?la camisa/.test(p.es))).toBe(true)
  })

  it('русский промпт: «носят с собой (те самые) ручки», не «носят ту ручку»', () => {
    const noun = phrases('t-noun-v-do', SMALL)
    // мн. подлежащее + переносимое → мн.ч. в русском переводе
    const plRu = noun.filter(
      (p) => /носят с собой/.test(p.ru) && / (ручки|телефоны|книги|ключи|письма)/.test(p.ru),
    )
    expect(plRu.length).toBeGreaterThan(0)
    // и НЕ осталось ед. переносимого при мн. подлежащем
    expect(
      noun.filter((p) => /(отцы|друзья|родители) (не )?носят с собой .* (ручку|телефон|книгу)\b/.test(p.ru) || /(отцы|друзья|родители) (не )?носят .* (ручку|телефон|книгу)\b/.test(p.ru)),
    ).toHaveLength(0)
    // ед. подлежащее: «носит с собой телефон» (без согласования — как раньше)
    expect(noun.some((p) => /носит с собой .* телефон/.test(p.ru))).toBe(true)
    // местоимения: «Они носят с собой … телефоны»
    const pron = phrases('t-pron-v-do', SMALL)
    expect(pron.some((p) => /носят с собой .* телефоны/.test(p.ru))).toBe(true)
  })

  it('герундий по-русски: «несут (сейчас) телефоны» при мн. подлежащем', () => {
    const ger = phrases('t-pron-estar-gerund', SMALL)
    expect(ger.some((p) => /несут .* телефоны/.test(p.ru))).toBe(true)
  })

  it('sampleFill: без «pl-подлежащее + sg-переносимое»', { timeout: 60_000 }, () => {
    for (let i = 0; i < 800; i++) {
      for (const id of ['t-noun-v-do', 't-pron-v-do', 't-pron-estar-gerund']) {
        const fill = sampleFill(T(id), ALL)
        if (!fill) continue
        const v = fill.v as { id: string }
        const oN = fill['o#noun'] as { id: string }
        if (v.id !== 'v-llevar' || !LLEVAR_CARRY_NOUNS.has(oN.id) || oN.id === 'n-dinero') continue
        const s = fill.s as { pronoun?: { impliedNumber?: 'sg' | 'pl' } }
        const sNum = (fill['s#num'] as 'sg' | 'pl' | undefined) ?? s.pronoun?.impliedNumber
        if (sNum === 'pl') expect(fill['o#num'], `${id} @${i}`).toBe('pl')
      }
    }
  })

  it('прирост по слову = прямая дельта счёта (шаблоны с согласованием)', () => {
    const base = new Set(ALL_WORDS.filter((w) => w.lesson <= 16).map((w) => w.id))
    for (const id of ['t-noun-v-do', 't-pron-v-do']) {
      const t = T(id)
      const gains = gainsTemplate(t, base)
      for (const wid of ['n-pluma', 'n-libro', 'v-llevar', 'n-mesa', 'd-el', 'p-ellos', 'p-yo', 'p-mi']) {
        const ext = new Set([...base, wid])
        const direct = countTemplate(t, ext) - countTemplate(t, base)
        expect(gains.get(wid) ?? 0, `${id}: ${wid}`).toBe(direct)
      }
    }
  })

  it('мн. подлежащее при llevar согласует и испанский глагол (llevan)', () => {
    const noun = phrases('t-noun-v-do', SMALL)
    // «padres llevan» — форма 3p; нет «padres lleva»
    expect(noun.filter((p) => /padres lleva\b/.test(p.es))).toHaveLength(0)
  })
})
