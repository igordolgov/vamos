<script setup lang="ts">
// ============================================================
// pages/words.vue — словарь: фильтры по частям речи, поиск,
// статусы и проекции «выучишь — узнаешь».
// ============================================================
import { computed, onMounted, ref, watch } from 'vue'
import { useT, useLocale } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { ALL_WORDS, POS_LABELS } from '#shared/data/words'
import { lessonLevel, LEVEL_ORDER, type LevelId } from '#shared/data/lessons'
import { knownSet, opportunityFor } from '#shared/stats'
import { isWordKnown } from '#shared/types'
import type { PartOfSpeech } from '#shared/types'
import WordCard from '~/components/WordCard.vue'
import EmptyState from '~/components/EmptyState.vue'

const t = useT()
const locale = useLocale()
const {progress, progressReady, ensureLoaded, setWordStar} = useProgress()
onMounted(() => {
  void ensureLoaded()
})

const search = ref('')
const posFilter = ref<PartOfSpeech | 'all'>('all')

// Показываем словарь порциями: все 384 карточки сразу тяжёлые
// для мобильного рендера — остальные открываются по «Показать ещё»
const WORDS_PAGE = 60
const limit = ref(WORDS_PAGE)
watch([search, posFilter], () => {
  limit.value = WORDS_PAGE
})

const posOptions = (Object.keys(POS_LABELS) as PartOfSpeech[]).map((pos) => ({
  pos,
  label: POS_LABELS[pos][locale.value === 'es' ? 'es' : 'ru'],
}))

const known = computed(() => knownSet(progress.value))

// Уровень: слова старших уровней видны только после включения уровня
// (settings.level) — сравнение LEVEL_ORDER, см. lessons.ts
const userLevel = computed<LevelId>(() => progress.value.settings.level ?? 'a1')

const filtered = computed(() =>
  ALL_WORDS.filter((w) => {
    if (posFilter.value !== 'all' && w.pos !== posFilter.value) return false
    if (LEVEL_ORDER[lessonLevel(w.lesson)] > LEVEL_ORDER[userLevel.value]) return false
    if (search.value) {
      const q = search.value.toLowerCase()
      const haystack = [w.es, w.esAlt?.join(' ') ?? '', w.ru.join(' ')].join(' ').toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  }),
)

const cards = computed(() =>
  filtered.value.slice(0, limit.value).map((w) => {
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

// «Уже знал» из словаря: пометка знания слова. Слово считается
// выученным — включается во фразы, как пройденное в уроках
function toggleStar(id: string, starred: boolean) {
  setWordStar(id, starred)
  if (starred) {
    const w = window as unknown as { __vamosToast?: (text: string, icon?: string) => void }
    w.__vamosToast?.(t('practice.starToast'), 'sparkle')
  }
}
</script>

<template lang="pug">
h1.text-2xl.font-bold.text-primary {{ t('words.title') }}
p(class="text-base-content/60 mb-2") {{ t('words.subtitle', { n: ALL_WORDS.length }) }}

//- Фильтры: на телефоне во всю ширину (44px тап-таргет, легко попасть),
//- на десктопе — компактные исходные ширины
.flex.flex-wrap.gap-2.mb-2(class="sm:flex-nowrap")
  input.input.input-bordered.input-sm.w-full(class="sm:w-40" v-model="search" :placeholder="t('words.search')" type="search")
  select.select.select-bordered.select-sm.w-full(class="sm:w-56" v-model="posFilter")
    option(value="all") {{ t('words.filterAll') }}
    option(v-for="o in posOptions" :key="o.pos" :value="o.pos") {{ o.label }}

//- Карточки: статусы зависят от прогресса — рисуем после загрузки,
//- до того — скелетон той же сетки. На десктопе 4–5 колонок —
//- словарь из сотен слов не растягивается в длинную узкую колонку
.grid.grid-cols-1(v-if="progressReady" class="md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2 lg:gap-2")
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

.grid.grid-cols-1(v-else='' aria-busy="true" class="md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2 lg:gap-2")
  .card.bg-base-100.shadow-sm.border.border-base-300(v-for="i in 6" :key="i")
    .card-body.p-3(class="gap-1.5")
      .flex.items-center.gap-2
        .skeleton.h-6.w-28
        .skeleton.rounded-full.size-8.ml-auto
      .skeleton.h-4(class="w-2/3")
      .skeleton.h-3(class="w-1/2")
      .skeleton.h-5.w-20.rounded-full

//- «Показать ещё» — когда фильтр находит больше карточек, чем показано
.w-full.mt-2(v-if="progressReady && filtered.length > limit")
  p(class="text-xs text-base-content/50 mb-1")
    | {{ t('words.shownOf', { shown: cards.length, total: filtered.length }) }}
  button.btn.btn-outline.btn-sm.w-full(@click="limit += WORDS_PAGE")
    | {{ t('words.showMore') }}

EmptyState(v-if="progressReady && cards.length === 0" :text="t('words.empty')" icon="search")
</template>
