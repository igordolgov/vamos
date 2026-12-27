// ============================================================
// test/components/goal-build.spec.ts — «Собери сам по цели»
// (план Фаза 4, генеративное ядро):
// 1) GoalTiles — карта целей: цель по-русски + эталон по-испански,
//    клики pick/back;
// 2) GoalBuild — дрилл цели на QuizBuild: первая сборка шаблона —
//    каноничный пример guidedDefaults с банком БЕЗ отвлекающих
//    (guided); после верного ответа прогресс записан (applyAnswer →
//    phrases/XP) и показан микровопрос «почему так?» (точка 1
//    SELF_EXPLAIN_AT);
// 3) «Дальше» — следующая фраза цели, банк раскрыт (full);
// 4) A1 — errorless всегда: банк без отвлекающих и после успеха.
// Каждый тест — СВОЙ шаблон: модуль прогресса — синглтон, ответы
// предыдущих тестов не должны менять план банка следующего.
// ============================================================
import { describe, it, expect, beforeAll, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import GoalTiles from '../../app/components/GoalTiles.vue'
import GoalBuild from '../../app/components/GoalBuild.vue'
import { useProgress, ensureLoaded } from '../../app/composables/useProgress'
import { allTemplates } from '../../shared/phrases/templates'
import { goalPool } from '../../shared/phrases/constructor'
import { ALL_WORDS } from '../../shared/data/words'

const CHECK = 'button.btn.text-lg'

const known20 = new Set(ALL_WORDS.filter((w) => w.lesson <= 20).map((w) => w.id))

function goal(id: string) {
  const t = allTemplates().find((x) => x.id === id)!
  if (!t.goal) throw new Error(`у шаблона ${id} нет goal`)
  return t
}

function checkButton(w: ReturnType<typeof mount>) {
  return w.find(CHECK)
}

async function pickTiles(w: ReturnType<typeof mount>, words: string[]) {
  for (const word of words) {
    const tile = w.findAll('button.word-tile').find((b) => b.text().trim() === word)
    expect(tile, `плитка «${word}» в пуле`).toBeDefined()
    await tile!.trigger('click')
  }
}

function poolWords(w: ReturnType<typeof mount>): string[] {
  return w.findAll('button.word-tile').map((b) => b.text().trim())
}

beforeAll(async () => {
  // Прогресс приложения в localStorage пуст — модуль загрузится один раз
  window.localStorage.removeItem('vamos.progress')
  await ensureLoaded()
})

describe('GoalTiles: карта целей', () => {
  it('цель по-русски + эталон по-испански, клики pick и back', async () => {
    const goals = goalPool(allTemplates()).slice(0, 4)
    const w = mount(GoalTiles, { props: { goals, title: 'Выбери цель' } })
    expect(w.text()).toContain('Выбери цель')
    expect(w.text()).toContain(goals[0]!.goal!.ru)
    expect(w.text()).toContain(goals[0]!.goal!.es)

    await w.findAll('button.card')[0]!.trigger('click')
    expect(w.emitted('pick')?.[0]).toEqual([goals[0]])
    await w.findAll('button')[0]!.trigger('click') // «←»
    expect(w.emitted('back')).toBeDefined()
  })
})

describe('GoalBuild: дрилл цели', () => {
  it('первая сборка — guided-пример без отвлекающих, шапка цели', async () => {
    const w = mount(GoalBuild, {
      props: { tpl: goal('t-pron-gustar-np'), known: known20, level: 'b1' },
    })
    await flushPromises()

    // Шапка: метка «Цель», цель по-русски, счётчик «Фраза 1»
    expect(w.text()).toContain('Цель')
    expect(w.text()).toContain('Сказать, что тебе нравится')
    expect(w.text()).toContain('Фраза 1')

    // Guided-пример t.guidedDefaults: «Me gusta la música» — промпт
    // с артикль-пометкой, банк = ровно слова фразы (guided; порядок —
    // жеребьевка пула)
    expect(w.text()).toContain('Мне нравится музыка')
    expect([...poolWords(w)].sort()).toEqual(['gusta', 'la', 'me', 'música'])

    // Назад к целям
    await w.findAll('button')[0]!.trigger('click')
    expect(w.emitted('back')).toBeDefined()
  })

  it('верная сборка: прогресс записан (phrases + XP), микровопрос «почему так?»', async () => {
    const { progress } = useProgress()
    const xpBefore = progress.value.xp ?? 0
    const w = mount(GoalBuild, {
      props: { tpl: goal('t-pron-gustar-np'), known: known20, level: 'b1' },
    })
    await flushPromises()

    await pickTiles(w, ['me', 'gusta', 'la', 'música'])
    await checkButton(w).trigger('click')
    // applyAnswer — асинхронная запись (динамический импорт practice):
    // ждём, пока фраза появится в прогрессе
    await vi.waitFor(() => {
      const key = Object.keys(progress.value.phrases).find((k) => k.startsWith('t-pron-gustar-np|'))
      expect(key).toBeDefined()
      expect(progress.value.phrases[key!]!.correct).toBe(1)
    })
    await flushPromises()

    // Успех: ✓ и «Дальше»
    expect(w.text()).toContain('✓')
    expect(checkButton(w).text()).toContain('Дальше')
    // XP за верный ответ
    expect(progress.value.xp ?? 0).toBeGreaterThan(xpBefore)
    // Точка 1 SELF_EXPLAIN_AT: у шаблона есть selfExplain — карточка на месте
    expect(w.text()).toContain('Проверь себя')
  })

  it('«Дальше» — следующая фраза цели, банк раскрыт (полные отвлекающие)', async () => {
    // Другой шаблон (прогресс — синглтон: gustar уже собран выше).
    // ser-adj не подходит: его guided-слово a-simpatico — урок 62,
    // вне known20 (ось деградирует в случайную)
    const w = mount(GoalBuild, {
      props: { tpl: goal('t-pron-estar-state'), known: known20, level: 'b1' },
    })
    await flushPromises()

    // Первая сборка estar-state — guided-пример «Yo estoy cansado»
    expect([...poolWords(w)].sort()).toEqual(['cansado', 'estoy', 'yo'])
    await pickTiles(w, ['yo', 'estoy', 'cansado'])
    await checkButton(w).trigger('click')
    await flushPromises()

    await checkButton(w).trigger('click') // «Дальше»
    await flushPromises()

    expect(w.text()).toContain('Фраза 2')
    expect(poolWords(w).length).toBeGreaterThan(2)
    // вопрос self-explain — на точках 1/3/7, вторая сборка не триггер
    expect(w.text()).not.toContain('Проверь себя')
  })

  it('A1: банк errorless и на следующей фразе (guided всегда)', async () => {
    // Свой шаблон:tener — guided-пример «Yo tengo una llave» (4 плитки)
    const w = mount(GoalBuild, {
      props: { tpl: goal('t-pron-tener-noun'), known: known20, level: 'a1' },
    })
    await flushPromises()
    expect([...poolWords(w)].sort()).toEqual(['llave', 'tengo', 'una', 'yo'])
    await pickTiles(w, ['yo', 'tengo', 'una', 'llave'])
    await checkButton(w).trigger('click')
    await flushPromises()

    await checkButton(w).trigger('click') // «Дальше»
    await flushPromises()
    // A1 — errorless: банк без отвлекающих и после успеха. Ответ
    // tener-шаблона — максимум 4 слова (местоимение + tengo + un/una
    // + сущ.), отвлекающие добавили бы минимум 2 плитки
    expect(poolWords(w).length).toBeLessThanOrEqual(4)
  })
})
