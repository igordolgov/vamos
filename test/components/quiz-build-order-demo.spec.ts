// ============================================================
// test/components/quiz-build-order-demo.spec.ts — демо правильного
// порядка в «Сборке фразы» (QuizBuild): если все слова верные, но
// порядок другой — после проверки неверные позиции красные, плитки
// плавно переставляются в верный порядок, всё становится зелёным,
// и через 2 секунды показ повторяется. А также перелёт плиток:
// летит САМА плитка (FLIP от места источника, видна сразу без
// задержки); в тестовом окружении (нулевые rect) полёта нет —
// плитка появляется сразу, без inline-стилей.
// ============================================================
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import QuizBuild from '../../app/components/QuizBuild.vue'

const CHECK = 'button.btn.text-lg'

function checkButton(w: ReturnType<typeof mount>) {
  return w.find(CHECK)
}

describe('QuizBuild: демо правильного порядка', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('слова верные, порядок другой: красные → перестановка → всё зелёное → показ повторяется', async () => {
    vi.useFakeTimers()
    const w = mount(QuizBuild, {
      props: {
        // Демо ждёт финального раскрытия (после «Попробовать ещё раз», план
        // Фазы 1): strict ведёт прямо по пути раскрытия — путь демо тот же
        strict: true,
        tiles: ['quiero', 'yo'],
        answerTiles: ['yo', 'quiero'],
        hint: 'Я хочу',
      },
    })
    const pool = w.findAll('button.word-tile')
    await pool[0]!.trigger('click') // quiero
    await pool[1]!.trigger('click') // yo
    await checkButton(w).trigger('click') // Проверить

    // Неверный порядок: обе позиции красные, порядок — пользовательский
    let built = w.findAll('[data-pos]')
    expect(built.map((b) => b.text())).toEqual(['quiero', 'yo'])
    expect(built[0]!.classes()).toContain('btn-error')
    expect(built[1]!.classes()).toContain('btn-error')

    // 1100 мс — пауза на неверном порядке, затем перестановка (480 мс)
    await vi.advanceTimersByTimeAsync(1100 + 520 + 60)
    await nextTick()
    built = w.findAll('[data-pos]')
    expect(built.map((b) => b.text())).toEqual(['yo', 'quiero'])
    expect(built[0]!.classes()).toContain('btn-success')
    expect(built[1]!.classes()).toContain('btn-success')

    // Через 2 секунды показ повторяется: возврат в неверный порядок
    await vi.advanceTimersByTimeAsync(2000 + 380 + 60)
    await nextTick()
    built = w.findAll('[data-pos]')
    expect(built.map((b) => b.text())).toEqual(['quiero', 'yo'])
    expect(built[0]!.classes()).toContain('btn-error')
    expect(built[1]!.classes()).toContain('btn-error')

    // Цикл продолжается: снова перестановка в верный порядок
    await vi.advanceTimersByTimeAsync(1100 + 520 + 60)
    await nextTick()
    built = w.findAll('[data-pos]')
    expect(built.map((b) => b.text())).toEqual(['yo', 'quiero'])
    expect(built[0]!.classes()).toContain('btn-success')

    w.unmount()
  })

  it('верный порядок — без демо: плитки зелёные сразу и не меняются', async () => {
    vi.useFakeTimers()
    const w = mount(QuizBuild, {
      props: {
        // Демо ждёт финального раскрытия (после «Попробовать ещё раз», план
        // Фазы 1): strict ведёт прямо по пути раскрытия — путь демо тот же
        strict: true,
        tiles: ['quiero', 'yo'],
        answerTiles: ['yo', 'quiero'],
        hint: 'Я хочу',
      },
    })
    const pool = w.findAll('button.word-tile')
    await pool[1]!.trigger('click') // yo
    await pool[0]!.trigger('click') // quiero
    await checkButton(w).trigger('click')

    const built = w.findAll('[data-pos]')
    expect(built.map((b) => b.text())).toEqual(['yo', 'quiero'])
    expect(built[0]!.classes()).toContain('btn-success')
    expect(built[1]!.classes()).toContain('btn-success')

    // Демо не запускалось — таймеров нет, порядок не меняется
    await vi.advanceTimersByTimeAsync(5000)
    await nextTick()
    expect(w.findAll('[data-pos]').map((b) => b.text())).toEqual(['yo', 'quiero'])
    w.unmount()
  })

  it('не те слова — обычный фидбек без демо-перестановки', async () => {
    vi.useFakeTimers()
    const w = mount(QuizBuild, {
      props: {
        // Демо ждёт финального раскрытия (после «Попробовать ещё раз», план
        // Фазы 1): strict ведёт прямо по пути раскрытия — путь демо тот же
        strict: true,
        tiles: ['quiero', 'agua'],
        answerTiles: ['yo', 'quiero'],
        hint: 'Я хочу воду',
      },
    })
    const pool = w.findAll('button.word-tile')
    await pool[0]!.trigger('click') // quiero
    await pool[1]!.trigger('click') // agua
    await checkButton(w).trigger('click')

    expect(w.findAll('[data-pos]').map((b) => b.text())).toEqual(['quiero', 'agua'])
    expect(w.findAll('[data-pos]')[0]!.classes()).toContain('btn-error')

    // Демо не запускается (множества слов разные) — порядок не меняется
    await vi.advanceTimersByTimeAsync(5000)
    await nextTick()
    expect(w.findAll('[data-pos]').map((b) => b.text())).toEqual(['quiero', 'agua'])
    w.unmount()
  })
})

