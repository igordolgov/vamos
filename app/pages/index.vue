<script setup lang="ts">
// ============================================================
// pages/index.vue — дашборд: статистика, серия дней, кольца
// прогресса, топ-возможности и кнопка продолжения учёбы.
// ============================================================
import { computed, onMounted } from 'vue'
import { useT, useLocale } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { useInstall } from '~/composables/useInstall'
import { inProgressWords, srsDueCount } from '#shared/progress-core'
import { currentStreak } from '#shared/streak'
import { dailyAnswers, dailyGoal } from '#shared/daily'
import { LESSONS, lessonsOfLevel, type LevelId } from '#shared/data/lessons'
import { phrasesWord, pluralRu } from '#shared/i18n/plural'
import StatRing from '~/components/StatRing.vue'
import GoalRing from '~/components/GoalRing.vue'
import StreakWidget from '~/components/StreakWidget.vue'
import OpportunityCard from '~/components/OpportunityCard.vue'
import BadgeCard from '~/components/BadgeCard.vue'

const t = useT()
const locale = useLocale()
const {progress, ensureLoaded} = useProgress()
const {canInstall, isIOS, isStandalone, install} = useInstall()
onMounted(() => {
  void ensureLoaded()
  // Тяжёлая статистика (словарь + шаблоны фраз + достижения) —
  // отдельным чанком после первого рендера: дашборд появляется
  // мгновенно даже на медленной сети, цифры дорисовываются, как
  // только чанк готов (к повторному визиту он уже в прекеше)
  void Promise.all([
    import('#shared/stats'),
    import('#shared/achievements'),
  ]).then(([stats, achievements]) => {
    heavy.value = { stats, achievements }
  })
})

// Ленивые API тяжёлых модулей; до готовности дашборд показывает нули —
// они совпадают с SSR (прогресс всегда читается на клиенте)
const heavy = ref<Awaited<
  Promise.all<[
    typeof import('#shared/stats'),
    typeof import('#shared/achievements'),
  ]>
> | null>(null)

// Числа дашборда (пересчитываются от реактивного прогресса).
// Уровень A1 по умолчанию: слова A2 не считаются, пока уровень
// A2 не включён на странице уроков (settings.level)
const userLevel = computed<LevelId>(() => progress.value.settings.level ?? 'a1')
const levelWordCount = computed(() => (heavy.value ? heavy.value.stats.wordsCountOfLevel(userLevel.value) : 0))
const wordsKnown = computed(() => (heavy.value ? heavy.value.stats.knownWordsCount(progress.value, userLevel.value) : 0))
const phrases = computed(() =>
  heavy.value ? heavy.value.stats.phraseStats(progress.value) : { known: 0, total: 0 },
)
const streak = computed(() => currentStreak(progress.value))
const answers = computed(() => progress.value.answers.correct)
const posProgress = computed(() => (heavy.value ? heavy.value.stats.progressByPos(progress.value) : []))
const opps = computed(() => (heavy.value ? heavy.value.stats.opportunities(progress.value, 3) : []))

// «Ты уже можешь сказать N фраз» — динамически от выученных слов
const phrasesYou = computed(() => phrases.value.known.toLocaleString('ru-RU'))
const phrasesYouWord = computed(() => phrasesWord(phrases.value.known, locale.value))

// «Повторить сегодня»: слова, начатые, но ещё не выученные —
// их повторение закрывает хвосты уроков
const reviewCount = computed(() => inProgressWords(progress.value).length)
const reviewWord = computed(() => pluralRu(reviewCount.value, ['слово', 'слова', 'слов']))

// Карточки «Повторения» к сегодняшнему показу (просроченные + новые
// карточки выученных слов)
const srsDue = computed(() => srsDueCount(progress.value, Date.now()))

// Дневная цель: ответов сегодня / цель (кольцо в приветствии).
// Ответы = практика и карточки «Повторения» — см. shared/daily.ts
const todayAnswers = computed(() => dailyAnswers(progress.value.daily))
const goal = computed(() => dailyGoal(progress.value.settings))
const goalDone = computed(() => todayAnswers.value >= goal.value)

// Первый непройденный урок (кнопка «Продолжить учёбу»): первый урок
// ТЕКУЩЕГО уровня, где есть невыученные слова; если уровень выучен
// целиком — ведём на последний урок уровня (повторение).
// Пока тяжёлая статистика не готова — первое урок уровня (легковесно)
const nextLesson = computed(() => {
  const fallback = lessonsOfLevel(userLevel.value)[0] ?? LESSONS[0]
  if (!heavy.value) return fallback
  const lessons = heavy.value.stats.progressByLessons(progress.value, userLevel.value)
  return lessons.find((l) => l.known < l.total) ?? lessons[lessons.length - 1] ?? fallback
})

// Последние полученные достижения
const recentBadges = computed(() => {
  if (!heavy.value) return []
  const ACHIEVEMENTS = heavy.value.achievements.ACHIEVEMENTS
  return ACHIEVEMENTS.filter((a) => progress.value.achievements[a.id])
    .sort((a, b) => (progress.value.achievements[b.id] ?? 0) - (progress.value.achievements[a.id] ?? 0))
    .slice(0, 4)
})
</script>

