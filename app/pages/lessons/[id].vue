<script setup lang="ts">
// ============================================================
// pages/lessons/[id].vue — слова урока + проекция «что откроет».
// ============================================================
import { computed, onMounted, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { getLesson, lessonLevel, LEVEL_ORDER, type LevelId } from '#shared/data/lessons'
import { theoryOf } from '#shared/data/lesson-theory'
import { wordsByLesson } from '#shared/data/words'
import { knownSet, opportunityFor } from '#shared/stats'
import { isWordKnown } from '#shared/types'
import WordCard from '~/components/WordCard.vue'
import EmptyState from '~/components/EmptyState.vue'

const route = useRoute()
const t = useT()
const {progress, progressReady, ensureLoaded, setWordStar} = useProgress()
onMounted(() => {
  void ensureLoaded()
})

const lessonNumber = computed(() => Number(route.params.id) || 1)
const lesson = computed(() => getLesson(lessonNumber.value))
const words = computed(() => wordsByLesson(lessonNumber.value))
const known = computed(() => knownSet(progress.value))
// Шпаргалка урока: короткая теория перед словами
const theory = computed(() => theoryOf(lessonNumber.value))
// Теория СВЁРНУТА по умолчанию (внешний аудит UI/UX: «грамматика —
// сворачиваемая, закрыта по умолчанию»): пользователь открывает урок
// за словами — грамматическая шпаргалка не должна отодвигать их под
// фолд. Открытие — один клик по карточке теории
const theoryOpen = ref(false)

// Урок уровня ВЫШЕ активного: показываем подсказку вместо слов
// (сравнение LEVEL_ORDER, не строк — 'a2'<'b1' по алфавиту, но B1 позже в курсе)
const lockedByLevel = computed(() => {
  const lvl = lessonLevel(lessonNumber.value)
  const active: LevelId = progress.value.settings.level ?? 'a1'
  return LEVEL_ORDER[lvl] > LEVEL_ORDER[active]
})
// Название уровня для замка («Урок относится к уровню A2 — включите…»)
const lockedLevelLabel = computed(() => lessonLevel(lessonNumber.value).toUpperCase())

const knownCount = computed(() => words.value.filter((w) => known.value.has(w.id)).length)

// Зачёт по уроку (/exam?lesson=N): кнопка «перепрыгнуть урок с проверкой»
// рядом с «Практикой по уроку»; бейдж — зачёт уже сдан (лучший %)
const lessonTest = computed(() => progress.value.lessonTests?.[String(lessonNumber.value)])
const unknownCount = computed(() => words.value.length - knownCount.value)

const cards = computed(() =>
  words.value.map((w) => {
    const wp = progress.value.words[w.id]
    // «Уже знал» — пользователь подтвердил знание: слово выучено
    const status = wp && isWordKnown(wp)
      ? ('known' as const)
      : wp?.correct
        ? ('progress' as const)
        : ('new' as const)
    const opp = opportunityFor(progress.value, w.id)
    return { word: w, status, unlock: opp ? opp.newPhrases : null, starred: !!wp?.star }
  }),
)

// «Уже знал» из словаря: с тостом — как на странице «Слова»
function toggleStar(id: string, starred: boolean) {
  setWordStar(id, starred)
  if (starred) {
    const win = window as unknown as { __vamosToast?: (text: string, icon?: string) => void }
    win.__vamosToast?.(t('practice.starToast'), 'sparkle')
  }
}
</script>

<template lang="pug">
.flex.items-center.justify-between.gap-2.mb-2
  NuxtLink.btn.btn-ghost.btn-sm.px-2(to="/lessons") ← {{ t('lessons.back') }}
  //- Правая группа: «Зачёт» (перепрыгнуть с проверкой) + бейдж сданного
  //- + «Практика по уроку». Зачёт скрыт, когда отмечать нечего (все слова
  //- известны) — тогда остаётся бейдж сданного, если он был
  .flex.items-center.gap-2(v-if="lesson && !lockedByLevel && progressReady")
    NuxtLink.btn.btn-outline.btn-sm(v-if="unknownCount > 0" :to="`/exam?lesson=${lesson.number}`")
      AppIcon(name="award" class="inline-block mr-1.5 align-[-0.15em]")
      | {{ t('lessons.testBtn') }}
    .badge.badge-success.badge-sm.gap-1(v-if="lessonTest?.passedAt")
      AppIcon(name="circle-check" class="text-xs")
      | {{ t('lessons.testBadge', { n: lessonTest.best }) }}
    NuxtLink.btn.btn-primary.btn-sm(:to="`/practice?lesson=${lesson.number}`")
      AppIcon(name="target" class="inline-block mr-1.5 align-[-0.15em]")
      | {{ t('lessons.practice') }}
  .skeleton.h-9.w-48(v-else='')

template(v-if="lesson && lockedByLevel")
  h1.text-2xl.font-bold.text-primary № {{ lesson.number }} — {{ lesson.titleRu }}
  .alert.mt-3(class="bg-info/10 border border-info/40 text-sm")
    span {{ t('lessons.levelLocked', { level: lockedLevelLabel }) }}
  NuxtLink.btn.btn-primary.btn-sm.mt-2(to="/lessons") {{ t('lessons.back') }}

template(v-else-if="lesson")
  h1.text-2xl.font-bold.text-primary № {{ lesson.number }} — {{ lesson.titleRu }}
  p(class="mb-3 text-base-content/60")
    | {{ lesson.titleEs }} · {{ lesson.hintRu }} ·
    | {{ t('lessons.knownOf', { known: knownCount, total: words.length }) }}

  //- Что этот урок откроет
  p(class="mb-2 text-secondary text-sm" v-if="lesson.unlocksFrom")
    AppIcon(name="zap" class="inline-block mr-1.5 align-[-0.15em]")
    | {{ t('lessons.unlockHint') }}: {{ lesson.unlocksFrom }}

  //- Шпаргалка урока: короткая теория (как Guidebook, только компактнее)
  .card.bg-base-100.shadow-sm.border.mb-3(v-if="theory" class="border-primary/30")
    button.card-body.cursor-pointer.text-left(class="gap-1 p-3 sm:p-4" @click="theoryOpen = !theoryOpen")
      .flex.items-center.justify-between.gap-2
        h2.card-title.text-base
          AppIcon(name="lightbulb" class="inline-block mr-1.5 text-primary align-[-0.15em]")
          | {{ t('lessons.theory') }}
        span(class="text-sm text-base-content/50") {{ theoryOpen ? '▲' : '▼' }}
    .px-4.pb-4.pt-0(v-if="theoryOpen")
      ul.list-disc.list-inside.text-sm.flex.flex-col.gap-1
        li(v-for="(point, i) in theory.points" :key="i") {{ point }}

  //- Карточки слов — после чтения прогресса: статусы «новое / в процессе /
  //- выучено» иначе меняются после загрузки и разметка прыгает.
  //- На десктопе 4–5 колонок: слова урока в 3 колонки давали 5+ рядов
  //- по ~210px — низ уходил за фолд даже на 1080p
  .grid.grid-cols-1(v-if="progressReady" class="gap-2 lg:gap-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5")
    WordCard.anim-rise(
      v-for="(card, i) in cards"
      :key="card.word.id"
      :style="{ '--anim-i': Math.min(i, 8) }"
      :word="card.word"
      :status="card.status"
      :unlock="card.unlock"
      :starred="card.starred"
      @toggle-star="toggleStar(card.word.id, !card.starred)"
    )

  //- Скелетон сетки слов
  .grid.grid-cols-1(v-else='' aria-busy="true" class="gap-2 lg:gap-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5")
    .card.bg-base-100.shadow-sm.border.border-base-300(v-for="i in 6" :key="i")
      .card-body.p-3(class="gap-1.5")
        .flex.items-center.gap-2
          .skeleton.h-6.w-28
          .skeleton.rounded-full.size-8.ml-auto
        .skeleton.h-4(class="w-2/3")
        .skeleton.h-3(class="w-1/2")
        .skeleton.h-5.w-20.rounded-full

EmptyState(v-else='' :text="t('words.empty')" icon="library")
</template>
