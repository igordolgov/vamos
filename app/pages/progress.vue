<script setup lang="ts">
// ============================================================
// pages/progress.vue — «Прогресс»: подробная статистика обучения.
//
// Внешний аудит UI/UX: «на главном экране — одно действие,
// статистика — отдельно и по запросу». Сюда переехали со старого
// дашборда: полоса уровня, тепловая карта занятий, счётчики
// (выучено слов / верных ответов / серия), «можешь сказать N фраз»,
// кольца частей речи с списками слов, «выучишь слово — откроются
// фразы» и последние достижения. Дашборд остаётся спокойным:
// герой с «Продолжить», карточки действий и практика речи.
//
// Тяжёлая статистика (словарь + шаблоны + достижения) — ленивым
// чанком, как на дашборде: страница открывается мгновенно, цифры
// дорисовываются, когда чанк готов (к повторному визиту он в прекеше).
// ============================================================
import { computed, defineAsyncComponent, onMounted, ref } from 'vue'
import type { PartOfSpeech } from '#shared/types'
import { useT, useLocale } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { currentStreak } from '#shared/streak'
import { LESSONS, lessonsOfLevel, LEVEL_ORDER, LEVELS, type LevelId } from '#shared/data/lessons'
import { formatPhrases, phrasesWord } from '#shared/i18n/plural'
import GameLevelStrip from '~/components/GameLevelStrip.vue'
import GameCard from '~/components/GameCard.vue'
import StatRing from '~/components/StatRing.vue'
import OpportunityCard from '~/components/OpportunityCard.vue'
import BadgeCard from '~/components/BadgeCard.vue'

const t = useT()
const locale = useLocale()
const { progress, progressReady, ensureLoaded } = useProgress()
onMounted(() => {
  void ensureLoaded()
  // Тяжёлые модули — отдельным чанком после первого рендера
  // (зеркало дашборда: мгновенный первый кадр, прекеш со второго визита)
  void Promise.all([import('#shared/stats'), import('#shared/achievements')]).then(
    ([stats, achievements]) => {
      heavy.value = { stats, achievements }
    },
  )
})

const heavy = ref<{
  stats: typeof import('#shared/stats')
  achievements: typeof import('#shared/achievements')
} | null>(null)

// Уровень A1 по умолчанию: слова A2 считаются, когда уровень A2
// включён на странице уроков (settings.level) — как на дашборде
const userLevel = computed<LevelId>(() => progress.value.settings.level ?? 'a1')

// Счётчики карточки цифр
const wordsKnown = computed(() => (heavy.value ? heavy.value.stats.knownWordsCount(progress.value, userLevel.value) : 0))
const levelWordCount = computed(() => (heavy.value ? heavy.value.stats.wordsCountOfLevel(userLevel.value) : 0))
const answers = computed(() => progress.value.answers.correct)
const streak = computed(() => currentStreak(progress.value))

// Фразы: «ты уже можешь сказать N» от выученных слов + общий корпус.
// Гигантское «возможно N» на спокойном дашборде не показывается —
// здесь, на странице статистики, уместен и общий счётчик
const phrases = computed(() =>
  heavy.value ? heavy.value.stats.phraseStatsOfLevel(progress.value, userLevel.value) : { known: 0, total: 0 },
)
const phrasesYou = computed(() => formatPhrases(phrases.value.known, locale.value))
const phrasesYouWord = computed(() =>
  phrases.value.known >= 1_000_000
    ? (locale.value === 'ru' ? '' : 'frases')
    : phrasesWord(phrases.value.known, locale.value),
)
// Общая строка не дублирует личную, когда числа совпали (всё выучено)
const phrasesTotalVisible = computed(
  () => heavy.value !== null && phrases.value.known < phrases.value.total,
)

// Кольца частей речи: клик — список слов этой части речи по урокам
// (компонент-модалка — ленивый чанк: словарь не тянется в бандл
// страницы до первого клика)
const PosWordsModal = defineAsyncComponent(() => import('~/components/PosWordsModal.vue'))
const openedPos = ref<PartOfSpeech | null>(null)
const posProgress = computed(() => (heavy.value ? heavy.value.stats.progressByPos(progress.value) : []))

