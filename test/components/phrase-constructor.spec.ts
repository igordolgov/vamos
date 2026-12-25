// ============================================================
// test/components/phrase-constructor.spec.ts — конструктор фраз
// (вкладка «Конструктор» страницы «Фразы»): шаги с категориями,
// выбор варианта кликом, поиск («ввод»), сборка фразы, откат
// шага, 👍 в коллекцию.
// ============================================================
import { describe, it, expect, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import PhraseConstructor from '../../app/components/PhraseConstructor.vue'
import {
  ensureLoaded,
  resetProgress,
  markAlreadyKnown,
  likePhraseTextEs,
} from '../../app/composables/useProgress'
import { useProgress } from '../../app/composables/useProgress'
import { normalizePhraseKey } from '../../shared/progress-core'
import { ALL_WORDS } from '../../shared/data/words'
import type { Exercise } from '../../shared/practice'

/** Все слова «выучены» — пул конструктора полный */
function markAllKnown(): void {
  const ex = { kind: 'choice', wordIds: ALL_WORDS.map((w) => w.id) } as unknown as Exercise
  markAlreadyKnown(ex)
}

/** Кнопки-варианты шага: у варианта два текста — es и подсказка ru */
function optionButtons(wrapper: ReturnType<typeof mount>): Array<{ es: string; click: () => Promise<void> }> {
  return wrapper
    .findAll('button')
    .filter((b) => b.find('span.font-semibold').exists())
    .map((b) => ({ es: b.find('span.font-semibold').text(), click: () => b.trigger('click') }))
}

describe('PhraseConstructor (конструктор фраз)', () => {
  beforeEach(() => {
    resetProgress()
    markAllKnown()
  })

  it('первый шаг: категория, счётчик шагов и варианты', async () => {
    await ensureLoaded()
    const w = mount(PhraseConstructor)
    await flushPromises()
    const text = w.text()
    // вводная и счётчик шагов
    expect(text).toContain('песочница')
    expect(text).toMatch(/\d+ \/ \d+/)
    // категория первого шага и варианты с русскими подсказками
    const opts = optionButtons(w)
    expect(opts.length).toBeGreaterThan(0)
    expect(w.text()).toContain(opts[0]!.es)
  }, 60_000)

  it('клики по вариантам собирают фразу: «Фраза собрана», результат и откат', async () => {
    await ensureLoaded()
    const w = mount(PhraseConstructor)
    await flushPromises()
    // выбираем первые варианты, пока сборка не завершится
    for (let i = 0; i < 12; i++) {
      if (w.text().includes('Фраза собрана')) break
      const opts = optionButtons(w)
      expect(opts.length).toBeGreaterThan(0)
      await opts[0]!.click()
      await flushPromises()
    }
    const text = w.text()
    expect(text).toContain('Фраза собрана')
    // выбранные шаги — чипы с × (можно откатить)
    expect(text).toContain('×')
    // результат: испанская фраза отрендерена, есть кнопки действия
    const result = w.find('p.text-xl')
    expect(result.exists()).toBe(true)
    expect(result.text().length).toBeGreaterThan(0)
    expect(w.findAll('button').some((b) => b.text().includes('В коллекцию'))).toBe(true)

    // откат первого шага — снова шаг 1 с вариантами
    const firstChip = w.findAll('button').find((b) => b.text().includes('×'))
    await firstChip!.trigger('click')
    await flushPromises()
    expect(w.text()).not.toContain('Фраза собрана')
    expect(optionButtons(w).length).toBeGreaterThan(0)
  }, 60_000)

  it('поиск («ввод») фильтрует варианты; бессмыслица — «Совпадений нет»', async () => {
    await ensureLoaded()
    const w = mount(PhraseConstructor)
    await flushPromises()
    const input = w.find('input[type="search"]')
    expect(input.exists()).toBe(true)

    const before = optionButtons(w).length
    // подсказка первого варианта: поиск по её испанскому тексту
    const firstEs = optionButtons(w)[0]!.es
    await input.setValue(firstEs.slice(0, 3).toLowerCase())
    await flushPromises()
    const found = optionButtons(w)
    expect(found.length).toBeGreaterThan(0)
    expect(found.length).toBeLessThanOrEqual(before)
    expect(found.some((o) => o.es === firstEs)).toBe(true)

    // бессмыслица — сообщение и ноль вариантов
    await input.setValue('qqqqz')
    await flushPromises()
    expect(w.text()).toContain('Совпадений нет')
    expect(optionButtons(w).length).toBe(0)
  }, 60_000)

  it('👍 собранной фразы — в коллекции (тот же нормализованный ключ, что в практике)', async () => {
    await ensureLoaded()
    const w = mount(PhraseConstructor)
    await flushPromises()
    for (let i = 0; i < 12; i++) {
      if (w.text().includes('Фраза собрана')) break
      const opts = optionButtons(w)
      await opts[0]!.click()
      await flushPromises()
    }
    expect(w.text()).toContain('Фраза собрана')

    const likeBtn = w.findAll('button').find((b) => b.text().includes('В коллекцию'))
    expect(likeBtn).toBeTruthy()
    await likeBtn!.trigger('click')
    await flushPromises()
    // кнопка сменила состояние
    expect(w.text()).toContain('В коллекции')

    // ключ лайка = нормализованный текст фразы (как в практике).
    // myPhrases() не вызываем: индекс переводов перечисляет ВСЕ фразы
    // доступных шаблонов — при полном словаре это миллионы объектов
    const { progress } = useProgress()
    const resultText = w.find('p.text-xl').text()
    const keysBefore = Object.keys(progress.value.likedPhrases ?? {})
    expect(keysBefore).toEqual([normalizePhraseKey(resultText)])
    // повторный вызов-защита: лайк идемпотентен по ключу
    likePhraseTextEs(resultText)
    expect(Object.keys(progress.value.likedPhrases ?? {})).toEqual(keysBefore)
  }, 60_000)
})
