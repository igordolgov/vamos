<script setup lang="ts">
// ============================================================
// pages/index.vue — дашборд: статистика, серия дней, кольца
// прогресса, топ-возможности и кнопка продолжения учёбы.
// ============================================================
import { computed, defineAsyncComponent, onMounted, ref } from 'vue'
import type { PartOfSpeech } from '#shared/types'
import { useT, useLocale } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { inProgressWords, srsDueCount } from '#shared/progress-core'
import { currentStreak } from '#shared/streak'
import { todayIso } from '#shared/streak'
import { dailyAnswers, dailyGoal } from '#shared/daily'
import { LESSONS, lessonsOfLevel, type LevelId } from '#shared/data/lessons'
import { formatPhrases, phrasesWord, pluralRu } from '#shared/i18n/plural'
import StatRing from '~/components/StatRing.vue'
import GoalRing from '~/components/GoalRing.vue'
import StreakWidget from '~/components/StreakWidget.vue'
import GameCard from '~/components/GameCard.vue'
import GameLevelStrip from '~/components/GameLevelStrip.vue'
import OpportunityCard from '~/components/OpportunityCard.vue'
import BadgeCard from '~/components/BadgeCard.vue'

const t = useT()
const locale = useLocale()
const {progress, progressReady, ensureLoaded} = useProgress()
onMounted(() => {
  void ensureLoaded().then(() => {
    // Потеря сильнее приобретения: напоминание формулировкой потери —
    // не «позанимайся», а «сегодня последний шанс сохранить серию».
    // Один раз в день (ключ в localStorage), только когда серия жива,
    // сегодня ещё не занимался и заморозки в запасе нет (серия не под
    // угрозой — не пугаем)
    const today = todayIso()
    const risk =
      streak.value >= 2 &&
      !progress.value.streakDates.includes(today) &&
      (progress.value.game?.freeze ?? 0) === 0
    if (!risk) return
    const KEY = 'vamos.riskToast'
    try {
      if (window.localStorage.getItem(KEY) === today) return
      window.localStorage.setItem(KEY, today)
    } catch {
      return
    }
    const win = window as unknown as { __vamosToast?: (text: string, icon?: string) => void }
    win.__vamosToast?.(t('streak.risk', { n: streak.value }), 'flame')
  })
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
const heavy = ref<{
  stats: typeof import('#shared/stats')
  achievements: typeof import('#shared/achievements')
} | null>(null)

// Числа дашборда (пересчитываются от реактивного прогресса).
// Уровень A1 по умолчанию: слова A2 не считаются, пока уровень
// A2 не включён на странице уроков (settings.level)
const userLevel = computed<LevelId>(() => progress.value.settings.level ?? 'a1')
const levelWordCount = computed(() => (heavy.value ? heavy.value.stats.wordsCountOfLevel(userLevel.value) : 0))
const wordsKnown = computed(() => (heavy.value ? heavy.value.stats.knownWordsCount(progress.value, userLevel.value) : 0))
// Счётчики фраз — в границах ТЕКУЩЕГО уровня (phraseStatsOfLevel):
// глобальные «642 447 491 возможных фраз» включали и то, что на
// текущем уровне выучить нельзя, — у пользователя с пройденным
// уровнем «можешь сказать» навсегда оставалось меньше «всего
// возможно» (жалоба: «Я выучил все слова, а сверху…»). Теперь
// обе цифры достижимы, а при пройденном уровне совпадают и
// строка-дубль прячется. Формат — компактный: «642,4 млн» вместо
// девятизначного числа (читаемо и не выглядит как сбой)
const phrases = computed(() =>
  heavy.value ? heavy.value.stats.phraseStatsOfLevel(progress.value, userLevel.value) : { known: 0, total: 0 },
)
const streak = computed(() => currentStreak(progress.value))
const answers = computed(() => progress.value.answers.correct)
const posProgress = computed(() => (heavy.value ? heavy.value.stats.progressByPos(progress.value) : []))
const opps = computed(() => (heavy.value ? heavy.value.stats.opportunities(progress.value, 3) : []))

// «Ты уже можешь сказать N фраз» — динамически от выученных слов
const phrasesYou = computed(() => formatPhrases(phrases.value.known, locale.value))
const phrasesYouWord = computed(() =>
  phrases.value.known >= 1_000_000
    ? (locale.value === 'ru' ? '' : 'frases')
    : phrasesWord(phrases.value.known, locale.value),
)

// Строка «И ты уже можешь сказать: N» дублирует «N возможных фраз»,
// когда выучены все слова (числа совпадают: known == total) — тогда
// прячем её. Пока тяжёлая статистика не готова, строка невидима, но
// место занимает — кнопка не прыгает, когда счётчик дорисовывается.
// Когда стало ясно, что строки не будет ВООБЩЕ (новичок: known == 0;
// выучил все слова: known == total) — место освобождается: у
// выучившего всё уровня пустая строка навсегда съедала экран
// мобильного (жалоба пользователя)
const phrasesYouVisible = computed(
  () => phrases.value.known > 0 && phrases.value.known < phrases.value.total,
)
const phrasesYouReserved = computed(() => !heavy.value || phrasesYouVisible.value)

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

// Кольцо дневной цели: можно скрыть (Настройки → «Цель дня на главной»,
// settings.goalRingOn). Давление «0/20» мотивирует не всем — внешний
// аудит UI/UX. Скрытие чисто визуальное: цель по-прежнему считается,
// серия дней и статистика не меняются; контроль остаётся у пользователя.
// Без кольца серия дней центрируется в его зоне
const goalRingOn = computed(() => progress.value.settings.goalRingOn ?? true)

// Первый непройденный урок (кнопка «Продолжить учёбу»): первый урок
// ТЕКУЩЕГО уровня, где есть невыученные слова. Когда уровень выучен
// целиком — ведём сразу в Практику (повторять выученное, а не
// перескакивать на последний урок). Пока тяжёлая статистика не готова —
// первый урок уровня (легковесно)
const nextLesson = computed(() => {
  const fallback = lessonsOfLevel(userLevel.value)[0] ?? LESSONS[0]
  if (!heavy.value) return fallback
  const lessons = heavy.value.stats.progressByLessons(progress.value, userLevel.value)
  return lessons.find((l) => l.known < l.total) ?? lessons[lessons.length - 1] ?? fallback
})

// Текущий уровень пройден целиком: все уроки уровня выучены —
// «Продолжить учёбу» открывает Практику, кольца частей речи уходят
// под спойлер с сообщением (жалоба: «кнопка открывает последний урок,
// хотя всё уже выучено»)
const levelDone = computed(() => {
  if (!heavy.value) return false
  const lessons = heavy.value.stats.progressByLessons(progress.value, userLevel.value)
  return lessons.length > 0 && lessons.every((l) => l.total === 0 || l.known >= l.total)
})

// Кнопка «Продолжить учёбу»: непройденный урок, а при выученном
// уровне — сразу Практика
const continueTo = computed(() =>
  levelDone.value ? '/practice' : `/lessons/${nextLesson.value.number}`,
)

// Новичок, который запустил программу в первый раз: ни одного ответа
// и ни одного тронутого слова — вместо «Продолжить учёбу» показываем
// «Начать учёбу»
const isNovice = computed(
  () => progress.value.answers.correct === 0 && Object.keys(progress.value.words).length === 0,
)

// Слова кольца прогресса: клик по кольцу «Прогресс по частям речи»
// открывает список слов ЭТОЙ части речи (набор, который считается в
// кольце), сгруппированный по урокам. Компонент — ленивый чанк:
// словарь не тянется в стартовый бандл дашборда, грузится на первый
// клик; v-if + :key — каждое кольцо монтирует свежую модалку
const PosWordsModal = defineAsyncComponent(() => import('~/components/PosWordsModal.vue'))
const openedPos = ref<PartOfSpeech | null>(null)

// Подпись кнопки-героя: новичку — «Начать учёбу»; когда уровень
// выучен и кнопка ведёт в Практику — «Тренировать фразы»
// («Продолжить учёбу» после «Ты выучил все слова» читается странно,
// а раньше рядом ещё была карточка «Открыть Практику» — дубль)
const continueLabel = computed(() =>
  isNovice.value
    ? t('dash.start')
    : levelDone.value
      ? t('dash.continuePhrases')
      : t('dash.continue'),
)

// Уровень A2 выучен целиком — чтобы отличить «Ты выучил все слова»
// от «Следующий уровень» (пройден только A1, впереди уроки A2)
const a2Done = computed(() => {
  if (!heavy.value) return false
  const lessons = heavy.value.stats.progressByLessons(progress.value, 'a2')
  return lessons.length > 0 && lessons.every((l) => l.total === 0 || l.known >= l.total)
})

// Заголовок секции частей речи, когда текущий уровень выучен:
// «Следующий уровень» (за ним есть уроки) или «Ты выучил все слова»
const posDoneTitle = computed(() => (a2Done.value ? t('dash.posAllDone') : t('dash.posNextLevel')))

// Секция «Выучите слово — откроются фразы»: скрывается, когда текущий
// уровень выучен (учить слова уровня больше нечего — остаётся практика
// фраз) и когда проекций нет вовсе (весь словарь выучен — заголовок не
// висит над пустой сеткой; жалоба: «при выучивании всех слов фразы
// открываются, а „Выучите слово“ остаётся»). До готовности heavy —
// показываем, как раньше: у большинства проекции есть
const oppsVisible = computed(
  () => !levelDone.value && (heavy.value === null || opps.value.length > 0),
)

// Последние полученные достижения: до 12 на десктопе, 6 на мобильных.
// Карточки 7–12 прячет CSS (hidden lg:block) — список рендерит
// максимум, чтобы смена ширины окна не перемонтировала бейджи
const recentBadges = computed(() => {
  if (!heavy.value) return []
  const ACHIEVEMENTS = heavy.value.achievements.ACHIEVEMENTS
  return ACHIEVEMENTS.filter((a) => progress.value.achievements[a.id])
    .sort((a, b) => (progress.value.achievements[b.id] ?? 0) - (progress.value.achievements[a.id] ?? 0))
    .slice(0, 12)
})
</script>

<template lang="pug">
// ============================================================
// Единая сетка дашборда: скелетоны и контент живут в ОДНОЙ
// разметке — меняются только внутренности слотов, сами контейнеры
// (герой, колонки, сетки) никогда не пересоздаются. Высоты слотов
// совпадают (строки h-6, кнопка h-8/lg:h-12, кольцо цели с подписью,
// пилюля серии h-11), поэтому при чтении localStorage (flip
// прогресса) и подгрузке тяжёлой статистики (heavy-чанк) разметка
// не «прыгает».
// ============================================================
div(:aria-busy="!progressReady" class="lg:gap-2 lg:grid lg:grid-cols-4")
  // Приветствие и кнопка продолжения
  section.hero.bg-base-100.rounded-2xl.shadow-sm.border.border-base-300.mb-2.anim-rise(class="lg:col-span-2")
    // Один экран на десктопе: компактные внутренние поля героя (lg:p-3)
    .hero-content.p-3.w-full.text-left.justify-between.flex-col(class="lg:flex-row lg:items-center lg:gap-6 sm:p-4 lg:p-3")
      // Левая колонка: приветствие, статистика, кнопка — по левому
      // краю (w-full гасит центрирование hero-content на мобиле)
      .flex-1.w-full
        template(v-if="progressReady")
          // Уровень и XP — самой первой строкой: на мобильных (до lg)
          // самая мотивирующая информация (уровень, полоса, XP, остаток
          // до следующего уровня) видна без прокрутки — жаловались, что
          // полоса уровня лежала в GameCard внизу дашборда, под кольцами.
          // На десктопе (lg+) скрыта — полоса уровня остаётся в GameCard,
          // дашборд не дублирует её и сохраняет один экран
          GameLevelStrip(class="lg:hidden mb-1.5" :progress="progress")
          h1.font-bold.text-primary(class="text-2xl lg:text-2xl sm:text-3xl") {{ t('dash.greeting') }}
          p.mt-1(class="text-base-content/60 lg:whitespace-nowrap")
            | {{ t('dash.stats.wordsTotal', { n: levelWordCount }) }} ·
            | {{ t('dash.stats.phrasesTotal', { n: formatPhrases(phrases.total, locale) }) }}
          // Личный счётчик: сколько фраз ТЫ уже можешь сказать от
          // выученных слов. До готовности heavy-чанка место строки
          // занято (invisible) — кнопка не прыгает, когда счётчик
          // дорисовывается; когда стало ясно, что строки не будет
          // вовсе («0 фраз» новичка или все слова выучены), место
          // освобождается. «0 фраз» не показываем — не мотивирует
          p(v-if="phrasesYouReserved"
            class="mt-0.5 font-semibold text-secondary lg:whitespace-nowrap"
            :class="phrasesYouVisible ? '' : 'invisible'"
            :aria-hidden="phrasesYouVisible ? undefined : 'true'"
          )
            | {{ t('dash.stats.phrasesYou', { n: phrasesYou, w: phrasesYouWord }) }}
          NuxtLink.btn.btn-primary.mt-2.btn-sm(class="lg:btn-md" :to="continueTo") {{ continueLabel }}
        template(v-else)
          // Скелетон левой колонки: те же строки и высоты, что выше
          // (полоса уровня 40px — только мобила, заголовок 32/36px,
          // две строки 24px с теми же отступами, кнопка 32px / lg 48px)
          .skeleton.h-10.w-full(class="lg:hidden mb-1.5")
          .skeleton.h-8.w-44(class="sm:w-56 sm:h-9")
          .skeleton.h-6.w-72.mt-1
          .skeleton.h-6.w-56(class="mt-0.5")
          .skeleton.h-8.w-36.mt-1.rounded-full(class="lg:h-12")

      // Правая зона героя: кольцо дневной цели — ПО ЦЕНТРУ своей зоны,
      // серия дней — у правого края. Кольцо скрывается переключателем
      // «Цель дня на главной» (Настройки, settings.goalRingOn): без
      // кольца серия центрируется, кнопка и приветствие не сдвигаются
      .flex.items-center.w-full.gap-3.mt-2(class="lg:flex-1 lg:mt-0" :class="goalRingOn ? '' : 'justify-center'")
        template(v-if="goalRingOn")
          .flex-1.flex.justify-center
            // Дневная цель: кольцо «ответов сегодня / цель» — всегда видно,
            // пока включено (и на 0/20 — кольцо само мотивирует заняться сегодня)
            GoalRing(
              v-if="progressReady"
              class="anim-pop"
              :count="todayAnswers"
              :goal="goal"
              :label="goalDone ? t('dash.goalDone') : t('dash.goal')"
            )
            .flex.flex-col.items-center(v-else class="gap-0.5")
              .skeleton.rounded-full.size-18
              .skeleton.h-4.w-16
        // Серия дней: бейдж появляется СО ВТОРОГО дня подряд —
        // «1 день подряд» на первый день выглядит странно. До того
        // место занято (invisible внутри виджета): кольцо цели не
        // сдвигается, когда бейдж появляется
        StreakWidget(v-if="progressReady" class="anim-pop" :style="{ '--anim-i': 1 }" :streak="streak")
        .skeleton.h-11.w-36.rounded-xl.shrink-0(v-else)


  // Уровень и тепловая карта занятий: полоса «ещё N XP до уровня»
  // (эффект близости цели) + карта в стиле GitHub («не разрывай
  // картину»). На десктопе (lg+) карточка живёт в ПРАВОЙ колонке
  // дашборда — рядом с кольцом цели дня в герое (просьба:
  // «на десктопе тепловую карту расположи рядом с целью дня»);
  // на мобильном (до lg) — сразу под карточками повторения,
  // выше колец частей речи, к которым раньше лежала длинная
  // дорога (просьба: «тепловую карту на мобильных подними выше»).
  // После чтения прогресса: до него — пустые нули на карте
  GameCard(v-if="progressReady" :progress="progress")
  div(class="lg:items-center lg:content-start lg:grid lg:grid-cols-1")
    template(v-if="progressReady")
      // Повторение: слова «в процессе» — карточка только когда есть что повторять
      NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.block.anim-rise(to="/practice" :style="{ '--anim-i': 1 }" v-if="reviewCount > 0")
        .card-body(class="flex-row justify-between items-center gap-2 p-3 sm:p-4 lg:p-2.5")
          h2.card-title.text-sm {{ t('dash.review', { n: reviewCount, w: reviewWord }) }}
          span.btn.btn-primary.btn-sm {{ t('dash.reviewStart') }}

      // Карточки «Повторения» (SRS): к показу сегодня — просроченные и новые
      NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.block.anim-rise(to="/review" :style="{ '--anim-i': 2 }" v-if="srsDue > 0")
        .card-body(class="flex-row justify-between items-center gap-2 p-3 sm:p-4 lg:p-2.5")
          h2.card-title.text-sm {{ t('dash.srsDue', { n: srsDue }) }}
          span.btn.btn-primary.btn-sm {{ t('dash.reviewStart') }}

      // Экзамен: строгая проверка уровня (после карточек повторения —
      // повторение полезнее, экзамен — контрольная работа)
      NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.block.anim-rise(to="/exam" :style="{ '--anim-i': 3 }")
        .card-body(class="flex-row justify-between items-center gap-2 p-3 sm:p-4 lg:p-2.5")
          h2.card-title.text-sm.flex.items-center.gap-2
            AppIcon(name="medal" class="text-primary text-base")
            | {{ t('dash.exam') }}
          span.btn.btn-ghost.btn-sm {{ t('dash.examHint') }}
    template(v-else)
      .card.bg-base-100.shadow-sm.border.border-base-300.mb-2
        .card-body(class="flex-row justify-between items-center gap-2 p-3 sm:p-4 lg:p-2.5")
          .skeleton.h-5.w-40
          .skeleton.h-8.w-28.rounded-full.shrink-0
      .card.bg-base-100.shadow-sm.border.border-base-300.mb-2
        .card-body(class="flex-row justify-between items-center gap-2 p-3 sm:p-4 lg:p-2.5")
          .skeleton.h-5.w-36
          .skeleton.h-8.w-28.rounded-full.shrink-0
      .card.bg-base-100.shadow-sm.border.border-base-300.mb-2
        .card-body(class="flex-row justify-between items-center gap-2 p-3 sm:p-4 lg:p-2.5")
          .skeleton.h-5.w-44
          .skeleton.h-8.w-32.rounded-full.shrink-0

// Прогресс по частям речи: кольца. Когда текущий уровень выучен
// целиком — вместо «колец на 100%» заголовок-сообщение («Ты выучил
// все слова» / «Следующий уровень»), а кольца уходят под спойлер.
// НА МОБИЛЬНЫХ секция целиком скрывается, когда всё выучено (запрос
// пользователя): кольца на 100% без дела съедают пол-экрана телефона,
// а место полезнее отдать практике и достижениям. На десктопе (lg+)
// секция остаётся как была — спойлер с кольцами
section.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.anim-rise(
  :class="levelDone ? 'hidden lg:block' : ''"
)
  // Один экран на десктопе: компактный ряд колец — узкие поля,
  // заголовок text-sm, кольца 56px (size-14) вместо 64px
  .card-body(class="p-3 sm:p-4 lg:p-2.5")
    template(v-if="!levelDone")
      h2.card-title.text-lg(class="lg:text-sm") {{ t('dash.progressByPos') }}
      .grid.grid-cols-3(class="gap-x-2 gap-y-3 lg:gap-y-2 sm:grid-cols-6 lg:grid-cols-11 mt-1 lg:mt-0.5")
        template(v-if="heavy")
          // Кольцо — кнопка: клик открывает список слов этой части речи
          // (словарь кольца по урокам). Курсор и подсветка границы —
          // аффорданс нажатия; клавиатура — Enter/Пробел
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
        // Следующий уровень: уроки A2 включаются на странице «Уроки»
        NuxtLink.btn.btn-ghost.btn-sm(v-if="!a2Done" to="/lessons") {{ t('dash.posNextLevelCta') }}
      // Кольца под спойлером: уровень выучен — каждое кольцо на 100%
      .collapse.collapse-arrow.border.border-base-300.rounded-xl(class="bg-base-200/40 mt-1")
        input(type="checkbox")
        .collapse-title.text-sm.font-medium(class="py-2.5 min-h-0") {{ t('dash.progressByPos') }}
        .collapse-content(class="px-1 py-2")
          .grid.grid-cols-3(class="gap-x-2 gap-y-3 lg:gap-y-2 sm:grid-cols-6 lg:grid-cols-11")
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

    // Список слов кольца: слова выбранной части речи по урокам
    // (группами), со статусом каждого и озвучкой. Закрытие снимает
    // openedPos — v-if размонтирует модалку
    PosWordsModal(
      v-if="openedPos"
      :key="openedPos"
      :pos="openedPos"
      :progress="progress"
      @close="openedPos = null"
    )

// ============================================================
// Нижняя зона дашборда: на десктопе (lg+) три колонки в один ряд —
// «выучите слово» (5/12), практика (3/12), достижения (4/12).
// Так весь дашборд помещается в один экран: кольца частей речи
// выше идут компактным рядом, секции не наслаиваются столбиком.
// Если проекций нет (уровень выучен) — колонка исчезает, практика
// и достижения делят её ширину (5/12 и 7/12). На мобильном — стек.
// ============================================================
div(class="lg:gap-2 lg:grid lg:grid-cols-12")
  // Возможности «выучишь — будешь знать»: скрываются при выученном
  // уровне — вместо «выучите слово» остаётся практика фраз (карточка
  // ниже); проекций нет — секция исчезает, заголовок не висит над
  // пустой сеткой
  section.mb-2.anim-rise(v-if="oppsVisible" class="lg:col-span-5 lg:mb-0")
    .flex.items-center.justify-between.mb-1
      h2.text-lg.font-semibold(class="lg:text-sm") {{ t('dash.opportunities') }}
      NuxtLink.btn.btn-ghost.btn-sm(to="/opportunities") {{ t('dash.opportunitiesMore') }}
    .grid.grid-cols-1(class="gap-2 md:grid-cols-3 lg:grid-cols-1")
      template(v-if="heavy")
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
      template(v-else)
        .card.bg-base-100.shadow-sm.border.border-base-300(v-for="i in 3" :key="`opp-ph-${i}`")
          .card-body.p-3.gap-1
            .skeleton.h-7(class="w-3/4")
            .skeleton.h-5.w-full
            .skeleton.h-4(class="w-1/2")

  // Практика речи (волна 3): диалоги и переводчик мыслей
  section.mt-1.mb-2.anim-rise(:class="oppsVisible ? 'lg:col-span-3 lg:mb-0' : 'lg:col-span-5 lg:mb-0'")
    h2.text-lg.font-semibold.mb-3(class="lg:text-sm") {{ t('dash.speakTitle') }}
    .grid.grid-cols-1(class="gap-2 md:grid-cols-2 lg:grid-cols-1")
      NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.block(
        to="/dialogues"
        class="hover:shadow-md hover:border-primary transition-colors"
      )
        .card-body(class="flex-row items-center gap-3 p-3")
          AppIcon(name="messages-square" class="text-primary text-2xl shrink-0")
          div
            h3.font-semibold.text-sm {{ t('dash.dialogues') }}
            p.text-xs(class="text-base-content/60") {{ t('dash.dialoguesHint') }}
      NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.block(
        to="/thoughts"
        class="hover:shadow-md hover:border-primary transition-colors"
      )
        .card-body(class="flex-row items-center gap-3 p-3")
          AppIcon(name="languages" class="text-primary text-2xl shrink-0")
          div
            h3.font-semibold.text-sm {{ t('dash.thoughts') }}
            p.text-xs(class="text-base-content/60") {{ t('dash.thoughtsHint') }}

  // Достижения + установка PWA
  section.anim-rise(:class="oppsVisible ? 'lg:col-span-4' : 'lg:col-span-7'")
    .flex.items-center.justify-between.mb-1
      h2.text-lg.font-semibold(class="lg:text-sm") {{ t('dash.badges') }}
      NuxtLink.btn.btn-ghost.btn-sm(to="/achievements") {{ t('dash.badgesAll') }}
    // 6 бейджей на мобильных (3 строки по 2 и по 3 на sm+), 12 на
    // десктопе (4 ряда по 3): лишние прячет hidden lg:block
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
        .card.bg-base-100.shadow-sm.border.border-base-300(v-for="i in 12" :key="`badge-ph-${i}`" :class="i > 6 ? 'hidden lg:block' : ''")
          .card-body.gap-1.items-center.text-center(class="p-2.5")
            .skeleton.rounded-full.size-9
            .skeleton.h-5(class="w-3/4")
            .skeleton.h-5.w-16.rounded-full
    // Установка PWA: предложение и инструкции — в плавающем баннере
    // AppPwaNotices (макет, все страницы): здесь дубли не нужны
</template>
