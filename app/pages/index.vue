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
//
// Десктоп (запрос пользователя: «на главной стало много пустого
// места — заполни полезной информацией по науке»): под строкой
// карточек действий — ДВЕ колонки. Слева «Ближайшие уроки»
// (дорожка уровня: планирование + эффект градиента цели —
// виден конец пути, у финиша ускоряются). Справа «Прогноз
// повторений» (интервальные повторения: видно, что и когда
// выйдет на повторение — распределённая практика) и практика
// речи. На мобильном обе зоны скрыты — экран остаётся спокойным.
// ============================================================
import { computed, onMounted, ref } from 'vue'
import { useT, useLocale } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { inProgressWords, srsDueCount } from '#shared/progress-core'
import { currentStreak, todayIso } from '#shared/streak'
import { dailyAnswers, dailyGoal } from '#shared/daily'
import { LESSONS, lessonsOfLevel, type LevelId } from '#shared/data/lessons'
import type { LessonProgress } from '#shared/stats'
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

// Карточки «Повторения» к сегодняшнему показу (просроченные + новые
// карточки выученных слов)
const srsDue = computed(() => srsDueCount(progress.value, Date.now()))

// ── «Слушать за рулём»: есть ли что проигрывать ──────────────
// Карточка-вход на /listen показывается только если у пользователя
// есть ХОТЯ БЫ ОДНА практикованная фраза — источник очереди
// buildListenQueue фильтрует progress.phrases по practiced > 0.
// Иначе — не показываем: клик вёл бы в EmptyState (как у новичка,
// который ещё не дошёл до сборки фраз).
const hasListenMaterial = computed(() =>
  Object.values(progress.value.phrases ?? {}).some((p) => (p.practiced ?? 0) > 0),
)

// Дневная цель: ответов сегодня / цель (кольцо в приветствии).
// Ответы = практика и карточки «Повторения» — см. shared/daily.ts
const todayAnswers = computed(() => dailyAnswers(progress.value.daily))
const goal = computed(() => dailyGoal(progress.value.settings))
const goalDone = computed(() => todayAnswers.value >= goal.value)

// Подпись чипа «Сегодня» с правильным склонением:
// «1 ответ сегодня» / «2 ответа сегодня» / «5 ответов сегодня»
const todayLabel = computed(() =>
  locale.value === 'es'
    ? todayAnswers.value === 1
      ? 'respuesta hoy'
      : 'respuestas hoy'
    : pluralRu(todayAnswers.value, ['ответ сегодня', 'ответа сегодня', 'ответов сегодня']),
)

// Кольцо дневной цели: по умолчанию ВЫКЛЮЧЕНО (внешний аудит UI/UX:
// «0/20» давит, включение — только в Настройках → «Цель дня на
// главной»). Скрытие чисто визуальное: цель по-прежнему считается,
// серия дней и статистика не меняются; контроль остаётся у пользователя.
// Без кольца серия дней центрируется в его зоне
const goalRingOn = computed(() => progress.value.settings.goalRingOn ?? false)

// Правая зона героя видна, когда есть ЧТО показывать: кольцо цели,
// серия дней (со второго дня) или ответы за сегодня. Пустая зона на
// мобиле не рисуется вовсе (запрос пользователя: убрать пустоту),
// на десктопе остаётся — там в ней чип «Сегодня: N ответов»
const sideVisible = computed(() => goalRingOn.value || streak.value >= 2 || todayAnswers.value > 0)

