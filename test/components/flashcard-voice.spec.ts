// ============================================================
// test/components/flashcard-voice.spec.ts — переключатель озвучки
// в «Карточках» (запрос пользователя: «В Карточках добавь
// переключатель отключения озвучивания»):
// 1) по умолчанию переворот произносит слово (в жесте клика);
// 2) autoVoice=false — тишина при перевороте, ручная кнопка 🔊
//    на обороте остаётся (SpeakButton на месте);
// 3) на странице «Карточек» (review.vue) переключатель в меню
//    пишет настройку, в шапке сессии — иконка с aria-pressed,
//    состояние доезжает до Flashcard (:auto-voice).
// ============================================================
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import Flashcard from '../../app/components/Flashcard.vue'
import Review from '../../app/pages/review.vue'
import { resetProgress, useProgress } from '../../app/composables/useProgress'

const { speakEsMock } = vi.hoisted(() => ({ speakEsMock: vi.fn() }))
vi.mock('~/composables/useSpeech', () => ({
  speakEs: speakEsMock,
  speechAvailable: () => true,
  unlockSpeech: () => {},
}))

const WORD = {
  id: 'n-telefono',
  es: 'teléfono',
  ru: ['телефон'],
  pos: 'noun' as const,
  lesson: 2,
}

/** Страница «Карточек»: useRouter — авто-импорт Nuxt, в тестах
 *  подкладываем глобальную заглушку до монтирования */
function mountReview() {
  ;(globalThis as unknown as Record<string, unknown>).useRouter = () => ({ push: vi.fn() })
  return mount(Review, { global: { stubs: { EmptyState: true } } })
}

describe('Flashcard: озвучка при перевороте по переключателю', () => {
  it('по умолчанию переворот произносит слово', async () => {
    const w = mount(Flashcard, { props: { word: WORD } })
    expect(speakEsMock).not.toHaveBeenCalled()
    await w.find('[role="button"]').trigger('click')
    expect(speakEsMock).toHaveBeenCalledTimes(1)
    expect(speakEsMock).toHaveBeenCalledWith('teléfono')
  })

  it('autoVoice=false — переворот молчит, кнопка 🔊 на обороте остаётся', async () => {
    const w = mount(Flashcard, { props: { word: WORD, autoVoice: false } })
    await w.find('[role="button"]').trigger('click')
    expect(speakEsMock).not.toHaveBeenCalled()
    // оборот: слово + ручная озвучка на месте
    expect(w.text()).toContain('teléfono')
    expect(w.findComponent({ name: 'SpeakButton' }).exists()).toBe(true)
  })
})

describe('Страница «Карточек»: переключатель озвучки', () => {
  beforeEach(() => {
    resetProgress()
    speakEsMock.mockClear()
  })

  it('в меню есть переключатель «Озвучка карточек»; клик пишет настройку', async () => {
    const w = mountReview()
    await flushPromises()
    const label = w.findAll('label').find((l) => l.text().includes('Озвучка карточек'))
    expect(label, 'переключатель озвучки в меню не найден').toBeTruthy()
    const input = label!.find('input[type="checkbox"]')
    // по умолчанию включена
    expect((input.element as HTMLInputElement).checked).toBe(true)
    await input.setValue(false)
    expect(useProgress().progress.value.settings.cardAutoVoice).toBe(false)
    await input.setValue(true)
    expect(useProgress().progress.value.settings.cardAutoVoice).toBe(true)
  })

  it('в шапке сессии — иконка-переключатель (aria-pressed), состояние доезжает до Flashcard', async () => {
    // выученное слово с просроченной карточкой — сессия стартует
    const p = useProgress().progress.value
    p.words['n-casa'] = { correct: 3, wrong: 0, knownAt: 1 }
    p.srs = { 'n-casa': { box: 1, due: Date.now() - 1000 } }
    const w = mountReview()
    await flushPromises()
    const start = w.findAll('button').find((b) => b.text().includes('Повторить'))
    expect(start, 'кнопка «Повторить» не найдена').toBeTruthy()
    await start!.trigger('click')
    const iconBtn = w
      .findAll('button')
      .find((b) => b.attributes('aria-label') === 'Озвучка карточек')
    expect(iconBtn, 'иконка-переключатель в шапке сессии не найдена').toBeTruthy()
    expect(iconBtn!.attributes('aria-pressed')).toBe('true')
    // выключили — настройка поменялось и aria перерисовалась
    await iconBtn!.trigger('click')
    expect(iconBtn!.attributes('aria-pressed')).toBe('false')
    expect(useProgress().progress.value.settings.cardAutoVoice).toBe(false)
    // Flashcard получил autoVoice=false: переворот молчит
    await w.find('[role="button"]').trigger('click')
    expect(speakEsMock).not.toHaveBeenCalled()
  })
})
