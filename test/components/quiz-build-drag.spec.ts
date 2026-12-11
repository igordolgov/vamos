// ============================================================
// test/components/quiz-build-drag.spec.ts — живое перетаскивание
// собранных плиток в «Сборке фразы» (QuizBuild). Плитка следует за
// пальцем (та же точка захвата внутри плитки — не убегает), НЕ
// покидает зону сборки (кламп transform'а рамками buildZone), при
// коммите перестановки база пересчитывается — плитка не прыгает,
// и жест завершается даже если pointerup пришёл на window или окно
// потеряло фокус (события жеста ловятся НА WINDOW).
// В happy-dom нет геометрии — подменяем getBoundingClientRect:
// плитки — полосы по 100px (плитка k: left = k·100, ширина 90),
// зона сборки — рамка 300×94 (для проверки клампа).
// ============================================================
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import QuizBuild from '../../app/components/QuizBuild.vue'

const TILES = ['quiero', 'Yo', 'hablar']
const ANSWER = ['Yo', 'quiero', 'hablar']
const AREA = '[aria-label="Собранная фраза"]'

const RECT = (k: number) => ({
  left: k * 100, top: 0, right: k * 100 + 90, bottom: 40,
  width: 90, height: 40, x: k * 100, y: 0, toJSON: () => ({}),
}) as DOMRect

/** Рамка зоны сборки: 300×94 — в неё плитка ограничивается при drag */
const ZRECT = {
  left: 0, top: 0, right: 300, bottom: 94,
  width: 300, height: 94, x: 0, y: 0, toJSON: () => ({}),
} as DOMRect

/** Мок геометрии плиток собранной фразы: rect читается по ТЕКУЩЕМУ
 *  data-pos узла — как в реальном браузере, где rect отражает текущее
 *  место раскладки (узлы переживают перестановку, мок остаётся верным) */
function mockBuiltRects(w: ReturnType<typeof mount>) {
  for (const b of w.find(AREA).findAll('button')) {
    const el = b.element as HTMLElement
    el.getBoundingClientRect = () => RECT(Number(el.dataset.pos))
  }
}

/** Парсинг transform из inline-стиля: числа сравниваем с допуском
 *  (плавающая точка не должна ломать проверки) */
function styleTx(style: string): [number, number] {
  const m = style.match(/translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/)
  expect(m, `transform в style: ${style}`).toBeTruthy()
  return [parseFloat(m![1]!), parseFloat(m![2]!)]
}
const close = (a: number, b: number) => Math.abs(a - b) < 0.6

function tileBtn(w: ReturnType<typeof mount>, txt: string) {
  const btn = w.findAll('button.word-tile').find((b) => b.text() === txt)
  expect(btn, `плитка «${txt}» в пуле`).toBeTruthy()
  return btn!
}

/** Событие с pointerId, доставленное прямо в window: жест ловится
 *  на window — pointerup НЕ на плитке всё равно завершает его */
function fireWindow(type: string, props: Record<string, number> = {}) {
  const ev = new Event(type)
  Object.assign(ev, props)
  window.dispatchEvent(ev)
}

