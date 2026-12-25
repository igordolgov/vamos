<script setup lang="ts">
// ============================================================
// pages/phrases.vue — комбинаторный генератор фраз:
// фильтры по группе и варианту, пагинация, озвучка.
// Вкладка «Мои» — личная коллекция 👍-фраз: перевод, урок,
// озвучка и микрофон «Сказать» со счётчиком «произнесено вслух».
// ============================================================
import { computed, onMounted, ref, watch } from 'vue'
import { useT, useLocale } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { allTemplates } from '#shared/phrases/templates'
import { enumerateTemplate, countTemplate } from '#shared/phrases/engine'
import { knownSet, phraseStats, unlockKeys, myPhrases, type MinePhrase } from '#shared/stats'
import { spokenTotal } from '#shared/progress-core'
import { spokenMatchesAnswer } from '#shared/speech'
import { lessonLevel, LEVEL_ORDER, type LevelId } from '#shared/data/lessons'
import { useSpeechRecognition } from '~/composables/useSpeechRecognition'

const userLevel = computed<LevelId>(() => (progress.value.settings.level ?? 'a1') as LevelId)
import { PHRASE_GROUPS, KIND_LABELS } from '#shared/phrases/schema'
import type { PhraseGroup, PhraseKind } from '#shared/phrases/schema'
import PhraseRow from '~/components/PhraseRow.vue'
import PhraseConstructor from '~/components/PhraseConstructor.vue'
import UnlockKeyCard from '~/components/UnlockKeyCard.vue'
import EmptyState from '~/components/EmptyState.vue'

const t = useT()
const locale = useLocale()
const {progress, progressReady, ensureLoaded, bumpSpokenKey} = useProgress()
onMounted(() => {
  void ensureLoaded()
})

const PAGE_SIZE = 20
const page = ref(0)
const groupFilter = ref<PhraseGroup | 'all'>('all')
const kindFilter = ref<PhraseKind | 'all'>('all')
// Вкладки: «Все» — генератор, «Конструктор» — пошаговая сборка фразы,
// «Мои» — личная коллекция 👍
const tab = ref<'all' | 'build' | 'mine'>('all')

const known = computed(() => knownSet(progress.value))
const stats = computed(() => phraseStats(progress.value))
// Ключи: какими словами открываются пока запертые шаблоны
const keys = computed(() => unlockKeys(progress.value, 2, userLevel.value))

function fmt(n: number): string {
  return n.toLocaleString('ru-RU')
}

// ============================================================
// «Мои фразы»: личная коллекция. Индекс переводов строится
// только при открытии вкладки (полное перечисление доступных
// фраз — дорого) и кешируется по составу известных слов.
// ============================================================
const likedCount = computed(() => Object.keys(progress.value.likedPhrases ?? {}).length)
const spokenCount = computed(() => spokenTotal(progress.value))
const mine = computed<MinePhrase[]>(() =>
  progressReady.value && tab.value === 'mine' ? myPhrases(progress.value) : [],
)

// Речь: «Сказать» — произнести фразу из коллекции в микрофон;
// распознанный текст сверяется с эталоном (та же мягкая сверка,
// что в «Сборке фразы»). Совпало — счётчик «сказано вслух» +1.
const sayingKey = ref<string | null>(null)
/** Не совпавшие попытки: ключ фразы → что услышали (без штрафа) */
const missHeard = ref<Record<string, string>>({})
function toast(text: string, icon?: string) {
  const w = window as unknown as { __vamosToast?: (text: string, icon?: string) => void }
  w.__vamosToast?.(text, icon)
}

const speech = useSpeechRecognition({
  lang: 'es-MX',
  fallbackLang: 'es-ES',
  onFinal: (text) => acceptMineSpoken(text),
})
// Деструктурируем рефы: в шаблоне Vue разворачивает только связи
// верхнего уровня, а `speech.interim` — реф внутри обычного объекта
// (v-if от него всегда истинен)
const { supported: micSupported, listening: micListening, interim: micInterim, failed: micFailed, start: micStart, stop: micStop } = speech

