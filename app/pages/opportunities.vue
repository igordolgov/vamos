<script setup lang="ts">
// ============================================================
// pages/opportunities.vue — «выучишь X → будешь знать Y».
// ============================================================
import { computed, onMounted } from 'vue'
import { useT } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { opportunities, groupOpportunity, phraseStats, unlockKeys, opportunityExamplesBulk, unlockExamples, knownSet } from '#shared/stats'
import { ALL_WORDS, POS_LABELS } from '#shared/data/words'
import type { PartOfSpeech } from '#shared/types'
import OpportunityCard from '~/components/OpportunityCard.vue'
import UnlockKeyCard from '~/components/UnlockKeyCard.vue'
import EmptyState from '~/components/EmptyState.vue'

const t = useT()
const {progress, progressReady, ensureLoaded} = useProgress()
onMounted(() => {
  void ensureLoaded()
})

const list = computed(() => opportunities(progress.value, 24))
const stats = computed(() => phraseStats(progress.value))
// Ключи: какие наборы слов откроют пока запертые шаблоны
const keys = computed(() => unlockKeys(progress.value, 4))

// Живые примеры «выучишь X → сможешь сказать …»: один проход
// по фронту шаблонов на весь список карточек (дешевле, чем на карточку).
// Считается только после загрузки прогресса — до того рисуется скелетон
const known = computed(() => knownSet(progress.value))
const examples = computed(() =>
  progressReady.value
    ? opportunityExamplesBulk(known.value, list.value.map((o) => o.word.id))
    : new Map<string, ReturnType<typeof unlockExamples>>(),
)
// Примеры для карточек-ключей: по набору нехватаемых слов
const keyExamples = computed(() =>
  progressReady.value
    ? keys.value.map((k) => unlockExamples(known.value, k.words.map((w) => w.id)))
    : [],
)

function fmt(n: number): string {
  return n.toLocaleString('ru-RU')
}

// Групповые проекции: выучить всю часть речи целиком
const groupOps = computed(() => {
  const posList = Object.keys(POS_LABELS) as PartOfSpeech[]
  return posList
    .map((pos) => {
      const words = ALL_WORDS.filter((w) => w.pos === pos)
      return { pos, label: POS_LABELS[pos], count: words.length, gain: groupOpportunity(progress.value, words) }
    })
    .filter((g) => g.gain > 0)
    .sort((a, b) => b.gain - a.gain)
    .slice(0, 6)
})
</script>

<template lang="pug">
h1.text-2xl.font-bold.text-primary {{ t('opps.title') }}
p(class="text-base-content/60 mb-2")
  | {{ t('opps.subtitle') }} ·
  | {{ fmt(stats.known) }} / {{ fmt(stats.total) }}

//- Ключи к запертым шаблонам — главный ответ на вопрос
//- «какие слова открывают фразы», поэтому идут первыми
//- (списки зависят от прогресса — до загрузки заменены скелетоном)
div(v-if="progressReady && keys.length" class="mb-4")
  h2.text-lg.font-bold(class="mb-1") {{ t('opps.keys') }}
  p(class="text-sm text-base-content/60 mb-2") {{ t('opps.keysHint') }}
  .grid.grid-cols-1(class="md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-2 lg:gap-3")
    UnlockKeyCard.anim-rise(
      v-for="(k, ki) in keys"
      :key="k.words.map((w) => w.id).join('+')"
      :style="{ '--anim-i': Math.min(ki, 8) }"
      :unlock="k"
      :examples="keyExamples[ki]"
    )

//- Топ-слова по открытым фразам
.grid.grid-cols-1(v-if="progressReady" class="md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-2 lg:gap-3 mb-4")
  OpportunityCard.anim-rise(
    v-for="(opp, i) in list"
    :key="opp.word.id"
    :style="{ '--anim-i': Math.min(i, 8) }"
    :word="opp.word"
    :new-phrases="opp.newPhrases"
    :total-after="opp.totalAfter"
    :examples="examples.get(opp.word.id)"
  )

//- Скелетон списка возможностей
.grid.grid-cols-1(v-else='' aria-busy="true" class="md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-2 lg:gap-3 mb-4")
  .card.bg-base-100.shadow-sm.border.border-base-300(v-for="i in 6" :key="i")
    .card-body.p-3.gap-2
      .skeleton.h-5(class="w-3/4")
      .skeleton.h-4.w-full
      .skeleton.h-3(class="w-1/2")

EmptyState(v-if="progressReady && list.length === 0" text="¡Felicidades! Все слова выучены" icon="crown")

//- Групповые проекции
.card.bg-base-100.shadow-sm.border.border-base-300.anim-rise(v-if="progressReady")
  .card-body.p-4
    h2.card-title.text-lg {{ t('opps.group') }}
    p(class="text-sm text-base-content/60") {{ t('opps.groupHint') }}
    .overflow-x-auto.mt-2
      table.table.table-sm
        thead
          tr
            th Часть речи
            th Слов
            th Открытых фраз
        tbody
          tr(v-for="g in groupOps" :key="g.pos")
            td
              AppIcon(:name="g.label.icon" class="mr-1.5 inline-block align-[-0.15em] opacity-70")
              | {{ g.label.ru }}
            td {{ g.count }}
            td(class="text-success font-bold") +{{ fmt(g.gain) }}
</template>
