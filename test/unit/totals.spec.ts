// ============================================================
// test/unit/totals.spec.ts — константы «веса» корпуса
// (shared/totals.ts) обязаны совпадать с реальными данными:
// футер берёт их без импорта словаря и шаблонов.
// ============================================================

import { describe, it, expect } from 'vitest'
import { ALL_WORDS } from '../../shared/data/words'
import { allTemplates } from '../../shared/phrases/templates'
import { totalPhrases } from '../../shared/stats'
import { PHRASES_MLN, TEMPLATE_TOTAL, WORD_TOTAL } from '../../shared/totals'

describe('totals — константы корпуса совпадают с данными', () => {
  it('количество слов', () => {
    expect(WORD_TOTAL).toBe(ALL_WORDS.length)
  })

  it('количество шаблонов', () => {
    expect(TEMPLATE_TOTAL).toBe(allTemplates().length)
  })

  it('миллионы фраз (формат футера)', () => {
    expect(PHRASES_MLN).toBe((totalPhrases() / 1e6).toFixed(1).replace('.', ','))
  })
})