function sayPhrase(p: MinePhrase) {
  if (micListening.value) {
    micStop()
    return
  }
  // предыдущие промахи этой фразы не важны — новая попытка
  const { [p.key]: _drop, ...rest } = missHeard.value
  missHeard.value = rest
  sayingKey.value = p.key
  micStart()
}

function acceptMineSpoken(text: string) {
  const key = sayingKey.value
  sayingKey.value = null
  if (!key) return
  const p = mine.value.find((x) => x.key === key)
  const es = p?.es ?? key
  if (spokenMatchesAnswer(text, [es])) {
    void bumpSpokenKey(key)
    toast(t('phrases.spokenToast'), 'mic')
  } else {
    missHeard.value = { ...missHeard.value, [key]: text }
  }
}

/** Строка состояния микрофона под карточкой (пока слушает/ошибка) */
const micStateText = computed(() => {
  if (micFailed.value === 'denied') return t('practice.micUnavailable')
  if (micFailed.value === 'network') return t('practice.micNetwork')
  if (micFailed.value === 'nospeech') return t('practice.micNoSpeech')
  if (micListening.value) return t('practice.micListening')
  return null
})

// Фильтр «вариант» (утвердительные/отрицания/вопросы): передаётся
// в движок — и подсчёт, и перечисление ведутся ТОЛЬКО по выбранным
// вариантам (раньше фильтр влиял лишь на выбор шаблона, а список
// оставался вперемешку — меню «не работало», жалоба пользователя)
const kindParam = computed<readonly PhraseKind[] | undefined>(() =>
  kindFilter.value === 'all' ? undefined : [kindFilter.value],
)

// Шаблон, соответствующий фильтрам и доступный по выученным словам.
// Предпочитаем первый шаблон, в котором РЕАЛЬНО есть фразы: у первых
// по порядку шаблонов счёт может быть 0 (нужны детерминаторы и т.п.),
// а фразы при этом открываются в более поздних шаблонах.
const activeTemplate = computed(() => {
  // Уровень: шаблоны уровней ВЫШЕ активного скрыты (сравнение LEVEL_ORDER,
  // см. lessons.ts)
  const maxOrder = LEVEL_ORDER[userLevel.value]
  const templates = allTemplates().filter((tpl) => LEVEL_ORDER[lessonLevel(tpl.lesson)] <= maxOrder)
  const eligible = templates.filter((tpl) => tpl.requires.every((id) => known.value.has(id)))
  const byGroup = eligible.filter((tpl) => groupFilter.value === 'all' || tpl.group === groupFilter.value)
  const byKind = byGroup.filter((tpl) => kindFilter.value === 'all' || tpl.variants.includes(kindFilter.value as never))
  // Конкретный вариант — без тихого отката к «всем вариантам»: если в
  // группе нет такого варианта, честно показываем пустое состояние
  const pool = kindFilter.value === 'all' ? byGroup : byKind
  return (
    pool.find((tpl) => countTemplate(tpl, known.value, kindParam.value) > 0) ??
    (kindFilter.value === 'all' ? pool[0] ?? eligible[0] ?? null : null)
  )
})

// Страница фраз выбранного шаблона (в выбранном варианте)
const pageData = computed(() => {
  const tpl = activeTemplate.value
  if (!tpl) return { phrases: [], total: 0 }
  return enumerateTemplate(tpl, known.value, page.value * PAGE_SIZE, PAGE_SIZE, kindParam.value)
})

watch([groupFilter, kindFilter], () => {
  page.value = 0
})

const kinds: Array<PhraseKind | 'all'> = ['all', 'aff', 'neg', 'yesno', 'qw']
const kindLabel = (k: PhraseKind | 'all') =>
  k === 'all' ? t('phrases.kindAll') : KIND_LABELS[k][locale.value === 'es' ? 'es' : 'ru']
</script>

<template lang="pug">
h1.text-2xl.font-bold.text-primary {{ t('phrases.title') }}
p(class="mb-2 text-base-content/60")
  | {{ t('phrases.subtitle', { known: fmt(stats.known), total: fmt(stats.total) }) }}

