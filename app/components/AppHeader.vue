<script setup lang="ts">
// ============================================================
// AppHeader.vue — компактная шапка: логотип, навигация, тема.
// Переключатель языка из шапки убран (запрос пользователя):
// язык интерфейса меняется только в Настройках
// ============================================================
import { useT } from '~/composables/useI18n'
import ThemeSwitch from './ThemeSwitch.vue'

const t = useT()
</script>

<template lang="pug">
// Компактная шапка: переопределяем высоту .navbar (по умолчанию 4rem);
// полупрозрачный фон + блюр при прокрутке. Высота 44px на телефоне
// (минимальный тап-таргет) + safe-area сверху — в установленном PWA
// на iPhone контент заходит под «уши» (viewport-fit=cover)
header.navbar.shadow-sm.sticky.top-0.z-40(class="pt-[env(safe-area-inset-top)] bg-base-200/90 backdrop-blur-md px-2 sm:px-4 min-h-11! sm:min-h-12!")
  // Логотип
  .navbar-start
    NuxtLink.btn.btn-ghost.btn-sm.px-2.text-base.font-bold.text-primary(class="sm:px-3 sm:text-lg" to="/")
      | {{ t('app.name') }}
    // Слоган — только от xl: на 1024–1279 он выталкивал правые кнопки
    // за край окна (навигация из 8 пунктов + логотип уже занимают ширину)
    span.hidden(class="xl:inline ml-1 text-xs sm:text-sm text-base-content/60")
      | {{ t('app.tagline') }}

  // Навигация (десктоп). Раздел «Фразы» убран по просьбе пользователя —
  // страница phrases.vue остаётся доступной по прямой ссылке
  .navbar-center.hidden(class="lg:flex")
    ul.menu.menu-horizontal.gap-1.text-sm
      li
        NuxtLink(to="/") {{ t('nav.dashboard') }}
      li
        NuxtLink(to="/lessons") {{ t('nav.lessons') }}
      li
        NuxtLink(to="/words") {{ t('nav.words') }}
      li
        NuxtLink(to="/practice") {{ t('nav.practice') }}
      li
        NuxtLink(to="/review") {{ t('nav.review') }}
      li
        NuxtLink(to="/reference") {{ t('nav.reference') }}
      li
        NuxtLink(to="/opportunities") {{ t('nav.opportunities') }}
      li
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
