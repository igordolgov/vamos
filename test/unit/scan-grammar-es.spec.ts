// ============================================================
// test/unit/scan-grammar-es.spec.ts — скан классов испанской
// грамматики по всем фразам генератора (запрос пользователя:
// «Есть ли подобные ошибки в vamos? Исправь подобные правила»).
//
// Классы (зеркало scan-bugs-davai):
// 1. СЛИЯНИЕ ПРЕДЛОГА: a + el = al, de + el = del — «quiero a el
//    amigo» не говорят; render-путь обязан идти через joinPrepNP.
// 2. СЕМАНТИКА querer/знать: querer (о лице) — «любить», не
//    «знать»: querer-формы при русском «зна…» не генерируются
//    (легальная пара «хочу знать» → «Quiero saber» исключена).
// 3. saber/conocer — «знать»: при русском «люби…» не генерируются
//    (легальная пара «уметь любить» → «Sabes amar» исключена).
// 4. КИРИЛЛИЦА В ES: испанский рендер не содержит букв кириллицы
//    (глосс-утечки, незаполненные плейсхолдеры).
// 5. МУСОР: undefined/NaN в любом рендере.
// ============================================================
import { describe, it, expect } from 'vitest'
import { ALL_WORDS } from '../../shared/data/words'
import { allTemplates } from '../../shared/phrases/templates'
import { walkFills } from '../../shared/phrases/engine'
import type { Fill, PhraseKind, Template } from '../../shared/phrases/schema'

const ALL = new Set(ALL_WORDS.map((w) => w.id))

const A_EL_RE =
  /(?<![a-záéíóúñüA-ZÁÉÍÓÚÑÜ])(?:a|A) el\b|(?<![a-záéíóúñüA-ZÁÉÍÓÚÑÜ])(?:de|De) el\b/
const QUERER_RE = /\b(?:quiero|quieres|quiere|queremos|quieren|querr)/i
const SABER_RE =
  /\b(?:sé|sabes|sabe|sabemos|saben|conozco|conoces|conoce|conocemos|conocen)\b/i
const ZNA_RU = /(?:^|[^а-яёА-ЯЁ])зна(?:ю|ешь|ет|ем|ете|ют|ть)\b/
const LUB_RU = /(?:^|[^а-яёА-ЯЁ])люб(?:лю|ишь|ит|им|ите|ят|ить|овь)\b/
const KHOTET_RU = /(?:^|[^а-яёА-ЯЁ])хо(?:чу|чешь|чет|тим|тите|тят|ть)\b/
const UMET_RU = /(?:^|[^а-яёА-ЯЁ])ум(?:ею|еешь|еет|еем|еете|еют|еть)\b/
const CYRILLIC_RE = /[\u0400-\u04FF]/
const GARBAGE_RE = /undefined|NaN/

function scanTemplates(
  maxLeaves: number,
  visit: (t: Template, es: string, ru: string) => void,
): void {
  for (const t of allTemplates()) {
    walkFills(t, ALL, (fill: Fill, kind: PhraseKind) => {
      let es = ''
      let ru = ''
      try {
        es = t.render(fill, kind)
        ru = t.ru(fill, kind)
      } catch {
        return // шаблон с недостроенной заливкой не даёт фразы
      }
      visit(t, es, ru)
    }, { maxLeaves })
  }
}

describe('классы испанской грамматики по всем фразам (ответ на «есть ли подобные ошибки в vamos?»)', () => {
  it('слияние: ни одной фразы «a el / de el» — только al / del', () => {
    scanTemplates(60_000, (t, es) => {
      if (A_EL_RE.test(es)) expect(`${t.id}: ${es}`, 'нет слияния a el / de el').toBe('')
    })
  }, 300_000)

  it('семантика: querer не отвечает за «знать», saber/conocer — за «любить»', () => {
    scanTemplates(60_000, (t, es, ru) => {
      // «хочу знать» → «Quiero saber» — модальный querer легален
      if (QUERER_RE.test(es) && ZNA_RU.test(ru) && !KHOTET_RU.test(ru)) {
        expect(`${t.id}: ${ru} → ${es}`, 'querer при русском «зна…»').toBe('')
      }
      // «умеешь любить» → «Sabes amar» — saber при «уметь» легален
      if (SABER_RE.test(es) && LUB_RU.test(ru) && !UMET_RU.test(ru)) {
        expect(`${t.id}: ${ru} → ${es}`, 'saber/conocer при русском «люби…»').toBe('')
      }
    })
  }, 300_000)

  it('испанский рендер без кириллицы и мусора (undefined/NaN)', () => {
    scanTemplates(60_000, (t, es, ru) => {
      if (CYRILLIC_RE.test(es)) expect(`${t.id}: ${es}`, 'кириллица в испанском').toBe('')
      if (GARBAGE_RE.test(es) || GARBAGE_RE.test(ru)) {
        expect(`${t.id}: ${ru} → ${es}`, 'undefined/NaN в рендере').toBe('')
      }
    })
  }, 300_000)
})
