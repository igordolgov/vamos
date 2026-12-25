<script setup lang="ts">
// ============================================================
// default.vue — основной макет: шапка, контент, мобильная
// навигация, липкий футер (min-h-screen flex flex-col + mt-auto).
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

// Цифры футера — константы корпуса (shared/totals.ts): раньше здесь
// импортировался весь словарь и все шаблоны — стартовый бандл каждой
// страницы раздувался на сотни килобайт ради трёх чисел
const wordCount = WORD_TOTAL
const templateCount = TEMPLATE_TOTAL
const totalMln = PHRASES_MLN

onMounted(() => {
  // Загружаем прогресс, голоса синтеза и хук установки PWA.
  // ensureLoaded синхронно читает localStorage — размер шрифта применяем сразу
  void ensureLoaded()
  applyFontSize()
  warmUpVoices()
  initInstallPrompt()
  // Раз в сутки сами спрашиваем сервер о новой версии service worker:
  // при обновлении баннер «Доступна новая версия» поднимется сам
  checkForUpdateOnceADay()
})

// Пункты мобильной нижней навигации (labels — ключи i18n).
// «Повторение» — флешки по интервалам (SRS) и слабые слова.
// «Уроки» заменены на «Фразы» (запрос пользователя: уроки открываются
// кнопкой на первой странице — «Выбрать урок» / дорожная карта,
// а отдельный пункт меню занял бы место): 6 пунктов в сетке.
// Настройки здесь нет: иконка настроек — в шапке (AppHeader, правый угол,
// видна и на ПК)
//
// Иконки — одноцветные SVG из реестра appIcons (стиль Lucide):
// AppIcon наследует цвет пункта меню (активный — primary).
const t = useT()
const router = useRouter()

// Напоминание о занятии (Настройки → «Напоминание о занятии»):
// таймер живёт на всех страницах (layout монтируется один раз);
// системное уведомление (если разрешено) открывает «Практику»,
// тост виден всегда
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
  { to: '/practice', key: 'nav.practice', icon: 'target' },
  { to: '/review', key: 'nav.review', icon: 'repeat' },
  { to: '/words', key: 'nav.words', icon: 'letter-text' },
  { to: '/phrases', key: 'nav.phrases', icon: 'message-circle' },
  { to: '/reference', key: 'nav.reference', icon: 'library' },
]
</script>

<template lang="pug">
.min-h-screen.flex.flex-col.bg-base-200
  AppHeader

  // Контент страницы (на десктопе шире — меньше вертикальной прокрутки;
  // 2xl до 1440px — на широких мониторах контент занимает больше места,
  // а не сжимается в узкую колонку посреди пустых полей)
  main.flex-1.w-full(class="mx-auto px-2.5 sm:px-4 pt-3 pb-24 lg:pb-3 max-w-5xl lg:max-w-6xl xl:max-w-7xl 2xl:max-w-[90rem]")
    NuxtPage

  // Липкий футер (прижат к низу на коротких страницах)
  footer.mt-auto.border-t.border-base-300.bg-base-100.hidden(class="lg:block py-2")
    .max-w-6xl.mx-auto.px-4.flex.justify-between.text-xs(class="xl:max-w-7xl 2xl:max-w-[90rem] text-base-content/50")
      span {{ t('footer.tagline') }}
      span {{ t('footer.stats', { words: wordCount, templates: templateCount, mln: totalMln }) }}

  // Мобильная нижняя навигация (крупные иконки + safe-area для iPhone)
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

  // PWA-уведомления: новая версия (service worker ждёт активации)
  // и предложение установки — над нижней навигацией
  AppPwaNotices

  AppToasts
</template>
