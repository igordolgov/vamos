// ============================================================
// app/composables/useReminder.ts — напоминание о занятии
// (запрос пользователя: «нужно добавить напоминалку
// (уведомления), если пользователь не проходит сегодня занятия,
// настраивается в Настройках»).
//
// КАК РАБОТАЕТ:
// — настройка: settings.reminderOn (вкл/выкл) + settings.reminderTime
//   («HH:MM», по умолчанию 20:00) — Настройки → «Recordatorio»;
// — пока приложение открыто (любая страница, таймер раз в 30 с):
//   наступило время напоминания, сегодня ещё НЕТ ответов и
//   напоминание сегодня не показывалось — показываем:
//   а) системное уведомление (Notification API, если разрешено —
//      клик открывает приложение на «Práctica»);
//   б) тост в приложении (виден всегда — и без разрешения на
//      уведомления, и внутри установленного PWA на iOS, где
//      веб-уведомления недоступны).
// Разрешение на уведомления запрашивается ТОЛЬКО по включению
// тумблера в Настройках (жест пользователя — требование браузеров).
// Флаг «показано сегодня» — localStorage по ключу приложения.
//
// SSR: setInterval запускается только в браузере (в onMounted),
// поэтому на сервере таймер не создаётся (иначе Nuxt ругается
// «setInterval should not be used on the server»).
// ============================================================
import { onMounted, onUnmounted } from 'vue'
import { todayIso } from '#shared/streak'
import { dailyAnswers } from '#shared/daily'
import type { Progress } from '#shared/types'
import { useProgress } from './useProgress'

/** Тексты уведомления/тоста — заполняются setupReminder (i18n) */
let notifyTitle = ''
let notifyBody = ''
let toastText = ''

let timer: ReturnType<typeof setInterval> | null = null
let getTexts: (() => { title: string; body: string; toast: string }) | null = null

/** Параметры окружения: тост приложения, переход к практике, ключ LS */
let toastFn: ((text: string, icon?: string) => void) | null = null
let openPractice: (() => void) | null = null
let lsKey = ''

/** Часы:минуты настройки («20:00») → минуты от полуночи; NaN → 20:00 */
function parseTime(hhmm: string | undefined): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm ?? '')
  if (!m) return 20 * 60
  const h = Math.min(23, Math.max(0, Number(m[1])))
  const mm = Math.min(59, Math.max(0, Number(m[2])))
  return h * 60 + mm
}

function nowMinutes(): number {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}

/** Показать напоминание: системное уведомление + тост. Один раз в день */
function fire(): void {
  const texts = getTexts?.() ?? { title: notifyTitle, body: notifyBody, toast: toastText }
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      const n = new Notification(texts.title, {
        body: texts.body,
        tag: `${lsKey}-reminder`,
        icon: '/pwa-192.png',
      })
      n.onclick = () => {
        window.focus()
        openPractice?.()
        n.close()
      }
    }
  } catch {
    // уведомления недоступны (iOS PWA и т.п.) — тост останется
  }
  toastFn?.(texts.toast, 'bell')
  try {
    window.localStorage.setItem(lsKey, todayIso())
  } catch {
    // приватный режим — напомним при следующем запуске
  }
}

/** Проверка условий напоминания (экспортируется для тестов) */
export function checkReminderNow(p: {
  settings: Progress['settings']
  daily?: Progress['daily']
}, now: Date = new Date()): boolean {
  const s = p.settings
  if (s.reminderOn !== true) return false
  try {
    if (window.localStorage.getItem(lsKey) === todayIso(now)) return false
  } catch {
    // без localStorage показываем (приватный режим)
  }
  if (dailyAnswers(p.daily, now) > 0) return false
  const d = new Date(now)
  return d.getHours() * 60 + d.getMinutes() >= parseTime(s.reminderTime)
}

function tick(): void {
  if (!toastFn) return
  const { progress } = useProgress()
  if (checkReminderNow(progress.value)) fire()
}

/**
 * Настроить напоминание на время жизни приложения. Вызывается один раз
 * из layout: таймер ставится на все страницы, тексты i18n читаются
 * лениво (смена языка интерфейса подхватывается без перенастройки).
 */
export function setupReminder(opts: {
  texts: () => { title: string; body: string; toast: string }
  toast: (text: string, icon?: string) => void
  onOpenPractice: () => void
  lsKey: string
}): void {
  getTexts = opts.texts
  toastFn = opts.toast
  openPractice = opts.onOpenPractice
  lsKey = opts.lsKey

  // SSR: только в браузере. На сервере onMounted не вызывается —
  // setInterval не создаётся, ошибка Nuxt не возникает.
  onMounted(() => {
    if (timer) return
    timer = setInterval(tick, 30_000)
  })

  // Защита от утечки памяти при размонтировании layout-а.
  onUnmounted(() => {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  })
}