describe('QuizBuild: перелёт плиток в тестовом окружении', () => {
  it('нулевые rect — полёта нет: плитка появляется сразу, без inline-стилей', async () => {
    const w = mount(QuizBuild, {
      props: {
        // Демо ждёт финального раскрытия (после «Попробовать ещё раз», план
        // Фазы 1): strict ведёт прямо по пути раскрытия — путь демо тот же
        strict: true,
        tiles: ['quiero', 'yo'],
        answerTiles: ['yo', 'quiero'],
        hint: 'Я хочу',
      },
    })
    await w.findAll('button.word-tile')[0]!.trigger('click')
    await flushPromises()
    // Плитка в собранной фразе видна сразу (без задержки), полёта нет
    const built = w.find('[data-pos]')
    expect(built.exists()).toBe(true)
    expect(built.classes()).not.toContain('invisible')
    expect(built.attributes('style') ?? '').not.toContain('transform')

    // Возврат в пул — тоже без полёта: плитка пула видна сразу
    await built.trigger('click')
    await flushPromises()
    expect(w.find('[data-pos]').exists()).toBe(false)
    const poolTile = w.findAll('button.word-tile')[0]!
    expect(poolTile.classes()).not.toContain('invisible')
    expect(poolTile.attributes('style') ?? '').not.toContain('transform')
    w.unmount()
  })

  it('полёт: плитка видна сразу и сама летит из пула в строку сборки (FLIP)', async () => {
    vi.useFakeTimers()
    // happy-dom возвращает нулевые rect — подменяем на правдоподобные:
    // пул ниже строки сборки (top 100), строка сборки сверху (top 0)
    const spy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        const built = this.closest('[aria-label="Собранная фраза"]')
        const top = built ? 0 : 100
        return {
          x: 0, y: top, left: 0, right: 50, top, bottom: top + 36,
          width: 50, height: 36,
        } as DOMRect
      })
    try {
      // Стартовую позицию полёта ловим в момент reflow (void offsetWidth
      // стоит МЕЖДУ стартовым и конечным transform в flyTile)
      let startTransform = ''
      const offsetSpy = vi
        .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
        .mockImplementation(function (this: HTMLElement) {
          startTransform = this.style.transform
          return 0
        })
      const w = mount(QuizBuild, {
        props: { tiles: ['quiero', 'yo'], answerTiles: ['yo', 'quiero'], hint: 'Я хочу' },
      })
      await w.findAll('button.word-tile')[0]!.trigger('click')
      await nextTick()
      await nextTick()
      // Плитка стоит в строке сборки и ВИДНА СРАЗУ (без задержки),
      // полёт — её собственный FLIP: старт из пула (top 100)
      const built = w.find('[data-pos]')
      expect(built.classes()).not.toContain('invisible')
      expect(startTransform).toContain('translate')
      expect(startTransform).toContain('100px') // старт из пула
      const style = built.attributes('style') ?? ''
      expect(style).toContain('will-change')
      expect(style).toContain('transition')

      // Прилёт: inline-стили полёта сняты, плитка в своём слоте
      await vi.advanceTimersByTimeAsync(320)
      await nextTick()
      expect(built.attributes('style') ?? '').not.toContain('transform')
      offsetSpy.mockRestore()
      w.unmount()
    } finally {
      spy.mockRestore()
    }
  })

  it('полёт обратно: плитка пула видна сразу и сама летит из строки сборки в свой слот', async () => {
    vi.useFakeTimers()
    const spy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        const built = this.closest('[aria-label="Собранная фраза"]')
        const top = built ? 0 : 100
        return {
          x: 0, y: top, left: 0, right: 50, top, bottom: top + 36,
          width: 50, height: 36,
        } as DOMRect
      })
    try {
      let startTransform = ''
      const offsetSpy = vi
        .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
        .mockImplementation(function (this: HTMLElement) {
          startTransform = this.style.transform
          return 0
        })
      const w = mount(QuizBuild, {
        props: { tiles: ['quiero', 'yo'], answerTiles: ['yo', 'quiero'], hint: 'Я хочу' },
      })
      await w.findAll('button.word-tile')[0]!.trigger('click')
      await vi.advanceTimersByTimeAsync(320)
      await nextTick()
      // Тап по собранной плитке — возврат в пул
      await w.find('[data-pos]').trigger('click')
      await nextTick()
      await nextTick()
      // Плитка пула видна СРАЗУ и летит сама (FLIP от места в строке
      // сборки top 0 к своему слоту top 100)
      const poolTile = w.findAll('button.word-tile')[0]!
      expect(poolTile.classes()).not.toContain('invisible')
      expect(startTransform).toContain('translate')
      expect(startTransform).toContain('-100px') // старт из строки сборки
      expect(poolTile.attributes('style') ?? '').toContain('will-change')

      // Прилёт: inline-стили сняты
      await vi.advanceTimersByTimeAsync(320)
      await nextTick()
      expect(poolTile.attributes('style') ?? '').not.toContain('transform')
      offsetSpy.mockRestore()
      w.unmount()
    } finally {
      spy.mockRestore()
    }
  })
})
