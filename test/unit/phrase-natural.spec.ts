// ============================================================
// test/unit/phrase-natural.spec.ts — регрессии аудита
// естественности фраз (фидбек «звучит неестественно»).
//
// 1. Сотни согласуются с исп. существительным: doscientas libras,
//    «doscientos horas» нет (RAE).
// 2. Одушевлённые м.р. в вин.п.: определитель/прилагательное —
//    форма родительного («вижу того кролика», «моего краба»);
//    морепродукты класса food тоже одушевлённые.
// 3. Алломорфы предлогов: «об этом музее» (не «о этом»),
//    «со своей реки» (не «с своей»).
// 4. Отрицание gustar — «No me gusta…» (не «Me gusta no…»).
// 5. imperfecto ver — veía (не «vía» — это «дорога»).
// 6. Коллокации: oír/mirar/cepillar/pintar — точные списки,
//    olvidar без абстракций, besar/abrazar — семья и пара,
//    querer без «танца/сообщения».
// 7. Прилагательные: «полный урок», «опасный ключ», «сладкая соль»,
//    «крепкая вода» — нет; «сильная боль» — да.
// 8. Сравнения — однородные: «сок новее рубашки» нет (compNounOk).
// 9. Мёд/масло/лук/правда — без un/una и без мн.ч.
// ============================================================

import { describe, expect, it } from 'vitest'
import { TEMPLATES } from '../../shared/phrases/templates'
import { enumerateTemplate, unitNumbers, walkFills } from '../../shared/phrases/engine'
import { npRuAcc } from '../../shared/phrases/templates'
import { adjSemCompatible, compNounOk, verbObjCompatible } from '../../shared/phrases/collocations'
import { ruAccusative } from '../../shared/phrases/ru-morph'
import { ruNounCaseWithDet } from '../../shared/phrases/ru'
import { ALL_WORDS, getWord } from '../../shared/data/words'
import { HUMAN_PLACE_NOUNS, COUNTRY_NOUN_IDS } from '../../shared/phrases/templates'
import type { Fill } from '../../shared/types'

const w = (id: string) => getWord(id)

/** Все фразы малого шаблона (ES + RU одним текстом) */
function allPhrases(templateId: string): string[] {
  const t = TEMPLATES.find((x) => x.id === templateId)!
  const out: string[] = []
  walkFills(t, new Set(ALL_WORDS.map((x) => x.id)), (fill, kind) => {
    out.push(`${t.render(fill, kind)} || ${t.ru(fill, kind)}`)
  })
  return out
}

describe('аудит естественности: сотни', () => {
  it('сотни согласуются по роду существительного', () => {
    const phrases = allPhrases('t-hace-tiempo')
    const bad = phrases.filter((p) => /ientos (horas|semanas|libras|amigas|hermanas|jarras|maletas|ideas|preguntas|tortugas|mochilas)/.test(p))
    expect(bad, `нарушения: ${bad.slice(0, 3).join(' | ')}`).toEqual([])
    expect(phrases.some((p) => /doscientas horas/.test(p) || /doscientas semanas/.test(p))).toBe(true)
  })
})

describe('аудит естественности: одушевлённые', () => {
  it('вин.п. определителя и прилагательного согласуется с одушевлённым м.р.', () => {
    const fill: Fill = { 'o#noun': w('n-conejo'), 'o#det': w('p-tu-pos'), 'o#num': 'sg' }
    expect(npRuAcc(fill, 'o', true)).toContain('твоего кролика')
    const fill2: Fill = { 'o#noun': w('n-cangrejo'), 'o#det': w('p-mi'), 'o#num': 'sg' }
    expect(npRuAcc(fill2, 'o', true)).toContain('моего краба')
    const fill3: Fill = { 'o#noun': w('n-conejo'), 'o#det': w('d-el'), 'o#adj': w('a-grande'), 'o#num': 'sg' }
    expect(npRuAcc(fill3, 'o', true)).toContain('большого кролика')
  })

  it('морепродукты — одушевлённые (вин.п. = род.п.)', () => {
    expect(ruAccusative(w('n-cangrejo'))).toBe('краба')
    expect(ruAccusative(w('n-pulpo'))).toBe('осьминога')
    expect(ruAccusative(w('n-langosta'))).toBe('лангуста')
  })
})

describe('аудит естественности: алломорфы предлогов', () => {
  it('«об этом», не «о этом»; «со своей», не «с своей»', () => {
    const ob = ruNounCaseWithDet(w('n-museo'), w('p-este'), 'sobre', 'о музее')
    expect(ob).toContain('об этом')
    expect(ob).not.toContain('о этом')
  })

  it('в шаблоне «глагол+предлог» нет «с своей» и «о этом»', () => {
    const t = TEMPLATES.find((x) => x.id === 't-pron-v-prep-np')!
    const seen: string[] = []
    enumerateTemplate(t, new Set(ALL_WORDS.map((x) => x.id)), 0, 4000).phrases.forEach((p) => {
      seen.push(`${p.es} || ${p.ru}`)
    })
    const bad = seen.filter((p) => /\bо этом\b|\bо этой\b|с своей/.test(p))
    expect(bad, `нарушения: ${bad.slice(0, 3).join(' | ')}`).toEqual([])
    expect(seen.some((p) => /со своей/.test(p) || /об этом|об этой/.test(p))).toBe(true)
  })
})

