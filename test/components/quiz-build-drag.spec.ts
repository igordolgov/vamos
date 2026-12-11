// ============================================================
// test/components/quiz-build-drag.spec.ts — перетаскивание собранных
// плиток («окно вставки», по фидбеку: «слова должны занимать место
// перетаскиваемой плитки как только она покинула своё место — по
// очереди, с отскоком» и «если первую плитку перетащить в конец
// фразы, не протаскивая поверх всех остальных, она не встаёт на
// своё новое место»):
//  (1) быстрый перетащ первой плитки в конец по ПУСТОМУ месту зоны
//      (не поверх плиток) — плитка встаёт в конец: позиция окна
//      вычисляется геометрически из координат пальца, а не «плитка
//      под пальцем»;
//  (2) подъём: соседние плитки сразу занимают место тащимой —
//      сдвигаются влево каскадом (transition-delay по расстоянию);
//  (3) плитка следует за пальцем (transform = смещению пальца) и не
//      покидает зону сборки (кламп рамками зоны);
//  (4) отпускание у середины соседа — перестановка в окно;
//  (5) ФАНТОМ в окне вставки: пустая полупрозрачная плитка с
//      пунктиром (класс .drag-ghost) стоит в месте будущей посадки
//      (фидбек: «чтобы в месте, в которое попадёт перемещаемая
//      плитка, появлялась пустая полупрозрачная плитка»), исчезает
//      при отпускании;
//  (6) в конце жеста анимируется ТОЛЬКО тащащая плитка — плавно,
//      ease-out без отскока (фидбек: «просто плавно становилась на
//      своё место»); соседи, уже стоящие на целевых местах, не
//      анимируются вовсе (фидбек: «плитка, которая встала на место
//      ушедшей, не анимировалась в конце»);
//  (7) отпускание на месте / blur / pointercancel — ничего не ломают,
//      inline-стили очищены, «зависших» плиток нет;
//  (8) тап по плитке возвращает слово в пул;
//  (9) поэтапный режим: перетаскивание переставляет stagePicked.
// Раскладка подменяется: зона 320×100, три плитки 50×36 в строке
// с шагом 54 (плитка + зазор 4), паддинг зоны 8, граница 1.
// ============================================================
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import QuizBuild from '../../app/components/QuizBuild.vue'

const ZONE = { left: 0, top: 0, width: 320, height: 100, x: 0, y: 0, right: 320, bottom: 100 }
/** Плитки собранной фразы: 50×36, строка top=10, шаг 54 */
function tileRect(i: number) {
  const left = 8 + i * 54
  return { left, top: 10, width: 50, height: 36, x: left, y: 10, right: left + 50, bottom: 46 }
}
const ANY_TILE = { left: 0, top: 0, width: 50, height: 36, x: 0, y: 0, right: 50, bottom: 36 }

let restored: Array<() => void> = []

function installLayoutMocks() {
  const gcs = window.getComputedStyle.bind(window)
  const gcsSpy = vi.spyOn(window, 'getComputedStyle').mockImplementation((el: Element) => {
    if (el.getAttribute?.('aria-label') === 'Собранная фраза') {
      return {
        paddingLeft: '8px',
        paddingRight: '8px',
        borderLeftWidth: '1px',
        borderRightWidth: '1px',
        columnGap: '4px',
        rowGap: '4px',
      } as unknown as CSSStyleDeclaration
    }
    return gcs(el)
  })
  const rctSpy = vi
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      if (this.getAttribute('aria-label') === 'Собранная фраза') return ZONE as DOMRect
      const pos = this.getAttribute('data-pos')
      if (pos !== null && this.closest('[aria-label="Собранная фраза"]')) {
        // rect учитывает текущий transform плитки (как в браузере):
        // компонент освежает базу по правилу base = rect − transform
        const m = (this.getAttribute('style') ?? '').match(
          /transform:\s*translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/,
        )
        const dx = m ? parseFloat(m[1]) : 0
        const dy = m ? parseFloat(m[2]) : 0
        const r = tileRect(Number(pos))
        return {
          left: r.left + dx,
          top: r.top + dy,
          right: r.right + dx,
          bottom: r.bottom + dy,
          width: r.width,
          height: r.height,
          x: r.left + dx,
          y: r.top + dy,
        } as DOMRect
      }
      return ANY_TILE as DOMRect
    })
  restored.push(() => {
    gcsSpy.mockRestore()
    rctSpy.mockRestore()
  })
}

