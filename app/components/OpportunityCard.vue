<script setup lang="ts">
// ============================================================
// OpportunityCard.vue — проекция «выучишь слово → +N фраз».
// Карточка — ссылка на урок, где слово изучается: клик ведёт
// прямо к материалу, который откроет эти фразы.
// Рядом с цифрой — живые примеры того, что именно сможет сказать
// пользователь: цифра превращается в мотивацию («выучишь este →
// сможешь сказать "Quiero este café"»), а не абстракция «+N».
// ============================================================
import { POS_LABELS } from '#shared/pos'
import type { EnumeratedPhrase } from '#shared/phrases/engine'
import type { Word } from '#shared/types'
import { useT, useLocale } from '~/composables/useI18n'
import { phrasesWord } from '#shared/i18n/plural'

const props = defineProps<{
  word: Word
  newPhrases: number
  totalAfter: number
  /** Живые примеры новых фраз с этим словом (0–3; пусто — не рисуем) */
  examples?: EnumeratedPhrase[]
  /** Компактный режим (дашборд, колонка 5/12): без строки
   *  «будет доступно фраз: N» — карточка в два ряда, три штуки
   *  помещаются в колонку нижней зоны одного экрана */
  compact?: boolean
}>()

const t = useT()
const locale = useLocale()
</script>

<template lang="pug">
NuxtLink.block(:to="'/lessons/' + word.lesson")
  .card.bg-base-100.shadow-sm.border.cursor-pointer(class="hover:border-secondary hover:shadow-md transition-colors border-secondary/30")
    .card-body.p-3.gap-1
      .flex.items-center.gap-2
        AppIcon(:name="POS_LABELS[word.pos].icon" class="text-xl")
        span.font-bold.text-primary.text-lg {{ word.es }}
        span.text-sm(class="text-base-content/60") — {{ word.ru[0] }}
        //- Куда ведёт клик: урок с этим словом
        span.badge.badge-secondary.badge-outline.badge-sm(class="ml-auto shrink-0")
          | {{ t('opps.lesson', { n: word.lesson }) }}
      p.text-sm
        | {{ t('opps.learn', { es: word.es }) }}
        span.text-success.font-bold
          |  — {{ t('opps.newPhrases', { n: newPhrases.toLocaleString('ru-RU'), w: phrasesWord(newPhrases, locale) }) }}
      p.text-xs(class="text-base-content/50" v-if="!compact")
        | {{ t('opps.willKnow', { n: totalAfter.toLocaleString('ru-RU') }) }}
      //- Живые примеры: «выучишь X → сможешь сказать …»
      template(v-if="examples && examples.length")
        p.text-xs.font-semibold(class="mt-1 text-base-content/60") {{ t('opps.examples') }}
        .text-xs(class="mt-0.5 space-y-0.5")
          div(v-for="ex in examples" :key="ex.key")
            span.font-semibold.text-primary {{ ex.es }}
            span(class="text-base-content/50")  — {{ ex.ru }}
</template>
