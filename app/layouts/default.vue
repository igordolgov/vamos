<script setup lang="ts">
// ============================================================
// default.vue — основной макет: шапка, контент, мобильная
// навигация, липкий футер (min-h-dvh flex flex-col + mt-auto).
// ============================================================
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import AppHeader from '~/components/AppHeader.vue'
import AppToasts from '~/components/AppToasts.vue'
import AppPwaNotices from '~/components/AppPwaNotices.vue'
import { useT } from '~/composables/useI18n'
import { ensureLoaded, applyFontSize } from '~/composables/useProgress'
import { warmUpVoices } from '~/composables/useSpeech'
import { initInstallPrompt } from '~/composables/useInstall'
import { checkForUpdateOnceADay } from '~/composables/useUpdateCheck'
import { setupReminder } from '~/composables/useReminder'
import { PHRASES_MLN, TEMPLATE_TOTAL, WORD_TOTAL } from '#shared/totals'

const wordCount = WORD_TOTAL
const templateCount = TEMPLATE_TOTAL
const totalMln = PHRASES_MLN

onMounted(() => {
  void ensureLoaded()
  applyFontSize()
  warmUpVoices()
  initInstallPrompt()
  checkForUpdateOnceADay()
})

const t = useT()
const router = useRouter()

setupReminder({
  texts: () => ({
    title: t('remind.title'),
    body: t('remind.body'),
    toast: t('remind.toast'),
  }),
  toast: (text, icon) => {
    const w = window as unknown as { __vamosToast?: (text: string, icon?: string) => void }
    w.__vamosToast?.(text, icon)
  },
  onOpenPractice: () => void router.push('/practice'),
  lsKey: 'vamos.reminderDone',
})
const mobileNav = [
  { to: '/', key: 'nav.dashboard', icon: 'house' },
  { to: '/lessons', key: 'nav.lessons', icon: 'book-open' },
  { to: '/practice', key: 'nav.practice', icon: 'target' },
  { to: '/review', key: 'nav.review', icon: 'repeat' },
  { to: '/words', key: 'nav.words', icon: 'letter-text' },
  { to: '/reference', key: 'nav.reference', icon: 'library' },
]
</script>

<template lang="pug">
.min-h-dvh.flex.flex-col.bg-base-200
  AppHeader

  //- ФИКС: overflow-x-clip — горизонтальный оверфлоу со страниц
  //- (чипы, длинные слова, -mx-1 хаки) не расширит layout viewport.
  //- Использую clip, а не hidden, чтобы не ломать position: sticky.
  //- pb-24 → pb-28: 96px впритык не хватало на iPhone с safe-area (34px).
  main.flex-1.w-full.overflow-x-clip(class="mx-auto px-2.5 sm:px-4 pt-0 pb-28 lg:pb-3 2xl:max-w-360 max-w-5xl lg:max-w-6xl xl:max-w-7xl")
    NuxtPage

  //- Липкий футер (прижат к низу на коротких страницах)
  footer.mt-auto.border-t.border-base-300.bg-base-100.hidden(class="lg:block py-1")
    .max-w-6xl.mx-auto.px-4.flex.justify-between.text-xs(class="2xl:max-w-[90rem] xl:max-w-7xl text-base-content/50")
      span {{ t('footer.tagline') }}
      span {{ t('footer.stats', { words: wordCount, templates: templateCount, mln: totalMln }) }}

  //- Мобильная нижняя навигация (крупные иконки + safe-area для iPhone)
  nav.fixed.bottom-0.inset-x-0.border-t.border-base-300.z-40.px-2(class="lg:hidden pb-[env(safe-area-inset-bottom)] bg-base-100/95 backdrop-blur-md")
    .grid.grid-cols-6
      NuxtLink.flex.flex-col.items-center.py-2.text-xs(
        v-for="item in mobileNav"
        :key="item.to"
        :to="item.to"
        class="router-link-active"
        exact-active-class="text-primary font-semibold"
        :class="'text-base-content/60'"
      )
        AppIcon(:name="item.icon" stroke-width="1.8" class="mb-0.5 w-6 h-6")
        span {{ t(item.key) }}

  AppPwaNotices
  AppToasts
</template>
