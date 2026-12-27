// Семантика фраз: однозначность подсказок и естественность сочетаний
// (жалобы пользователя: «кровать на кухне» — фраза или предложение?,
// «есть яйцо» — кушать или имеется?, «какая-то сестра» — так не говорят)
import { describe, expect, it } from 'vitest'
import { allTemplates } from '../../shared/phrases/templates'
import { walkFills, templateReady } from '../../shared/phrases/engine'
import { ALL_WORDS } from '../../shared/data/words/index'
import { getWord } from '../../shared/data/words'

const KNOWN = new Set(ALL_WORDS.map((w) => w.id))

/** Родные и близкие друзья — с неопределённым артиклем не сочетаются */
const RELATIVES = new Set([
  'n-padre', 'n-madre', 'n-hijo', 'n-hija', 'n-hermano', 'n-hermana', 'n-familia',
  'n-amigo', 'n-amiga',
])

const INDEF_HINT = /какой-то|какая-то|какое-то|какую-то|какого-то|каких-то|какие-то|каким-то|каком-то/

/** Родственный fill с неопределённым артиклем (первые 3 роли для отчёта) */
function indefRelativeFills(t: ReturnType<typeof allTemplates>[number]): string[] {
  const bad: string[] = []
  walkFills(t, KNOWN, (fill, kind) => {
    const ru = t.ru(fill, kind)
    for (const [k, v] of Object.entries(fill)) {
      if (!k.endsWith('#noun') || typeof v !== 'object' || !RELATIVES.has((v as { id: string }).id)) continue
      const role = k.slice(0, -'#noun'.length)
      const det = fill[`${role}#det`] as { det?: { indefinite?: boolean } } | null | undefined
      if (det?.det?.indefinite && INDEF_HINT.test(ru)) {
        bad.push(`${t.id} [${kind}] ${ru} ⇄ ${t.render(fill, kind)}`)
        return
      }
    }
  }, { maxLeaves: 20_000 })
  return [...new Set(bad)]
}

describe('семантика фраз: родные без «какой-то»', () => {
  it('ни один шаблон не сочетает родных с неопределённым артиклем и подсказкой', () => {
    const bad: string[] = []
    for (const t of allTemplates()) {
      if (!templateReady(t, KNOWN)) continue
      bad.push(...indefRelativeFills(t))
    }
    expect(bad, bad.slice(0, 10).join('\n')).toEqual([])
  })

  it('tener сохраняет «У меня есть сестра» ↔ «Tengo una hermana» (пара без подсказки)', () => {
    const t = allTemplates().find((x) => x.id === 't-pron-tener-noun')!
    expect(templateReady(t, KNOWN)).toBe(true)
    const ru = new Set<string>()
    const es = new Set<string>()
    walkFills(t, KNOWN, (fill, kind) => {
      const noun = fill['o#noun'] as { id: string }
      if (noun.id === 'n-hermana' && kind === 'aff') {
        ru.add(t.ru(fill, kind))
        es.add(t.render(fill, kind))
      }
    }, { maxLeaves: 50_000 })
    expect(ru.has('У меня есть сестра')).toBe(true)
    expect(es.has('Yo tengo una hermana')).toBe(true)
  })

  it('tener в прошлом/будущем без родных: «был отец», «будет сестра» не генерируем', () => {
    for (const id of ['t-past-tener-noun', 't-fut-tener-noun']) {
      const t = allTemplates().find((x) => x.id === id)!
      const bad: string[] = []
      walkFills(t, KNOWN, (fill) => {
        const noun = fill['o#noun'] as { id: string }
        if (RELATIVES.has(noun.id)) bad.push(`${id}: ${t.ru(fill, 'aff')}`)
      }, { maxLeaves: 30_000 })
      expect(bad, bad.slice(0, 5).join('\n')).toEqual([])
    }
  })

  it('ser-prof: предикат — не родня («Отец — сын» не генерируем)', () => {
    const t = allTemplates().find((x) => x.id === 't-noun-ser-prof')!
    const bad: string[] = []
    walkFills(t, KNOWN, (fill, kind) => {
      const dep = fill.n as { id: string }
      if (RELATIVES.has(dep.id)) bad.push(`[${kind}] ${t.ru(fill, kind)}`)
    }, { maxLeaves: 30_000 })
    expect(bad, bad.slice(0, 5).join('\n')).toEqual([])
  })
})