// Прогресс по урокам уровня (тяжёлая статистика). Первый непройденный
// урок — заголовок героя и адрес кнопки «Продолжить»
const lessons = computed<LessonProgress[]>(() =>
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

// ── Дорожка уроков (десктоп) ─────────────────────────────────
// От первого непройденного урока — 12 плиток: планирование сессии
// и эффект градиента цели (виден конец уровня — ускоряешься у
// финиша). Выученный уровень — сообщение и кнопка в Практику
const ROADMAP_TILES = 12
const roadmapStart = computed(() => {
  const idx = lessons.value.findIndex((l) => l.known < l.total)
  return idx === -1 ? Math.max(0, lessons.value.length - ROADMAP_TILES) : idx
})
const roadmapLessons = computed(() =>
  lessons.value.slice(roadmapStart.value, roadmapStart.value + ROADMAP_TILES),
)

function isLessonDone(l: LessonProgress): boolean {
  return l.total > 0 && l.known >= l.total
}

// Классы плитки дорожки: пройдена — зелёная кромка, текущая —
// терракотовая (совпадает с кнопкой «Продолжить»), остальные — тихие
function tileClass(l: LessonProgress): string {
  if (isLessonDone(l)) return 'border-success/30 bg-success/5'
  return l.number === nextLesson.value.number
    ? 'border-primary/60 bg-primary/5'
    : 'border-base-300 bg-base-200/40 hover:border-primary/50'
}

// ── Прогноз повторений (десктоп) ─────────────────────────────
// Интервальные повторения: сколько карточек выйдет по расписанию
// в каждый из ближайших 7 дней (просроченные — в «Сегодня»)
const forecast = computed(() => (heavy.value ? heavy.value.stats.srsForecast(progress.value) : null))
const forecastMax = computed(() => (forecast.value ? Math.max(...forecast.value.days, 1) : 1))
const forecastWeek = computed(() => (forecast.value ? forecast.value.days.reduce((a, b) => a + b, 0) : 0))

// Подписи дней: короткие дни недели локали («пн», «lun»…); «сегодня»
// выделяется цветом в шаблоне. Полные слова не влезают в 7 колонок
const forecastLabels = computed<string[]>(() => {
  const fmt = new Intl.DateTimeFormat(locale.value === 'es' ? 'es-ES' : 'ru-RU', { weekday: 'short' })
  const base = new Date()
  base.setHours(12, 0, 0, 0)
  return Array.from({ length: 7 }, (_, i) =>
    fmt.format(new Date(base.getTime() + i * 86_400_000)),
  )
})
</script>

<template lang="pug">
//- ============================================================
//- Спокойный дашборд: герой → одна строка карточек действий →
//- (десктоп) дорожка уроков + прогноз повторений + практика речи.
//- Скелетоны и контент живут в ОДНОЙ разметке — контейнеры не
//- пересоздаются, высоты слотов совпадают, страница не «прыгает»
//- ни при чтении localStorage, ни при догрузке heavy.
//- ============================================================
div(:aria-busy="!progressReady")
  //- ── Герой: «Продолжить урок» + «Выбрать урок» ──────────────
  section.hero.bg-base-100.rounded-2xl.shadow-sm.border.border-base-300.mb-2.anim-rise
    .hero-content.p-3.w-full.text-left.justify-between.flex-col(class="lg:flex-row lg:items-center lg:gap-6 sm:p-4 lg:p-5 lg:py-2")
      //- Левая колонка: полоса уровня, урок, кнопки — по левому краю
      .flex-1.w-full
        template(v-if="progressReady")
          //- Полоса уровня теперь и на десктопе: тепловая карта с её
          //- дублем уехала на /progress, дублировать нечего
          GameLevelStrip(:progress="progress" class="mb-1.5")
          p.text-xs.uppercase.mt-1(class="text-base-content/60 tracking-widest") {{ t('dash.eyebrow') }}
          h1.font-bold.text-primary(class="mt-0.5 text-2xl sm:text-3xl") {{ heroTitle }}
          p.mt-1.text-sm(class="text-base-content/60 sm:text-base lg:whitespace-nowrap") {{ heroMeta }}
          //- Главная кнопка одна; «Выбрать урок» — тихая вторая
          .flex.flex-wrap.gap-2.mt-3
            NuxtLink.btn.btn-primary.btn-sm(class="lg:btn-md" :to="continueTo") {{ continueLabel }}
            NuxtLink.btn.btn-ghost.btn-sm(class="lg:btn-md" to="/lessons") {{ t('dash.chooseLesson') }}
          //- Выучено слов уровня — мелко, под кнопками (аудит: цифры —
          //- «и то мелко»). До готовности heavy место занято (invisible),
          //- кнопки не прыгают; новичку ноль не показываем
          p.text-sm.mt-2(v-if="!isNovice" class="text-base-content/60" :class="heavy ? '' : 'invisible'")
            | {{ t('dash.stats.words', { n: wordsKnown }) }}
        template(v-else)
          //- Скелетон левой колонки: те же строки и высоты, что выше
          .skeleton.h-10.w-full(class="mb-1.5")
          .skeleton.h-4.w-32(class="mt-1")
          .skeleton.h-9.w-72(class="mt-1")
          .skeleton.h-6.w-56(class="mt-1")
          .skeleton.h-8.w-64.mt-3.rounded-full(class="lg:h-12")
          .skeleton.h-8.w-36.mt-3.rounded-full(class="lg:h-12")
          .skeleton.h-5.w-40(class="mt-2")

      //- Правая зона героя: кольцо дневной цели (по умолчанию скрыто),
      //- серия дней — со второго дня, чип «Сегодня: N ответов» — когда
      //- больше нечего показать. На мобиле пустая зона не рисуется
      //- (запрос пользователя: убрать пустоту под кнопками)
      .flex.items-center.w-full.gap-3.mt-2(
        class="lg:flex-1 lg:mt-0"
        :class="sideVisible ? (goalRingOn ? '' : 'justify-center') : 'hidden lg:flex lg:justify-center'"
      )
        template(v-if="progressReady")
          .flex-1.flex.justify-center(v-if="goalRingOn")
            //- Дневная цель: кольцо «ответов сегодня / цель» — только
            //- если пользователь включил его в Настройках
            GoalRing(
              v-if="goalRingOn"
              class="anim-pop"
              :count="todayAnswers"
              :goal="goal"
              :label="goalDone ? t('dash.goalDone') : t('dash.goal')"
            )
            .flex.flex-col.items-center(v-else class="gap-0.5")
              .skeleton.rounded-full.size-18
              .skeleton.h-4.w-16
          //- Серия дней: бейдж появляется СО ВТОРОГО дня подряд —
          //- до того место занято (invisible внутри виджета)
          StreakWidget(v-if="streak >= 2" class="anim-pop" :style="{ '--anim-i': 1 }" :streak="streak")
          //- Чип «Сегодня»: правая зона героя не пустует (десктоп),
          //- нейтральный самоконтроль — сколько ответов принесено сегодня
          .flex.items-center.gap-2.rounded-xl.px-3.py-2.border(
            v-if="!goalRingOn && streak < 2"
            class="bg-base-100 border-base-300"
          )
            AppIcon(name="calendar" class="text-primary text-xl shrink-0")
            .flex.flex-col.leading-none
              b.text-md.tabular-nums {{ todayAnswers }}
              span.text-xs(class="mt-0.5 text-base-content/60") {{ todayLabel }}
        template(v-else)
          .skeleton.h-11.w-36.rounded-xl.shrink-0

  //- ── Карточки действий: одна строка, одно действие на карточку ──
  //- «Повторение» и «Карточки» появляются только когда есть что
  //- повторять; «Слушать за рулём» — когда есть практикованные
  //- фразы (источник очереди /listen); «Экзамен» и «Прогресс» — всегда
  .grid.grid-cols-1(class="gap-2 sm:grid-cols-2 lg:grid-cols-3 mb-2")
    template(v-if="progressReady")
      //- Повторение: слова «в процессе» — карточка только когда есть что повторять.
      //- Ведёт в ЦЕЛЕВУЮ сессию по этим словам (?pool=progress)
      NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.block.anim-rise(
        to="/practice?pool=progress"
        :style="{ '--anim-i': 1 }"
        v-if="reviewCount > 0"
        class="hover:shadow-md hover:border-primary transition-colors"
      )
        .card-body(class="flex-row justify-between items-center gap-2 p-3")
          h2.card-title.text-sm {{ t('dash.review', { n: reviewCount }) }}
          span.btn.btn-primary.btn-sm {{ t('dash.reviewStart') }}

      //- Карточки «Повторения» (SRS): просроченные + новые к показу сегодня
      NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.block.anim-rise(
        to="/review"
        :style="{ '--anim-i': 2 }"
        v-if="srsDue > 0"
        class="hover:shadow-md hover:border-primary transition-colors"
      )
        .card-body(class="flex-row justify-between items-center gap-2 p-3")
          h2.card-title.text-sm {{ t('dash.srsDue', { n: srsDue }) }}
          span.btn.btn-primary.btn-sm {{ t('dash.reviewStart') }}

      //- ФИКС: «Слушать за рулём» — пассивный аудио-режим (страница /listen).
      //- Показывается только если есть практикованные фразы (источник
      //- очереди buildListenQueue — progress.phrases с practiced > 0).
      //- Новичку и пользователю без сборок карточка не показывается: иначе
      //- клик вёл бы в EmptyState. Карточка-вход — те же стили, что у
      //- «Экзамена»/«Прогресса»: NuxtLink → .card, hover-эффект как у
      //- соседей, иконка слева в заголовке
      NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.block.anim-rise(
        to="/listen"
        :style="{ '--anim-i': 3 }"
        v-if="hasListenMaterial"
        class="hover:shadow-md hover:border-primary transition-colors"
      )
        .card-body(class="flex-row justify-between items-center gap-2 p-3")
          h2.card-title.text-sm.flex.items-center.gap-2
            AppIcon(name="headphones" class="text-primary text-base shrink-0")
            span {{ t('dash.listen') }}
          span.btn.btn-primary.btn-sm {{ t('dash.listenStart') }}

      //- Экзамен: строгая проверка уровня. На мобиле две надписи —
      //- ПОЛОВИНЫ ШИРИНЫ каждая (grid-cols-2: flex-row сжимал их в одну
      //- уродливую строку); на десктопе карточка узкая (треть строки) —
      //- надписи СТОПКОЙ: заголовок с иконкой, под ним тихий ghost
      NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.block.anim-rise(
        to="/exam"
        :style="{ '--anim-i': 4 }"
        class="hover:shadow-md hover:border-primary transition-colors"
      )
        .card-body(class="lg:flex-col gap-2 lg:gap-1 grid grid-cols-2 p-3")
          h2.card-title.text-sm.flex.gap-2(class="min-w-0")
            AppIcon(name="medal" class="text-primary text-base shrink-0")
            span {{ t('dash.exam') }}
          span.btn.btn-ghost.btn-sm.ml-auto {{ t('dash.examHint') }}

      //- Прогресс: подробная статистика — отдельный экран (аудит:
      //- «статистика — отдельно и по запросу»)
      NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.block.anim-rise(
        to="/progress"
        :style="{ '--anim-i': 5 }"
        class="hover:shadow-md hover:border-primary transition-colors"
      )
        .card-body(class="flex-row justify-between items-center gap-2 p-3")
          h2.card-title.text-sm.flex.items-center.gap-2
            AppIcon(name="activity" class="text-primary text-base")
            | {{ t('dash.progressCard') }}
          span.btn.btn-ghost.btn-sm {{ t('dash.progressOpen') }}
    template(v-else)
      //- Скелетон: 5 карточек (максимум — Review + SRS + Listen + Exam +
      //- Progress), чтобы layout не прыгал при загрузке. Минимум 2
      //- (Exam + Progress) — но скелетон с 5 выглядит как «максимум»,
      //- реальное количество при чтении будет меньше — приемлемо
      .card.bg-base-100.shadow-sm.border.border-base-300(
        v-for="i in 5"
        :key="`act-ph-${i}`"
      )
        .card-body(class="flex-row justify-between items-center gap-2 p-3")
          .skeleton.h-5.w-40
          .skeleton.h-8.w-28.rounded-full.shrink-0

  //- ── Нижняя зона: дорожка уроков + прогноз повторений (десктоп),
  //-    практика речи (все экраны) ────────────────────────────────
  //- На мобиле обе «научные» колонки скрыты — экран остаётся
  //- спокойным, практика речи остаётся единственной секцией снизу
  .grid.grid-cols-1(class="lg:items-start gap-2 lg:grid-cols-[minmax(0,1fr)_18rem]")
    //- Дорожка уроков уровня: от первого непройденного — 12 плиток
    //- (планирование + градиент цели). Только десктоп
    section.card.bg-base-100.shadow-sm.border.border-base-300.anim-rise(
      class="hidden lg:block lg:row-span-2"
      :style="{ '--anim-i': 6 }"
    )
      .card-body(class="gap-2 p-3 lg:p-4 lg:py-2")
        .flex.items-center.justify-between(class="gap-2")
          h2.text-base.font-semibold(class="lg:text-sm") {{ t('dash.roadmapTitle') }}
          NuxtLink.btn.btn-ghost.btn-xs(to="/lessons") {{ t('dash.roadmapAll') }}
        p.text-xs(class="-mt-1 text-base-content/50") {{ t('dash.roadmapHint') }}
        template(v-if="!levelDone && roadmapLessons.length > 0")
          .grid.grid-cols-3(class="gap-2 xl:grid-cols-4")
            NuxtLink.block.rounded-xl.border(
              class="hover:shadow-sm p-2.5 transition-colors"
              v-for="l in roadmapLessons"
              :key="l.number"
              :to="`/lessons/${l.number}`"
              :class="tileClass(l)"
            )
              .flex.items-center.justify-between(class="gap-1")
                span.text-xs.font-semibold(class="text-base-content/60") № {{ l.number }}
                AppIcon(v-if="isLessonDone(l)" name="check" class="text-success text-sm shrink-0")
                span.text-xs.font-semibold.tabular-nums(v-else) {{ Math.round(l.ratio * 100) }}%
              p.text-xs.font-medium.leading-snug.mt-1(
                class="min-h-8 line-clamp-2"
                :title="locale === 'es' ? l.titleEs : l.titleRu"
              ) {{ locale === 'es' ? l.titleEs : l.titleRu }}
              .h-1.rounded-full.overflow-hidden(class="bg-base-300 mt-1.5")
                .h-full.rounded-full(
                  :class="isLessonDone(l) ? 'bg-success' : 'bg-primary'"
                  :style="{ width: `${Math.round(l.ratio * 100)}%` }"
                )
              span.text-xs.mt-1.block(class="text-base-content/50") {{ t('lessons.knownOf', { known: l.known, total: l.total }) }}
        .flex.items-center.justify-between.gap-2.flex-wrap(v-else-if="levelDone")
          p.text-sm(class="text-base-content/60") {{ t('dash.roadmapLevelDone') }}
          NuxtLink.btn.btn-primary.btn-sm(to="/practice") {{ t('dash.continuePhrases') }}
        .grid.grid-cols-3(class="gap-2 xl:grid-cols-4" v-else)
          .skeleton.h-28.rounded-xl(v-for="i in 8" :key="`rm-ph-${i}`")

    //- Прогноз повторений: сколько карточек выйдет по расписанию
    //- в ближайшие 7 дней (интервальные повторения). Только десктоп
    section.card.bg-base-100.shadow-sm.border.border-base-300.anim-rise(
      class="hidden lg:block lg:col-start-2 lg:row-start-1"
      :style="{ '--anim-i': 7 }"
    )
      .card-body(class="gap-2 p-3 lg:p-4 lg:py-2")
        h2.text-base.font-semibold(class="lg:text-sm") {{ t('dash.forecastTitle') }}
        p.text-xs(class="-mt-1 text-base-content/50") {{ t('dash.forecastHint') }}
        template(v-if="forecast")
          .flex.items-end(class="gap-1.5")
            .flex-1.flex.flex-col.items-center(
              v-for="(n, i) in forecast.days"
              :key="`fc-${i}`"
              class="gap-1 min-w-0"
            )
              span.text-xs.tabular-nums.leading-none(class="text-base-content/70") {{ n }}
              .w-full.h-12.flex.items-end
                .w-full.rounded-sm(
                  :class="n === 0 ? 'bg-base-300' : i === 0 ? 'bg-primary' : 'bg-primary/45'"
                  :style="{ height: n === 0 ? '3px' : `${Math.max(Math.round((n / forecastMax) * 100), 12)}%` }"
                )
              span.w-full.text-center.leading-none(class="text-[11px] text-base-content/50") {{ forecastLabels[i] }}
          .flex.items-center.justify-between.text-xs(class="text-base-content/60")
            span {{ t('dash.forecastWeek', { n: forecastWeek }) }}
            span(v-if="forecast.later > 0") {{ t('dash.forecastLater', { n: forecast.later }) }}
        template(v-else)
          .flex.items-end(class="gap-1.5")
            .flex-1.flex.flex-col.items-center(class="gap-1" v-for="i in 7" :key="`fc-ph-${i}`")
              .skeleton.h-3.w-4
              .skeleton.w-full.h-12
              .skeleton.h-3.w-8
          .skeleton.h-4.w-40

    //- Практика речи: диалоги и переводчик мыслей. На мобиле — секция
    //- внизу (как раньше), на десктопе — правая колонка нижней зоны
    section.anim-rise(
      class="lg:col-start-2 lg:row-start-2"
      :style="{ '--anim-i': 8 }"
    )
      h2.text-base.font-semibold(class="lg:text-sm") {{ t('dash.speakTitle') }}
      p.text-xs(class="mt-0.5 text-base-content/50") {{ t('dash.speakHint') }}
      .grid.grid-cols-1(class="gap-2 md:grid-cols-2 lg:grid-cols-1 mt-2")
        NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.block(
          to="/dialogues"
          class="hover:shadow-md hover:border-primary transition-colors"
        )
          .card-body(class="flex-row items-center gap-3 p-3")
            AppIcon(name="messages-square" class="text-primary text-2xl shrink-0")
            div(class="min-w-0")
              h3.font-semibold.text-sm {{ t('dash.dialogues') }}
              p.text-xs(class="text-base-content/60") {{ t('dash.dialoguesHint') }}
        NuxtLink.card.bg-base-100.shadow-sm.border.border-base-300.block(
          to="/thoughts"
          class="hover:shadow-md hover:border-primary transition-colors"
        )
          .card-body(class="flex-row items-center gap-3 p-3")
            AppIcon(name="languages" class="text-primary text-2xl shrink-0")
            div(class="min-w-0")
              h3.font-semibold.text-sm {{ t('dash.thoughts') }}
              p.text-xs(class="text-base-content/60") {{ t('dash.thoughtsHint') }}

  //- Установка PWA: предложение и инструкции — в плавающем баннере
  //- AppPwaNotices (макет, все страницы); подробная статистика — /progress
</template>
