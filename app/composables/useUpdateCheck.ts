// ============================================================
// app/composables/useUpdateCheck.ts — гарантированная проверка
// обновлений раз в сутки.
//
// Зачем: баннер «Доступна новая версия» появляется, когда браузер
// узнаёт о новом service worker. Сейчас это происходит:
// — ежечасно в открытой вкладке (periodicSyncForUpdates в nuxt.config),
// — при навигациях — браузер сам сравнивает sw.js (у iOS Safari это
//   в основном происходит при запуске приложения).
// Этого в целом достаточно, но явная проверка «раз в сутки при
// открытии» делает обещание «предложить обновиться раз в день»
// детерминированным: приложение само спрашивает сервер о новой
// версии хотя бы раз в день — независимо от браузера и платформы.
//
// Как: timestamp последней проверки в localStorage; при открытии
// приложения, если с прошлой проверки прошло ≥ 24 ч, вызываем
// registration.update() — браузер сравнивает sw.js и при новой
// версии ставит worker в waiting, модуль @vite-pwa/nuxt поднимает
// $pwa.needRefresh, баннер в AppPwaNotices появляется сам.
// ============================================================

/** Ключ timestamp последней проверки (префикс — по приложению) */
const CHECKED_KEY = 'vamos.update.checkedAt'

/** Интервал проверки — раз в сутки (мс) */
export const UPDATE_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000

/**
 * Пора ли проверять обновления? Чистая функция — покрыта юнит-тестом.
 * @param now      текущее время (мс)
 * @param last     время последней проверки (мс); 0/мусор — никогда не проверяли
 * @param interval интервал между проверками (мс) — для тестов можно меньше суток
 */
export function shouldCheckUpdate(
  now: number,
  last: number,
  interval: number = UPDATE_CHECK_INTERVAL_MS,
): boolean {
  if (!Number.isFinite(last) || last <= 0) return true
  if (!Number.isFinite(interval) || interval <= 0) return true
  return now - last >= interval
}

/** Прочитать timestamp последней проверки (0 — нет валидного значения) */
function lastCheckAt(): number {
  try {
    const raw = localStorage.getItem(CHECKED_KEY)
    const n = raw === null ? 0 : Number(raw)
    return Number.isFinite(n) && n > 0 ? n : 0
  } catch {
    // Приватный режим — считаем, что не проверяли (проверим сейчас)
    return 0
  }
}

/** Запомнить, что проверка прошла */
function markChecked(now: number): void {
  try {
    localStorage.setItem(CHECKED_KEY, String(now))
  } catch {
    // Приватный режим — просто не запоминаем (проверка будет чаще, это безвредно)
  }
}

/**
 * Ежедневная проверка обновления service worker (клиент-only).
 * Вызывается один раз при монтировании макета. Молчалива: любые
 * ошибки (нет сети, нет service worker) — повод просто подождать
 * следующей проверки, ничего не ломаем.
 */
export function checkForUpdateOnceADay(): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return
  if (!('serviceWorker' in navigator)) return
  const now = Date.now()
  if (!shouldCheckUpdate(now, lastCheckAt())) return
  markChecked(now)
  // navigator.serviceWorker.ready резолвится, как только SW зарегистрирован
  // и управляет страницей (модуль PWA регистрирует его при старте).
  // update() сравнивает sw.js с установленной версией; при новой —
  // worker ставится в очередь, $pwa.needRefresh поднимается сам.
  navigator.serviceWorker.ready
    .then((reg) => reg.update())
    .catch(() => {
      // Нет сети / сервер недоступен — не страшно: браузер проверит
      // сам при следующей навигации, мы — завтра при открытии
    })
}