<template lang="pug">
div(class="lg:gap-2 lg:grid lg:grid-cols-3")
  // Приветствие и кнопка продолжения
  section.hero.bg-base-100.rounded-2xl.shadow-sm.border.border-base-300.mb-2(class="lg:col-span-2")
    .hero-content.p-3.w-full.text-left.justify-between.flex-col(class="lg:flex-row lg:items-center lg:gap-6 sm:p-4")
      .flex-1
        h1.font-bold.text-primary(class="text-2xl sm:text-3xl") {{ t('dash.greeting') }}
        p.mt-1(class="text-base-content/60")
          | {{ t('dash.stats.wordsTotal', { n: levelWordCount }) }} ·
          | {{ t('dash.stats.phrasesTotal', { n: phrases.total.toLocaleString('ru-RU') }) }}
        // Личный счётчик: сколько фраз ТЫ уже можешь сказать от выученных слов.
        // Скрывается до первой выученной фразы — «0 фраз» не мотивирует
        p(class="mt-0.5 font-semibold text-secondary" v-if="phrases.known > 0")
          | {{ t('dash.stats.phrasesYou', { n: phrasesYou, w: phrasesYouWord }) }}
        NuxtLink.btn.btn-primary.mt-1.btn-sm(class="lg:btn-md" :to="`/lessons/${nextLesson.number}`") {{ t('dash.continue') }}

      .flex.gap-3.mt-2(class="items-center lg:mt-0")
        // Дневная цель: кольцо «ответов сегодня / цель» — всегда видно
        // (и на 0/20 — кольцо само мотивирует заняться сегодня)
        GoalRing(
          :count="todayAnswers"
          :goal="goal"
          :label="goalDone ? t('dash.goalDone') : t('dash.goal')"
        )
        // Серия дней: бейдж появляется СО ВТОРОГО дня подряд —
        // «1 день подряд» на первый день выглядит странно
        StreakWidget.ml-auto(v-if="streak >= 2" :streak="streak")

  div(class="lg:items-center lg:content-start lg:grid lg:grid-cols-1")
    // Повторение: слова «в процессе» — карточка только когда есть что повторять
    NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.block(to="/practice" v-if="reviewCount > 0")
      .card-body(class="flex-row justify-between items-center gap-2 p-3 sm:p-4")
        h2.card-title.text-sm {{ t('dash.review', { n: reviewCount, w: reviewWord }) }}
        span.btn.btn-primary.btn-sm {{ t('dash.reviewStart') }}

    // Карточки «Повторения» (SRS): к показу сегодня — просроченные и новые
    NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.block(to="/review" v-if="srsDue > 0")
      .card-body(class="flex-row justify-between items-center gap-2 p-3 sm:p-4")
        h2.card-title.text-sm {{ t('dash.srsDue', { n: srsDue }) }}
        span.btn.btn-primary.btn-sm {{ t('dash.reviewStart') }}

// Статистика: кольца (на десктопе — все 11 в один ряд)
section.card.bg-base-100.shadow-sm.border.border-base-300.mb-2
  .card-body(class="p-3 sm:p-4")
    h2.card-title.text-lg {{ t('dash.progressByPos') }}
    .grid.grid-cols-3(class="gap-x-2 gap-y-3 lg:gap-y-2 sm:grid-cols-6 lg:grid-cols-11 mt-1")
      StatRing(
        v-for="p in posProgress.slice(0, 12)"
        :key="p.pos"
        :value="p.known"
        :total="p.total"
        :label="locale === 'es' ? p.label.es : p.label.ru"
        size="size-20 lg:size-16"
      )

// Возможности «выучишь — будешь знать»
section.mb-2
  .flex.items-center.justify-between.mb-1
    h2.text-lg.font-semibold {{ t('dash.opportunities') }}
    NuxtLink.btn.btn-ghost.btn-sm(to="/opportunities") {{ t('dash.opportunitiesMore') }}
  .grid.grid-cols-1(class="gap-2 md:grid-cols-3")
    OpportunityCard(
      v-for="opp in opps"
      :key="opp.word.id"
      :word="opp.word"
      :new-phrases="opp.newPhrases"
      :total-after="opp.totalAfter"
    )

// Достижения + установка PWA
section
  .flex.items-center.justify-between.mb-1
    h2.text-lg.font-semibold {{ t('dash.badges') }}
    NuxtLink.btn.btn-ghost.btn-sm(to="/achievements") {{ t('dash.badgesAll') }}
  .grid.grid-cols-2(class="gap-2 sm:grid-cols-4")
    BadgeCard(
      v-for="a in recentBadges"
      :key="a.id"
      :achievement="a"
      :unlocked="true"
      compact=""
    )
  // Установка PWA: кнопка системного диалога (Chromium/Android);
  // на iOS системного диалога нет — короткая подсказка
  .alert.mt-3(class="bg-info/10 py-2 border border-info/40" v-if="isIOS && !isStandalone")
    span.text-sm {{ t('set.installIosHint') }}
  button.btn.btn-outline.btn-wide.mt-3(
    v-if="canInstall"
    @click="install()"
  )
    AppIcon(name="smartphone" class="inline-block mr-1 align-[-0.15em]")
    | {{ t('dash.install') }}
</template>