// Вкладки: «Все» (генератор) / «Конструктор» (пошаговая сборка) / «Мои» (личная коллекция 👍)
.tabs.tabs-boxed.w-fit.mb-3
  button.tab.tab-sm(:class="tab === 'all' ? 'tab-active' : ''" @click="tab = 'all'")
    | {{ t('phrases.tabAll') }}
  button.tab.tab-sm(:class="tab === 'build' ? 'tab-active' : ''" @click="tab = 'build'")
    | {{ t('phrases.constrTab') }}
  button.tab.tab-sm(:class="tab === 'mine' ? 'tab-active' : ''" @click="tab = 'mine'")
    | {{ t('phrases.tabMine') }}
    span.badge.badge-sm.badge-secondary.ml-1 {{ likedCount }}

// ======================= Вкладка «Мои фразы» =======================
template(v-if="tab === 'mine'")
  // Скелетон: коллекция зависит от прогресса (и индекс переводов
  // строится при первом открытии) — до готовности показываем строки
  .flex.flex-col(v-if="!progressReady" class="gap-1.5 lg:gap-2 lg:grid lg:grid-cols-2 xl:grid-cols-3" aria-busy="true")
    .card.bg-base-100.shadow-sm.border.border-base-300(class="p-2.5" v-for="i in 5" :key="i")
      .flex.items-start.justify-between.gap-2
        .min-w-0.flex-1
          .skeleton.h-5(class="w-2/3")
          .skeleton.h-4(class="mt-1 w-1/2")
        .skeleton.h-8.w-8.rounded-full.shrink-0

  template(v-else-if="mine.length")
    // Счётчики коллекции: сколько фраз и сколько уже сказано вслух
    p(class="mb-2 text-sm text-base-content/60")
      | {{ t('phrases.mineTotal', { n: mine.length, m: fmt(spokenCount) }) }}

    .flex.flex-col(class="gap-1.5 lg:gap-2 lg:grid lg:grid-cols-2 xl:grid-cols-3")
      .card.bg-base-100.shadow-sm.border.border-base-300.anim-rise(
        v-for="(p, i) in mine"
        :key="p.key"
        :style="{ '--anim-i': Math.min(i, 8) }"
        class="p-2.5"
        :class="p.spoken > 0 ? 'border-success/40' : ''"
      )
        .flex.items-start.justify-between.gap-2
          .min-w-0
            .font-semibold.text-primary.flex.items-center.gap-2.flex-wrap
              span.break-words {{ p.es }}
              SpeakButton(:text="p.es" :label="t('phrases.listen')")
            .text-sm(v-if="p.ru" class="mt-0.5 text-base-content/70") {{ p.ru }}
            .flex.flex-wrap.items-center.gap-1(class="mt-1")
              span.badge.badge-ghost.badge-sm(v-if="p.lesson") {{ t('opps.lesson', { n: p.lesson }) }}
              span.badge.badge-sm(
                v-if="p.kind"
                :class="p.kind === 'neg' ? 'badge-error badge-outline' : 'badge-ghost'"
              ) {{ KIND_LABELS[p.kind][locale === 'es' ? 'es' : 'ru'] }}
              // Счётчик «произнесено вслух» — зелёный, когда > 0
              span.badge.badge-sm(
                v-if="p.spoken > 0"
                class="badge-outline badge-success"
              ) {{ t('phrases.spokenBadge', { n: p.spoken }) }}
          // «Сказать»: микрофон — произнесите фразу сами
          button.btn.btn-sm(
            v-if="micSupported"
            :class="sayingKey === p.key ? 'btn-error text-white' : 'btn-outline'"
            :aria-label="t('phrases.say')"
            :title="t('phrases.say')"
            @click="sayPhrase(p)"
          )
            AppIcon(name="mic")
        // Живая обратная связь микрофона: слушаю / промах с текстом
        .text-xs.mt-1(v-if="sayingKey === p.key")
          p(class="text-base-content/60") {{ micStateText }}
          p(v-if="micInterim" class="text-base-content/80 italic") «{{ micInterim }}»
        .text-xs.mt-1(v-if="missHeard[p.key]")
          p(class="text-base-content/70")
            | {{ t('practice.micHeard') }}: «{{ missHeard[p.key] }}» — {{ t('practice.micNotAnswer') }}
          button.btn.btn-ghost.btn-xs(class="mt-0.5" @click="sayPhrase(p)")
            AppIcon(name="mic" class="mr-1")
            | {{ t('practice.micRetry') }}

  EmptyState(v-else :text="t('phrases.mineEmpty')" icon="thumbs-up")

