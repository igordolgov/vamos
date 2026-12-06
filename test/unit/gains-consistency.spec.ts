// ============================================================
// test/unit/gains-consistency.spec.ts — аналитический прирост
// (gainsTemplate, включая tie-шаблоны с matchNumberRole) обязан
// совпадать с прямым пересчётом count(S∪{w}) − count(S).
// tie-путь в gainsTemplate аналитический (билинейная форма векторов
// подлежащего/дополнения + перекрёстный член) — этот тест держит его
// в точном соответствии с countTemplate при любых изменениях движка.
// ============================================================

import { describe, expect, it } from 'vitest'
import { TEMPLATES, allTemplates } from '../../shared/phrases/templates'
import { countTemplate, gainsTemplate, detWords, templateReady } from '../../shared/phrases/engine'
import { ALL_WORDS } from '../../shared/data/words'
import type { Template, Unit } from '../../shared/phrases/schema'

/** Детерминированный ПСЧ (mulberry32): воспроизводимые наборы слов */
function rng(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const ALL_IDS = ALL_WORDS.map((w) => w.id)
const ALL = new Set(ALL_IDS)

/** Малый словарь: подсчёт и перечисление быстрые */
const SMALL = new Set([
  'p-yo', 'p-ellos', 'p-usted', 'p-el', 'p-ella', 'p-nosotros',
  'n-padre', 'n-amigo', 'n-mujer',
  'v-llevar', 'v-buscar', 'v-comer', 'v-tener', 'v-limpiar', 'v-recordar',
  'n-telefono', 'n-pluma', 'n-dinero', 'n-camisa', 'n-libro', 'n-comida', 'n-casa',
  'd-el', 'd-la', 'd-los', 'd-las', 'd-un', 'd-una', 'd-unos', 'd-unas',
  'd-ese', 'p-mi', 'p-su', 'a-nuevo', 'v-estar', 'cstr-estar-gerundio',
])

/** Средний словарь: репрезентативный срез всех частей речи (~120 слов) */
function midSet(): Set<string> {
  const r = rng(20260607)
  const s = new Set<string>(['p-yo', 'p-tu', 'p-el', 'p-ella', 'p-nosotros', 'p-ellos', 'p-usted'])
  for (const id of ALL_IDS) if (r() < 0.15) s.add(id)
  // гарантируем ключевые «требования» шаблонов, иначе всё будет not ready
  for (const req of ['v-ser', 'v-estar', 'v-tener', 'v-llevar', 'v-hay', 'v-gustar']) s.add(req)
  return s
}

/** Пул кандидатов шаблона: все слова осей + определители + прилагательные */
function templateCandidates(t: Template): Set<string> {
  const ids = new Set<string>()
  const addUnit = (u: Unit): void => {
    switch (u.kind) {
      case 'free':
        for (const w of (typeof u.words === 'function' ? u.words({}) : u.words)) ids.add(w.id)
        break
      case 'np':
        for (const w of u.nouns) ids.add(w.id)
        if (u.detSet !== 'none') for (const d of detWords(u.detSet)) ids.add(d.id)
        if (u.withAdj) for (const a of ALL_WORDS) if (a.pos === 'adjective') ids.add(a.id)
        break
      case 'npDep':
        for (const w of u.nouns) ids.add(w.id)
        // зависимые — тоже кандидаты (как unitCandidateIds в движке):
        // прирост прилагательных сравнений считается и должен совпадать
        for (const w of u.deps) ids.add(w.id)
        if (u.detSet !== 'none') for (const d of detWords(u.detSet)) ids.add(d.id)
        break
      case 'verbObj':
        for (const w of u.verbs) ids.add(w.id)
        for (const w of u.nouns) ids.add(w.id)
        if (u.detSet !== 'none') for (const d of detWords(u.detSet)) ids.add(d.id)
        if (u.withAdj) for (const a of ALL_WORDS) if (a.pos === 'adjective') ids.add(a.id)
        break
      case 'verbPrep':
        for (const w of u.verbs) ids.add(w.id)
        for (const w of u.preps) ids.add(w.id)
        for (const w of u.nouns) ids.add(w.id)
        break
      case 'anchorDep':
        for (const w of u.anchors) ids.add(w.id)
        for (const w of u.deps) ids.add(w.id)
        break
    }
  }
  for (const u of t.units) addUnit(u)
  return ids
}

/** Прямой пересчёт прироста: count(S∪{w}) − count(S) по кандидатам */
function bruteGains(t: Template, known: Set<string>, candidates: Iterable<string>): Map<string, number> {
  const base = countTemplate(t, known)
  const out = new Map<string, number>()
  for (const id of candidates) {
    if (known.has(id)) continue
    const g = countTemplate(t, new Set([...known, id])) - base
    if (g > 0) out.set(id, g)
  }
  return out
}

function compareMaps(actual: Map<string, number>, expected: Map<string, number>, label: string, tol = 0): void {
  const keys = new Set([...actual.keys(), ...expected.keys()])
  for (const k of keys) {
    const a = actual.get(k) ?? 0
    const e = expected.get(k) ?? 0
    expect(a, `${label}: слово ${k} — аналитика ${a}, прямой пересчёт ${e}`).toBe(e + tol)
  }
}

describe('Аналитический прирост совпадает с прямым пересчётом', () => {
  const TIE_IDS = TEMPLATES.filter((t) => t.units.some((u) => u.kind === 'verbObj' && u.matchNumberRole)).map((t) => t.id)

  it('tie-шаблоны: полный словарь кандидатов на малом словаре', () => {
    expect(TIE_IDS.length, 'tie-шаблоны найдены').toBeGreaterThan(0)
    for (const id of TIE_IDS) {
      const t = TEMPLATES.find((x) => x.id === id)!
      const gains = gainsTemplate(t, SMALL)
      const brute = bruteGains(t, SMALL, ALL_IDS)
      compareMaps(gains, brute, id)
    }
  })

  it('tie-шаблоны: средний словарь (~120 слов, коллокации и прилагательные)', () => {
    const mid = midSet()
    for (const id of TIE_IDS) {
      const t = TEMPLATES.find((x) => x.id === id)!
      if (!templateReady(t, mid)) continue
      const gains = gainsTemplate(t, mid)
      const brute = bruteGains(t, mid, templateCandidates(t))
      compareMaps(gains, brute, id)
    }
  })

  it('все шаблоны: малый словарь, кандидаты — пулы + посторонние слова', () => {
    const r = rng(777)
    // 30 посторонних слов: они не входят в пулы — прирост обязан быть 0
    const outsiders = ALL_IDS.filter(() => r() < 0.04).slice(0, 30)
    for (const t of allTemplates()) {
      if (!templateReady(t, SMALL)) continue
      const cands = [...templateCandidates(t), ...outsiders]
      const gains = gainsTemplate(t, SMALL)
      const brute = bruteGains(t, SMALL, cands)
      compareMaps(gains, brute, t.id)
    }
  })

  it('все шаблоны: средний словарь, кандидаты — пулы шаблона', () => {
    const mid = midSet()
    for (const t of allTemplates()) {
      if (!templateReady(t, mid)) continue
      const gains = gainsTemplate(t, mid)
      const brute = bruteGains(t, mid, templateCandidates(t))
      compareMaps(gains, brute, t.id)
    }
  })

  it('вне пулов шаблона прироста нет (посторонние слова не меняют подсчёт)', () => {
    const r = rng(4242)
    const outsiders = ALL_IDS.filter(() => r() < 0.05).slice(0, 40)
    for (const known of [SMALL, midSet()]) {
      for (const t of allTemplates()) {
        if (!templateReady(t, known)) continue
        const pools = templateCandidates(t)
        const gains = gainsTemplate(t, known)
        for (const id of outsiders) {
          if (pools.has(id) || known.has(id)) continue
          expect(gains.has(id), `${t.id}: постороннее ${id} без прироста`).toBe(false)
        }
      }
    }
  })
})
