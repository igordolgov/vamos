// ============================================================
// test/components/time-line.spec.ts — компонент цветовой линии
// времени: пять точек всегда, подсветка (highlight) выделяет
// нужные времена, без подсветки — вся шкала цветная.
// ============================================================
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TimeLine from '../../app/components/TimeLine.vue'
import { TENSE_ORDER } from '../../shared/phrases/schema'
import { RU } from '../../shared/i18n/ru'

describe('TimeLine: цветовая линия времени', () => {
  it('без подсветки: все пять точек крупные и подписаны', () => {
    const w = mount(TimeLine)
    // круги основной шкалы (AppIcon-clock тоже рисует circle — ищем в svg[role=img])
    const svg = w.find('svg[role="img"]')
    const circles = svg.findAll('circle')
    expect(circles.length).toBe(TENSE_ORDER.length)
    // крупные точки (r=10) — все подсвечены
    expect(circles.filter((c) => c.attributes('r') === '10').length).toBe(5)
    for (const tense of TENSE_ORDER) {
      expect(w.text()).toContain(tense)
    }
    expect(w.text()).toContain(RU['timeline.title'])
    expect(w.text()).toContain(RU['timeline.note'])
    w.unmount()
  })

  it('подсветка: точки вне highlight уменьшены, метки значений — только у подсвеченных', () => {
    const w = mount(TimeLine, { props: { highlight: ['indefinido'] } })
    const big = w.find('svg[role="img"]').findAll('circle').filter((c) => c.attributes('r') === '10')
    expect(big.length).toBe(1)
    expect(w.text()).toContain(RU['timeline.t.indefinido'])
    // метки неподсвеченных значений не показываются
    expect(w.text()).not.toContain(RU['timeline.t.futuro'])
    w.unmount()
  })

  it('контрастная пара: подсвечены оба времени (imperfecto + indefinido)', () => {
    const w = mount(TimeLine, { props: { highlight: ['imperfecto', 'indefinido'] } })
    const big = w.find('svg[role="img"]').findAll('circle').filter((c) => c.attributes('r') === '10')
    expect(big.length).toBe(2)
    expect(w.text()).toContain(RU['timeline.t.imperfecto'])
    expect(w.text()).toContain(RU['timeline.t.indefinido'])
    w.unmount()
  })
})