// Текущий уровень пройден целиком: кольца уходят под спойлер
// с сообщением («Следующий уровень» / «Ты выучил все слова»)
const levelDone = computed(() => {
  if (!heavy.value) return false
  const lessons = heavy.value.stats.progressByLessons(progress.value, userLevel.value)
  return lessons.length > 0 && lessons.every((l) => l.total === 0 || l.known >= l.total)
})
// Следующий наполненный уровень выше активного (для подсказки под
// спойлером: «Включить уроки B1»); null — уровней выше нет — тогда
// заголовок «Ты выучил все слова» (раньше был захардкожен A2)
const nextContentLevel = computed<LevelId | null>(() =>
  LEVELS.find(
    (lv) => LEVEL_ORDER[lv] > LEVEL_ORDER[userLevel.value] && lessonsOfLevel(lv).length > 0,
  ) ?? null,
)
const posDoneTitle = computed(() =>
  nextContentLevel.value ? t('dash.posNextLevel') : t('dash.posAllDone'),
)

// «Выучите слово — откроются фразы»: топ-3 проекции; когда весь
// словарь выучен — секция исчезает, заголовок не висит над пустотой
const opps = computed(() => (heavy.value ? heavy.value.stats.opportunities(progress.value, 3) : []))

// Последние достижения: до 12 на десктопе, 6 на мобильных
// (карточки 7–12 прячет CSS hidden lg:block)
const recentBadges = computed(() => {
  if (!heavy.value) return []
  const ACHIEVEMENTS = heavy.value.achievements.ACHIEVEMENTS
  return ACHIEVEMENTS.filter((a) => progress.value.achievements[a.id])
    .sort((a, b) => (progress.value.achievements[b.id] ?? 0) - (progress.value.achievements[a.id] ?? 0))
    .slice(0, 12)
})
</script>

<template lang="pug">z
// Один столбец: статистика читается сверху вниз, без конкуренции
// колонок (аудит: «не больше 2 колонок на широком экране»)
h1.text-2xl.font-bold.text-primary {{ t('progress.title') }}
p(class="mb-2 text-base-content/60") {{ t('progress.subtitle') }}

// Уровень и тепловая карта. Полоса уровня: на мобильных — GameLevelStrip
// (компактная строка), на десктопе — строка внутри GameCard (дубля нет,
// как было на дашборде). v-if по progressReady: до чтения localStorage
// карта показывает нули — разметка не прыгает
div(v-if="progressReady")
  GameLevelStrip(:progress="progress" class="lg:hidden mb-2 anim-rise")
  GameCard(:progress="progress")
=======
// Уровень и тепловая карта СЛЕВА, счётчики СПРАВА — в ДВЕ КОЛОНКИ
// на десктопе (запрос пользователя: «размести тепловую карту и
// статистику рядом, в две колонки»); на мобиле — столбиком.
// Полоса уровня: на мобильных — GameLevelStrip (компактная строка),
// на десктопе — строка внутри GameCard (дубля нет, как было на
// дашборде). v-if по progressReady: до чтения localStorage карта
// показывает нули — разметка не прыгает
div(v-if="progressReady" class="lg:items-stretch gap-2 grid lg:grid-cols-2 mb-2")
  div
    GameLevelStrip(:progress="progress" class="lg:hidden mb-2 anim-rise")
    GameCard(:progress="progress")
  // Цифры: три понятных показателя + личный счётчик фраз.
  // До heavy — скелетон той же высоты (числа дорисовываются без прыжка)
  .card.bg-base-100.shadow-sm.border.border-base-300.anim-rise
    .card-body(class="gap-3 p-3 sm:p-4 lg:p-4")
      template(v-if="progressReady")
        .flex.flex-wrap(class="gap-x-10 gap-y-4")
          .flex.flex-col(class="gap-0.5")
            b.text-2xl.font-semibold(class="tabular-nums lg:text-3xl tracking-tight") {{ wordsKnown }}
            span.text-xs(class="text-base-content/60") {{ t('progress.wordsKnown') }}
          .flex.flex-col(class="gap-0.5")
            b.text-2xl.font-semibold(class="tabular-nums lg:text-3xl tracking-tight") {{ answers }}
            span.text-xs(class="text-base-content/60") {{ t('dash.stats.answers') }}
          .flex.flex-col(class="gap-0.5")
            b.text-2xl.font-semibold(class="tabular-nums lg:text-3xl tracking-tight") {{ streak }}
            span.text-xs(class="text-base-content/60") {{ t('dash.stats.streak') }}
        // Личный счётчик: сколько фраз ТЫ уже можешь сказать
        // («0 фраз» новичка не показываем — не мотивирует)
        div(v-if="phrases.known > 0")
          p.font-semibold.text-secondary {{ t('dash.stats.phrasesYou', { n: phrasesYou, w: phrasesYouWord }) }}
          // Общий корпус — маленькой приглушённой строкой: на странице
          // статистики уместен, но не должен смотреться достижением
          p.text-xs(v-if="phrasesTotalVisible" class="text-base-content/50")
            | {{ t('dash.stats.phrasesTotal', { n: formatPhrases(phrases.total, locale) }) }}
      template(v-else)
        .flex(class="flex-wrap gap-x-10 gap-y-4")
          .flex.flex-col(class="gap-1.5", v-for="i in 3" :key="`stat-ph-${i}`")
            .skeleton.h-7.w-10
            .skeleton.h-4.w-20
        .skeleton.h-6.w-64

