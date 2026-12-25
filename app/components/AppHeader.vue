<script setup lang="ts">
// ============================================================
// AppHeader.vue — компактная шапка: логотип, XP, навигация, тема.
//
// XP В ШАПКЕ (запрос пользователя: «XP должны отображаться в
// хедере. И при увеличении опыта число красиво анимируется со
// звуком, так чтобы пользователю хотелось заработать больше»):
// чип «⚡ N XP» виден на всех экранах (на мобильном шапка —
// единственное место, где счёт всегда перед глазами; на десктопе
// дублирует GameCard). При росте XP:
// — число ДОЕЗЖАЕТ от старого к новому (rAF, 700 мс, ease-out —
//   tabular-nums и reserved min-width не дают чипу прыгать);
// — чип подпрыгивает (scale-пульс, transform-only);
// — «+N» ЗАРОЖДАЕТСЯ под шапкой (за её нижним краем) и подлетает
//   ВВЕРХ к счёту, растворяясь В НЁМ — очки «прилетают в хедер
//   снизу» и впитываются в копилку, а не вылетают из неё вверх
//   (запрос пользователя, дважды: «нужно чтобы новые очки опыта
//   прилетали в хедер снизу»);
// — играет короткий «блеск» (useSound.playXp; Настройки →
//   «Звуки ответов» выключает).
// Ретро-миграция (ensureGamify задним числом) и приход XP с синком —
// БОЛЬШИЕ скачки (≥ 50): без анимации, чтобы страница при загрузке
// не «считала» сотни.
// ============================================================
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useT } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { useSound } from '~/composables/useSound'
import ThemeSwitch from './ThemeSwitch.vue'

const t = useT()
const { progress, progressReady } = useProgress()
const { playXp } = useSound()

const xp = computed(() => progress.value.xp ?? 0)

/** Число, которое показывается сейчас (доезжает при росте) */
const shownXp = ref(0)
/** Чип подпрыгивает при каждом росте */
const pulsing = ref(false)
/** Всплывающий «+N»: прилетает снизу и растворяется в счёте */
const floatDelta = ref<number | null>(null)
/** Порядковый номер всплывающего — :key перемонтирует span,
 *  поэтому одинаковые дельты подряд (+1, +1) перезапускают анимацию */
const floatSeq = ref(0)

let raf = 0
let floatTimer: ReturnType<typeof setTimeout> | null = null
let pulseTimer: ReturnType<typeof setTimeout> | null = null
let initialized = false

const XP_ANIM_MS = 700
/** Скачки больше этого порога (ретро-миграция, синк) — без анимации */
const XP_JUMP_MAX = 50

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3)

function stopAnim(): void {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  if (floatTimer) clearTimeout(floatTimer)
  if (pulseTimer) clearTimeout(pulseTimer)
  floatTimer = pulseTimer = null
}

watch(
  xp,
  (now, prev) => {
    // Первое чтение (загрузка страницы) — просто показать число
    if (!initialized) {
      initialized = true
      shownXp.value = now
      return
    }
    if (progressReady.value === false) return
    const delta = now - (prev ?? 0)
    if (delta <= 0 || delta > XP_JUMP_MAX) {
      stopAnim()
      shownXp.value = now
      return
    }
    // Анимация: число доезжает, чип пульсирует, «+N» всплывает, блеск
    stopAnim()
    const from = shownXp.value
    const start = performance.now()
    const tick = (ts: number): void => {
      const k = Math.min(1, (ts - start) / XP_ANIM_MS)
      shownXp.value = Math.round(from + (now - from) * easeOutCubic(k))
      if (k < 1) raf = requestAnimationFrame(tick)
      else raf = 0
    }
    raf = requestAnimationFrame(tick)
    pulsing.value = false
    // перезапуск пульса: снятие класса в следующем кадре перезапускает keyframe
    requestAnimationFrame(() => {
      pulsing.value = true
    })
    pulseTimer = setTimeout(() => {
      pulsing.value = false
      pulseTimer = null
    }, 600)
    floatDelta.value = delta
    floatSeq.value += 1
    floatTimer = setTimeout(() => {
      floatDelta.value = null
      floatTimer = null
    }, 1000)
    playXp()
  },
)

onBeforeUnmount(stopAnim)
</script>

