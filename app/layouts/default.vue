<script setup lang="ts">
// ============================================================
// default.vue — основной макет: шапка, контент, мобильная
// навигация, липкий футер (min-h-screen flex flex-col + mt-auto).
// ============================================================
import { onMounted } from 'vue'
import AppHeader from '~/components/AppHeader.vue'
import AppToasts from '~/components/AppToasts.vue'
import { useT } from '~/composables/useI18n'
import { ensureLoaded, applyFontSize } from '~/composables/useProgress'
import { warmUpVoices } from '~/composables/useSpeech'
import { initInstallPrompt } from '~/composables/useInstall'
import { WORD_COUNT } from '#shared/data/words'
import { allTemplates } from '#shared/phrases/templates'
import { totalPhrases } from '#shared/stats'

// Динамические цифры для футера (кеш внутри totalPhrases —
// на SSR считается один раз, а не на каждый запрос)
const wordCount = WORD_COUNT
const templateCount = allTemplates().length
const totalMln = (totalPhrases() / 1e6).toFixed(1).replace('.', ',')

onMounted(() => {
  // Загружаем прогресс, голоса синтеза и хук установки PWA.
  // ensureLoaded синхронно читает localStorage — размер шрифта применяем сразу
  void ensureLoaded()
  applyFontSize()
  warmUpVoices()
  initInstallPrompt()
})

// Пункты мобильной нижней навигации (labels — ключи i18n).
// «Повторение» — флешки по интервалам (SRS) и слабые слова
//
// Одноцветные inline-SVG-иконки (стиль Lucide) вместо эмодзи:
// stroke="currentColor" наследует цвет пункта меню (активный — primary),
// поэтому иконки автоматически перекрашиваются в обеих темах.
const navIcon: Record<string, string> = {
  dashboard:
    '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  lessons:
    '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
  practice: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  review:
    '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  words:
    '<path d="M15 12h6"/><path d="M15 6h6"/><path d="m3 13 3.553-7.724a.5.5 0 0 1 .894 0L11 13"/><path d="M3 18h18"/><path d="M3.92 11h6.16"/>',
  settings:
    '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
}

const t = useT()
const mobileNav = [
  { to: '/', key: 'nav.dashboard', icon: 'dashboard' },
  { to: '/lessons', key: 'nav.lessons', icon: 'lessons' },
  { to: '/practice', key: 'nav.practice', icon: 'practice' },
  { to: '/review', key: 'nav.review', icon: 'review' },
  { to: '/words', key: 'nav.words', icon: 'words' },
  { to: '/settings', key: 'nav.settings', icon: 'settings' },
]
</script>

<template lang="pug">
.min-h-screen.flex.flex-col.bg-base-200
  AppHeader

  // Контент страницы (на десктопе шире — меньше вертикальной прокрутки)
  main.flex-1.w-full(class="max-w-5xl lg:max-w-6xl xl:max-w-7xl mx-auto px-2.5 sm:px-4 pt-3 pb-24 lg:pb-3")
    NuxtPage

  // Липкий футер (прижат к низу на коротких страницах)
  footer.mt-auto.border-t.border-base-300.bg-base-100.hidden(class="lg:block py-2")
    .max-w-6xl.mx-auto.px-4.flex.justify-between.text-xs(class="xl:max-w-7xl text-base-content/50")
      span {{ t('footer.tagline') }}
      span {{ t('footer.stats', { words: wordCount, templates: templateCount, mln: totalMln }) }}

  // Мобильная нижняя навигация (крупные иконки + safe-area для iPhone)
  nav.fixed.bottom-0.inset-x-0.border-t.border-base-300.z-40(class="lg:hidden bg-base-100/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]")
    .grid.grid-cols-6
      NuxtLink.flex.flex-col.items-center.py-2.text-xs(
        v-for="item in mobileNav"
        :key="item.to"
        :to="item.to"
        class="router-link-active text-primary"
        exact-active-class="text-primary font-semibold"
        :class="'text-base-content/60'"
      )
        svg(class="w-6 h-6 mb-0.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
          v-html="navIcon[item.icon]"
        )
        span {{ t(item.key) }}

  AppToasts
</template>
