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
// 5) аудио-упражнение (без answerEs и questionEs) — тишина: правильный
//    ответ — это и есть вопрос, он уже произносился;
// 6) перемонт до паузы — тишина: таймер гасится при размонтировании
//    (с автопереходом голос не звучит после смены упражнения);
//
// ОЗВУЧКА ВОПРОСА ДО ВЫБОРА (запрос пользователя: «оранжевые слова
// со значком динамика (новые, сверху) не автоозвучиваются — они
// должны озвучиваться и до выбора и после»):
// 7) ES→RU (questionEs, answerEs нет): слово звучит при появлении
//    упражнения через 0,5 с (граница: 400 мс — тихо, 500 мс — голос);
// 8) ES→RU после ответа: слово звучит ещё раз (и до, и после);
// 9) RU→ES до выбора — тишина: испанский ответ озвучивать до
//    выбора нельзя — он и есть ответ;
// 10) ES→RU: быстрый выбор до «до»-паузы гасит её — звучит только
//     «после»-озвучка, без дубля;
// 11) переключатель ВЫКЛ / экзамен (strict) — слово при появлении
//     тоже не звучит; перемонт до «до»-паузы — тишина.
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

/** ES→RU: вопрос — испанское слово (оранжевый, 🔊), answerEs нет —
 *  как wordChoiceExercise(word, …, 'es-ru') */
const ES_RU = {
  questionEs: 'perdón',
  options: ['извините', 'дом', 'кошка', 'бежать'],
  answerIndex: 0,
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

  it('ES→RU: слово звучит при появлении упражнения (до выбора)', async () => {
    const w = mount(QuizChoice, { props: { ...ES_RU } })
    await vi.advanceTimersByTimeAsync(400)
    expect(speakEsMock).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(100)
    expect(speakEsMock).toHaveBeenCalledTimes(1)
    expect(speakEsMock).toHaveBeenCalledWith('perdón')
  })

  it('ES→RU: после ответа слово звучит ещё раз (и до, и после)', async () => {
    const w = mount(QuizChoice, { props: { ...ES_RU } })
    await vi.advanceTimersByTimeAsync(500)
    expect(speakEsMock).toHaveBeenCalledTimes(1)
    await optionButton(w, 'извините').trigger('click')
    await vi.advanceTimersByTimeAsync(600)
    expect(speakEsMock).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(100)
    expect(speakEsMock).toHaveBeenCalledTimes(2)
    expect(speakEsMock).toHaveBeenLastCalledWith('perdón')
  })

  it('RU→ES: до выбора тишина — испанский ответ не подсказывается', async () => {
    const w = mount(QuizChoice, { props: { ...BASE } })
    await vi.advanceTimersByTimeAsync(1000)
    expect(speakEsMock).not.toHaveBeenCalled()
  })

  it('ES→RU: быстрый выбор до «до»-паузы гасит её — без дубля', async () => {
    const w = mount(QuizChoice, { props: { ...ES_RU } })
    await vi.advanceTimersByTimeAsync(100)
    await optionButton(w, 'извините').trigger('click')
    // 500 мс после монта: «до»-таймер сработал бы — погашен
    await vi.advanceTimersByTimeAsync(500)
    expect(speakEsMock).not.toHaveBeenCalled()
    // 700 мс после ответа — «после»-озвучка
    await vi.advanceTimersByTimeAsync(200)
    expect(speakEsMock).toHaveBeenCalledTimes(1)
    expect(speakEsMock).toHaveBeenCalledWith('perdón')
  })

  it('переключатель ВЫКЛ: слово при появлении тоже не звучит', async () => {
    const { setProgressSetting } = useProgress()
    setProgressSetting('choiceAutoVoice', false)
    const w = mount(QuizChoice, { props: { ...ES_RU } })
    await vi.advanceTimersByTimeAsync(5000)
    expect(speakEsMock).not.toHaveBeenCalled()
  })

  it('экзамен (strict): вопрос при появлении не звучит', async () => {
    const w = mount(QuizChoice, { props: { ...ES_RU, strict: true } })
    await vi.advanceTimersByTimeAsync(5000)
    expect(speakEsMock).not.toHaveBeenCalled()
  })

  it('перемонт до «до»-паузы — таймер погашен, тишина', async () => {
    const w = mount(QuizChoice, { props: { ...ES_RU } })
    await vi.advanceTimersByTimeAsync(100)
    w.unmount()
    await vi.advanceTimersByTimeAsync(5000)
    expect(speakEsMock).not.toHaveBeenCalled()
  })
})
