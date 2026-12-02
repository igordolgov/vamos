<script setup lang="ts">
// ============================================================
// pages/lessons/[id].vue — слова урока + проекция «что откроет».
// ============================================================
import { computed, onMounted, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { getLesson, lessonLevel } from '#shared/data/lessons'
import { theoryOf } from '#shared/data/lesson-theory'
import { wordsByLesson } from '#shared/data/words'
import { knownSet, opportunityFor } from '#shared/stats'
import { isWordKnown } from '#shared/types'
import WordCard from '~/components/WordCard.vue'
import EmptyState from '~/components/EmptyState.vue'

const route = useRoute()
const t = useT()
const {progress, ensureLoaded, setWordStar} = useProgress()
onMounted(() => {
  void ensureLoaded()
})

const lessonNumber = computed(() => Number(route.params.id) || 1)
const lesson = computed(() => getLesson(lessonNumber.value))
const words = computed(() => wordsByLesson(lessonNumber.value))
const known = computed(() => knownSet(progress.value))
// Шпаргалка урока: короткая теория перед словами
const theory = computed(() => theoryOf(lessonNumber.value))
const theoryOpen = ref(true)

// Урок A2 при выключенном уровне: показываем подсказку вместо слов
const lockedByLevel = computed(() =>
  lessonLevel(lessonNumber.value) === 'a2' && (progress.value.settings.level ?? 'a1') !== 'a2',
)

const knownCount = computed(() => words.value.filter((w) => known.value.has(w.id)).length)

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
  // Закрепление урока: практика только по словам этого урока
  NuxtLink.btn.btn-primary.btn-sm(v-if="lesson && !lockedByLevel" :to="`/practice?lesson=${lesson.number}`")
    AppIcon(name="target" class="inline-block mr-1.5 align-[-0.15em]")
    | {{ t('lessons.practice') }}

template(v-if="lesson && lockedByLevel")
  h1.text-2xl.font-bold.text-primary № {{ lesson.number }} — {{ lesson.titleRu }}
  .alert.mt-3(class="bg-info/10 border border-info/40 text-sm")
    span {{ t('lessons.a2Locked') }}
  NuxtLink.btn.btn-primary.btn-sm.mt-2(to="/lessons") {{ t('lessons.back') }}

template(v-else-if="lesson")
  h1.text-2xl.font-bold.text-primary № {{ lesson.number }} — {{ lesson.titleRu }}
  p(class="mb-3 text-base-content/60")
    | {{ lesson.titleEs }} · {{ lesson.hintRu }} ·
    | {{ t('lessons.knownOf', { known: knownCount, total: words.length }) }}

  // Что этот урок откроет
  p(class="mb-2 text-secondary text-sm" v-if="lesson.unlocksFrom")
    AppIcon(name="zap" class="inline-block mr-1.5 align-[-0.15em]")
    | {{ t('lessons.unlockHint') }}: {{ lesson.unlocksFrom }}

  // Шпаргалка урока: короткая теория (как Guidebook, только компактнее)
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

  .grid.grid-cols-1(class="gap-2 lg:gap-3 md:grid-cols-2 lg:grid-cols-3")
    WordCard(
      v-for="card in cards"
      :key="card.word.id"
      :word="card.word"
      :status="card.status"
      :unlock="card.unlock"
      :starred="card.starred"
      @toggle-star="toggleStar(card.word.id, !card.starred)"
    )

EmptyState(v-else='' :text="t('words.empty')" icon="library")
</template>
