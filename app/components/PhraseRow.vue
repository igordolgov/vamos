<script setup lang="ts">
// ============================================================
// PhraseRow.vue — строка с фразой: испанский текст, перевод,
// вариант (утверждение/отрицание/вопрос) и озвучка.
// ============================================================
import { computed } from 'vue'
import { KIND_LABELS } from '#shared/phrases/schema'
import type { PhraseKind } from '#shared/phrases/schema'
import { splitRuPrompt } from '#shared/phrases/ru'
import { useT, useLocale } from '~/composables/useI18n'
import SpeakButton from './SpeakButton.vue'

const props = defineProps<{
  es: string
  ru: string
  kind: PhraseKind
}>()

const t = useT()
const locale = useLocale()
const kindLabel = computed(() => KIND_LABELS[props.kind])
/** Подсказки в скобках («(какой-то)») — приглушённым шрифтом, как
 *  в упражнении «Сборка фразы»: метка артикля, а не перевод */
const ruParts = computed(() => splitRuPrompt(props.ru))
const kindBadge = computed(() => {
  if (props.kind === 'aff') return 'badge-success'
  if (props.kind === 'neg') return 'badge-error'
  if (props.kind === 'yesno') return 'badge-info'
  return 'badge-accent'
})
</script>

<template lang="pug">
//- Бейдж варианта — в строке фразы (ml-auto), а не напротив блока:
//- в узкой ячейке сетки (4 колонки) он не сжимает фразу в узкую
//- колонку, и строки не раздуваются на 3-4 линии
.card.bg-base-100.shadow-sm.border.border-base-300(class="p-2.5 lg:p-2")
  .flex.items-center.gap-2.flex-wrap
    span.font-semibold.text-primary.min-w-0(class="break-words") {{ es }}
    SpeakButton(:text="es" :label="t('phrases.listen')")
    span.badge.badge-sm.ml-auto.shrink-0(:class="kindBadge") {{ kindLabel[locale === 'es' ? 'es' : 'ru'] }}
  .text-sm(class="mt-0.5 text-base-content/70")
    span(
      v-for="(p, i) in ruParts"
      :key="i"
      :class="p.hint ? 'font-normal text-base-content/45' : ''"
    ) {{ p.text }}
</template>
