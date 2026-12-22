<script setup lang="ts">
// ============================================================
// pages/index.vue — спокойный дашборд: одно главное действие
// («Продолжить урок»), рядом «Выбрать урок» и 2–3 понятные цифры.
// Внешний аудит UI/UX: «на главном экране — одно действие,
// статистика — отдельно и по запросу». Со старого дашборда
// ушли на /progress (app/pages/progress.vue): «N возможных фраз»,
// кольца частей речи, тепловая карта, «выучишь слово — откроются
// фразы» и бейджи. Остались: герой урока, карточки действий
// (повторение / SRS / экзамен / прогресс) и практика речи.
// ============================================================
import { computed, onMounted, ref } from 'vue'
import { useT, useLocale } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { inProgressWords, srsDueCount } from '#shared/progress-core'
import { currentStreak, todayIso } from '#shared/streak'
import { dailyAnswers, dailyGoal } from '#shared/daily'
import { LESSONS, lessonsOfLevel, type LevelId } from '#shared/data/lessons'
import { pluralRu } from '#shared/i18n/plural'
import GameLevelStrip from '~/components/GameLevelStrip.vue'
import GoalRing from '~/components/GoalRing.vue'
import StreakWidget from '~/components/StreakWidget.vue'

const t = useT()
const locale = useLocale()
const { progress, progressReady, ensureLoaded } = useProgress()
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
  // Словарная статистика (сколько слов уровня выучено) — отдельным
  // чанком после первого рендера: дашборд появляется мгновенно даже
  // на медленной сети, цифра дорисовывается, как только чанк готов
  // (к повторному визиту он уже в прекеше)
  void import('#shared/stats').then((stats) => {
    heavy.value = { stats }
  })
})

// Ленивое API словарной статистики; до готовности дашборд
// показывает нули — они совпадают с SSR (прогресс всегда
// читается на клиенте)
const heavy = ref<{ stats: typeof import('#shared/stats') } | null>(null)

// Уровень A1 по умолчанию: слова A2 не считаются, пока уровень
// A2 не включён на странице уроков (settings.level)
const userLevel = computed<LevelId>(() => progress.value.settings.level ?? 'a1')

// Выучено слов уровня — единственная «словарная» цифра героя
const wordsKnown = computed(() => (heavy.value ? heavy.value.stats.knownWordsCount(progress.value, userLevel.value) : 0))

const streak = computed(() => currentStreak(progress.value))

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

// Кольцо дневной цели: по умолчанию ВЫКЛЮЧЕНО (внешний аудит UI/UX:
// «0/20» давит, включение — только в Настройках → «Цель дня на
// главной»). Скрытие чисто визуальное: цель по-прежнему считается,
// серия дней и статистика не меняются; контроль остаётся у пользователя.
// Без кольца серия дней центрируется в его зоне
const goalRingOn = computed(() => progress.value.settings.goalRingOn ?? false)

// Прогресс по урокам уровня (тяжёлая статистика). Первый непройденный
// урок — заголовок героя и адрес кнопки «Продолжить»
const lessons = computed(() =>
  heavy.value ? heavy.value.stats.progressByLessons(progress.value, userLevel.value) : [],
)
const nextLessonEntry = computed(
  () => lessons.value.find((l) => l.known < l.total) ?? lessons.value[lessons.value.length - 1] ?? null,
)
// Пока тяжёлая статистика не готова — первый урок уровня (легковесно)
const nextLesson = computed(() => nextLessonEntry.value ?? lessonsOfLevel(userLevel.value)[0] ?? LESSONS[0])

// Текущий уровень пройден целиком: все уроки уровня выучены —
// «Продолжить» открывает Практику (повторять выученное, а не
// перескакивать на последний урок)
const levelDone = computed(
  () => lessons.value.length > 0 && lessons.value.every((l) => l.total === 0 || l.known >= l.total),
)

// Кнопка «Продолжить»: непройденный урок, а при выученном
// уровне — сразу Практика
const continueTo = computed(() => (levelDone.value ? '/practice' : `/lessons/${nextLesson.value.number}`))

// Новичок, который запустил программу в первый раз: ни одного ответа
// и ни одного тронутого слова — вместо «Продолжить» показываем
// «Начать учёбу», а ноль выученных слов не показываем вовсе
const isNovice = computed(
  () => progress.value.answers.correct === 0 && Object.keys(progress.value.words).length === 0,
)

