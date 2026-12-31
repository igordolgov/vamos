// ============================================================
// test/components/quiz-choice-autovoice.spec.ts — автоозвучка
// правильного ответа в «Тесте-выборе» (запрос пользователя:
// «Добавь автоозвучку правильного ответа (по переключателю) в
// Тест-выбор как в Сборке фразы» — settings.choiceAutoVoice,
// по умолчанию ВКЛ, как в «Спряжениях» и «Сборке фразы»):
// 1) верный ответ — правильный вариант произносится через 0,7 с
//    (проверяем границу: 600 мс — тихо, 700 мс — голос);
// 2) неверный ответ — правильный вариант тоже произносится
//    («Верный ответ: …» слышен сразу, 🔊 нажимать не нужно);
// 3) переключатель ВЫКЛ (settings.choiceAutoVoice = false) — тишина;
// 4) экзамен (strict) — тишина: экзамен измеряет, а не учит;
// 5) аудио-упражнение (без answerEs) — тишина: правильный ответ —
//    это и есть вопрос, он уже произносился;
// 6) перемонт до паузы — тишина: таймер гасится при размонтировании
//    (с автопереходом голос не звучит после смены упражнения).
// ============================================================
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import QuizChoice from '../../app/components/QuizChoice.vue'
import { resetProgress, useProgress } from '../../app/composables/useProgress'

const { speakEsMock } = vi.hoisted(() => ({ speakEsMock: vi.fn() }))
vi.mock('~/composables/useSpeech', () => ({
  speakEs: speakEsMock,
  speechAvailable: () => true,
  unlockSpeech: () => {},
}))

const BASE = {
  questionRu: 'один',
  options: ['uno', 'dos', 'tres', 'cuatro'],
  answerIndex: 2,
  answerEs: 'tres',
} as const

/** Кнопка-вариант с данным текстом (до раскрытия других кнопок нет) */
function optionButton(w: ReturnType<typeof mount>, text: string) {
  const b = w.findAll('button').find((x) => x.text().includes(text))
  expect(b, `вариант «${text}» не найден`).toBeTruthy()
  return b!
}

describe('QuizChoice: автоозвучка правильного ответа', () => {
  beforeEach(() => {
    resetProgress()
    speakEsMock.mockClear()
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('верный ответ: правильный вариант произносится после паузы', async () => {
    const w = mount(QuizChoice, { props: { ...BASE } })
    await optionButton(w, 'tres').trigger('click')
    expect(speakEsMock).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(600)
    expect(speakEsMock).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(100)
    expect(speakEsMock).toHaveBeenCalledTimes(1)
    expect(speakEsMock).toHaveBeenCalledWith('tres')
  })

  it('неверный ответ: правильный вариант тоже произносится', async () => {
    const w = mount(QuizChoice, { props: { ...BASE } })
    await optionButton(w, 'uno').trigger('click')
    await vi.advanceTimersByTimeAsync(700)
    expect(speakEsMock).toHaveBeenCalledTimes(1)
    expect(speakEsMock).toHaveBeenCalledWith('tres')
  })

  it('переключатель ВЫКЛ (settings.choiceAutoVoice = false) — тишина', async () => {
    const { setProgressSetting } = useProgress()
    setProgressSetting('choiceAutoVoice', false)
    const w = mount(QuizChoice, { props: { ...BASE } })
    await optionButton(w, 'tres').trigger('click')
    await vi.advanceTimersByTimeAsync(5000)
    expect(speakEsMock).not.toHaveBeenCalled()
  })

  it('экзамен (strict) — без озвучки: экзамен измеряет, а не учит', async () => {
    const w = mount(QuizChoice, { props: { ...BASE, strict: true } })
    await optionButton(w, 'tres').trigger('click')
    await vi.advanceTimersByTimeAsync(5000)
    expect(speakEsMock).not.toHaveBeenCalled()
  })

  it('аудио-упражнение (без answerEs) — тишина: ответ — это и есть вопрос', async () => {
    const w = mount(QuizChoice, {
      props: { options: BASE.options, answerIndex: BASE.answerIndex },
    })
    await optionButton(w, 'tres').trigger('click')
    await vi.advanceTimersByTimeAsync(5000)
    expect(speakEsMock).not.toHaveBeenCalled()
  })

  it('перемонт до паузы — таймер погашен, тишина', async () => {
    const w = mount(QuizChoice, { props: { ...BASE } })
    await optionButton(w, 'tres').trigger('click')
    await vi.advanceTimersByTimeAsync(100)
    w.unmount()
    await vi.advanceTimersByTimeAsync(5000)
    expect(speakEsMock).not.toHaveBeenCalled()
  })
})
