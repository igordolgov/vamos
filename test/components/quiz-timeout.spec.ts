// ============================================================
// test/components/quiz-timeout.spec.ts — «время вышло» в экзамене
// (таймер вопроса, страница /exam). revealTimeout() раскрывает
// верный ответ как НЕВЕРНЫЙ БЕЗ выбора пользователя и возвращает
// answered(false): страница экзамена после этого показывает
// «Время вышло» и сама переходит к следующему вопросу.
// Компоненты вызываются снаружи (template ref quizEl) — потому
// revealTimeout выставлен через defineExpose.
// ============================================================
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import QuizChoice from '../../app/components/QuizChoice.vue'
import QuizBuild from '../../app/components/QuizBuild.vue'
import QuizActive from '../../app/components/QuizActive.vue'

type Reveal = { revealTimeout: () => void }

describe('revealTimeout: «время вышло» раскрывает верный ответ', () => {
  it('QuizChoice: верный вариант зелёный, остальные неактивны, answered(false)', async () => {
    const w = mount(QuizChoice, {
      props: {
        questionRu: 'один',
        options: ['uno', 'dos', 'tres', 'cuatro'],
        answerIndex: 2,
        answerEs: 'tres',
        strict: true,
      },
    })
    ;(w.vm as unknown as Reveal).revealTimeout()
    await w.vm.$nextTick()

    // Возврат: вопрос засчитан НЕВЕРНЫМ (без выбора пользователя)
    expect(w.emitted('answered')).toEqual([[false]])

    // Верный вариант подсвечен успехом, остальные неактивны
    const buttons = w.findAll('button')
    const correct = buttons.find((b) => b.text().includes('tres'))!
    expect(correct.classes()).toContain('btn-success')
    for (const opt of ['uno', 'dos', 'cuatro']) {
      const b = buttons.find((x) => x.text().includes(opt))!
      expect(b.classes()).not.toContain('btn-success')
      expect(b.attributes('disabled')).toBeDefined()
    }

    // Фидбек: «Верный ответ:» + сам ответ (pickedNote нет — выбора не было)
    expect(w.text()).toContain('Верный ответ')
    expect(w.text()).toContain('tres')
  })

  it('QuizChoice: после ответа пользователя повторный вызов ничего не меняет', async () => {
    const w = mount(QuizChoice, {
      props: {
        options: ['uno', 'dos', 'tres', 'cuatro'],
        answerIndex: 0,
        strict: true,
      },
    })
    await w.findAll('button').find((b) => b.text().includes('uno'))!.trigger('click')
    expect(w.emitted('answered')).toEqual([[true]])
    ;(w.vm as unknown as Reveal).revealTimeout()
    await w.vm.$nextTick()
    // Второго answered нет: вопрос уже отвечен
    expect(w.emitted('answered')?.length).toBe(1)
  })

  it('QuizBuild: показывает «Верный ответ:» целиком, answered(false)', async () => {
    const w = mount(QuizBuild, {
      props: {
        tiles: ['El', 'libro', 'es', 'nuevo'],
        answerTiles: ['El', 'libro', 'es', 'nuevo'],
        hint: 'книга новая',
        strict: true,
      },
    })
    ;(w.vm as unknown as Reveal).revealTimeout()
    await w.vm.$nextTick()

    expect(w.emitted('answered')).toEqual([[false]])
    expect(w.text()).toContain('Верный ответ')
    expect(w.text()).toContain('El libro es nuevo')
    // Кнопка переключилась в «Дальше» (ответ раскрыт)
    const buttons = w.findAll('button').filter((b) => b.isVisible())
    expect(buttons.some((b) => b.text().includes('Дальше'))).toBe(true)
  })

  it('QuizActive: показывает верный ответ, answered(false)', async () => {
    const w = mount(QuizActive, {
      props: {
        questionRu: 'телефон',
        typeAnswer: 'teléfono',
        strict: true,
      },
    })
    ;(w.vm as unknown as Reveal).revealTimeout()
    await w.vm.$nextTick()

    expect(w.emitted('answered')).toEqual([[false]])
    expect(w.text()).toContain('Верный ответ')
    expect(w.text()).toContain('teléfono')
    // Кнопка «Дальше» доступна (ждёт автоперехода страницы)
    expect(w.text()).toContain('Дальше')
  })

  it('повторный вызов после раскрытия — холостой (answered один раз)', async () => {
    const w = mount(QuizActive, {
      props: { questionRu: 'телефон', typeAnswer: 'teléfono', strict: true },
    })
    const reveal = w.vm as unknown as Reveal
    reveal.revealTimeout()
    reveal.revealTimeout()
    await w.vm.$nextTick()
    expect(w.emitted('answered')?.length).toBe(1)
  })
})
