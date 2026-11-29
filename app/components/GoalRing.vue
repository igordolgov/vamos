<script setup lang="ts">
// ============================================================
// GoalRing.vue — компактное кольцо дневной цели для дашборда:
// «N/M ответов» внутри кольца, подпись под ним. При выполнении
// цели кольцо зелёное и подпись «Цель дня выполнена».
// ============================================================
import { computed } from 'vue'

const props = defineProps<{
  /** Ответов сегодня */
  count: number
  /** Цель (ответов в день) */
  goal: number
  /** Подпись под кольцом (обычная или «выполнена» — решает родитель) */
  label: string
}>()

/** Доля 0..100 для daisyui radial-progress; не больше 100 */
const percent = computed(() =>
  props.goal > 0 ? Math.min(Math.round((props.count / props.goal) * 100), 100) : 100,
)
/** Цель достигнута — кольцо зелёное */
const done = computed(() => props.count >= props.goal)
</script>

<template lang="pug">
.flex.flex-col.items-center(class="gap-0.5")
  .radial-progress.font-semibold(
    :class="done ? 'text-success' : 'text-primary'"
    :style="{ '--value': percent, '--thickness': '0.4rem', '--size': '4.5rem' }"
    role="progressbar"
    :aria-valuenow="percent"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-label="label"
  )
    span.text-xs.font-bold {{ count }}/{{ goal }}
  .text-xs.text-center.font-medium.leading-tight.whitespace-nowrap(
    :class="done ? 'text-success' : 'text-base-content/80'"
  )
    span {{ label }}
</template>
