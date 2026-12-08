// ============================================================
// test/components/quiz-build-order-demo.spec.ts — демо правильного
// порядка в «Сборке фразы» (QuizBuild): если все слова верные, но
// порядок другой — после проверки неверные позиции красные, плитки
// плавно переставляются в верный порядок, всё становится зелёным,
// и через 2 секунды показ повторяется. А также перелёт плиток:
// в тестовом окружении (нулевые rect) полёт невозможен — плитка
// появляется сразу, клонов нет.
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
      props: { tiles: ['quiero', 'yo'], answerTiles: ['yo', 'quiero'], hint: 'Я хочу' },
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
      props: { tiles: ['quiero', 'yo'], answerTiles: ['yo', 'quiero'], hint: 'Я хочу' },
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
      props: { tiles: ['quiero', 'agua'], answerTiles: ['yo', 'quiero'], hint: 'Я хочу воду' },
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
  it('нулевые rect — полёта нет: плитка появляется сразу, клонов нет', async () => {
    const w = mount(QuizBuild, {
      props: { tiles: ['quiero', 'yo'], answerTiles: ['yo', 'quiero'], hint: 'Я хочу' },
    })
    await w.findAll('button.word-tile')[0]!.trigger('click')
    await flushPromises()
    // Плитка в собранной фразе видна сразу (не скрыта до прилёта)
    const built = w.find('[data-pos]')
    expect(built.exists()).toBe(true)
    expect(built.classes()).not.toContain('invisible')
    // Клонов в полёте нет
    expect(w.find('.tile-ghost').exists()).toBe(false)

    // Возврат в пул — тоже без полёта: плитка пула видна сразу
    await built.trigger('click')
    await flushPromises()
    expect(w.find('[data-pos]').exists()).toBe(false)
    const poolTile = w.findAll('button.word-tile')[0]!
    expect(poolTile.classes()).not.toContain('invisible')
    expect(w.find('.tile-ghost').exists()).toBe(false)
    w.unmount()
  })

  it('полёт: клон летит из пула в строку сборки, плитка появляется после прилёта', async () => {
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
      const w = mount(QuizBuild, {
        props: { tiles: ['quiero', 'yo'], answerTiles: ['yo', 'quiero'], hint: 'Я хочу' },
      })
      await w.findAll('button.word-tile')[0]!.trigger('click')
      await nextTick()
      await nextTick()
      // Плитка скрыта до прилёта клона, клон в полёте
      const built = w.find('[data-pos]')
      expect(built.classes()).toContain('invisible')
      const ghost = w.find('.tile-ghost')
      expect(ghost.exists()).toBe(true)
      expect(ghost.text()).toBe('quiero')
      expect(ghost.classes()).not.toContain('invisible')
      expect(ghost.attributes('style')).toContain('top: 100px') // старт из пула

      // Прилёт: клон исчезает, плитка проявляется
      await vi.advanceTimersByTimeAsync(320)
      await nextTick()
      expect(w.find('.tile-ghost').exists()).toBe(false)
      expect(w.find('[data-pos]').classes()).not.toContain('invisible')
      w.unmount()
    } finally {
      spy.mockRestore()
    }
  })

  it('полёт обратно: клон летит из строки сборки в свой слот пула', async () => {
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
      // Плитка пула скрыта до прилёта (иначе слово видно дважды)
      const poolTile = w.findAll('button.word-tile')[0]!
      expect(poolTile.classes()).toContain('invisible')
      const ghost = w.find('.tile-ghost')
      expect(ghost.exists()).toBe(true)
      expect(ghost.text()).toBe('quiero')
      expect(ghost.attributes('style')).toContain('top: 0px') // старт из строки сборки

      // Прилёт в пул: клон исчезает, плитка пула проявляется
      await vi.advanceTimersByTimeAsync(320)
      await nextTick()
      expect(w.find('.tile-ghost').exists()).toBe(false)
      expect(poolTile.classes()).not.toContain('invisible')
      w.unmount()
    } finally {
      spy.mockRestore()
    }
  })
})
