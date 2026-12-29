<script setup lang="ts">
// ============================================================
// AppPwaNotices.vue — PWA-уведомления (плавающая карточка над
// нижней навигацией на телефоне, над контентом на десктопе):
//
// 1. Обновление: service worker новой версии скачан и ждёт
//    активации ($pwa.needRefresh). «Обновить» применяет новую
//    версию и перезагружает страницу; «Позже» откладывает до
//    следующего запуска приложения.
// 2. Установка: браузер отдал beforeinstallprompt (Chromium —
//    Android и десктоп). «Установить» открывает системный диалог;
//    «Не сейчас» скрывает предложение на 14 дней (useInstall).
// 3. Инструкция для iOS/iPadOS и macOS Safari — системного
//    диалога там не существует, установка вручную через меню.
//
// Приоритет: обновление перекрывает установку — два баннера
// одновременно не показываем. Анимация только transform/opacity.
// Установочные баннеры скрыты во время активной сессии (практика
// с ?mode=…, диалог с ?d=…): карточка баннера перекрывала нижние
// интерактивные зоны (варианты ответа в диалоге, кнопки практики).
// Баннер ОБНОВЛЕНИЯ не скрывается никогда — новая версия важнее,
// а промис установки не теряется: событие уже поймано в useInstall
// ============================================================
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useT } from '~/composables/useI18n'
import {
  useInstall,
  isInstallDeclined,
  markInstallDeclined,
  isInstallHintDeclined,
  markInstallHintDeclined,
} from '~/composables/useInstall'

/** Реактивное состояние модуля @vite-pwa/nuxt ($pwa) */
interface PwaUpdateState {
  needRefresh: { value: boolean }
  updateServiceWorker: (reloadPage?: boolean) => Promise<void>
  cancelPrompt: () => Promise<void>
}

const t = useT()
const { canInstall, isStandalone, isIOS, install } = useInstall()
const route = useRoute()

// Активная сессия: практика (?mode=…) или открытый диалог (?d=…)
const inSession = computed(() => route.query.mode != null || route.query.d != null)

// --- Обновление: состояние из $pwa (плагин модуля параллельный,
//     состояние может появиться на несколько тиков позже — биндим
//     с короткими повторами) ---
const needRefresh = ref(false)
const updating = ref(false)
let updateServiceWorker: (reloadPage?: boolean) => Promise<void> = async () => {}
let cancelPrompt: () => Promise<void> = async () => {}
let retryTimer: ReturnType<typeof setTimeout> | null = null

onMounted(() => {
  let tries = 0
  const bind = (): void => {
    try {
      const app = useNuxtApp() as unknown as { $pwa?: PwaUpdateState }
      const pwa = app.$pwa
      if (pwa) {
        needRefresh.value = pwa.needRefresh.value
        watch(
          () => pwa.needRefresh.value,
          (v) => {
            needRefresh.value = v
          },
        )
        updateServiceWorker = pwa.updateServiceWorker
        cancelPrompt = pwa.cancelPrompt
        return
      }
    } catch {
      // Вне Nuxt (юнит-тесты) — баннер обновления недоступен
    }
    if (tries++ < 20) retryTimer = setTimeout(bind, 100)
  }
  bind()
})

onUnmounted(() => {
  if (retryTimer) {
    clearTimeout(retryTimer)
    retryTimer = null
  }
})

/** Применить новую версию: активировать ожидающий service worker */
async function applyUpdate(): Promise<void> {
  if (updating.value) return
  updating.value = true
  try {
    // reloadPage: true — после активации новая страница загрузится сама
    await updateServiceWorker(true)
    // Страховка: если сообщение о перезагрузке потерялось
    setTimeout(() => window.location.reload(), 1500)
  } catch {
    window.location.reload()
  }
}

/** «Позже»: новая версия останется ждать до следующего запуска */
async function postponeUpdate(): Promise<void> {
  needRefresh.value = false
  await cancelPrompt()
}

// --- Установка (Chromium: телефон и десктоп) ---
const installDeclined = ref(false)
const hintDeclined = ref(false)

onMounted(() => {
  installDeclined.value = isInstallDeclined()
  hintDeclined.value = isInstallHintDeclined()
})

function declineInstall(): void {
  markInstallDeclined()
  installDeclined.value = true
}

