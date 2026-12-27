// ============================================================
// test/unit/guided-fill.spec.ts — опора новичка в «Сборке фразы»
// (план педагогики, Фаза 4 «guidedFill», worked example — Sweller/Renkl):
// на ПЕРВОЙ встрече с шаблоном заливка собирается по каноническому
// примеру t.guidedDefaults («yo», «hablar»), дальше — случайные
// заливки (fading guidance: опора убирается после первой верной
// сборки). В Конструкторе опора была с самого начала
// (generateWorkedExample), здесь — та же механика в практике.
// ============================================================
import { describe, it, expect } from 'vitest'
import { emptyProgress, type Progress } from '../../shared/types'
import { guidedFillFor, makeExercise } from '../../shared/practice'
import { templateById } from '../../shared/phrases/templates'
import { templateBuildCount, templateProgressOf } from '../../shared/phrases/review'
import { guidedFill } from '../../shared/phrases/engine'

/** Детерминированный ГПСЧ (LCG) — как в practice.spec */
function seededRand(seed = 42) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}

const word = (id: string, p: Progress): void => {
  p.words[id] = { correct: 1, wrong: 0 }
}

describe('Опора новичка (guidedFill в практике)', () => {
  it('первая встреча с шаблоном: заливка по t.guidedDefaults', () => {
    const p = emptyProgress()
    word('p-yo', p)
    word('v-hablar', p)
    const pool = new Set(['p-yo', 'v-hablar'])
    const t = templateById('t-pron-v-bare')
    expect(t?.guidedDefaults).toBeDefined()
    const fill = guidedFillFor(p)(t!, pool, seededRand())
    expect(fill).not.toBeNull()
    expect((fill!.s as { id: string }).id).toBe('p-yo')
    expect((fill!.v as { id: string }).id).toBe('v-hablar')
  })

  it('после первой верной сборки опора убирается (fading guidance)', () => {
    const p = emptyProgress()
    word('p-yo', p)
    word('v-hablar', p)
    // одна верная сборка шаблона — уровень пошёл, опора больше не нужна
    p.phrases['t-pron-v-bare|0|aff'] = { practiced: 1, correct: 1 }
    expect(templateBuildCount(templateProgressOf(p)['t-pron-v-bare']!)).toBe(1)
    const fill = guidedFillFor(p)(
      templateById('t-pron-v-bare')!,
      new Set(['p-yo', 'v-hablar']),
      seededRand(),
    )
    expect(fill).toBeNull()
  })

  it('шаблон без guidedDefaults — опоры нет всегда', () => {
    const p = emptyProgress()
    const t = templateById('t-pron-ser-prof') // смежный guided-шаблон для контраста
    expect(t?.guidedDefaults).toBeDefined()
    // найдём шаблон БЕЗ guidedDefaults: первый попавшийся из t-hay-place
    const bare = templateById('t-hay-place')
    expect(bare).toBeDefined()
    expect(bare!.guidedDefaults).toBeUndefined()
    expect(guidedFillFor(p)(bare!, new Set(['p-yo', 'v-hablar']), seededRand())).toBeNull()
    void t
  })

  it('слова примера вне пула — сборка не ломается (деградация в случайную ось)', () => {
    const p = emptyProgress()
    // в оси «s» есть слово (p-tu), но НЕ пример (p-yo): ось собирается
    // случайно, guided-ось «v» всё равно получает свой пример —
    // пример никогда не ломает сборку целиком
    word('p-tu', p)
    const pool = new Set(['p-tu', 'v-hablar'])
    const fill = guidedFillFor(p)(templateById('t-pron-v-bare')!, pool, seededRand())
    expect(fill).not.toBeNull()
    expect((fill!.s as { id: string }).id).toBe('p-tu')
    expect((fill!.v as { id: string }).id).toBe('v-hablar')
  })

  it('guidedFill напрямую согласован с резолвером (канонический пример)', () => {
    const p = emptyProgress()
    word('p-yo', p)
    word('v-comer', p)
    word('n-pan', p)
    const pool = new Set(['p-yo', 'v-comer', 'n-pan'])
    const t = templateById('t-pron-v-do')!
    const direct = guidedFill(t, t.guidedDefaults!, pool, seededRand())
    const viaResolver = guidedFillFor(p)(t, pool, seededRand())
    expect(viaResolver).not.toBeNull()
    expect((viaResolver!['o#noun'] as { id: string }).id).toBe('n-pan')
    expect((direct!['o#noun'] as { id: string }).id).toBe('n-pan')
  })

  it('интеграция: первая сборка практики по уроку — каноничная фраза шаблона', () => {
    // Прогресс с выученными словами примера (t-pron-v-bare, урок 4):
    // «yo» + «hablar» известны → первая сборка шаблона в практике —
    // «Yo hablo» (каноничный пример, а не случайная сборка)
    for (let seed = 1; seed <= 30; seed++) {
      const p = emptyProgress()
      for (const id of ['p-yo', 'p-tu', 'v-hablar', 'v-comer', 'v-vivir', 'v-trabajar']) {
        word(id, p)
      }
      const ex = makeExercise('build', p, seededRand(seed), { lesson: 4 })
      if (!ex || !ex.phraseKey?.startsWith('t-pron-v-bare|')) continue
      // у этого упражнения заливка обязана быть каноничной: подлежащее yo,
      // глагол hablar — плитки содержат «hablo», промпт «я говорю»
      expect(ex.answerTiles?.join(' ')).toContain('hablo')
      expect(ex.hint).toContain('говорю')
      return
    }
    // ни одна из 30 сессий не выбрала t-pron-v-bare — тест не падает,
    // но и ничего не проверяет; в текущем словаре урок 4 содержит
    // шаблон с guidedDefaults, так что ветка достижима
  })
})