// Скелетон той же высоты, пока прогресс читается (две колонки)
template(v-else)
  .card.bg-base-100.shadow-sm.border.border-base-300.mb-2
    .card-body(class="gap-2 p-3 sm:p-4 lg:p-2.5")
      .skeleton.h-10.w-full(class="lg:hidden")
      .skeleton.h-5.w-56(class="hidden lg:block")
      .skeleton.h-24.w-full

// Цифры: три понятных показателя + личный счётчик фраз.
// До heavy — скелетон той же высоты (числа дорисовываются без прыжка)
.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.anim-rise
  .card-body(class="gap-3 p-3 sm:p-4 lg:p-2.5")
    template(v-if="progressReady")
      .flex.flex-wrap(class="gap-x-10 gap-y-4")
        .flex.flex-col(class="gap-0.5")
          b.text-2xl.font-semibold(class="tabular-nums tracking-tight") {{ wordsKnown }}
          span.text-xs(class="text-base-content/60") {{ t('progress.wordsKnown') }}
        .flex.flex-col(class="gap-0.5")
          b.text-2xl.font-semibold(class="tabular-nums tracking-tight") {{ answers }}
          span.text-xs(class="text-base-content/60") {{ t('dash.stats.answers') }}
        .flex.flex-col(class="gap-0.5")
          b.text-2xl.font-semibold(class="tabular-nums tracking-tight") {{ streak }}
          span.text-xs(class="text-base-content/60") {{ t('dash.stats.streak') }}
      // Личный счётчик: сколько фраз ТЫ уже можешь сказать
      // («0 фраз» новичка не показываем — не мотивирует)
      div(v-if="phrases.known > 0")
        p.font-semibold.text-secondary {{ t('dash.stats.phrasesYou', { n: phrasesYou, w: phrasesYouWord }) }}
        // Общий корпус — маленькой приглушённой строкой: на странице
        // статистики уместен, но не должен смотреться достижением
        p.text-xs(v-if="phrasesTotalVisible" class="text-base-content/50")
          | {{ t('dash.stats.phrasesTotal', { n: formatPhrases(phrases.total, locale) }) }}
    template(v-else)
      .flex(class="flex-wrap gap-x-10 gap-y-4")
        .flex.flex-col(class="gap-1.5", v-for="i in 3" :key="`stat-ph-${i}`")
          .skeleton.h-7.w-10
          .skeleton.h-4.w-20
      .skeleton.h-6.w-64
  .grid.gap-2.mb-2(class="lg:grid-cols-2")
    .card.bg-base-100.shadow-sm.border.border-base-300
      .card-body(class="gap-2 p-3 sm:p-4 lg:p-2.5")
        .skeleton.h-10.w-full(class="lg:hidden")
        .skeleton.h-5.w-56(class="hidden lg:block")
        .skeleton.h-24.w-full
    .card.bg-base-100.shadow-sm.border.border-base-300
      .card-body(class="gap-3 p-3 sm:p-4")
        .flex(class="flex-wrap gap-x-10 gap-y-4")
          .flex.flex-col(class="gap-1.5", v-for="i in 3" :key="`stat-ph2-${i}`")
            .skeleton.h-7.w-10
            .skeleton.h-4.w-20
        .skeleton.h-6.w-64

