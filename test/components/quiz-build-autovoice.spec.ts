// ============================================================
// test/components/quiz-build-autovoice.spec.ts — автоозвучка верной
// собранной фразы в «Сборке фразы» (запрос пользователя: «в
// Конструкторе нет озвучивания верной собранной фразы (через
// 3 секунды) как в других режимах (по переключателю)»):
// 1) верная сборка — фраза произносится целиком через 3 с;
// 2) с «Автопереходом» (2 с) — раньше (1,5 с), чтобы голос успел
//    до смены упражнения (таймер не переживает перемонт);
// 3) переключатель ВЫКЛ (settings.buildAutoVoice = false) — тишина;
// 4) экзамен (strict) — тишина: экзамен измеряет, а не учит;
// 5) неверная сборка — тишины нет и без озвучки.
// ============================================================
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import QuizBuild from '../../app/components/QuizBuild.vue'
import { resetProgress, useProgress } from '../../app/composables/useProgress'

const { speakEsMock } = vi.hoisted(() => ({ speakEsMock: vi.fn() }))
vi.mock('~/composables/useSpeech', () => ({
  speakEs: speakEsMock,
  speechAvailable: () => true,
  unlockSpeech: () => {},
}))

const BASE = {
  tiles: ['quiero', 'grande', 'yo'],
  answerTiles: ['yo', 'quiero'],
  hint: 'Я хочу говорить',
  tileWords: { quiero: 'verb', yo: 'pronoun' },
} as const

/** Собрать верную фразу и нажать «Проверить» */
async function buildCorrect(w: ReturnType<typeof mount>) {
  const pool = w.findAll('button.word-tile')
  // порядок ответа: yo → quiero (индексы пула 2 и 0)
  await pool[2]!.trigger('click')
  await pool[0]!.trigger('click')
  const check = w.findAll('button').find((b) => b.text().includes('Проверить'))
  expect(check, 'кнопка «Проверить» не найдена').toBeTruthy()
  await check!.trigger('click')
}

describe('QuizBuild: автоозвучка верной собранной фразы', () => {
  beforeEach(() => {
    resetProgress()
    speakEsMock.mockClear()
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('верная сборка: фраза произносится целиком после паузы', async () => {
    // пауза — константа AUTO_VOICE_DELAY_MS (снижена до 0,5 с: запрос
    // пользователя « Reduce AUTO_VOICE_DELAY_MS»); проверяем ГРАНИЦУ:
    // 400 мс — тихо, 500 мс — голос
    const w = mount(QuizBuild, { props: { ...BASE } })
    await buildCorrect(w)
    expect(speakEsMock).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(400)
    expect(speakEsMock).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(100)
    expect(speakEsMock).toHaveBeenCalledTimes(1)
    expect(speakEsMock).toHaveBeenCalledWith('yo quiero')
  })

  it('переключатель ВЫКЛ (settings.buildAutoVoice = false) — тишина', async () => {
    const { setProgressSetting } = useProgress()
    setProgressSetting('buildAutoVoice', false)
    const w = mount(QuizBuild, { props: { ...BASE } })
    await buildCorrect(w)
    await vi.advanceTimersByTimeAsync(5000)
    expect(speakEsMock).not.toHaveBeenCalled()
  })

  it('с «Автопереходом» голос тоже звучит до смены упражнения', async () => {
    const { setProgressSetting } = useProgress()
    setProgressSetting('autoNext', true)
    const w = mount(QuizBuild, { props: { ...BASE } })
    await buildCorrect(w)
    await vi.advanceTimersByTimeAsync(400)
    expect(speakEsMock).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(100)
    expect(speakEsMock).toHaveBeenCalledTimes(1)
    expect(speakEsMock).toHaveBeenCalledWith('yo quiero')
  })

  it('экзамен (strict) — без озвучки: экзамен измеряет, а не учит', async () => {
    const w = mount(QuizBuild, { props: { ...BASE, strict: true } })
    await buildCorrect(w)
    await vi.advanceTimersByTimeAsync(5000)
    expect(speakEsMock).not.toHaveBeenCalled()
  })

  it('неверная сборка — без озвучки', async () => {
    const w = mount(QuizBuild, { props: { ...BASE } })
    await w.findAll('button.word-tile')[0]!.trigger('click') // quiero первым — неверно
    await w.findAll('button.word-tile')[2]!.trigger('click')
    const check = w.findAll('button').find((b) => b.text().includes('Проверить'))
    await check!.trigger('click')
    await vi.advanceTimersByTimeAsync(5000)
    expect(speakEsMock).not.toHaveBeenCalled()
  })
})
