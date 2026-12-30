<script setup lang="ts">
// ============================================================
// pages/thoughts.vue — «Переводчик мыслей» v4:
// мысль по-русски → фразы курса, которые её выражают.
// Поиск — shared/thought-search.ts (индекс выборки фраз
// генератора + ядро выживания, нечёткий поиск, дедупликация
// форм, ROUND-ROBIN конструкций). v4: показываем ТОЛЬКО фразы,
// где все значимые слова запроса ВМЕСТЕ; слова запроса — чипы
// над выдачей, клик исключает слово из поиска («где банк» −
// «где» → все фразы о банке). Поиск по инвертированному индексу
// (пересечение постингов) — быстрые повторные запросы; выдачи
// кэшируются, при вводе — автопоиск с debounce.
// Модуль тяжёлый (словарь + шаблоны): грузится лениво после
// первого рендера, индекс строится АСИНХРОННО В ФОНЕ сразу
// после монтирования (getThoughtIndexAsync — поток возвращается
// браузеру между группами шаблонов), к первому запросу обычно
// уже готов; если пользователь опередил — ждём завершения.
// Индекс кэшируется на двух уровнях: промис мемоизирован на
// уровне модуля (перемонтирование страницы не пересобирает), а
// собранный индекс снимком сохраняется в IndexedDB — первая
// загрузка следующей сессии читает готовый индекс вместо
// секундной сборки (жалоба «дикие тормоза» на странице).
// ============================================================
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useT } from '~/composables/useI18n'
import type { ThoughtHit, ThoughtIndex } from '#shared/thought-search'
import SpeakButton from '~/components/SpeakButton.vue'

const t = useT()

/** Ленивый API поиска (динамический импорт после монтирования) */
const api = ref<Awaited<typeof import('#shared/thought-search')> | null>(null)
let building: Promise<ThoughtIndex> | null = null

function ensureIndex(): Promise<ThoughtIndex> | null {
  if (!api.value) return null
  if (!building) building = api.value.getThoughtIndexAsync()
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
/** Слова последнего запроса (чипы), в порядке ввода без повторов */
const queryWords = ref<string[]>([])
/** Исключённые слова — клик по чипу переключает */
const excluded = ref<Set<string>>(new Set())
/** Кэш выдач: «запрос || исключённые» → результаты — переключение
 *  чипов и повторный запрос мгновенны */
const cache = new Map<string, ThoughtHit[]>()

/** Слова запроса в порядке ввода (нормализация — как в поиске) */
function chipList(): string[] {
  if (!api.value) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const w of api.value.normRu(query.value).split(' ')) {
    if (w && !seen.has(w)) {
      seen.add(w)
      out.push(w)
    }
  }
  return out
}

function cacheKey(words: string[], excl: Set<string>): string {
  return words.join(' ') + '||' + [...excl].sort().join(',')
}

async function doSearch() {
  const words = chipList()
  if (!api.value || words.length === 0) {
    results.value = []
    searched.value = false
    searching.value = false
    return
  }
  queryWords.value = words
  searched.value = true
  // Чипы слов, которых больше нет в запросе, — вне исключений
  const alive = new Set(words)
  for (const e of [...excluded.value]) if (!alive.has(e)) excluded.value.delete(e)
  const key = cacheKey(words, excluded.value)
  const cached = cache.get(key)
  if (cached) {
    results.value = cached
    searching.value = false
    return
  }
  searching.value = true
  results.value = []
  // Даём браузеру дорисовать «Готовлю поиск…» до ожидания сборки
  await nextTick()
  try {
    const ix = await ensureIndex()
    if (ix) {
      const res = api.value.searchThought(ix, query.value, 24, excluded.value)
      cache.set(key, res)
      results.value = res
    }
  } finally {
    searching.value = false
  }
}

/** Клик по чипу: исключить слово из поиска / вернуть обратно */
function toggleWord(w: string) {
  if (!queryWords.value.includes(w)) return
  if (excluded.value.has(w)) excluded.value.delete(w)
  else excluded.value.add(w)
  void doSearch()
}

// Автопоиск при вводе (debounce 300 мс); новый текст запроса —
// старые исключения неуместны. Таймер снимается при уходе со
// страницы — иначе отложенный поиск стартовал бы уже после размонтирования
let timer: ReturnType<typeof setTimeout> | null = null
watch(query, () => {
  if (timer) clearTimeout(timer)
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
      input.input.input-bordered.w-full.pr-10(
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
        class="inline-flex top-1/2 right-2 absolute justify-center items-center hover:bg-base-content/15 rounded-full hover:ring-1 hover:ring-base-content/20 w-7 h-7 text-base-content/70 hover:text-base-content transition-colors -translate-y-1/2 anim-pop"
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