describe('семантика фраз: признак задаёт конкретность', () => {
  it('ser-adj: «(Какая-то) книга (была) большая» — нет: предикат известен, предмет конкретный', () => {
    for (const id of ['t-noun-ser-adj', 't-past-ser-adj']) {
      const t = allTemplates().find((x) => x.id === id)!
      const bad: string[] = []
      walkFills(t, KNOWN, (fill, kind) => {
        const ru = t.ru(fill, kind)
        if (INDEF_HINT.test(ru)) bad.push(`${id} [${kind}] ${ru}`)
      }, { maxLeaves: 50_000 })
      expect(bad, bad.slice(0, 5).join('\n')).toEqual([])
    }
  })
})

describe('семантика фраз: уборка — только помещения', () => {
  it('«Limpio la cocina» → «Я убираю кухню» (артикль без подсказки)', () => {
    const t = allTemplates().find((x) => x.id === 't-pron-v-limpiar')!
    const fill = {
      s: getWord('p-yo'),
      'o#noun': getWord('n-cocina'),
      'o#num': 'sg' as const,
      'o#det': getWord('d-la'),
      'o#adj': null,
    }
    expect(t.render(fill, 'aff')).toBe('Yo limpio la cocina')
    expect(t.ru(fill, 'aff')).toBe('Я убираю кухню')
  })

  it('«учитель убирает карандаш/книгу/стол» нигде не генерируется', () => {
    const bad: string[] = []
    for (const t of allTemplates()) {
      if (!templateReady(t, KNOWN)) continue
      walkFills(t, KNOWN, (fill, kind) => {
        const v = fill.v as { id?: string } | undefined
        const ru = t.ru(fill, kind)
        if (v?.id === 'v-limpiar' && /(карандаш|ручк|книг|стол|телефон|рубашк)/.test(ru)) {
          bad.push(`${t.id} [${kind}] ${ru}`)
        }
      }, { maxLeaves: 20_000 })
    }
    expect(bad, bad.slice(0, 5).join('\n')).toEqual([])
  })
})

describe('семантика фраз: estar-place и hay', () => {
  it('estar-place: подсказка с глаголом «находится» — «кровать на кухне» неоднозначно', () => {
    const t = allTemplates().find((x) => x.id === 't-noun-estar-place')!
    const bad: string[] = []
    walkFills(t, KNOWN, (fill, kind) => {
      const ru = t.ru(fill, kind)
      const es = t.render(fill, kind)
      if (!ru.includes('находится')) bad.push(`${ru} ⇄ ${es}`)
      if (kind === 'aff' && !/^.{1,40}? находится /.test(ru)) bad.push(`нет глагола: ${ru}`)
    }, { maxLeaves: 30_000 })
    expect(bad, bad.slice(0, 5).join('\n')).toEqual([])
    // прямая регрессия на пример пользователя
    const fill = {
      's#noun': getWord('n-cama'),
      's#num': 'sg' as const,
      's#det': getWord('d-una'),
      's#adj': null,
      'o#noun': getWord('n-cocina'),
      'o#num': 'sg' as const,
      'o#det': getWord('d-la'),
      'o#adj': null,
    }
    expect(t.ru(fill, 'aff')).toBe('(Какая-то) кровать находится на кухне')
    expect(t.render(fill, 'aff')).toBe('Una cama está en la cocina')
  })

  it('hay: еда/напитки — «Здесь есть …» (не двусмысленно с «кушать»), вещи — «Есть …»', () => {
    const t = allTemplates().find((x) => x.id === 't-hay-noun')!
    const bad: string[] = []
    walkFills(t, KNOWN, (fill, kind) => {
      const noun = fill['o#noun'] as { nounClass?: string }
      const ru = t.ru(fill, kind)
      const food = noun.nounClass === 'food' || noun.nounClass === 'drink'
      if (kind === 'aff') {
        if (food && !ru.startsWith('Здесь есть')) bad.push(`еда без «здесь»: ${ru}`)
        if (!food && ru.startsWith('Здесь')) bad.push(`вещь с «здесь»: ${ru}`)
      }
      if (kind === 'neg' && /мно (яйца|фрукта|яблока|банана|помидора)/.test(ru)) bad.push(`ед.ч. после «нет»: ${ru}`)
    }, { maxLeaves: 30_000 })
    expect(bad, bad.slice(0, 5).join('\n')).toEqual([])
  })

  it('количество: счётные продукты — родительный мн.ч. («много яиц», не «много яйца»)', () => {
    const bad: string[] = []
    for (const t of allTemplates()) {
      if (!templateReady(t, KNOWN)) continue
      walkFills(t, KNOWN, (fill, kind) => {
        const ru = t.ru(fill, kind)
        if (/много (яйца|фрукта|яблока|банана|помидора)|мало (яйца|фрукта|яблока|банана|помидора)/.test(ru)) {
          bad.push(`${t.id} [${kind}] ${ru}`)
        }
      }, { maxLeaves: 20_000 })
    }
    expect(bad, bad.slice(0, 10).join('\n')).toEqual([])
    // прямая регрессия: hay + huevo
    const t = allTemplates().find((x) => x.id === 't-hay-noun')!
    const fill = {
      'o#noun': getWord('n-huevo'),
      'o#num': 'sg' as const,
      'o#det': getWord('d-mucho'),
      'o#adj': null,
    }
    expect(t.ru(fill, 'aff')).toBe('Здесь есть много яиц')
    expect(t.ru(fill, 'neg')).toBe('Нет яиц')
    expect(t.render(fill, 'aff')).toBe('Hay mucho huevo')
  })
})