// Кольца частей речи: выучен уровень — заголовок-сообщение и
// спойлер (зеркало старого поведения дашборда на десктопе)
section.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.anim-rise
  .card-body(class="p-3 sm:p-4 lg:p-2.5")
    template(v-if="!levelDone")
      h2.card-title.text-lg {{ t('dash.progressByPos') }}
      .grid.grid-cols-3(class="gap-x-2 gap-y-3 sm:grid-cols-6 lg:grid-cols-11 mt-1")
        template(v-if="heavy")
          // Кольцо — кнопка: список слов этой части речи по урокам
          StatRing(
            v-for="(p, i) in posProgress.slice(0, 12)"
            :key="p.pos"
            class="hover:border-primary/60 transition-colors cursor-pointer anim-pop"
            :style="{ '--anim-i': Math.min(i, 8) + 1 }"
            :value="p.known"
            :total="p.total"
            :label="locale === 'es' ? p.label.es : p.label.ru"
            size="size-20 lg:size-14"
            role="button"
            tabindex="0"
            :aria-label="t('dash.posWordsOpen', { label: locale === 'es' ? p.label.es : p.label.ru })"
            @click="openedPos = p.pos"
            @keydown.enter.prevent="openedPos = p.pos"
            @keydown.space.prevent="openedPos = p.pos"
          )
        template(v-else)
          .flex.flex-col.items-center.gap-1.w-full.rounded-xl.border.border-base-300.bg-base-100.shadow-sm(
            v-for="i in 11"
            :key="`pos-ph-${i}`"
            class="px-1 py-2 lg:py-1.5"
          )
            .skeleton.rounded-full.size-20(class="lg:size-14")
            .skeleton.h-4.w-14
            .skeleton.h-4.w-12
    template(v-else)
      .flex.items-center.justify-between(class="flex-wrap gap-2")
        h2.card-title.text-lg {{ posDoneTitle }}
        NuxtLink.btn.btn-ghost.btn-sm(v-if="nextContentLevel" to="/lessons") {{ t('dash.posNextLevelCta', { level: nextContentLevel.toUpperCase() }) }}
      .collapse.collapse-arrow.border.border-base-300.rounded-xl(class="bg-base-200/40 mt-1")
        input(type="checkbox")
        .collapse-title.text-sm.font-medium(class="py-2.5 min-h-0") {{ t('dash.progressByPos') }}
        .collapse-content(class="px-1 py-2")
          .grid.grid-cols-3(class="gap-x-2 gap-y-3 sm:grid-cols-6 lg:grid-cols-11")
            StatRing(
              v-for="(p, i) in posProgress.slice(0, 12)"
              :key="p.pos"
              class="hover:border-primary/60 transition-colors cursor-pointer anim-pop"
              :style="{ '--anim-i': Math.min(i, 8) + 1 }"
              :value="p.known"
              :total="p.total"
              :label="locale === 'es' ? p.label.es : p.label.ru"
              size="size-20 lg:size-14"
              role="button"
              tabindex="0"
              :aria-label="t('dash.posWordsOpen', { label: locale === 'es' ? p.label.es : p.label.ru })"
              @click="openedPos = p.pos"
              @keydown.enter.prevent="openedPos = p.pos"
              @keydown.space.prevent="openedPos = p.pos"
            )

    // Список слов кольца: по урокам, со статусом и озвучкой
    PosWordsModal(
      v-if="openedPos"
      :key="openedPos"
      :pos="openedPos"
      :progress="progress"
      @close="openedPos = null"
    )

// Возможности «выучишь — будешь знать»: топ-3, весь список —
// по ссылке (проекций нет — секция не рисуется)
section(v-if="opps.length > 0" class="mb-2")
  .flex.items-center.justify-between.mb-1
    h2.text-lg.font-semibold {{ t('dash.opportunities') }}
    NuxtLink.btn.btn-ghost.btn-sm(to="/opportunities") {{ t('dash.opportunitiesMore') }}
  .grid.grid-cols-1(class="gap-2 md:grid-cols-3")
    OpportunityCard(
      v-for="(opp, i) in opps"
      :key="opp.word.id"
      class="anim-rise"
      :style="{ '--anim-i': Math.min(i, 8) }"
      :word="opp.word"
      :new-phrases="opp.newPhrases"
      :total-after="opp.totalAfter"
      compact=""
    )

// Последние достижения + ссылка на все
section
  .flex.items-center.justify-between.mb-1
    h2.text-lg.font-semibold {{ t('dash.badges') }}
    NuxtLink.btn.btn-ghost.btn-sm(to="/achievements") {{ t('dash.badgesAll') }}
  .grid.grid-cols-2(class="gap-2 sm:grid-cols-3")
    template(v-if="heavy")
      BadgeCard(
        v-for="(a, i) in recentBadges"
        :key="a.id"
        class="anim-pop"
        :class="i >= 6 ? 'hidden lg:block' : ''"
        :style="{ '--anim-i': Math.min(i, 8) + 1 }"
        :achievement="a"
        :unlocked="true"
        compact=""
      )
    template(v-else)
      .card.bg-base-100.shadow-sm.border.border-base-300(v-for="i in 6" :key="`badge-ph-${i}`")
        .card-body.gap-1.items-center.text-center(class="p-2.5")
          .skeleton.rounded-full.size-9
          .skeleton.h-5(class="w-3/4")
          .skeleton.h-5.w-16.rounded-full
</template>
