// ============================================================
// app/composables/useTheme.ts — тема оформления (DaisyUI).
// Значение ставится инлайн-скриптом до гидратации; здесь —
// переключение и чтение текущей темы.
// По умолчанию всегда светлая: тёмная включается только
// вручную и сохраняется в localStorage + синхронизируется
// между устройствами через настройки профиля.
// ============================================================

import { ref } from 'vue'

export type Theme = 'light' | 'dark'

const current = ref<Theme>('light')

/** Цвет интерфейса браузера (meta theme-color) под активную тему:
 *  терракота бренда в светлой, графит фона в тёмной. Chrome на Android
 *  красит этим цветом зону за клавиатурой и панели устройства, Safari
 *  — тулбар: со статичной светлой терракотой в тёмной теме при вводе
 *  слова мелькала светлая полоса у открывающейся клавиатуры.
 *  Тёмное значение — цвет base-200 тёмной темы (main.css,
 *  oklch(19% 0.012 255) ≈ #101419): вспышки контрастных полос нет */
const THEME_COLORS: Record<Theme, string> = {
  light: '#c25a3a',
  dark: '#101419',
}

/** Обновить meta theme-color под тему (вызывается при чтении/смене) */
export function applyThemeColor(theme: Theme): void {
  if (typeof document === 'undefined') return
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', THEME_COLORS[theme])
}

/** Нормализуем имя темы DaisyUI */
function normalize(t: string | null | undefined): Theme {
  return t === 'vamos-dark' || t === 'dark' ? 'dark' : 'light'
}

/** Реактивная текущая тема */
export function useTheme() {
  return current
}

/** Синхронизировать текущую тему с DOM (вызвать при монтировании) */
export function readTheme(): Theme {
  if (typeof document !== 'undefined') {
    current.value = normalize(document.documentElement.dataset.theme)
    // meta theme-color — под активную тему (зона за клавиатурой в Chrome)
    applyThemeColor(current.value)
  }
  return current.value
}

/** Установить тему: data-theme + localStorage */
export function setTheme(theme: Theme): void {
  current.value = theme
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme === 'dark' ? 'vamos-dark' : 'vamos-light'
    // meta theme-color — сразу за сменой темы
    applyThemeColor(theme)
  }
  try {
    // Канонические имена тем DaisyUI — их читает инлайн-скрипт до гидратации
    window.localStorage.setItem('vamos.theme', theme === 'dark' ? 'vamos-dark' : 'vamos-light')
  } catch {
    // игнорируем
  }
}