afterEach(() => {
  for (const fn of restored) fn()
  restored = []
  vi.useRealTimers()
})


/** Сборка трёх плиток из пула. Монтирование — attachTo: document.body:
 *  события жеста ловятся НА WINDOW (pointer capture может рваться) —
 *  без подключения к документу пузырёк до window не доходит */
function mountDrag(props: Record<string, unknown>) {
  return mount(QuizBuild, { props: props as never, attachTo: document.body })
}

async function buildThree(w: VueWrapper) {
  const pool = w.findAll('button.word-tile')
  await pool[0]!.trigger('click')
  await pool[1]!.trigger('click')
  await pool[2]!.trigger('click')
  await nextTick()
  await nextTick()
  return w.findAll('[data-pos]')
}

describe('QuizBuild: перетаскивание собранных плиток', () => {
  it('быстрый перетащ первой плитки в КОНЕЦ по пустому месту — плитка встаёт в конец', async () => {
    vi.useFakeTimers()
    installLayoutMocks()
    const w = mountDrag({
      tiles: ['quiero', 'agua', 'pan'],
      answerTiles: ['quiero', 'agua', 'pan'],
      hint: 'x',
    })
    let built = await buildThree(w)
    expect(built.map((b) => b.text())).toEqual(['quiero', 'agua', 'pan'])
    // Захват центра первой плитки (33, 28), порог 8px, затем быстрый
    // перетащ далеко вправо за последнюю плитку (пустое место зоны)
    await built[0]!.trigger('pointerdown', { clientX: 33, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 63, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 310, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointerup', { clientX: 310, clientY: 28, pointerId: 1 })
    await nextTick()
    await nextTick()
    built = w.findAll('[data-pos]')
    expect(built.map((b) => b.text())).toEqual(['agua', 'pan', 'quiero'])
    // Посадка доезжает, inline-стили очищены — «зависших» плиток нет
    await vi.advanceTimersByTimeAsync(400)
    await nextTick()
    const dirty = w.findAll('[data-pos]').filter((b) => (b.attributes('style') ?? '').includes('transform'))
    expect(dirty.length).toBe(0)
    w.unmount()
  })

  it('подъём: соседи сразу занимают место тащимой — каскад (задержки по расстоянию), плитка следует за пальцем', async () => {
    vi.useFakeTimers()
    installLayoutMocks()
    const w = mountDrag({
      tiles: ['quiero', 'agua', 'pan'],
      answerTiles: ['quiero', 'agua', 'pan'],
      hint: 'x',
    })
    const built = await buildThree(w)
    await built[0]!.trigger('pointerdown', { clientX: 33, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 58, clientY: 34, pointerId: 1 })
    await nextTick()
    // Плитка следует за пальцем: transform = смещению от точки захвата
    expect(built[0]!.attributes('style')).toContain('translate(25px, 6px)')
    // Подсветка тащимой: тень + верхний слой
    expect(built[0]!.classes()).toContain('shadow-lg')
    expect(built[0]!.classes()).toContain('z-30')
    // Соседи сдвинулись ВЛЕВО в её место (дырка закрыта):
    // agua: natural left 62 → 8 → translate(-54px), pan: → 62 → translate(-54px)
    const b1 = built[1]!.attributes('style') ?? ''
    const b2 = built[2]!.attributes('style') ?? ''
    expect(b1).toContain('translate(-54px')
    expect(b2).toContain('translate(-54px')
    // Каскад: ближайшая соседка стартует сразу, дальняя — через 30 мс
    expect(b1).toContain('transition-delay: 0ms')
    expect(b2).toContain('transition-delay: 30ms')
    // Порядок в DOM не менялся посреди жеста (только transform)
    expect(w.findAll('[data-pos]').map((b) => b.text())).toEqual(['quiero', 'agua', 'pan'])
    w.unmount()
  })

  it('плитка не покидает зону сборки (кламп рамками зоны)', async () => {
    vi.useFakeTimers()
    installLayoutMocks()
    const w = mountDrag({
      tiles: ['quiero', 'agua', 'pan'],
      answerTiles: ['quiero', 'agua', 'pan'],
      hint: 'x',
    })
    const built = await buildThree(w)
    await built[0]!.trigger('pointerdown', { clientX: 33, clientY: 28, pointerId: 1 })
    // Палец улетает далеко за правую и нижнюю границу зоны
    await built[0]!.trigger('pointermove', { clientX: 43, clientY: 38, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 600, clientY: 600, pointerId: 1 })
    await nextTick()
    // transform ограничен: right плитки = base.left(8) + tx ≤ zone.right(320)
    // → tx ≤ 262; снизу: top(10) + ty ≤ 100 → ty ≤ 90
    const style = built[0]!.attributes('style') ?? ''
    const m = style.match(/translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/)
    expect(m).not.toBeNull()
    expect(Number(m![1])).toBeLessThanOrEqual(262)
    expect(Number(m![2])).toBeLessThanOrEqual(90)
    w.unmount()
  })

  it('отпускание за серединой соседа — перестановка в окно вставки', async () => {
    vi.useFakeTimers()
    installLayoutMocks()
    const w = mountDrag({
      tiles: ['quiero', 'agua', 'pan'],
      answerTiles: ['quiero', 'agua', 'pan'],
      hint: 'x',
    })
    let built = await buildThree(w)
    await built[0]!.trigger('pointerdown', { clientX: 33, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 63, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 100, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointerup', { clientX: 100, clientY: 28, pointerId: 1 })
    await nextTick()
    await nextTick()
    built = w.findAll('[data-pos]')
    expect(built.map((b) => b.text())).toEqual(['agua', 'quiero', 'pan'])
    await vi.advanceTimersByTimeAsync(400)
    w.unmount()
  })

  it('фантом в окне вставки; в конце тащащая доезжает плавно, соседи не анимируются', async () => {
    vi.useFakeTimers()
    installLayoutMocks()
    const w = mountDrag({
      tiles: ['quiero', 'agua', 'pan'],
      answerTiles: ['quiero', 'agua', 'pan'],
      hint: 'x',
    })
    let built = await buildThree(w)
    await built[0]!.trigger('pointerdown', { clientX: 33, clientY: 28, pointerId: 1 })
    // Окно открыто (палец за серединой соседа) — фантом виден:
    // absolute-плитка размером тащащей (50×36) на месте будущей
    // посадки. Позиция: contentLeft(8) + окно x=54 (agua+зазор)
    // − рамка зоны 1 = 61; верх = верх строки (10) − рамка
    // (в моке borderTopWidth не задан → 0)
    await built[0]!.trigger('pointermove', { clientX: 100, clientY: 28, pointerId: 1 })
    await nextTick()
    const ghost = w.find('.drag-ghost')
    expect(ghost.exists()).toBe(true)
    const gs = ghost.attributes('style') ?? ''
    expect(gs).toContain('width: 50px')
    expect(gs).toContain('height: 36px')
    expect(gs).toContain('left: 61px')
    expect(gs).toContain('top: 10px')
    // Отпускание: фантом исчезает, перестановка коммитится в окно
    await built[0]!.trigger('pointerup', { clientX: 100, clientY: 28, pointerId: 1 })
    await nextTick()
    await nextTick()
    expect(w.find('.drag-ghost').exists()).toBe(false)
    built = w.findAll('[data-pos]')
    expect(built.map((b) => b.text())).toEqual(['agua', 'quiero', 'pan'])
    // Тащащая (quiero, теперь позиция 1) доезжает ПЛАВНО: ease-out
    // без отскока (0.22, 1, 0.36, 1) + осадка масштаба 1.06 → 1
    const sDragged = built[1]!.attributes('style') ?? ''
    expect(sDragged).toContain('cubic-bezier(0.22, 1, 0.36, 1)')
    expect(sDragged).toContain('scale 160ms ease-out')
    // Соседи уже на целевых местах (дырка закрыта/окно открыто ещё
    // в середине жеста) — в конце НЕ анимируются: transform'а нет,
    // transition сброшен в 'none' (мгновенная фиксация раскладки —
    // CSS-переход .btn иначе «стекал» бы сброс transform; реальный
    // браузер разворачивает его в transition-property: none — это
    // ловит E2E qa-build-drag)
    for (const i of [0, 2]) {
      const s = built[i]!.attributes('style') ?? ''
      expect(s).not.toContain('transform')
    }
    // Посадка доиграла — inline-стили очищены
    await vi.advanceTimersByTimeAsync(400)
    expect((built[1]!.attributes('style') ?? '')).not.toContain('transform')
    w.unmount()
  })

  it('отпускание на месте и pointercancel — порядок не меняется, стили очищены', async () => {
    vi.useFakeTimers()
    installLayoutMocks()
    const w = mountDrag({
      tiles: ['quiero', 'agua', 'pan'],
      answerTiles: ['quiero', 'agua', 'pan'],
      hint: 'x',
    })
    let built = await buildThree(w)
    // Движение в пределах порога → это тап, не жест
    await built[0]!.trigger('pointerdown', { clientX: 33, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointerup', { clientX: 35, clientY: 28, pointerId: 1 })
    await nextTick()
    expect(w.findAll('[data-pos]').map((b) => b.text())).toEqual(['quiero', 'agua', 'pan'])
    // Жест с движением, прерванный системой — плитка возвращается на место
    await built[0]!.trigger('pointerdown', { clientX: 33, clientY: 28, pointerId: 2 })
    await built[0]!.trigger('pointermove', { clientX: 80, clientY: 28, pointerId: 2 })
    await built[0]!.trigger('pointercancel', { clientX: 80, clientY: 28, pointerId: 2 })
    await nextTick()
    await vi.advanceTimersByTimeAsync(400)
    built = w.findAll('[data-pos]')
    expect(built.map((b) => b.text())).toEqual(['quiero', 'agua', 'pan'])
    const dirty = built.filter((b) => (b.attributes('style') ?? '').includes('transform'))
    expect(dirty.length).toBe(0)
    w.unmount()
  })

  it('blur окна посреди жеста мгновенно завершает его без «зависших» плиток', async () => {
    vi.useFakeTimers()
    installLayoutMocks()
    const w = mountDrag({
      tiles: ['quiero', 'agua', 'pan'],
      answerTiles: ['quiero', 'agua', 'pan'],
      hint: 'x',
    })
    const built = await buildThree(w)
    await built[0]!.trigger('pointerdown', { clientX: 33, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 100, clientY: 40, pointerId: 1 })
    await nextTick()
    window.dispatchEvent(new Event('blur'))
    await nextTick()
    expect(w.findAll('[data-pos]').map((b) => b.text())).toEqual(['quiero', 'agua', 'pan'])
    const dirty = w.findAll('[data-pos]').filter((b) => (b.attributes('style') ?? '').includes('transform'))
    expect(dirty.length).toBe(0)
    expect(w.findAll('[data-pos]')[0]!.classes()).not.toContain('z-30')
    w.unmount()
  })

  it('тап после перетаскивания возвращает слово в пул (подавление click не «залипает»)', async () => {
    vi.useFakeTimers()
    installLayoutMocks()
    const w = mountDrag({
      tiles: ['quiero', 'agua', 'pan'],
      answerTiles: ['quiero', 'agua', 'pan'],
      hint: 'x',
    })
    let built = await buildThree(w)
    await built[0]!.trigger('pointerdown', { clientX: 33, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 100, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointerup', { clientX: 100, clientY: 28, pointerId: 1 })
    await nextTick()
    await vi.advanceTimersByTimeAsync(400)
    built = w.findAll('[data-pos]')
    expect(built.map((b) => b.text())).toEqual(['agua', 'quiero', 'pan'])
    // Тап по собранной плитке — возврат в пул
    await built[1]!.trigger('click')
    await nextTick()
    expect(w.findAll('[data-pos]').map((b) => b.text())).toEqual(['agua', 'pan'])
    w.unmount()
  })

  it('поэтапный режим: перетаскивание переставляет собранные слова', async () => {
    vi.useFakeTimers()
    installLayoutMocks()
    const w = mountDrag({
      tiles: ['quiero', 'agua', 'pan'],
      answerTiles: ['quiero', 'agua', 'pan'],
      hint: 'x',
      stages: [
        ['quiero', 'pan'],
        ['agua', 'pan'],
      ],
    })
    // Кандидаты текущего шага — только в зоне пула (собранная плитка
    // тоже несёт класс word-tile, в выборку пула попасть не должна)
    const pool = w.findAll('.min-h-24 button.word-tile')
    await pool[0]!.trigger('click') // quiero
    await nextTick()
    const pool2 = w.findAll('.min-h-24 button.word-tile')
    await pool2[0]!.trigger('click') // agua
    await nextTick()
    await nextTick()
    let built = w.findAll('[data-pos]')
    expect(built.map((b) => b.text())).toEqual(['quiero', 'agua'])
    await built[0]!.trigger('pointerdown', { clientX: 33, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 63, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 310, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointerup', { clientX: 310, clientY: 28, pointerId: 1 })
    await nextTick()
    await nextTick()
    built = w.findAll('[data-pos]')
    expect(built.map((b) => b.text())).toEqual(['agua', 'quiero'])
    await vi.advanceTimersByTimeAsync(400)
    w.unmount()
  })

  it('reduced-motion: без анимаций, но transition: none (CSS .btn не должен анимировать transform), порядок работает', async () => {
    vi.useFakeTimers()
    installLayoutMocks()
    const mq = vi.spyOn(window, 'matchMedia').mockImplementation(
      (q: string) =>
        ({ matches: q === '(prefers-reduced-motion: reduce)', media: q, addEventListener() {}, removeEventListener() {} }) as MediaQueryList,
    )
    restored.push(() => mq.mockRestore())
    const w = mountDrag({
      tiles: ['quiero', 'agua', 'pan'],
      answerTiles: ['quiero', 'agua', 'pan'],
      hint: 'x',
    })
    let built = await buildThree(w)
    await built[0]!.trigger('pointerdown', { clientX: 33, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 58, clientY: 34, pointerId: 1 })
    await nextTick()
    // Масштаба нет; transform мгновенный (transition: none — у .btn
    // DaisyUI transition-property включает transform)
    const style0 = built[0]!.attributes('style') ?? ''
    expect(style0).not.toContain('scale')
    expect(style0).toContain('transition: none')
    expect(style0).toContain('translate(25px, 6px)')
    // Соседи сдвинуты мгновенно, без каскадных задержек
    const style1 = built[1]!.attributes('style') ?? ''
    expect(style1).toContain('transition: none')
    expect(style1).toContain('translate(-54px')
    expect(style1).not.toContain('transition-delay: 30ms')
    // Перетащ в конец работает
    await built[0]!.trigger('pointermove', { clientX: 310, clientY: 28, pointerId: 1 })
    await built[0]!.trigger('pointerup', { clientX: 310, clientY: 28, pointerId: 1 })
    await nextTick()
    await nextTick()
    built = w.findAll('[data-pos]')
    expect(built.map((b) => b.text())).toEqual(['agua', 'pan', 'quiero'])
    w.unmount()
  })
})
