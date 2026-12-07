// ============================================================
// test/components/quiz-build-speech.spec.ts — микрофон «Сказать
// фразу» в QuizBuild (Web Speech API, mocked):
// 1) без API (Firefox) кнопки нет;
// 2) с API клик запускает распознавание («Стоп»);
// 3) верная фраза → answered(true) + «¡Correcto!»;
// 4) неверная → answered НЕ эмитится, «Распознано …» + «Повторить»;
// 5) no-speech / not-allowed → поясняющие строки;
// 6) в поэтапном режиме микрофона нет.
// ============================================================
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import QuizBuild from '../../app/components/QuizBuild.vue'
import type { SpeechRecognitionLike } from '../../app/composables/useSpeechRecognition'

class MockRecognition implements SpeechRecognitionLike {
  static instances: MockRecognition[] = []
  lang = ''
  continuous = false
  interimResults = false
  maxAlternatives = 1
  onresult: ((e: unknown) => void) | null = null
  onerror: ((e: { error: string }) => void) | null = null
  onend: (() => void) | null = null
  started = false

  constructor() {
    MockRecognition.instances.push(this)
  }

  start() {
    this.started = true
  }

  /** Реальный движок после stop()/abort() всегда шлёт onend */
  stop() {
    this.onend?.()
  }

  abort() {
    this.onend?.()
  }

  /** Симуляция финального результата движка */
  say(text: string) {
    const item = Object.assign([{ transcript: text }], { isFinal: true, length: 1 })
    const results = Object.assign([item], { length: 1 })
    this.onresult?.({ resultIndex: 0, results })
  }

  fail(code: string) {
    this.onerror?.({ error: code })
  }
}

function defineMock() {
  Object.defineProperty(window, 'webkitSpeechRecognition', {
    value: MockRecognition,
    configurable: true,
    writable: true,
  })
}

const BASE = {
  tiles: ['los', 'sábados', 'escribo', 'yo', 'libro'],
  answerTiles: ['los', 'sábados', 'escribo'],
  hint: 'По субботам я пишу',
} as const

describe('QuizBuild: микрофон «Сказать фразу»', () => {
  beforeEach(() => {
    MockRecognition.instances = []
    // безопасно: у happy-dom свойство не объявлено
    try {
      delete (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    } catch {
      // нет такого свойства — не страшно
    }
  })

  afterEach(() => {
    try {
      delete (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    } catch {
      // уже удалено
    }
  })

  it('без Web Speech API (Firefox) кнопки микрофона нет', () => {
    const w = mount(QuizBuild, { props: { ...BASE } })
    expect(w.text()).not.toContain('Сказать фразу')
  })

  it('с API кнопка есть; клик запускает распознавание («Стоп»)', async () => {
    defineMock()
    const w = mount(QuizBuild, { props: { ...BASE } })
    const mic = w.findAll('button').find((b) => b.text().includes('Сказать фразу'))
    expect(mic).toBeTruthy()
    await mic!.trigger('click')
    expect(MockRecognition.instances.length).toBe(1)
    expect(MockRecognition.instances[0]!.started).toBe(true)
    expect(MockRecognition.instances[0]!.lang).toBe('es-MX')
    expect(w.text()).toContain('Стоп')
  })

  it('верная фраза принята: answered(true) и «¡Correcto!»', async () => {
    defineMock()
    const w = mount(QuizBuild, { props: { ...BASE } })
    await w.findAll('button').find((b) => b.text().includes('Сказать фразу'))!.trigger('click')
    MockRecognition.instances[0]!.say('Los sábados escribo.')
    await w.vm.$nextTick()
    expect(w.emitted('answered')?.[0]).toEqual([true])
    expect(w.text()).toContain('¡Correcto!')
    // совпавший ответ показан плитками собранной фразы
    const built = w.findAll('[data-pos]').map((b) => b.text())
    expect(built).toEqual(['los', 'sábados', 'escribo'])
  })

  it('верная фраза голосом: событие «spoken» ДО «answered» (счётчик «сказано вслух»)', async () => {
    defineMock()
    const w = mount(QuizBuild, { props: { ...BASE } })
    await w.findAll('button').find((b) => b.text().includes('Сказать фразу'))!.trigger('click')
    MockRecognition.instances[0]!.say('Los sábados escribo.')
    await w.vm.$nextTick()
    // оба события есть, spoken — строго раньше answered:
    // счётчик произнесений должен попасть в прогресс до того,
    // как applyAnswer оценит достижения
    const emitted = w.emitted()
    expect(emitted.spoken).toBeTruthy()
    expect(emitted.answered).toBeTruthy()
    expect(Object.keys(emitted).indexOf('spoken'))
      .toBeLessThan(Object.keys(emitted).indexOf('answered'))
  })

  it('неверная фраза голосом: «spoken» НЕ эмитится (не сказано)', async () => {
    defineMock()
    const w = mount(QuizBuild, { props: { ...BASE } })
    await w.findAll('button').find((b) => b.text().includes('Сказать фразу'))!.trigger('click')
    MockRecognition.instances[0]!.say('Los domingos escribo')
    await w.vm.$nextTick()
    expect(w.emitted('spoken')).toBeUndefined()
    expect(w.emitted('answered')).toBeUndefined()
  })

  it('неверная фраза: штрафа нет, «Распознано …» + «Повторить»', async () => {
    defineMock()
    const w = mount(QuizBuild, { props: { ...BASE } })
    await w.findAll('button').find((b) => b.text().includes('Сказать фразу'))!.trigger('click')
    MockRecognition.instances[0]!.say('Los domingos escribo')
    await w.vm.$nextTick()
    expect(w.emitted('answered')).toBeUndefined()
    expect(w.text()).toContain('Распознано')
    expect(w.text()).toContain('Los domingos escribo')
    const retry = w.findAll('button').find((b) => b.text().includes('Повторить'))
    expect(retry).toBeTruthy()
    await retry!.trigger('click')
    expect(MockRecognition.instances.length).toBe(2)
    expect(MockRecognition.instances[1]!.started).toBe(true)
  })

  it('no-speech → «Фразу не услышали»', async () => {
    defineMock()
    const w = mount(QuizBuild, { props: { ...BASE } })
    await w.findAll('button').find((b) => b.text().includes('Сказать фразу'))!.trigger('click')
    MockRecognition.instances[0]!.fail('no-speech')
    await w.vm.$nextTick()
    expect(w.text()).toContain('Фразу не услышали')
  })

  it('not-allowed → «Микрофон недоступен»', async () => {
    defineMock()
    const w = mount(QuizBuild, { props: { ...BASE } })
    await w.findAll('button').find((b) => b.text().includes('Сказать фразу'))!.trigger('click')
    MockRecognition.instances[0]!.fail('not-allowed')
    await w.vm.$nextTick()
    expect(w.text()).toContain('Микрофон недоступен')
  })

  it('в поэтапном режиме микрофона нет', () => {
    defineMock()
    const w = mount(QuizBuild, {
      props: { ...BASE, stages: [['los', 'yo'], ['sábados', 'libro'], ['escribo']] },
    })
    expect(w.text()).not.toContain('Сказать фразу')
  })
})
