// ============================================================
// test/unit/swipe.spec.ts — композабл свайп-жеста
// (app/composables/useSwipe.ts): пороги, направления, guard,
// игнор drag'а из полей ввода, сброс по pointercancel.
// ============================================================

import { describe, it, expect } from 'vitest'
import { useSwipeActions } from '../../app/composables/useSwipe'

/** Фейковое pointer-событие: только координаты и target */
function pt(x: number, y: number, target?: unknown): PointerEvent {
  return { clientX: x, clientY: y, target: target ?? { closest: () => null } } as unknown as PointerEvent
}

describe('useSwipeActions', () => {
  it('справа налево ≥ 60px — основной жест (onLeft)', () => {
    let hits = 0
    const s = useSwipeActions({ onLeft: () => hits++ })
    s.onSwipeStart(pt(200, 100))
    s.onSwipeEnd(pt(130, 104))
    expect(hits).toBe(1)
  })

  it('слева направо — необязательный дубль onRight', () => {
    let left = 0
    let right = 0
    const s = useSwipeActions({ onLeft: () => left++, onRight: () => right++ })
    s.onSwipeStart(pt(100, 50))
    s.onSwipeEnd(pt(180, 52))
    expect(left).toBe(0)
    expect(right).toBe(1)
  })

  it('слева направо без onRight — ничего не происходит', () => {
    let left = 0
    const s = useSwipeActions({ onLeft: () => left++ })
    s.onSwipeStart(pt(100, 50))
    s.onSwipeEnd(pt(180, 52))
    expect(left).toBe(0)
  })

  it('короткий путь и вертикальный жест — это прокрутка, не свайп', () => {
    let hits = 0
    const s = useSwipeActions({ onLeft: () => hits++ })
    s.onSwipeStart(pt(200, 100))
    s.onSwipeEnd(pt(170, 102)) // 30px — меньше порога
    s.onSwipeStart(pt(200, 100))
    s.onSwipeEnd(pt(200, 200)) // чистая вертикаль
    s.onSwipeStart(pt(200, 100))
    s.onSwipeEnd(pt(120, 160)) // 80px по X, но 60 по Y — вертикаль не преодолена
    expect(hits).toBe(0)
  })

  it('guard=false: жест игнорируется, «висящего» старта нет', () => {
    let hits = 0
    let open = false
    const s = useSwipeActions({ onLeft: () => hits++, guard: () => open })
    s.onSwipeStart(pt(200, 100))
    s.onSwipeEnd(pt(120, 100))
    expect(hits).toBe(0)
    // guard открылся ПОСЛЕ начала жеста — старта нет, конец не срабатывает
    open = true
    s.onSwipeEnd(pt(120, 100))
    expect(hits).toBe(0)
  })

  it('drag, начавшийся в поле ввода, — не свайп (выделение текста)', () => {
    let hits = 0
    const s = useSwipeActions({ onLeft: () => hits++ })
    const input = { closest: (sel: string) => (sel.includes('input') ? {} : null) }
    s.onSwipeStart(pt(200, 100, input))
    s.onSwipeEnd(pt(120, 100))
    expect(hits).toBe(0)
  })

  it('drag, начавшийся в зоне [data-swipe-ignore], — не свайп (плитки Сборки)', () => {
    // Жалоба пользователя: переставлял слова в правильном порядке —
    // происходил мгновенный переход к следующей фразе. Горизонтальный
    // drag плитки (≥ 60px — легко при перестановке) не должен листать
    let hits = 0
    const s = useSwipeActions({ onLeft: () => hits++ })
    const tile = { closest: (sel: string) => (sel.includes('data-swipe-ignore') ? {} : null) }
    s.onSwipeStart(pt(200, 100, tile))
    s.onSwipeEnd(pt(120, 100))
    expect(hits).toBe(0)
    // Жест с обычной зоны работает как раньше
    s.onSwipeStart(pt(200, 100))
    s.onSwipeEnd(pt(120, 100))
    expect(hits).toBe(1)
  })

  it('pointercancel сбрасывает незавершённый жест', () => {
    let hits = 0
    const s = useSwipeActions({ onLeft: () => hits++ })
    s.onSwipeStart(pt(200, 100))
    s.onSwipeCancel()
    s.onSwipeEnd(pt(120, 100))
    expect(hits).toBe(0)
  })

  it('порог настраивается', () => {
    let hits = 0
    const s = useSwipeActions({ onLeft: () => hits++, threshold: 40 })
    s.onSwipeStart(pt(200, 100))
    s.onSwipeEnd(pt(150, 100)) // dx = -50: меньше 60, но ≥ своего порога 40
    expect(hits).toBe(1)
  })
})
