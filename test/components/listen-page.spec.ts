// ============================================================
// listen-page.spec.ts — экран «Слушать за рулём» (/listen):
// показ текста фраз (запрос пользователя: «нижнюю часть (текст
// фраз) не видно на мобильном» → «чтобы текст показывался по
// переключателю в этом окне. И можно сделать текст крупнее»):
// 1) по умолчанию текст текущей фразы показывается и крупный
//    (text-xl): listenShowText пусто → true;
// 2) переключатель «Показывать текст» в окне плеера пишет
//    settings.listenShowText; выключили — текст скрыт, включили —
//    вернулся;
// 3) настройка выключена при старте — текста нет, переключатель
//    погашен (страница остаётся чистым аудио-плеером).
// Плеер (useListen) мокается: его стейт-машина покрыта
// listen-player.spec.ts — здесь проверяется только экран.
// ============================================================
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import ListenPage from '../../app/pages/listen.vue'
import { resetProgress, useProgress } from '../../app/composables/useProgress'

vi.mock('~/composables/useSpeech', () => ({
  speakEs: vi.fn(() => Promise.resolve()),
  speakRu: vi.fn(() => Promise.resolve()),
  warmUpVoices: vi.fn(),
}))
vi.mock('~/composables/useSound', () => ({
  playChime: vi.fn(() => Promise.resolve()),
}))

const { ITEM } = vi.hoisted(() => ({
  ITEM: {
    templateId: 't1',
    kind: 'aff' as const,
    es: 'Hola, ¿qué tal?',
    ru: 'Привет, как дела?',
  },
}))

vi.mock('~/composables/useListen', async () => {
  const { ref } = await import('vue')
  const queue = ref([ITEM])
  const index = ref(0)
  const phase = ref<'idle' | 'chime' | 'target' | 'recall' | 'native' | 'gap'>('target')
  const playing = ref(true)
  const pattern = ref<'es-ru' | 'es-only'>('es-ru')
  return {
    buildListenQueue: vi.fn(() => [ITEM]),
    useListen: () => ({
      queue, index, phase, playing, pattern,
      start: vi.fn(), pause: vi.fn(), resume: vi.fn(), skip: vi.fn(), stop: vi.fn(),
    }),
  }
})

/** Подпись фазы («ES»/«RU») — первый <p> текстового блока фразы */
function phaseLabel(w: ReturnType<typeof mount>) {
  return w.findAll('p').find((p) => p.text() === 'ES' || p.text() === 'RU')
}

/** NuxtLink — автоимпорт Nuxt: вне приложения резолвится с warn */
function mountListen() {
  return mount(ListenPage, {
    global: { components: { NuxtLink: { template: '<a><slot /></a>' } } },
  })
}

describe('Страница «Слушать за рулём»: показ текста фраз', () => {
  beforeEach(() => {
    resetProgress()
  })

  it('по умолчанию текст показывается, он крупный (text-xl)', async () => {
    const w = mountListen()
    await flushPromises()
    const label = phaseLabel(w)
    expect(label, 'текстового блока фразы нет на экране').toBeTruthy()
    expect(label!.text()).toBe('ES') // фаза target в моке — испанский
    expect(w.text()).toContain('Hola, ¿qué tal?')
    // «текст крупнее»: сама фраза — text-xl (было text-base)
    const phrase = w.findAll('p').find((p) => p.classes().includes('text-xl'))
    expect(phrase, 'фраза не набрана крупным шрифтом').toBeTruthy()
    expect(phrase!.text()).toBe('Hola, ¿qué tal?')
    // переключатель на месте и включён
    const toggle = w.find('input[type="checkbox"]')
    expect(toggle.exists()).toBe(true)
    expect((toggle.element as HTMLInputElement).checked).toBe(true)
    w.unmount()
  })

  it('переключатель пишет listenShowText; выкл — текст скрыт, вкл — вернулся', async () => {
    const w = mountListen()
    await flushPromises()
    const toggle = w.find('input[type="checkbox"]')
    await toggle.setValue(false)
    expect(useProgress().progress.value.settings.listenShowText).toBe(false)
    expect(phaseLabel(w), 'текст должен скрыться после выключения').toBeUndefined()
    expect(w.text()).not.toContain('Hola, ¿qué tal?')
    await toggle.setValue(true)
    expect(useProgress().progress.value.settings.listenShowText).toBe(true)
    expect(phaseLabel(w), 'текст должен вернуться после включения').toBeTruthy()
    w.unmount()
  })

  it('listenShowText=false при старте — текста нет, переключатель погашен', async () => {
    const { setProgressSetting } = useProgress()
    setProgressSetting('listenShowText', false)
    const w = mountListen()
    await flushPromises()
    expect(phaseLabel(w)).toBeUndefined()
    expect(w.text()).not.toContain('Hola, ¿qué tal?')
    const toggle = w.find('input[type="checkbox"]')
    expect((toggle.element as HTMLInputElement).checked).toBe(false)
    // плеер при этом жив: кнопка Play/Pause на месте
    const play = w.findAll('button').find((b) => b.attributes('aria-label') === 'Пауза')
    expect(play, 'кнопка плеера пропала вместе с текстом').toBeTruthy()
    w.unmount()
  })
})
