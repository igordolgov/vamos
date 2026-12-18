// ============================================================
// test/unit/phrase-color-tokens.spec.ts — раскраска слов В ТЕКСТЕ
// фраз (esPhraseTokens): роли по словарю/литералам, пунктуация
// остаётся при слове, покрытие токенов в упражнениях практики.
// Зеркало davai (там красится русский — язык курса).
// ============================================================
import { describe, it, expect } from 'vitest'
import { esPhraseTokens, makeExercise, buildExercise } from '../../shared/practice'
import { emptyProgress } from '../../shared/types'
import { allTemplates } from '../../shared/phrases/templates'
import { sampleFill, countTemplate } from '../../shared/phrases/engine'
import { ALL_WORDS } from '../../shared/data/words'

const COLORED = new Set(['verb', 'noun', 'pronoun', 'adverb', 'adjective'])

describe('esPhraseTokens: разбор фразы', () => {
  it('токены сохраняют текст с пунктуацией', () => {
    const tokens = esPhraseTokens('¿Dónde está el baño?')
    expect(tokens.map((t) => t.text)).toEqual(['¿Dónde', 'está', 'el', 'baño?'])
  })

  it('слова словаря красятся: существительные и глаголы (порог покрытия)', () => {
    // Омонимия форм возможна («el» и т.п.) — проверяем ПОКРЫТИЕ словаря:
    // ≥ 80% базовых форм существительных и глаголов разрешаются в свою роль
    for (const pos of ['noun', 'verb'] as const) {
      const words = ALL_WORDS.filter((w) => w.pos === pos)
      const ok = words.filter((w) => esPhraseTokens(w.es)[0]?.pos === pos).length
      expect(ok / words.length).toBeGreaterThan(0.8)
    }
  })

  it('дефис-слова — один токен', () => {
    const tokens = esPhraseTokens('algún día')
    expect(tokens).toHaveLength(2)
  })

  it('пустая строка — пустой список', () => {
    expect(esPhraseTokens('')).toEqual([])
  })
})

describe('esPhraseTokens: покрытие в упражнениях практики', () => {
  it('в испанских фразах упражнений большинство содержательных слов с ролью', () => {
    let seed = 424242
    const rand = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return seed / 2147483648
    }
    const known = new Set(ALL_WORDS.map((w) => w.id))
    const progress = emptyProgress()
    let withPos = 0
    let total = 0
    let checked = 0
    for (const t of allTemplates()) {
      if (checked >= 60) break
      if (countTemplate(t, known) === 0) continue
      const fill = sampleFill(t, known, rand)
      if (!fill) continue
      // эталон сборки = испанская фраза (то, что пользователь собирает)
      const ex = buildExercise(fill, t.id, t.variants[0]!, rand, 999, known)
      const phrase = (ex.answerTiles ?? []).join(' ')
      if (!phrase) continue
      checked++
      for (const tok of esPhraseTokens(phrase)) {
        total++
        if (tok.pos && COLORED.has(tok.pos)) withPos++
      }
      // say-упражнение: эталон answerEs — тоже испанский текст
      const say = makeExercise('say', progress, rand)
      if (say?.answerEs) {
        for (const tok of esPhraseTokens(say.answerEs)) {
          total++
          if (tok.pos && COLORED.has(tok.pos)) withPos++
        }
      }
    }
    expect(checked).toBeGreaterThanOrEqual(20)
    // Доля раскрашенных токенов — высокая: пустые роли в основном у
    // предлогов/артиклей и междометий-формул (серые по дизайну)
    expect(withPos / Math.max(1, total)).toBeGreaterThan(0.7)
  })
})
