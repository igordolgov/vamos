<script setup lang="ts">
// ============================================================
// lessons.vue — список уроков с прогрессом.
//
// УРОВНИ: A1 (уроки 1–39) доступен всегда; A2 (40+) —
// по переключателю «A1 / A2». Выбор хранится в прогрессе
// (settings.level): в A2-уроках — прошедшее время, сравнения,
// здоровье, транспорт, одежда; пока уровень не включён, его
// уроки и слова не показываются и не попадают в практику.
// ============================================================
import { computed, onMounted, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { progressByLessons } from '#shared/stats'
import { lessonsOfLevel, lessonLevel, type LevelId } from '#shared/data/lessons'
import LessonCard from '~/components/LessonCard.vue'

const t = useT()
const {progress, ensureLoaded, setProgressSetting} = useProgress()
onMounted(() => {
  void ensureLoaded()
})

// Текущий уровень: из настроек (a1 по умолчанию). ref-зеркало для
// переключателя — рендер не ждёт записи в прогресс
const level = computed<LevelId>(() => progress.value.settings.level ?? 'a1')
const shownLevel = ref<LevelId>(level.value)

function onLevel(e: Event) {
  const value = (e.target as HTMLInputElement).value as LevelId
  shownLevel.value = value
  setProgressSetting('level', value)
}

const lessons = computed(() => progressByLessons(progress.value, shownLevel.value))
const totalKnown = computed(() => lessons.value.reduce((acc, l) => acc + l.known, 0))

function isA2(levelId: LevelId): boolean {
  return levelId === 'a2'
}
const lessonsMeta = computed(() => lessonsOfLevel(shownLevel.value))
const lessonLevelOf = (n: number) => lessonLevel(n)
</script>

<template lang="pug">
.flex.items-center.justify-between.gap-2.flex-wrap
  h1.text-2xl.font-bold.text-primary {{ t('lessons.title') }}
  // Переключатель уровня: A1 — база, A2 — продолжение
  .join.join-sm.border.border-base-300.rounded-lg.overflow-hidden(role="group" :aria-label="t('lessons.level')")
    button.join-item.btn.btn-sm(
      :class="shownLevel === 'a1' ? 'btn-primary' : 'btn-ghost'"
      :value="'a1'"
      @click="onLevel"
    ) A1
    button.join-item.btn.btn-sm(
      :class="shownLevel === 'a2' ? 'btn-primary' : 'btn-ghost'"
      :value="'a2'"
      @click="onLevel"
    ) A2

p(class="text-base-content/60 mb-2") {{ shownLevel === 'a1' ? t('lessons.subtitle') : t('lessons.subtitleA2') }}

.grid.grid-cols-2(class="lg:grid-cols-3 xl:grid-cols-4 gap-2 lg:gap-3")
  LessonCard(
    v-for="lesson in lessonsMeta"
    :key="lesson.number"
    :number="lesson.number"
    :title-ru="lesson.titleRu"
    :title-es="lesson.titleEs"
    :hint-ru="lesson.hintRu"
    :known="lessons.find((l) => l.number === lesson.number)?.known ?? 0"
    :total="lessons.find((l) => l.number === lesson.number)?.total ?? 0"
  )

p(class="text-sm text-base-content/50 mt-3") {{ t('dash.stats.words', { n: totalKnown }) }}
</template>