// Заголовок героя — КОНКРЕТНЫЙ УРОК (аудит: «Продолжить урок ·
// Местоимения и ser/estar»), новичку и выучившему уровень —
// приветствие (продолжать конкретный урок ещё нечего/уже нечего)
const heroTitle = computed(() =>
  isNovice.value || levelDone.value
    ? t('dash.greeting')
    : locale.value === 'es'
      ? nextLesson.value.titleEs
      : nextLesson.value.titleRu,
)

// Позиция урока в уровне: «Урок N из M»
const lessonPos = computed(() => {
  const m = lessons.value.length || lessonsOfLevel(userLevel.value).length
  if (!nextLessonEntry.value) return { n: 1, m }
  const idx = lessons.value.findIndex((l) => l.number === nextLessonEntry.value?.number)
  return { n: idx === -1 ? 1 : idx + 1, m }
})

// Подзаголовок героя: «Урок 3 из 40 · 5 из 17 слов урока»;
// уровень выучен — «Слова уровня выучены — закрепим во фразах»
const heroMeta = computed(() => {
  if (levelDone.value) return t('dash.levelDoneMeta')
  const pos = t('dash.lessonPos', lessonPos.value)
  return nextLessonEntry.value
    ? `${pos} · ${t('dash.lessonWords', { n: nextLessonEntry.value.known, m: nextLessonEntry.value.total })}`
    : pos
})

// Подпись кнопки-героя: новичку — «Начать учёбу»; когда уровень
// выучен и кнопка ведёт в Практику — «Тренировать фразы»
const continueLabel = computed(() =>
  isNovice.value ? t('dash.start') : levelDone.value ? t('dash.continuePhrases') : t('dash.continue'),
)
</script>

