// ============================================================
// test/components/quiz-active-hints.spec.ts — «Активный перевод»
// (QuizActive.vue): лестница подсказок перед ответом.
//
// Регрессия жалобы: у ответов-фраз («Oye, ¿qué pasa?») пунктуация
// считалась буквами — знак вопроса показывался «последней буквой»
// («13 букв, на -?»). Теперь подсказка считает только буквы
// («10 букв, на -a»), маска ступени 2 тоже без «¿»/«?».
// ============================================================
import { describe, it, expect } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import QuizActive from '../../app/components/QuizActive.vue'

/** Клик по кнопке с текстом (подсказки: «Подсказка» → «Ещё подсказка») */
async function clickButton(w: VueWrapper, label: string): Promise<void> {
  const btn = w.findAll('button').find((b) => b.text().includes(label))
  expect(btn, `кнопка «${label}» не найдена`).toBeTruthy()
  await btn!.trigger('click')
}

describe('QuizActive: подсказки без пунктуации (жалоба: «?» как последняя буква)', () => {
  const PHRASE = { questionRu: 'Послушай', typeAnswer: 'oye, ¿qué pasa?' }

  it('ступень 1: считаются только буквы, последняя буква — не знак вопроса', async () => {
    const w = mount(QuizActive, { props: PHRASE })
    await clickButton(w, 'Подсказка')
    const text = w.text()
    // «oye qué pasa» = 10 букв, последняя — «a» (было «13 букв, на -?»)
    expect(text).toContain('10 букв, на -a')
    expect(text).not.toContain('на -?')
  })

  it('ступень 2: маска без «¿» и «?» — пунктуация не показывается', async () => {
    const w = mount(QuizActive, { props: PHRASE })
    await clickButton(w, 'Подсказка')
    await clickButton(w, 'Ещё подсказка')
    // Ряд подсказки ровно маской: ни «¿», ни «?» внутри (заголовок
    // карточки «…по-испански?» своей «?» проверку ломает — смотрим
    // в сам абзац подсказки)
    const hint = w.findAll('p').find((p) => p.text().includes('O ••'))
    expect(hint).toBeTruthy()
    expect(hint!.text()).toBe('O •• Q •• P •••')
  })

  it('обычное слово не изменилось: «pon» → «3 букв, на -n»', async () => {
    const w = mount(QuizActive, { props: { questionRu: 'положи', typeAnswer: 'pon' } })
    await clickButton(w, 'Подсказка')
    expect(w.text()).toContain('3 букв, на -n')
  })
})