<template lang="pug">
// Компактная шапка: переопределяем высоту .navbar (по умолчанию 4rem);
// полупрозрачный фон + блюр при прокрутке. Высота 44px на телефоне
// (минимальный тап-таргет; было 24px — слишком тесно) + safe-area
// сверху — в установленном PWA на iPhone контент заходит под «уши»
// (viewport-fit=cover)
header.navbar.shadow-sm.sticky.top-0.z-40(class="bg-base-200/90 backdrop-blur-md px-2 sm:px-4 min-h-11! sm:min-h-12! pt-[env(safe-area-inset-top)]")
  // Логотип
  .navbar-start
    NuxtLink.btn.btn-ghost.btn-sm.px-2.text-base.font-bold.text-primary(class="sm:px-3 sm:text-lg" to="/")
      | {{ t('app.name') }}
    span.hidden(class="xl:inline ml-1 text-xs sm:text-sm text-base-content/60")
      | {{ t('app.tagline') }}

  // XP: очки опыта — всегда перед глазами (запрос пользователя).
  // Кликом — на дашборд (уровень и тепловая карта там). Число
  // tabular-nums с резервом ширины — чип не прыгает при росте
  NuxtLink.xp-chip(to="/" aria-label="XP" :class="{ 'xp-pulse': pulsing }")
    AppIcon(name="zap" class="text-sm")
    span.xp-num {{ shownXp }}
    span.xp-unit XP
    // Всплывающий «+N»: ЗАРОЖДАЕТСЯ под нижним краем шапки и подлетает
    // ВВЕРХ к счёту, растворяясь в нём (запрос пользователя: «нужно
    // чтобы новые очки опыта прилетали в хедер снизу»). Только
    // transform/opacity — раскладку не двигает; :key по номеру
    // перезапускает анимацию при равных дельтах
    span.xp-float(v-if="floatDelta !== null" :key="floatSeq") +{{ floatDelta }}

  // Навигация (десктоп). «Уроки» заменены на «Фразы» (запрос
  // пользователя): уроки открываются кнопкой на первой странице
  // («Выбрать урок» / дорожная карта) и ссылками из Практики,
  // Прогресса и Экзамена; список уроков — /lessons.
  // «Прогресс» — подробная статистика отдельным экраном (аудит UI/UX:
  // «статистика — отдельно и по запросу»; со спокойного дашборда
  // кольца, тепловая карта и бейджи переехали туда).
  // «Возможности» и «Достижения» на lg прячем: с девятым пунктом меню
  // не влезало в 1024px — горизонтальный overflow шапки; обе страницы
  // остаются на виду — ссылки «Все возможности →» и «Все достижения →»
  // живут на /progress, на xl+ пункты возвращаются в меню
  .navbar-center.hidden(class="lg:flex")
    ul.menu.menu-horizontal.gap-1.text-sm
      li
        NuxtLink(to="/") {{ t('nav.dashboard') }}
      li
        NuxtLink(to="/progress") {{ t('nav.progress') }}
      li
        NuxtLink(to="/phrases") {{ t('nav.phrases') }}
      li
        NuxtLink(to="/words") {{ t('nav.words') }}
      li
        NuxtLink(to="/practice") {{ t('nav.practice') }}
      li
        NuxtLink(to="/review") {{ t('nav.review') }}
      li
        NuxtLink(to="/reference") {{ t('nav.reference') }}
      li(class="hidden xl:block")
        NuxtLink(to="/opportunities") {{ t('nav.opportunities') }}
      li(class="hidden xl:block")
        NuxtLink(to="/achievements") {{ t('nav.achievements') }}

  // Переключатели (правая часть). Настройки — иконка в правом углу:
  // видна и на мобильном, и на десктопе (раньше были только в нижней
  // навигации, которая на десктопе скрыта, — на ПК их не было достать).
  // Тап-таргет иконок 36px: btn-sm даёт 32px — маловато для пальца
  .navbar-end(class="gap-0.5")
    NuxtLink.btn.btn-ghost.btn-circle.btn-sm.h-9.w-9(
      to="/settings"
      :aria-label="t('nav.settings')"
      :title="t('nav.settings')"
    )
      AppIcon(name="settings" class="text-base")
    ThemeSwitch

  // Нижняя навигация (мобильная) — рисуется отдельно в layout
</template>

<style scoped>
/* Чип XP: пилюля в тон warning (цвет очков в сессии), min-width
   резервирует место под 5-значный счёт — соседние элементы не
   сдвигаются при росте числа */
.xp-chip {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  min-width: 5.5rem;
  justify-content: center;
  padding: 0.25rem 0.6rem;
  border-radius: 9999px;
  background: rgba(217, 119, 6, 0.14);
  color: #b45309;
  font-weight: 700;
  font-size: 0.8125rem;
  line-height: 1;
  transition: transform 0.15s ease;
}

.xp-num {
  font-variant-numeric: tabular-nums;
  min-width: 1.6rem;
  text-align: right;
}

.xp-unit {
  font-size: 0.6875rem;
  font-weight: 600;
  opacity: 0.75;
}

/* Подпрыгивание при росте: transform-only (композитинг, раскладка
   не пересчитывается); prefers-reduced-motion — без движения */
.xp-chip.xp-pulse {
  animation: xp-pulse 0.55s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes xp-pulse {
  0% {
    transform: scale(1);
  }
  35% {
    transform: scale(1.14);
  }
  100% {
    transform: scale(1);
  }
}

/* Всплывающий «+N»: РОЖДАЕТСЯ ПОД ШАПОЙ (точка старта — 38px ниже
   верха чипа: чип высотой ~24px висит по центру 44px-шапки, значит
   38px — за её нижним краем, на фоне страницы) и летит ВВЕРХ к
   числу; в конце прилипает К САМОМУ ЧИСЛУ и растворяется в нём —
   очко «впитывается» в копилку. НИ ОДНОГО кадра выше чипа —
   «вылета из счётчика» больше нет (запрос пользователя).
   Только transform/opacity */
.xp-float {
  position: absolute;
  left: 50%;
  top: 0;
  transform: translate(-50%, 38px);
  font-size: 0.75rem;
  font-weight: 800;
  color: #d97706;
  pointer-events: none;
  animation: xp-float 0.9s cubic-bezier(0.2, 0.7, 0.3, 1) forwards;
}

@keyframes xp-float {
  0% {
    opacity: 0;
    transform: translate(-50%, 38px) scale(0.9);
  }
  25% {
    opacity: 1;
    transform: translate(-50%, 26px) scale(1);
  }
  70% {
    opacity: 1;
    transform: translate(-50%, 3px) scale(1);
  }
  92% {
    opacity: 0.9;
    transform: translate(-50%, 0) scale(1);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, 0) scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .xp-chip.xp-pulse,
  .xp-float {
    animation: none;
  }
  .xp-float {
    display: none;
  }
}

/* Тёмная тема — светлый янтарный текст той же гаммы */
[data-theme='vamos-dark'] .xp-chip {
  background: rgba(251, 191, 36, 0.16);
  color: #fcd34d;
}

[data-theme='vamos-dark'] .xp-float {
  color: #fbbf24;
}
</style>
