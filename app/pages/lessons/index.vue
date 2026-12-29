<script setup lang="ts">
// ============================================================
// lessons.vue — список уроков с прогрессом.
//
// УРОВНИ: A1 (уроки 1–39) доступен всегда; старшие — по переключателю
// (A1/A2/B1/B2, цикл по LEVELS). Выбор хранится в прогрессе
// (settings.level): в A2-уроках — прошедшее время, сравнения,
// здоровье, транспорт, одежда; пока уровень не включён, его
// уроки и слова не показываются и не попадают в практику.
// Уровни без уроков (B1/B2 до наполнения) деактивированы в
// переключателе — появятся сами, когда LESSONS дорастёт
// ============================================================
import { computed, onMounted, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { progressByLessons } from '#shared/stats'
import { lessonsOfLevel, LEVELS, type LevelId } from '#shared/data/lessons'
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
const totalWords = computed(() => lessons.value.reduce((acc, l) => acc + l.total, 0))

// Прыжок на уровень: почти все слова уровня незнакомы (< 15%) —
// человек, скорее всего, перепрыгнул сюда (или только включил уровень).
// Подсказываем механику зачёта: сдать урок с проверкой или отметить
// выученным без неё, и даём кнопку первого урока (запрос пользователя:
// «хотя бы предупредить/сообщить о том, что было в этом уроке/курсе» —
// состав уровня уже в подзаголовке, здесь — доля известного и путь)
const knownShare = computed(() => (totalWords.value > 0 ? totalKnown.value / totalWords.value : 0))
const firstLessonNumber = computed(() => lessonsMeta.value[0]?.number ?? 0)
const showJumpHint = computed(() => progressReady && lessonsMeta.value.length > 0 && knownShare.value < 0.15)

const lessonsMeta = computed(() => lessonsOfLevel(shownLevel.value))

// Уровень наполнен? Пустые уровни деактивируются в переключателе
// (подпись серым, клик невозможен) — вместо пустой сетки на экране
function hasLessons(lvl: LevelId): boolean {
  return lessonsOfLevel(lvl).length > 0
}

// Подзаголовок уровня: ключи i18n lessons.subtitle (a1) / subtitleA2 /
// subtitleB1 / subtitleB2
const subtitleKey = computed(() => {
  if (shownLevel.value === 'a1') return 'lessons.subtitle'
  if (shownLevel.value === 'a2') return 'lessons.subtitleA2'
  return `lessons.subtitle${shownLevel.value.toUpperCase()}`
})
</script>

<template lang="pug">
.flex.items-center.justify-between.gap-2.flex-wrap
  h1.text-2xl.font-bold.text-primary {{ t('lessons.title') }}
  //- Переключатель уровня: цикл по LEVELS (A1…B2); уровни без уроков
  //- деактивированы. Скелетон — до загрузки прогресса выбранный уровень
  //- неизвестен
  .join.join-sm.border.border-base-300.rounded-lg.overflow-hidden(role="group" :aria-label="t('lessons.level')" v-if="progressReady")
    button.join-item.btn.btn-sm(
      v-for="lvl in LEVELS" :key="lvl"
      :class="shownLevel === lvl ? 'btn-primary' : 'btn-ghost'"
      :disabled="!hasLessons(lvl)"
      :value="lvl"
      @click="onLevel"
    ) {{ lvl.toUpperCase() }}
  .skeleton.h-9.w-24.rounded-lg(v-else='')

p(class="text-base-content/60 mb-2") {{ t(subtitleKey) }}

//- Прыжок на уровень: доля известных слов уровня мала — человек
//- перепрыгнул сюда (или только включил уровень). Подсказка механики
//- зачёта + кнопка первого урока; исчезает сама, когда слова выучены
.alert.mt-1.mb-2(v-if="showJumpHint" class="bg-info/10 py-2 border border-info/40 flex flex-col gap-1.5")
  span.text-sm {{ t('lessons.jumpHint', { known: totalKnown, total: totalWords }) }}
  div
    NuxtLink.btn.btn-outline.btn-xs(:to="`/lessons/${firstLessonNumber}`")
      AppIcon(name="rocket" class="inline-block mr-1 align-[-0.15em]")
      | {{ t('lessons.jumpFirst') }} · №{{ firstLessonNumber }}

//- Сетка уроков: карточки с прогрессом — только после чтения прогресса,
//- иначе SSR рисует нулевые проценты, а после загрузки они «прыгают».
//- На десктопе 5–8 колонок: уроков десятки (A1 — 39) — узкая сетка
//- растягивала страницу в длинный столбик и оставляла пустые поля
.grid.grid-cols-2(v-if="progressReady && lessonsMeta.length" class="md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7 2xl:grid-cols-8 gap-2 lg:gap-2")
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

//- Страховка: уровень выбран, но уроков ещё нет (в норме переключатель
//- деактивирует пустые уровни — это состояние экзотическое: старый
//- прогресс с уровнем, из которого уроки удалили)
p.alert.mt-2(v-if="progressReady && !lessonsMeta.length" class="bg-info/10 border border-info/40 text-sm")
  span {{ t('lessons.levelEmpty') }}

//- Скелетон сетки уроков — той же раскладки
.grid.grid-cols-2(v-else-if="!progressReady" aria-busy="true" class="md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7 2xl:grid-cols-8 gap-2 lg:gap-2")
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