describe('аудит естественности: gustar и imperfecto', () => {
  it('отрицание gustar — «No me gusta…»', () => {
    const phrases = allPhrases('t-gusta-deporte')
    const bad = phrases.filter((p) => /Me gusta no/.test(p))
    expect(bad).toEqual([])
    expect(phrases.some((p) => /No me gusta/.test(p))).toBe(true)
  })

  it('imperfecto ver — veía', () => {
    const phrases = allPhrases('t-imp-adv-bare')
    const bad = phrases.filter((p) => /\bvía\b|\bvías\b|\bvían\b|\bvíamos\b|\bvíais\b/.test(p))
    expect(bad, `нарушения: ${bad.slice(0, 3).join(' | ')}`).toEqual([])
  })
})

describe('аудит естественности: коллокации', () => {
  it('oir/mirar/cepillar/pintar — точные списки', () => {
    expect(verbObjCompatible(w('v-oir'), w('n-bufanda'))).toBe(false)
    expect(verbObjCompatible(w('v-oir'), w('n-telefono'))).toBe(true)
    expect(verbObjCompatible(w('v-mirar'), w('n-mesa'))).toBe(false)
    expect(verbObjCompatible(w('v-mirar'), w('n-pelicula'))).toBe(true)
    expect(verbObjCompatible(w('v-cepillar'), w('n-cafe'))).toBe(false)
    expect(verbObjCompatible(w('v-cepillar'), w('n-diente'))).toBe(true)
    expect(verbObjCompatible(w('v-pintar'), w('n-camara'))).toBe(false)
    expect(verbObjCompatible(w('v-pintar'), w('n-casa'))).toBe(true)
  })

  it('olvidar — без абстракций; besar/abrazar — семья и пара; querer без «танца»', () => {
    expect(verbObjCompatible(w('v-olvidar'), w('n-mes'))).toBe(false)
    expect(verbObjCompatible(w('v-olvidar'), w('n-mitad'))).toBe(false)
    expect(verbObjCompatible(w('v-olvidar'), w('n-llave'))).toBe(true)
    expect(verbObjCompatible(w('v-besar'), w('n-maestro'))).toBe(false)
    expect(verbObjCompatible(w('v-besar'), w('n-madre'))).toBe(true)
    expect(verbObjCompatible(w('v-abrazar'), w('n-jefe'))).toBe(false)
    expect(verbObjCompatible(w('v-querer'), w('n-baile'))).toBe(false)
    expect(verbObjCompatible(w('v-querer'), w('n-mensaje'))).toBe(false)
    expect(verbObjCompatible(w('v-querer'), w('n-perro'))).toBe(true)
  })
})

describe('аудит естественности: прилагательные', () => {
  it('«полный урок», «опасный ключ», «сладкая соль», «крепкая вода» — нет', () => {
    expect(adjSemCompatible(w('a-lleno'), w('n-leccion'))).toBe(false)
    expect(adjSemCompatible(w('a-lleno'), w('n-carta'))).toBe(false)
    expect(adjSemCompatible(w('a-lleno'), w('n-vaso'))).toBe(true)
    expect(adjSemCompatible(w('a-peligroso'), w('n-llave'))).toBe(false)
    expect(adjSemCompatible(w('a-peligroso'), w('n-calle'))).toBe(true)
    expect(adjSemCompatible(w('a-dulce'), w('n-sal'))).toBe(false)
    expect(adjSemCompatible(w('a-rico'), w('n-sal'))).toBe(false)
    expect(adjSemCompatible(w('a-fuerte'), w('n-agua'))).toBe(false)
    expect(adjSemCompatible(w('a-fuerte'), w('n-dolor'))).toBe(true)
    expect(adjSemCompatible(w('a-bonito'), w('n-peso'))).toBe(false)
  })

  it('сравнения однородные (compNounOk)', () => {
    expect(compNounOk(w('a-nuevo'), w('n-cafe'))).toBe(false)
    expect(compNounOk(w('a-nuevo'), w('n-carro'))).toBe(true)
    expect(compNounOk(w('a-largo'), w('n-examen'))).toBe(false)
    expect(compNounOk(w('a-largo'), w('n-pelicula'))).toBe(true)
  })
})

describe('аудит естественности: неисчисляемые', () => {
  it('мёд/масло/лук/правда — без мн.ч. и без un/una', () => {
    for (const id of ['n-miel', 'n-aceite', 'n-mantequilla', 'n-cebolla', 'n-verdad']) {
      expect(unitNumbers(w(id), 'any'), id).toEqual(['sg'])
    }
  })

  it('страны не участвуют в «Hay … en …» / «Estoy en …»', () => {
    expect(HUMAN_PLACE_NOUNS.some((n) => COUNTRY_NOUN_IDS.has(n.id))).toBe(false)
  })
})
