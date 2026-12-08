// ============================================================
// app/composables/useInstall.ts — установка приложения (PWA).
//
// Надёжный путь: модуль @vite-pwa/nuxt ловит beforeinstallprompt
// своим плагином ещё ДО монтирования приложения и держит готовое
// состояние в $pwaInstallPrompt. Раньше слушатель вешался в
// onMounted макета — браузер мог отдать событие раньше слушателя
// (гонка), и предложение установки никогда не показывалось.
//
// Два пути установки:
// 1. Chromium (Android + десктоп): системный диалог по нашей кнопке;
// 2. iOS/iPadOS и macOS Safari: системного диалога нет — инструкция
//    «Поделиться» → «На экран “Домой”» / «Файл» → «Добавить в Dock».
// ============================================================

import { ref, watch } from 'vue'

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/** Реактивное состояние модуля @vite-pwa/nuxt. Типы модуля не
 *  расширяют интерфейс NuxtApp — повторяем форму локально */
interface PwaInstallModuleState {
  isPWAInstalled: { value: boolean }
  showInstallPrompt: { value: boolean }
  cancelInstall: () => void
  install: () => Promise<{ outcome: 'accepted' | 'dismissed' } | undefined>
}

const canInstall = ref(false)
/** Приложение уже открыто как установленное (standalone) */
const isStandalone = ref(false)
/** iOS/iPadOS: системного диалога установки не существует */
const isIOS = ref(false)
let deferredPrompt: BeforeInstallPromptEvent | null = null
let inited = false

// Отказ «Не сейчас» скрывает предложение на 14 дней — не донимаем,
// но через две недели возвращаемся (браузер к тому времени сам
// выдаёт beforeinstallprompt снова)
const DECLINE_DAYS = 14
const DECLINE_MS = DECLINE_DAYS * 24 * 60 * 60 * 1000
const DECLINE_KEY = 'vamos.install.declinedAt'
const HINT_KEY = 'vamos.install.hintDeclinedAt'

function isDeclined(key: string): boolean {
  try {
    const at = Number(localStorage.getItem(key))
    return Number.isFinite(at) && at > 0 && Date.now() - at < DECLINE_MS
  } catch {
    return false
  }
}

function markDeclined(key: string): void {
  try {
    localStorage.setItem(key, String(Date.now()))
  } catch {
    // Приватный режим — просто не запоминаем отказ
  }
}

/** Предложение установки скрыто недавним отказом? (для баннера) */
export function isInstallDeclined(): boolean {
  return isDeclined(DECLINE_KEY)
}

/** Пользователь отказался от предложения установки («Не сейчас») */
export function markInstallDeclined(): void {
  markDeclined(DECLINE_KEY)
  canInstall.value = false
}

/** Подсказка по ручной установке скрыта недавним закрытием? */
export function isInstallHintDeclined(): boolean {
  return isDeclined(HINT_KEY)
}

/** Пользователь закрыл подсказку по ручной установке */
export function markInstallHintDeclined(): void {
  markDeclined(HINT_KEY)
}

/** Состояние модуля PWA (undefined вне Nuxt — SSR, юнит-тесты) */
function pwaModuleState(): PwaInstallModuleState | undefined {
  try {
    const app = useNuxtApp() as unknown as {
      $pwaInstallPrompt?: PwaInstallModuleState
    }
    return app.$pwaInstallPrompt
  } catch {
    return undefined
  }
}

/** Инициализировать установку PWA (вызывается один раз в layout) */
export function initInstallPrompt(): void {
  if (typeof window === 'undefined' || inited) return
  inited = true
  // Уже установлено (standalone) — кнопки и инструкции не нужны
  const nav = window.navigator as Navigator & { standalone?: boolean }
  isStandalone.value =
    window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
  // iOS: beforeinstallprompt не поддерживается никогда — вместо кнопки
  // показываем инструкцию «Поделиться» → «На экран “Домой”».
  // iPadOS 13+ маскируется под Mac (сенсорный «Mac» — это iPad)
  isIOS.value =
    /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  // Установка завершилась (в т. ч. через наш диалог) — прячем всё
  window.addEventListener('appinstalled', () => {
    canInstall.value = false
    deferredPrompt = null
    isStandalone.value = true
  })
  if (isStandalone.value) return

  // Основной путь: реактивное состояние модуля @vite-pwa/nuxt.
  // Его клиентский плагин (enforce: pre) захватывает
  // beforeinstallprompt до монтирования приложения — событие
  // больше не может «прийти раньше слушателя»
  const mod = pwaModuleState()
  if (mod) {
    if (mod.isPWAInstalled.value) isStandalone.value = true
    watch(mod.isPWAInstalled, (installed) => {
      if (installed) isStandalone.value = true
    })
    canInstall.value = mod.showInstallPrompt.value && !isStandalone.value
    watch(mod.showInstallPrompt, (shown) => {
      canInstall.value = shown && !isStandalone.value
    })
    return
  }

  // Страховка для окружений без модуля (юнит-тесты): классический
  // слушатель. В браузере модуль есть всегда, ветка не выполняется
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault()
    deferredPrompt = e as BeforeInstallPromptEvent
    canInstall.value = true
  })
}

/** Доступна ли установка */
export function useInstall() {
  return {
    canInstall,
    isStandalone,
    isIOS,
    /** Показать системный диалог установки (Chromium/Android) */
    install: async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
      // Основной путь — системный промпт через модуль @vite-pwa/nuxt
      const mod = pwaModuleState()
      if (mod) {
        const choice = await mod.install()
        if (!choice) return 'unavailable'
        if (choice.outcome === 'accepted') {
          canInstall.value = false
          isStandalone.value = true
        } else {
          // Отказ в системном диалоге — не донимаем 14 дней
          markInstallDeclined()
        }
        return choice.outcome
      }
      // Страховка (окружения без модуля)
      if (!deferredPrompt) return 'unavailable'
      await deferredPrompt.prompt()
      const choice = await deferredPrompt.userChoice
      deferredPrompt = null
      if (choice.outcome === 'accepted') {
        canInstall.value = false
        isStandalone.value = true
      } else {
        markInstallDeclined()
      }
      return choice.outcome
    },
  }
}
