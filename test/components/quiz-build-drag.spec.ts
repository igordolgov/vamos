// ============================================================
// test/components/quiz-build-drag.spec.ts — живое перетаскивание
// собранных плиток в «Сборке фразы» (QuizBuild): плитка следует за
// пальцем (transform 1:1, без пересоздания узла — ключи инстансные),
// «поднимается» при захвате и с пружинным доездом встаёт в слот при
// отпускании. Позиция коммитится при переходе через середину соседней
// плитки — тащимая плитка остаётся тем же DOM-узлом.
// В jsdom нет геометрии — подменяем getBoundingClientRect на полосы
// по 100px (плитка k: left = k·100, ширина 90).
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

function tileBtn(w: ReturnType<typeof mount>, txt: string) {
  const btn = w.findAll('button.word-tile').find((b) => b.text() === txt)
  expect(btn, `плитка «${txt}» в пуле`).toBeTruthy()
  return btn!
}

describe('QuizBuild: живое перетаскивание собранных плиток', () => {
  it('плитка следует за пальцем: transform 1:1, подъём с подсветкой', async () => {
    const w = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'Я хочу говорить' },
    })
    await tileBtn(w, 'Yo').trigger('click')
    await tileBtn(w, 'quiero').trigger('click')
    const built = w.find(AREA).findAll('button')
    expect(built.map((b) => b.text())).toEqual(['Yo', 'quiero'])
    built.forEach((b, k) => {
      ;(b.element as HTMLElement).getBoundingClientRect = () => RECT(k)
    })
    await built[0]!.trigger('pointerdown', { clientX: 45, clientY: 20, pointerId: 1 })
    // движение за порогом — плитка «поднялась» и поехала за пальцем
    await built[0]!.trigger('pointermove', { clientX: 100, clientY: 40, pointerId: 1 })
    const style = built[0]!.attributes('style') ?? ''
    expect(style).toContain('translate(55px, 20px)')
    expect(style).toContain('scale 160ms') // масштаб подъёма — плавно
    expect(built[0]!.classes()).toContain('shadow-lg')
    expect(built[0]!.classes()).toContain('z-30')
    // палец в левой половине соседа — позиции ещё не менялись
    expect(w.find(AREA).findAll('button').map((b) => b.text())).toEqual(['Yo', 'quiero'])
    w.unmount()
  })

  it('при перестановке тащимая плитка — ТОТ ЖЕ узел: слово и transform слежения сохраняются', async () => {
    const w = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'Я хочу говорить' },
    })
    // собрали в неверном порядке: hablar Yo quiero
    await tileBtn(w, 'hablar').trigger('click')
    await tileBtn(w, 'Yo').trigger('click')
    await tileBtn(w, 'quiero').trigger('click')
    let built = w.find(AREA).findAll('button')
    expect(built.map((b) => b.text())).toEqual(['hablar', 'Yo', 'quiero'])
    built.forEach((b, k) => {
      ;(b.element as HTMLElement).getBoundingClientRect = () => RECT(k)
    })
    await built[0]!.trigger('pointerdown', { clientX: 45, clientY: 20, pointerId: 1 })
    // тащим «hablar» на правую половину «quiero»: порядок коммитится,
    // соседние слова расступаются, а тащимая плитка едет за пальцем
    // тем же узлом — слово «hablar» и transform слежения не сбросились
    // (ключи инстансные, узел не пересоздался)
    await built[0]!.trigger('pointermove', { clientX: 250, clientY: 20, pointerId: 1 })
    built = w.find(AREA).findAll('button')
    expect(built.map((b) => b.text())).toEqual(['Yo', 'quiero', 'hablar'])
    const dragged = built[2]!
    expect(dragged.text()).toBe('hablar')
    expect(dragged.attributes('style') ?? '').toContain('translate(205px, 0px)')
    w.unmount()
  })

  it('отпускание — плитка доезжает в свой слот (transform → 0, масштаб → 1)', async () => {
    const w = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'Я хочу говорить' },
    })
    await tileBtn(w, 'Yo').trigger('click')
    const built = w.find(AREA).findAll('button')
    built.forEach((b, k) => {
      ;(b.element as HTMLElement).getBoundingClientRect = () => RECT(k)
    })
    await built[0]!.trigger('pointerdown', { clientX: 45, clientY: 20, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 130, clientY: 30, pointerId: 1 })
    await built[0]!.trigger('pointerup', { pointerId: 1 })
    const style = built[0]!.attributes('style') ?? ''
    expect(style).toContain('translate(0px, 0px)')
    expect(style).toContain('scale 180ms') // масштаб опускается плавно
    w.unmount()
  })
})