describe('семантика фраз: жалобы «странное сочетание» (шесть фраз)', () => {
  const BAD = [
    /хочет мало/, // «Su familia no quiere poco tiempo»
    /хочу мало/,
    /мало жизни/, // «Hay poca vida»
    /Почему (ты )?понимае/, // «¿Por qué entiendes?»
    /Когда (ты )?понимае/,
    /(Всегда|всегда) (идёшь|приходишь|понимаешь|живёшь)/, // «¿Ustedes siempre van?»
    /понимае(т|шь|м|те) вместе/, // «Ustedes no entienden juntos»
    /спит(е)? (медленно|быстро)/,
    /понимае(т|шь|м|те) медленно/,
    /(Почему|Когда) (ты )?(живёшь|идёшь)/,
  ]

  it('ни в одном шаблоне не генерируются эти сочетания', () => {
    const bad: string[] = []
    for (const t of allTemplates()) {
      if (!templateReady(t, KNOWN)) continue
      walkFills(t, KNOWN, (fill, kind) => {
        const ru = t.ru(fill, kind)
        if (BAD.some((re) => re.test(ru))) bad.push(`${t.id} [${kind}] ${ru} ⇄ ${t.render(fill, kind)}`)
      }, { maxLeaves: 100_000 })
    }
    expect(bad, bad.slice(0, 10).join('\n')).toEqual([])
  })

  it('querer: «poco» запрещён, «mucho» остался («Quiero mucho café»)', { timeout: 90_000 }, () => {
    // «¿Tu niña quiere poco tiempo?» — не генерируем; «quiero mucho café» — да.
    // Полное дерево t-noun-v-do после B1 ~700M листьев — при бюджете 100 тыс.
    // шаг сэмплирования перепрыгивает querer×café. Инвариант — о ЗАПРЕТЕ
    // poco после querer (правило det-оси), не о размере корпуса:
    // сжимаем known-набор до «querer + кафе + определители количества» —
    // шаг = 1, обе проверки проходят по полному поддереву
    const t = allTemplates().find((x) => x.id === 't-noun-v-do')!
    const QUERER_CTX = new Set([
      ...ALL_WORDS.filter((w) => w.pos !== 'noun' && w.pos !== 'verb').map((w) => w.id),
      // ось подлежащего — PERSON_NOUNS: без человека в наборе шаблон не готов
      'v-querer', 'n-cafe', 'n-padre',
    ])
    const bad: string[] = []
    let muchoOk = false
    walkFills(t, QUERER_CTX, (fill, kind) => {
      const v = fill.v as { id: string }
      const det = fill['o#det'] as { id?: string } | null
      if (v.id !== 'v-querer' || det?.id !== 'd-poco') return
      bad.push(`${kind}: ${t.render(fill, kind)}`)
      return
    }, { maxLeaves: 500_000 })
    walkFills(t, QUERER_CTX, (fill, kind) => {
      const v = fill.v as { id: string }
      const noun = fill['o#noun'] as { id: string }
      const det = fill['o#det'] as { id?: string } | null
      if (v.id === 'v-querer' && det?.id === 'd-mucho' && noun.id === 'n-cafe' && kind === 'aff') {
        muchoOk = t.render(fill, kind) === 'La/el кафе хочет много кофе' || t.render(fill, kind).includes('mucho café')
      }
    }, { maxLeaves: 500_000 })
    expect(bad, bad.slice(0, 5).join('\n')).toEqual([])
    expect(muchoOk).toBe(true)
  })

  it('hay: «Hay vida» остаётся, «Hay poca/una vida» — нет', () => {
    const t = allTemplates().find((x) => x.id === 't-hay-noun')!
    const fills: string[] = []
    walkFills(t, KNOWN, (fill, kind) => {
      const noun = fill['o#noun'] as { id: string }
      if (noun.id === 'n-vida') fills.push(`${kind}: ${t.ru(fill, kind)} ⇄ ${t.render(fill, kind)}`)
    }, { maxLeaves: 30_000 })
    expect(fills.length).toBeGreaterThan(0)
    for (const f of fills) {
      expect(f, f).not.toMatch(/poca vida|una vida|мало жизни/)
      expect(f, f).toMatch(/hay vida|no hay vida|есть жизнь|нет жизни/i)
    }
  })

  it('manner: «juntos» без entender; «bien/mal» со всеми глаголами', () => {
    const t = allTemplates().find((x) => x.id === 't-pron-v-manner')!
    const bad: string[] = []
    let entenderBien = false
    walkFills(t, KNOWN, (fill, kind) => {
      const v = fill.v as { id: string }
      const adv = fill.adv as { id: string }
      const ru = t.ru(fill, kind)
      if (v.id === 'v-entender' && adv.id === 'adv-juntos') bad.push(`${kind}: ${ru}`)
      if (v.id === 'v-entender' && adv.id === 'adv-bien' && kind === 'aff') entenderBien = true
    }, { maxLeaves: 30_000 })
    expect(bad, bad.slice(0, 5).join('\n')).toEqual([])
    expect(entenderBien).toBe(true)
  })

  it('qw cuando/porque: entender/ir/vivir/venir исключены, trabajas/comes — остались', () => {
    for (const id of ['t-qw-porque', 't-qw-cuando']) {
      const t = allTemplates().find((x) => x.id === id)!
      const verbs = (t.units[0] as { words: Array<{ id: string }> }).words
      const ids = new Set(verbs.map((v) => v.id))
      for (const banned of ['v-entender', 'v-ir', 'v-vivir', 'v-venir']) expect(ids.has(banned), id + ': ' + banned).toBe(false)
      expect(ids.has('v-trabajar')).toBe(true)
    }
    // siempre-ось тоже без этих глаголов, «Ya entiendo» — ось adverb2 — цел;
    // casi/apenas — только стативы («casi entiendo» да, «casi vienes» нет)
    const adverb = allTemplates().find((x) => x.id === 't-pron-v-adverb')!
    const ids = new Set(((adverb.units[2] as unknown as { words: Array<{ id: string }> }).words).map((v) => v.id))
    expect(ids.has('v-ir')).toBe(false)
    expect(ids.has('v-entender')).toBe(false)
    const adverb2 = allTemplates().find((x) => x.id === 't-pron-v-adverb2')!
    const adverbWords = (adverb2.units[2] as unknown as { words: (chosen: { adv?: { id: string } }) => Array<{ id: string }> }).words
    const ids2 = new Set(adverbWords({ adv: { id: 'adv-ya' } }).map((v) => v.id))
    expect(ids2.has('v-entender')).toBe(true) // «Ya entiendo» сохранён
    const idsCasi = new Set(adverbWords({ adv: { id: 'adv-casi' } }).map((v) => v.id))
    expect(idsCasi.has('v-entender')).toBe(true)
    expect(idsCasi.has('v-venir')).toBe(false)
    expect(idsCasi.has('v-vivir')).toBe(false)
  })
})
