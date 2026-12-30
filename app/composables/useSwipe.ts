// ============================================================
// useSwipeActions — горизонтальный свайп-жест, дублирующий
// главное действие экрана («Дальше», «Ещё раз», «Повторить»).
//
// Pointer Events: работает и пальцем, и мышью (тач-события
// не приходят на десктопе — там жест «не работал» вовсе).
// Основное направление — СПРАВА НАЛЕВО (перелистывание вперёд,
// не конфликтует с системным «назад» на iOS-крае); слева
// направо — необязательный дубль.
//
// Порог 60px, горизонталь обязана доминировать над вертикалью
// (иначе это прокрутка страницы); drag, начавшийся в поле
// ввода, игнорируется — это выделение текста, не жест.
// Зоне свайпа в шаблоне: классы touch-pan-y (вертикальную
// прокрутку отдаём браузеру) и select-none (drag мышью по
// тексту не выделяет его и не превращается в случайный жест).
// ============================================================

export interface SwipeActions {
  /** Начало жеста — @pointerdown.passive на зоне свайпа */
  onSwipeStart: (e: PointerEvent) => void
  /** Конец жеста — @pointerup.passive на зоне свайпа */
  onSwipeEnd: (e: PointerEvent) => void
  /** Жест перехватила прокрутка страницы — @pointercancel.passive */
  onSwipeCancel: () => void
}

export function useSwipeActions(opts: {
  /** Справа налево — основное действие */
  onLeft: () => void
  /** Слева направо — необязательный дубль */
  onRight?: () => void
  /** false — жест игнорируется (до ответа, посреди диалога…) */
  guard?: () => boolean
  /** Порог срабатывания, px (по умолчанию 60) */
  threshold?: number
}): SwipeActions {
  const TH = opts.threshold ?? 60
  let start: { x: number; y: number } | null = null

  function onSwipeStart(e: PointerEvent) {
    if (opts.guard && !opts.guard()) return
    // Drag в поле ввода — выделение/правка текста, не свайп
    const el = e.target as HTMLElement | null
    if (el && typeof el.closest === 'function' && el.closest('input, textarea, [contenteditable]')) return
    // Зоны с data-swipe-ignore — интерактивный drag самого приложения
    // (плитки «Сборки фразы»: перестановка слов по горизонтали легко
    // набирает порог жеста). Жест начался на плитке — это сборка,
    // не листание (жалоба: переставлял слова в правильном порядке —
    // происходил мгновенный переход к следующей фразе)
    if (el && typeof el.closest === 'function' && el.closest('[data-swipe-ignore]')) return
    start = { x: e.clientX, y: e.clientY }
  }

  function onSwipeEnd(e: PointerEvent) {
    if (!start) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    start = null
    // Явно горизонтальный жест ≥ порога — не путаем с прокруткой
    if (Math.abs(dx) < TH || Math.abs(dx) <= Math.abs(dy) * 1.5) return
    // Лёгкая отдача (виброотклик): Android/Chrome — короткая вибрация,
    // iOS Safari не поддерживает Vibration API и молча игнорирует вызов
    try {
      navigator.vibrate?.(10)
    } catch {
      /* нет поддержки — без отдачи */
    }
    if (dx < 0) opts.onLeft()
    else opts.onRight?.()
  }

  function onSwipeCancel() {
    start = null
  }

  return { onSwipeStart, onSwipeEnd, onSwipeCancel }
}
