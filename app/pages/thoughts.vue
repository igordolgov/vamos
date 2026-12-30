<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, computed } from 'vue'
import { useT } from '~/composables/useI18n'

const t = useT()

const query = ref('')
const excluded = ref(new Set<string>())
const results = ref<Array<{ es: string; ru: string; lesson: string; group: string }>>([])
const searching = ref(false)
const searched = ref(false)

let timer: ReturnType<typeof setTimeout> | null = null

const queryWords = computed(() =>
  query.value.trim().split(/\s+/).filter(Boolean)
)

function chipList(): string[] {
  // TODO: замените на реальную реализацию, если она есть в композабле
  return queryWords.value
}

function cacheKey(words: string[], excludedSet: Set<string>): string {
  // TODO: замените на реальную реализацию
  return words.filter(w => !excludedSet.has(w)).join(' ')
}

const cache = new Map<string, typeof results.value>()

function ensureIndex() {
  // TODO: замените на реальную реализацию (например, из useNuxtApp())
  return null
}

const api = ref<any>(null)

function doSearch() {
  if (!api.value || !query.value.trim()) return
  const words = chipList()
  if (!words.length) return
  const key = cacheKey(words, excluded.value)
  const cached = cache.get(key)
  if (cached) {
    results.value = cached
    searched.value = true
    return
  }
  const ix = ensureIndex()
  if (ix) {
    const res = api.value.searchThought(ix, query.value, 24, excluded.value)
    cache.set(key, res)
    results.value = res
    searched.value = true
  }
}

function toggleWord(w: string) {
  if (excluded.value.has(w)) excluded.value.delete(w)
  else excluded.value.add(w)
  void doSearch()
}

function deleteWord(w: string) {
  excluded.value.delete(w)
  void doSearch()
}

watch(query, () => {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    excluded.value = new Set()
    void doSearch()
  }, 300)
})

onMounted(() => {
  timer = setTimeout(() => {
    excluded.value = new Set()
    void doSearch()
  }, 300)
})

onUnmounted(() => {
  if (timer) clearTimeout(timer)
})
</script>

<template lang="pug">
//- Десктоп: поиск на всю ширину контейнера, выдача — сеткой 3–4
//- колонки: узкая колонка max-w-2xl оставляла две трети ширины
//- пустыми, а результаты листались длинным столбиком
div.max-w-2xl(class="lg:max-w-none")
  h1.text-2xl.font-bold.text-primary {{ t('th.title') }}
  p(class="mb-3 text-base-content/60") {{ t('th.subtitle') }}

  form.flex.gap-2.mb-2(@submit.prevent="doSearch()")
    div.relative.flex-1
      input.input.input-bordered.w-full.pr-9(
        v-model="query"
        type="text"
        :placeholder="t('th.placeholder')"
        autocomplete="off"
        autocapitalize="none"
        spellcheck="false"
        :aria-label="t('th.queryLang')"
      )
      //- Крестик очистки внутри поля
      button(
        v-if="query"
        type="button"
        :aria-label="t('th.clear')"
        class="inline-flex top-1/2 right-2 absolute justify-center items-center hover:bg-base-content/10 rounded-full w-6 h-6 text-base-content/70 hover:text-base-content transition-colors -translate-y-1/2 anim-pop"
        @click="query = ''"
      ) ×

    button.btn.btn-primary(type="submit" :disabled="!api || !query.trim()")
      AppIcon(name="search" class="sm:mr-1")
      span(class="hidden sm:inline") {{ t('th.find') }}

  p.text-xs(class="mb-3 text-base-content/50") {{ t('th.hint') }}

  //- Слова запроса: клик — исключить слово из поиска / вернуть.
  //- Ищем только фразы, где оставшиеся слова есть ВМЕСТЕ
  template(v-if="searched && queryWords.length > 1")
    p.text-xs(class="mb-1 text-base-content/50") {{ t('th.chipsHint') }}
    div.flex.flex-wrap.gap-2.mb-3
      button.btn.btn-xs.anim-pop(
        v-for="(w, i) in queryWords"
        :key="w"
        type="button"
        :style="{ '--anim-i': Math.min(i, 6) }"
        :class="excluded.has(w) ? 'btn-ghost line-through opacity-50' : 'btn-outline btn-primary'"
        :aria-pressed="!excluded.has(w)"
        @click="toggleWord(w)"
      ) {{ w }}

  //- Индекс ещё строится / идёт поиск
  div.alert.mb-2(
    v-if="searching"
    class="bg-info/10 py-2 border border-info/40"
  )
    span.text-sm {{ t('th.searching') }}

  //- Результаты — каскадом, максимум 9 шагов задержки;
  //- на десктопе — сеткой 3–4 колонки
  template(v-else-if="results.length")
    p.font-semibold.mb-2 {{ t('th.results') }}
    div.flex.flex-col.gap-2(class="lg:gap-2 lg:grid lg:grid-cols-3 2xl:grid-cols-4")
      div.card.bg-base-100.shadow-sm.border.border-base-300.anim-rise(
        v-for="(h, i) in results"
        :key="h.es + h.ru"
        :style="{ '--anim-i': Math.min(i, 8) }"
      )
        div.card-body(class="gap-1 p-3")
          div.flex.items-center.gap-2.flex-wrap
            span.font-bold.text-lg {{ h.es }}
            SpeakButton(:text="h.es")
          p.text-sm(class="text-base-content/70") {{ h.ru }}
          div.flex.items-center.gap-2
            NuxtLink.text-xs.link.link-hover(
              :to="`/lessons/${h.lesson}`"
              class="text-primary"
            ) {{ t('reference.lesson') }} {{ h.lesson }}
            span.text-xs(class="text-base-content/50") {{ h.group }}

  //- Ничего не нашлось (после поиска)
  div.alert.mb-2(
    v-else-if="searched"
    class="bg-warning/10 py-2 border border-warning/40"
  )
    span.text-sm {{ t('th.empty') }}
</template>