describe('QuizBuild: живое перетаскивание собранных плиток', () => {
  it('плитка следует за пальцем: та же точка захвата, подъём с подсветкой', async () => {
    // attachTo: события жеста всплывают от плитки до window —
    // в реальном браузере так и есть; в отсоединённом DOM VTU нет
    const w = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'Я хочу говорить' },
      attachTo: document.body,
    })
    await tileBtn(w, 'Yo').trigger('click')
    await tileBtn(w, 'quiero').trigger('click')
    const built = w.find(AREA).findAll('button')
    expect(built.map((b) => b.text())).toEqual(['Yo', 'quiero'])
    mockBuiltRects(w)
    // палец взял плитку в точке (45, 20) от её угла
    await built[0]!.trigger('pointerdown', { clientX: 45, clientY: 20, pointerId: 1 })
    // движение за порогом — плитка «поднялась» и поехала за пальцем,
    // сохраняя точку захвата: угол плитки = (100−45, 40−20)
    await built[0]!.trigger('pointermove', { clientX: 100, clientY: 40, pointerId: 1 })
    const style = built[0]!.attributes('style') ?? ''
    const [tx1, ty1] = styleTx(style)
    // палец в центре плитки (grab 45×20 из 90×40): scale подъёма
    // раздувает плитку вокруг центра — центр остаётся на месте,
    // смещение равно смещению пальца (55, 20)
    expect(close(tx1, 55), `tx=${tx1}`).toBe(true)
    expect(close(ty1, 20), `ty=${ty1}`).toBe(true)
    expect(style).toContain('scale 160ms') // масштаб подъёма — плавно
    expect(built[0]!.classes()).toContain('shadow-lg')
    expect(built[0]!.classes()).toContain('z-30')
    // палец в левой половине соседа — позиции ещё не менялись
    expect(w.find(AREA).findAll('button').map((b) => b.text())).toEqual(['Yo', 'quiero'])
    w.unmount()
  })

  it('при перестановке тащимая плитка — ТОТ ЖЕ узел и ПОД ПАЛЬЦЕМ: база пересчитана, прыжка нет', async () => {
    // attachTo: события жеста всплывают от плитки до window —
    // в реальном браузере так и есть; в отсоединённом DOM VTU нет
    const w = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'Я хочу говорить' },
      attachTo: document.body,
    })
    // собрали в неверном порядке: hablar Yo quiero
    await tileBtn(w, 'hablar').trigger('click')
    await tileBtn(w, 'Yo').trigger('click')
    await tileBtn(w, 'quiero').trigger('click')
    let built = w.find(AREA).findAll('button')
    expect(built.map((b) => b.text())).toEqual(['hablar', 'Yo', 'quiero'])
    mockBuiltRects(w)
    await built[0]!.trigger('pointerdown', { clientX: 45, clientY: 20, pointerId: 1 })
    // тащим «hablar» на правую половину «quiero»: порядок коммитится,
    // слот плитки сместился с 0 (left=0) на 2 (left=200) — база
    // пересчитывается (rect − текущий transform), transform доезжает
    // к ТОЙ ЖЕ точке пальца: визуальный угол = 250−45 = 205.
    // В тесте мок rect возвращает «чистую» раскладку (200), поэтому
    // transform = 250−45−(200−205) = 210, а база −5: 205 = база+transform
    // — плитка не прыгнула, палец держит ту же точку слова
    await built[0]!.trigger('pointermove', { clientX: 250, clientY: 20, pointerId: 1 })
    built = w.find(AREA).findAll('button')
    expect(built.map((b) => b.text())).toEqual(['Yo', 'quiero', 'hablar'])
    const dragged = built[2]!
    expect(dragged.text()).toBe('hablar')
    const [tx2] = styleTx(dragged.attributes('style') ?? '')
    // база пересчитана под новый слот (rect слота 2 = 200, transform
    // был 205): transform доезхал к ТОЙ ЖЕ точке пальца — прыжка нет
    // (в моке happy-dom offsetWidth = 0 → масштаб не виден, sCur = 1)
    expect(close(tx2, 210), `tx=${tx2}`).toBe(true)
    w.unmount()
  })

  it('плитка не покидает зону сборки: transform ограничен рамками buildZone', async () => {
    // attachTo: события жеста всплывают от плитки до window —
    // в реальном браузере так и есть; в отсоединённом DOM VTU нет
    const w = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'Я хочу говорить' },
      attachTo: document.body,
    })
    await tileBtn(w, 'Yo').trigger('click')
    const built = w.find(AREA).findAll('button')
    mockBuiltRects(w)
    ;(w.find(AREA).element as HTMLElement).getBoundingClientRect = () => ZRECT
    await built[0]!.trigger('pointerdown', { clientX: 45, clientY: 20, pointerId: 1 })
    // палец улетел на (1000, 500) — далеко за зону 300×94:
    // плитка упирается в границу: tx ≤ 300−90, ty ≤ 94−40
    await built[0]!.trigger('pointermove', { clientX: 1000, clientY: 500, pointerId: 1 })
    const [tx3, ty3] = styleTx(built[0]!.attributes('style') ?? '')
    // плитка 90×40 упирается в правую границу зоны 300 → tx = 300−90,
    // в нижнюю 94 → ty = 94−40 (в моке масштаб не виден: sCur = 1)
    expect(close(tx3, 210), `tx=${tx3}`).toBe(true)
    expect(close(ty3, 54), `ty=${ty3}`).toBe(true)
    w.unmount()
  })

  it('отпускание — плитка доезжает в свой слот (transform → 0, масштаб → 1)', async () => {
    // attachTo: события жеста всплывают от плитки до window —
    // в реальном браузере так и есть; в отсоединённом DOM VTU нет
    const w = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'Я хочу говорить' },
      attachTo: document.body,
    })
    await tileBtn(w, 'Yo').trigger('click')
    const built = w.find(AREA).findAll('button')
    mockBuiltRects(w)
    await built[0]!.trigger('pointerdown', { clientX: 45, clientY: 20, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 130, clientY: 30, pointerId: 1 })
    await built[0]!.trigger('pointerup', { pointerId: 1 })
    const style = built[0]!.attributes('style') ?? ''
    expect(style).toContain('translate(0px, 0px)')
    expect(style).toContain('scale 180ms') // масштаб опускается плавно
    w.unmount()
  })

  it('pointerup, пришедший на window (не на плитку), завершает жест — плитка не «зависает»', async () => {
    // attachTo: события жеста всплывают от плитки до window —
    // в реальном браузере так и есть; в отсоединённом DOM VTU нет
    const w = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'Я хочу говорить' },
      attachTo: document.body,
    })
    await tileBtn(w, 'Yo').trigger('click')
    const built = w.find(AREA).findAll('button')
    mockBuiltRects(w)
    await built[0]!.trigger('pointerdown', { clientX: 45, clientY: 20, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 130, clientY: 30, pointerId: 1 })
    // pointerup ушёл на window (ключевые события жеста ловятся там,
    // а не на плитке) — плитка всё равно доезжает в слот
    fireWindow('pointerup', { pointerId: 1 })
    await new Promise((r) => setTimeout(r, 0))
    const [tx5, ty5] = styleTx(built[0]!.attributes('style') ?? '')
    expect(close(tx5, 0), `tx=${tx5}`).toBe(true)
    expect(close(ty5, 0), `ty=${ty5}`).toBe(true)
    w.unmount()
  })

  it('потеря фокуса окна прерывает жест мгновенно — сдвинутых плиток не остаётся', async () => {
    // attachTo: события жеста всплывают от плитки до window —
    // в реальном браузере так и есть; в отсоединённом DOM VTU нет
    const w = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'Я хочу говорить' },
      attachTo: document.body,
    })
    await tileBtn(w, 'Yo').trigger('click')
    const built = w.find(AREA).findAll('button')
    mockBuiltRects(w)
    await built[0]!.trigger('pointerdown', { clientX: 45, clientY: 20, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 130, clientY: 30, pointerId: 1 })
    const [tx6] = styleTx(built[0]!.attributes('style') ?? '')
    expect(close(tx6, 85), `tx=${tx6}`).toBe(true)
    fireWindow('blur')
    const style = built[0]!.attributes('style') ?? ''
    expect(/translate\(/.test(style), `после blur transform должен быть очищен: ${style}`).toBe(false)
    expect(style).not.toContain('scale: 1.06')
    w.unmount()
  })
})