<template lang="pug">
// ============================================================
// Спокойный дашборд: герой → одна строка карточек действий →
// практика речи. Скелетоны и контент живут в ОДНОЙ разметке —
// контейнеры не пересоздаются, высоты слотов совпадают, страница
// не «прыгает» ни при чтении localStorage, ни при догрузке heavy.
// ============================================================
div(:aria-busy="!progressReady")
  // ── Герой: «Продолжить урок» + «Выбрать урок» ──────────────
  section.hero.bg-base-100.rounded-2xl.shadow-sm.border.border-base-300.mb-2.anim-rise
    .hero-content.p-3.w-full.text-left.justify-between.flex-col(class="sm:p-4 lg:p-4 lg:flex-row lg:items-center lg:gap-6")
      // Левая колонка: полоса уровня, урок, кнопки — по левому краю
      .flex-1.w-full
        template(v-if="progressReady")
          // Полоса уровня теперь и на десктопе: тепловая карта с её
          // дублем уехала на /progress, дублировать нечего
          GameLevelStrip(:progress="progress" class="mb-1.5")
          p.text-xs.uppercase.mt-1(class="tracking-widest text-base-content/60") {{ t('dash.eyebrow') }}
          h1.font-bold.text-primary(class="mt-0.5 text-2xl sm:text-3xl") {{ heroTitle }}
          p.mt-1.text-sm(class="sm:text-base text-base-content/60 lg:whitespace-nowrap") {{ heroMeta }}
          // Главная кнопка одна; «Выбрать урок» — тихая вторая
          .flex.flex-wrap.gap-2.mt-3
            NuxtLink.btn.btn-primary.btn-sm(class="lg:btn-md" :to="continueTo") {{ continueLabel }}
            NuxtLink.btn.btn-ghost.btn-sm(class="lg:btn-md" to="/lessons") {{ t('dash.chooseLesson') }}
          // Выучено слов уровня — мелко, под кнопками (аудит: цифры —
          // «и то мелко»). До готовности heavy место занято (invisible),
          // кнопки не прыгают; новичку ноль не показываем
          p.text-sm.mt-2(v-if="!isNovice" class="text-base-content/60" :class="heavy ? '' : 'invisible'")
            | {{ t('dash.stats.words', { n: wordsKnown }) }}
        template(v-else)
          // Скелетон левой колонки: те же строки и высоты, что выше
          .skeleton.h-10.w-full(class="mb-1.5")
          .skeleton.h-4.w-32(class="mt-1")
          .skeleton.h-9.w-72(class="mt-1")
          .skeleton.h-6.w-56(class="mt-1")
          .skeleton.h-8.w-64.mt-3.rounded-full(class="lg:h-12")
          .skeleton.h-8.w-36.mt-3.rounded-full(class="lg:h-12")
          .skeleton.h-5.w-40(class="mt-2")

      // Правая зона героя: кольцо дневной цели (по умолчанию скрыто)
      // — по центру своей зоны, серия дней — у правого края.
      // Без кольца серия центрируется, кнопки не сдвигаются
      .flex.items-center.w-full.gap-3.mt-2(class="lg:flex-1 lg:mt-0" :class="goalRingOn ? '' : 'justify-center'")
        template(v-if="goalRingOn")
          .flex-1.flex.justify-center
            // Дневная цель: кольцо «ответов сегодня / цель» — только
            // если пользователь включил его в Настройках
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
        // до того место занято (invisible внутри виджета)
        StreakWidget(v-if="progressReady" class="anim-pop" :style="{ '--anim-i': 1 }" :streak="streak")
        .skeleton.h-11.w-36.rounded-xl.shrink-0(v-else)

  // ── Карточки действий: одна строка, одно действие на карточку ──
  // «Повторение» и «Карточки» появляются только когда есть что
  // повторять; «Экзамен» и «Прогресс» — всегда
  .grid.grid-cols-1(class="gap-2 sm:grid-cols-2 lg:grid-cols-4 mb-2")
    template(v-if="progressReady")
      // Повторение: слова «в процессе» — карточка только когда есть что повторять
      NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.block.anim-rise(
        to="/practice"
        :style="{ '--anim-i': 1 }"
        v-if="reviewCount > 0"
      )
        .card-body(class="flex-row justify-between items-center gap-2 p-3")
          h2.card-title.text-sm {{ t('dash.review', { n: reviewCount, w: reviewWord }) }}
          span.btn.btn-primary.btn-sm {{ t('dash.reviewStart') }}

      // Карточки «Повторения» (SRS): просроченные + новые к показу сегодня
      NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.block.anim-rise(
        to="/review"
        :style="{ '--anim-i': 2 }"
        v-if="srsDue > 0"
      )
        .card-body(class="flex-row justify-between items-center gap-2 p-3")
          h2.card-title.text-sm {{ t('dash.srsDue', { n: srsDue }) }}
          span.btn.btn-primary.btn-sm {{ t('dash.reviewStart') }}

      // Экзамен: строгая проверка уровня. Две надписи — ПОЛОВИНЫ
      // ШИРИНЫ каждая (grid-cols-2): на мобильном flex-row сжимал
      // их в одну уродливую строку (запрос пользователя)
      NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.block.anim-rise(to="/exam" :style="{ '--anim-i': 3 }")
        .card-body(class="grid grid-cols-2 items-center gap-2 p-3")
          h2.card-title.text-sm.flex.items-center.gap-2(class="min-w-0")
            AppIcon(name="medal" class="text-primary text-base shrink-0")
            span {{ t('dash.exam') }}
          span.btn.btn-ghost.btn-sm {{ t('dash.examHint') }}

      // Прогресс: подробная статистика — отдельный экран (аудит:
      // «статистика — отдельно и по запросу»)
      NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.block.anim-rise(to="/progress" :style="{ '--anim-i': 4 }")
        .card-body(class="flex-row justify-between items-center gap-2 p-3")
          h2.card-title.text-sm.flex.items-center.gap-2
            AppIcon(name="activity" class="text-primary text-base")
            | {{ t('dash.progressCard') }}
          span.btn.btn-ghost.btn-sm {{ t('dash.progressOpen') }}
    template(v-else)
      .card.bg-base-100.shadow-sm.border.border-base-300(
        v-for="i in 4"
        :key="`act-ph-${i}`"
      )
        .card-body(class="flex-row justify-between items-center gap-2 p-3")
          .skeleton.h-5.w-40
          .skeleton.h-8.w-28.rounded-full.shrink-0

  // ── Практика речи: диалоги и переводчик мыслей ──────────────
  section.mb-2.anim-rise
    h2.text-lg.font-semibold.mb-3(class="lg:text-sm") {{ t('dash.speakTitle') }}
    .grid.grid-cols-1(class="gap-2 md:grid-cols-2")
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

  // Установка PWA: предложение и инструкции — в плавающем баннере
  // AppPwaNotices (макет, все страницы); подробная статистика — /progress
</template>