// ======================= Вкладка «Конструктор» =======================
template(v-else-if="tab === 'build'")
  PhraseConstructor

// ======================= Вкладка «Все фразы» =======================
template(v-else)
  // Фильтры
  .flex.flex-wrap.gap-2.mb-2
    select.select.select-bordered.select-sm.w-full(class="sm:w-52" v-model="groupFilter")
      option(value="all") {{ t('phrases.groupAll') }}
      option(v-for="g in PHRASE_GROUPS" :key="g" :value="g") {{ g }}
    select.select.select-bordered.select-sm.w-full(class="sm:w-48" v-model="kindFilter")
      option(v-for="k in kinds" :key="k" :value="k") {{ kindLabel(k) }}

  // Скелетон списка фраз: активный шаблон и его счётчик зависят от
  // выученных слов — до загрузки прогресса список «прыгает» из пустого
  // состояния в заполненный
  .flex.flex-col(v-if="!progressReady" class="gap-1.5 lg:gap-2 lg:grid lg:grid-cols-3 xl:grid-cols-4" aria-busy="true")
    .card.bg-base-100.shadow-sm.border.border-base-300(class="p-2.5" v-for="i in 8" :key="i")
      .flex.items-start.justify-between.gap-2
        .min-w-0.flex-1
          .skeleton.h-5(class="w-2/3")
          .skeleton.h-4(class="mt-1 w-1/2")
        .skeleton.h-5.w-14.rounded-full
    .skeleton.h-9.w-44.mt-3.rounded-md

  template(v-else-if="activeTemplate && pageData.total > 0")
    p(class="mb-2 text-xs text-base-content/50")
      | {{ activeTemplate.id }} · {{ t('phrases.total', { n: fmt(pageData.total) }) }}

    // Страница фраз
    .flex.flex-col(class="gap-1.5 lg:gap-2 lg:grid lg:grid-cols-3 xl:grid-cols-4")
      PhraseRow.anim-rise(
        v-for="(p, i) in pageData.phrases"
        :key="p.key"
        :style="{ '--anim-i': Math.min(i, 8) }"
        :es="p.es"
        :ru="p.ru"
        :kind="p.kind"
      )

    // Пагинация
    .join.mt-3.w-fit(v-if="pageData.total > PAGE_SIZE")
      button.join-item.btn.btn-sm(:disabled="page === 0" @click="page--") ←
      button.join-item.btn.btn-sm.btn-ghost {{ page + 1 }}
      button.join-item.btn.btn-sm(:disabled="(page + 1) * PAGE_SIZE >= pageData.total" @click="page++") →

  template(v-else)
    // Выбранный вариант в группе не собирается — честное сообщение
    // вместо подсказки «выучите слова» (слова тут не при чём)
    EmptyState(
      v-if="kindFilter !== 'all' && !activeTemplate"
      :text="t('phrases.kindEmpty')"
      icon="message-circle"
    )
    template(v-else)
      // Подсказка: какие слова откроют фразы (когда список пуст)
      .card.bg-base-100.shadow-sm.border.border-base-300(class="mb-2" v-if="keys.length")
        .card-body(class="gap-2 p-3 sm:p-4")
          h2.card-title.text-base {{ t('phrases.keysTitle') }}
          p(class="text-sm text-base-content/60") {{ t('phrases.keysIntro') }}
          .grid.grid-cols-1(class="gap-2 lg:gap-3 md:grid-cols-2")
            UnlockKeyCard(
              v-for="k in keys"
              :key="k.words.map((w) => w.id).join('+')"
              :unlock="k"
            )
      EmptyState(:text="t('phrases.empty')" icon="message-circle")
</template>