async function acceptInstall(): Promise<void> {
  const outcome = await install()
  if (outcome === 'dismissed') declineInstall()
}

// macOS Safari: beforeinstallprompt не существует (десктоп) —
// только инструкция через меню
const isMacSafari = ref(false)
onMounted(() => {
  const ua = window.navigator.userAgent
  isMacSafari.value =
    /Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrom|Firefox|Edg|OPR/.test(ua)
})

function declineHint(): void {
  markInstallHintDeclined()
  hintDeclined.value = true
}

// --- Что показывать: обновление приоритетнее установки ---
const showUpdate = computed(() => needRefresh.value)
const showInstall = computed(
  () =>
    canInstall.value &&
    !isStandalone.value &&
    !needRefresh.value &&
    !installDeclined.value &&
    !inSession.value,
)
const showHint = computed(
  () =>
    !isStandalone.value &&
    !needRefresh.value &&
    !showInstall.value &&
    !installDeclined.value &&
    !hintDeclined.value &&
    !inSession.value &&
    (isIOS.value || isMacSafari.value),
)
</script>

<template lang="pug">
//- Плавающая карточка: на телефоне — над нижней навигацией
//- (4rem + safe-area), на десктопе — над контентом; pointer-events
//- отключены у контейнера, чтобы не перекрывать клики по краям
.fixed.inset-x-0.z-45.px-3.pointer-events-none(
  class="bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:bottom-4"
)
  .max-w-md.mx-auto.pointer-events-auto

    //- 1 — Доступна новая версия приложения
    Transition(name="notice")
      .rounded-xl.border.border-base-300.bg-base-100.shadow-lg.p-3(
        v-if="showUpdate"
        role="alert"
      )
        .flex.items-start.gap-2
          AppIcon(name="rocket" class="w-5 h-5 text-primary shrink-0 mt-0.5")
          .flex-1.min-w-0
            p.text-sm.font-semibold.leading-snug {{ t('pwa.update.title') }}
            p(class="text-xs text-base-content/60 mt-0.5") {{ t('pwa.update.desc') }}
        .flex.gap-2.justify-end.mt-2
          button.btn.btn-ghost(class="btn-sm sm:btn-xs" @click="postponeUpdate" :disabled="updating") {{ t('pwa.update.later') }}
          button.btn.btn-primary(class="btn-sm sm:btn-xs" @click="applyUpdate" :disabled="updating")
            span.loading.loading-xs(v-if="updating")
            | {{ t('pwa.update.apply') }}

    //- 2 — Браузер готов установить приложение (Chromium)
    Transition(name="notice")
      .rounded-xl.border.border-base-300.bg-base-100.shadow-lg.p-3(
        v-if="showInstall"
        role="alert"
      )
        .flex.items-start.gap-2
          AppIcon(name="smartphone" class="w-5 h-5 text-primary shrink-0 mt-0.5")
          .flex-1.min-w-0
            p.text-sm.font-semibold.leading-snug {{ t('pwa.install.title') }}
            p(class="text-xs text-base-content/60 mt-0.5") {{ t('pwa.install.desc') }}
        .flex.gap-2.justify-end.mt-2
          button.btn.btn-ghost(class="btn-sm sm:btn-xs" @click="declineInstall") {{ t('pwa.install.later') }}
          button.btn.btn-primary(class="btn-sm sm:btn-xs" @click="acceptInstall") {{ t('pwa.install.accept') }}

    //- 3 — Ручная установка (iOS/iPadOS и macOS Safari)
    Transition(name="notice")
      .rounded-xl.border.border-base-300.bg-base-100.shadow-lg.p-3(
        v-if="showHint"
        role="alert"
      )
        .flex.items-start.gap-2
          AppIcon(name="smartphone" class="w-5 h-5 text-primary shrink-0 mt-0.5")
          p.flex-1.min-w-0.text-sm.leading-snug
            template(v-if="isIOS") {{ t('pwa.install.ios') }}
            template(v-else) {{ t('pwa.install.macos') }}
          button.btn.btn-ghost.btn-sm.btn-circle(
            @click="declineHint"
            :aria-label="t('pwa.close')"
          )
            AppIcon(name="x" class="w-4 h-4")
</template>
