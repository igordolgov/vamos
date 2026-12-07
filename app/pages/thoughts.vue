<script setup lang="ts">
// ============================================================
// pages/thoughts.vue — «Переводчик мыслей» v2 (волна 3):
// мысль по-русски → фразы курса, которые её выражают.
// Поиск — shared/thought-search.ts (индекс выборки фраз
// генератора: семплы по всему словарю + полное ядро выживания,
// нечёткий поиск, дедупликация форм утверждение/отрицание/вопрос).
// Модуль тяжёлый (словарь + шаблоны): грузится лениво после
// первого рендера, индекс строится АСИНХРОННО В ФОНЕ сразу
// после монтирования (buildThoughtIndexAsync — поток возвращается
// браузеру между группами шаблонов), к первому запросу обычно
// уже готов; если пользователь опередил — ждём завершения.
// ============================================================
import { nextTick, onMounted, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import type { ThoughtHit, ThoughtIndex } from '#shared/thought-search'
import SpeakButton from '~/components/SpeakButton.vue'

const t = useT()

/** Ленивый API поиска (динамический импорт после монтирования) */
const api = ref<Awaited<typeof import('#shared/thought-search')> | null>(null)
let building: Promise<ThoughtIndex> | null = null

function ensureIndex(): Promise<ThoughtIndex> | null {
  if (!api.value) return null
  if (!building) building = api.value.buildThoughtIndexAsync()
  return building
}

onMounted(() => {
  void import('#shared/thought-search').then((m) => {
    api.value = m
    // Индекс строится в фоне сразу после загрузки страницы
    void ensureIndex()
  })
})

const query = ref('')
const searching = ref(false)
const searched = ref(false)
const results = ref<ThoughtHit[]>([])

async function doSearch() {
  if (!api.value || !query.value.trim()) return
  searching.value = true
  searched.value = true
  results.value = []
  // Даём браузеру дорисовать «Готовлю поиск…» до ожидания сборки
  await nextTick()
  try {
    const ix = await ensureIndex()
    if (ix) results.value = api.value.searchThought(ix, query.value)
  } finally {
    searching.value = false
  }
}
</script>

<template lang="pug">
div.max-w-2xl
  h1.text-2xl.font-bold.text-primary {{ t('th.title') }}
  p(class="text-base-content/60 mb-3") {{ t('th.subtitle') }}

  form.flex.gap-2.mb-2(@submit.prevent="doSearch()")
    input.input.input-bordered.w-full(
      v-model="query"
      type="text"
      :placeholder="t('th.placeholder')"
      autocomplete="off"
      autocapitalize="none"
      spellcheck="false"
      :aria-label="t('th.queryLang')"
    )
    button.btn.btn-primary(type="submit" :disabled="!api || !query.trim()")
      AppIcon(name="search" class="sm:mr-1")
      span(class="hidden sm:inline") {{ t('th.find') }}

  p.text-xs(class="text-base-content/50 mb-3") {{ t('th.hint') }}

  // Индекс ещё строится
  .alert.mb-2(v-if="searching" class="bg-info/10 py-2 border border-info/40")
    span.text-sm {{ t('th.searching') }}

  // Результаты
  template(v-else-if="results.length")
    p.font-semibold.mb-2 {{ t('th.results') }}
    .flex.flex-col.gap-2
      .card.bg-base-100.shadow-sm.border.border-base-300(
        v-for="h in results"
        :key="h.es + h.ru"
      )
        .card-body(class="gap-1 p-3")
          .flex.items-center.gap-2.flex-wrap
            span.font-bold.text-lg {{ h.es }}
            SpeakButton(:text="h.es")
          p.text-sm(class="text-base-content/70") {{ h.ru }}
          .flex.items-center.gap-2
            NuxtLink.text-xs.link.link-hover(
              :to="`/lessons/${h.lesson}`"
              class="text-primary"
            ) {{ t('reference.lesson') }} {{ h.lesson }}
            span.text-xs(class="text-base-content/50") {{ h.group }}

  // Ничего не нашлось (после поиска)
  .alert.mb-2(v-else-if="searched" class="bg-warning/10 py-2 border border-warning/40")
    span.text-sm {{ t('th.empty') }}
</template>
