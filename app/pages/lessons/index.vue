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
const {progress, progressReady, ensureLoaded, setProgressSetting} = useProgress()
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
  // Переключатель уровня: A1 — база, A2 — продолжение (скелетон —
  // до загрузки прогресса выбранный уровень неизвестен)
  .join.join-sm.border.border-base-300.rounded-lg.overflow-hidden(role="group" :aria-label="t('lessons.level')" v-if="progressReady")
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
  .skeleton.h-9.w-24.rounded-lg(v-else='')

p(class="text-base-content/60 mb-2") {{ shownLevel === 'a1' ? t('lessons.subtitle') : t('lessons.subtitleA2') }}

// Сетка уроков: карточки с прогрессом — только после чтения прогресса,
// иначе SSR рисует нулевые проценты, а после загрузки они «прыгают».
// На десктопе 5–8 колонок: уроков десятки (A1 — 39) — узкая сетка
// растягивала страницу в длинный столбик и оставляла пустые поля
.grid.grid-cols-2(v-if="progressReady" class="md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7 2xl:grid-cols-8 gap-2 lg:gap-2")
  LessonCard.anim-rise(
    v-for="(lesson, i) in lessonsMeta"
    :key="lesson.number"
    :style="{ '--anim-i': Math.min(i, 8) }"
    :number="lesson.number"
    :title-ru="lesson.titleRu"
    :title-es="lesson.titleEs"
    :hint-ru="lesson.hintRu"
    :known="lessons.find((l) => l.number === lesson.number)?.known ?? 0"
    :total="lessons.find((l) => l.number === lesson.number)?.total ?? 0"
  )

// Скелетон сетки уроков — той же раскладки
.grid.grid-cols-2(v-else='' aria-busy="true" class="md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7 2xl:grid-cols-8 gap-2 lg:gap-2")
  .card.bg-base-100.shadow-sm.border.border-base-300.h-full(v-for="i in 12" :key="i")
    .card-body.p-3(class="gap-1.5")
      .flex.items-center.justify-between
        .skeleton.h-6.w-14
        .skeleton.rounded-full.size-10
      .skeleton.h-5(class="w-3/4")
      .skeleton.h-3.w-full
      .skeleton.h-1.w-full
      .skeleton.h-3(class="w-1/2")

p(class="text-sm text-base-content/50 mt-3" v-if="progressReady") {{ t('dash.stats.words', { n: totalKnown }) }}
.skeleton.h-4.w-44.mt-3(v-else='')
</template>
