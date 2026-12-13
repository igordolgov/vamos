// ============================================================
// test/components/game-card.spec.ts — карточка геймификации
// (дашборд): полоса уровня «{n} XP до уровня {m}», тепловая карта
// 26 недель × 7 дней, легенда интенсивности, приветственный курс
// новичка (endowed progress).
// ============================================================
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import GameCard from '../../app/components/GameCard.vue'
import { emptyProgress } from '../../shared/types'
import { HEATMAP_WEEKS, WELCOME_XP } from '../../shared/gamify'

/** Локальная ISO-дата со сдвигом от сегодняшнего (компонент рендерит
 *  карту от реального «сегодня» — test должен быть date-stable) */
function isoDaysAgo(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() - n)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

describe('GameCard: уровень и тепловая карта', () => {
  it('новичок: полоса уровня на 20%, объяснение приветственного курса', () => {
    const w = mount(GameCard, { props: { progress: emptyProgress() } })
    expect(w.text()).toContain('Уровень 1')
    expect(w.text()).toContain('160 XP до уровня 2')
    expect(w.text()).toContain('Приветственный курс пройден: +40 XP')
    // Полоса заполнена на 20%
    const bar = w.find('[role="progressbar"]')
    expect(bar.attributes('aria-valuenow')).toBe('20')
  })

  it('уровень 3 (600 XP): без приветственной строки, остаток до 4-го', () => {
    const p = emptyProgress()
    p.xp = 600
    p.answers = { correct: 100, wrong: 10 }
    const w = mount(GameCard, { props: { progress: p } })
    expect(w.text()).toContain('Уровень 3')
    expect(w.text()).toContain('600 XP до уровня 4')
    expect(w.text()).not.toContain('Приветственный курс')
    expect(w.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('0')
  })

  it('тепловая карта: 26 колонок × 7 дней = 182 ячейки + легенда из 5', () => {
    const w = mount(GameCard, { props: { progress: emptyProgress() } })
    const cells = w.findAll('span.size-2\\.5')
    expect(cells.length).toBe(HEATMAP_WEEKS * 7)
    // Легенда: 5 квадратов интенсивности (класс size-2 без 2.5)
    const legend = w.findAll('span.size-2')
    expect(legend.length).toBe(5)
  })

  it('занятые дни окрашены: классы интенсивности в разметке', () => {
    const p = emptyProgress()
    p.xp = WELCOME_XP
    p.dayCounts = { [isoDaysAgo(0)]: 20, [isoDaysAgo(1)]: 5 }
    p.streakDates = [isoDaysAgo(3)]
    const w = mount(GameCard, { props: { progress: p } })
    const html = w.html()
    expect(html).toContain('bg-success') // максимальная интенсивность дня
    // Подсказка ячейки с датой и числом ответов (русская локаль)
    expect(w.html()).toContain('ответ')
  })
})
