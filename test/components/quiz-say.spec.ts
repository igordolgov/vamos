// ============================================================
// test/components/quiz-say.spec.ts — «Скажи то же самое»
// (QuizSay.vue): микрофон + нечёткая сверка + подсветка слов +
// самооценка «засчитать верно» + запасной ввод с клавиатуры
// (Firefox). Web Speech API mocked — как в quiz-build-speech.
// ============================================================
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import QuizSay from '../../app/components/QuizSay.vue'
import { applySpeechOutcome, resetProgress } from '../../app/composables/useProgress'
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

  stop() {
    this.onend?.()
  }

  abort() {
    this.onend?.()
  }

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
  questionRu: 'По субботам я пишу',
  answerEs: 'Los sábados escribo',
  typeAnswer: 'los sábados escribo',
} as const

async function pressMic(w: ReturnType<typeof mount>) {
  await w.findAll('button').find((b) => b.text().includes('Сказать фразу'))!.trigger('click')
}

describe('QuizSay: «Скажи то же самое»', () => {
  beforeEach(() => {
    MockRecognition.instances = []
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

  it('без Web Speech API (Firefox): поле ввода сразу, микрофона нет', () => {
    const w = mount(QuizSay, { props: { ...BASE } })
    expect(w.text()).not.toContain('Сказать фразу')
    expect(w.text()).toContain('Микрофон недоступен')
    expect(w.find('input').exists()).toBe(true)
    expect(w.text()).toContain('Скажи по-испански')
    expect(w.text()).toContain('По субботам я пишу')
  })

  it('с API: микрофон есть, клик запускает распознавание (es-ES)', async () => {
    defineMock()
    const w = mount(QuizSay, { props: { ...BASE } })
    await pressMic(w)
    expect(MockRecognition.instances.length).toBe(1)
    expect(MockRecognition.instances[0]!.started).toBe(true)
    expect(MockRecognition.instances[0]!.lang).toBe('es-ES')
    expect(w.text()).toContain('Стоп')
  })

  it('верная фраза: spoken ДО answered, ✓ и эталон с кнопкой озвучки', async () => {
    defineMock()
    const w = mount(QuizSay, { props: { ...BASE } })
    await pressMic(w)
    MockRecognition.instances[0]!.say('Los sábados escribo.')
    await w.vm.$nextTick()
    const emitted = w.emitted()
    expect(emitted.spoken).toBeTruthy()
    expect(emitted.answered?.[0]).toEqual([true])
    expect(Object.keys(emitted).indexOf('spoken'))
      .toBeLessThan(Object.keys(emitted).indexOf('answered'))
    expect(w.text()).toContain('Los sábados escribo')
  })

  it('альтернативный вариант (без местоимения) тоже принят', async () => {
    defineMock()
    const w = mount(QuizSay, {
      props: { ...BASE, altAnswers: ['yo los sábados escribo'] },
    })
    await pressMic(w)
    MockRecognition.instances[0]!.say('Yo los sábados escribo')
    await w.vm.$nextTick()
    expect(w.emitted('answered')?.[0]).toEqual([true])
  })

  it('неверная фраза: подсветка слов + Повторить / Засчитать верно / Показать ответ', async () => {
    defineMock()
    const w = mount(QuizSay, { props: { ...BASE } })
    await pressMic(w)
    MockRecognition.instances[0]!.say('Los domingos leo')
    await w.vm.$nextTick()
    expect(w.emitted('answered')).toBeUndefined()
    expect(w.emitted('spoken')).toBeUndefined()
    expect(w.text()).toContain('Распознано')
    expect(w.text()).toContain('Los domingos leo')
    // подсветка: слова эталона с зелёными/красными — escribo красное
    const classes = w.findAll('span').map((s) => s.classes())
    expect(classes.some((c) => c.includes('text-error'))).toBe(true)
    const retry = w.findAll('button').find((b) => b.text().includes('Повторить'))
    const accept = w.findAll('button').find((b) => b.text().includes('Засчитать верно'))
    const show = w.findAll('button').find((b) => b.text().includes('Показать ответ'))
    expect(retry).toBeTruthy()
    expect(accept).toBeTruthy()
    expect(show).toBeTruthy()
    await retry!.trigger('click')
    expect(MockRecognition.instances.length).toBe(2)
    expect(MockRecognition.instances[1]!.started).toBe(true)
  })

  it('«Засчитать верно»: spoken + answered(true) — фраза сказана вслух', async () => {
    defineMock()
    const w = mount(QuizSay, { props: { ...BASE } })
    await pressMic(w)
    MockRecognition.instances[0]!.say('Los domingos leo')
    await w.vm.$nextTick()
    const accept = w.findAll('button').find((b) => b.text().includes('Засчитать верно'))!
    await accept.trigger('click')
    const emitted = w.emitted()
    expect(emitted.answered?.[0]).toEqual([true])
    expect(emitted.spoken).toBeTruthy()
    expect(Object.keys(emitted).indexOf('spoken'))
      .toBeLessThan(Object.keys(emitted).indexOf('answered'))
  })

  it('«Показать ответ»: answered(false), без «spoken»', async () => {
    defineMock()
    const w = mount(QuizSay, { props: { ...BASE } })
    await pressMic(w)
    MockRecognition.instances[0]!.say('Los domingos leo')
    await w.vm.$nextTick()
    const show = w.findAll('button').find((b) => b.text().includes('Показать ответ'))!
    await show.trigger('click')
    expect(w.emitted('answered')?.[0]).toEqual([false])
    expect(w.emitted('spoken')).toBeUndefined()
  })

  it('no-speech → поясняющая строка', async () => {
    defineMock()
    const w = mount(QuizSay, { props: { ...BASE } })
    await pressMic(w)
    MockRecognition.instances[0]!.fail('no-speech')
    await w.vm.$nextTick()
    expect(w.text()).toContain('Фразу не услышали')
  })

  it('запасной путь: переключение на клавиатуру и верный набор', async () => {
    defineMock()
    const w = mount(QuizSay, { props: { ...BASE } })
    const sw = w.findAll('button').find((b) => b.text().includes('Набрать ответ'))!
    await sw.trigger('click')
    const input = w.find('input')
    expect(input.exists()).toBe(true)
    await input.setValue('Los sabados escribo')
    await w.findAll('button').find((b) => b.text().includes('Проверить'))!.trigger('click')
    expect(w.emitted('answered')?.[0]).toEqual([true])
    expect(w.emitted('spoken')).toBeUndefined()
  })

  it('запасной путь: неверный набор — answered(false) и показ ответа', async () => {
    defineMock()
    const w = mount(QuizSay, { props: { ...BASE } })
    await w.findAll('button').find((b) => b.text().includes('Набрать ответ'))!.trigger('click')
    await w.find('input').setValue('Los domingos leo')
    await w.findAll('button').find((b) => b.text().includes('Проверить'))!.trigger('click')
    expect(w.emitted('answered')?.[0]).toEqual([false])
    expect(w.text()).toContain('Los sábados escribo')
  })

  it('запасной путь: набранная запятая не бракует верный ответ (скриншот пользователя)', async () => {
    // Эталон набора строится из плиток БЕЗ пунктуации («los sábados escribo»),
    // пользователь пишет фразу естественно — с запятой и заглавной
    defineMock()
    const w = mount(QuizSay, {
      props: { ...BASE, answerEs: 'Habla despacio, por favor', typeAnswer: 'habla despacio, por favor' },
    })
    await w.findAll('button').find((b) => b.text().includes('Набрать ответ'))!.trigger('click')
    await w.find('input').setValue('Habla despacio, por favor')
    await w.findAll('button').find((b) => b.text().includes('Проверить'))!.trigger('click')
    expect(w.emitted('answered')?.[0]).toEqual([true])
  })

  it('запасной путь: запятая без пробела после неё не склеивает слова', async () => {
    defineMock()
    const w = mount(QuizSay, {
      props: { ...BASE, answerEs: 'Habla despacio, por favor', typeAnswer: 'habla despacio por favor' },
    })
    await w.findAll('button').find((b) => b.text().includes('Набрать ответ'))!.trigger('click')
    await w.find('input').setValue('Habla despacio,por favor')
    await w.findAll('button').find((b) => b.text().includes('Проверить'))!.trigger('click')
    expect(w.emitted('answered')?.[0]).toEqual([true])
  })
})

// ============================================================
// Шкала говорения: полоса прогресса в карточке «Скажи вслух».
// Прогресс — модульное состояние useProgress: в начале каждого
// теста сбрасываем resetProgress() и при необходимости засеиваем
// экспортированным applySpeechOutcome.
// ============================================================
describe('QuizSay: шкала говорения', () => {
  beforeEach(() => {
    MockRecognition.instances = []
    resetProgress()
    try {
      delete (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
      delete (window as { speechSynthesis?: unknown }).speechSynthesis
    } catch {
      // нет такого свойства — не страшно
    }
  })

  afterEach(() => {
    try {
      delete (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
      delete (window as { speechSynthesis?: unknown }).speechSynthesis
    } catch {
      // уже удалено
    }
  })

  it('полоса шкалы видна: «Говорение», уровень «Разминка», 0%', () => {
    const w = mount(QuizSay, { props: { ...BASE } })
    expect(w.text()).toContain('Говорение')
    expect(w.text()).toContain('Разминка')
    expect(w.find('.tabular-nums').text()).toBe('0%')
    // пилюли дельты нет, пока ничего не отвечено
    expect(w.find('.speech-meter-pill').exists()).toBe(false)
  })

  it('верно сам, без эталона: пилюля +3%, шкала 3%', async () => {
    defineMock()
    const w = mount(QuizSay, { props: { ...BASE } })
    await pressMic(w)
    MockRecognition.instances[0]!.say('Los sábados escribo')
    await w.vm.$nextTick()
    expect(w.find('.speech-meter-pill').text()).toBe('+3%')
    expect(w.find('.tabular-nums').text()).toBe('3%')
  })

  it('повтор за эталоном (клик по озвучке до речи): пилюля +1%', async () => {
    Object.defineProperty(window, 'speechSynthesis', {
      // голос в списке — speakEs не ждёт загрузку голосов 2 с
      value: { getVoices: () => [{ lang: 'es-MX' }], addEventListener: () => {}, cancel: () => {}, speak: () => {} },
      configurable: true,
    })
    defineMock()
    const w = mount(QuizSay, { props: { ...BASE } })
    await w.vm.$nextTick() // SpeakButton рисуется после onMounted
    const refBtn = w.findAll('button').find((b) => b.attributes('aria-label') === 'Escuchar')
    expect(refBtn).toBeTruthy()
    await refBtn!.trigger('click')
    await pressMic(w)
    MockRecognition.instances[0]!.say('Los sábados escribo')
    await w.vm.$nextTick()
    expect(w.find('.speech-meter-pill').text()).toBe('+1%')
    expect(w.find('.tabular-nums').text()).toBe('1%')
  })

  it('«Засчитать верно» после неверной попытки: +1% (голос был)', async () => {
    defineMock()
    const w = mount(QuizSay, { props: { ...BASE } })
    await pressMic(w)
    MockRecognition.instances[0]!.say('Los domingos leo')
    await w.vm.$nextTick()
    await w.findAll('button').find((b) => b.text().includes('Засчитать верно'))!.trigger('click')
    await w.vm.$nextTick()
    expect(w.find('.speech-meter-pill').text()).toBe('+1%')
  })

  it('«Показать ответ» после неверной попытки: −2% (два слова мимо)', async () => {
    // Засеиваем шкалу выше нуля — иначе штраф уткнётся в пол (delta 0)
    applySpeechOutcome({ kind: 'spoken', listened: false })
    applySpeechOutcome({ kind: 'spoken', listened: false }) // 3 + 3 = 6
    defineMock()
    const w = mount(QuizSay, { props: { ...BASE } })
    await pressMic(w)
    MockRecognition.instances[0]!.say('Los domingos leo') // sábados + escribo мимо
    await w.vm.$nextTick()
    await w.findAll('button').find((b) => b.text().includes('Показать ответ'))!.trigger('click')
    await w.vm.$nextTick()
    expect(w.find('.speech-meter-pill').text()).toBe('-2%')
    expect(w.find('.tabular-nums').text()).toBe('4%')
  })

  it('запасной путь: верный набор — +1%, неверный — −2% по неверным словам', async () => {
    applySpeechOutcome({ kind: 'spoken', listened: false })
    applySpeechOutcome({ kind: 'spoken', listened: false }) // 6
    defineMock()
    const w = mount(QuizSay, { props: { ...BASE } })
    await w.findAll('button').find((b) => b.text().includes('Набрать ответ'))!.trigger('click')
    await w.find('input').setValue('Los domingos leo')
    await w.findAll('button').find((b) => b.text().includes('Проверить'))!.trigger('click')
    await w.vm.$nextTick()
    expect(w.find('.speech-meter-pill').text()).toBe('-2%')
    expect(w.find('.tabular-nums').text()).toBe('4%')
  })
})
