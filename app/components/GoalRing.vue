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
  //- Кольцо на «шкале»: под дугой ВСЕГДА лежит серый трек (то же
  //- кольцо с --value 100 и низкой прозрачностью). Без него при 0%
  //- вместо кольца видна крошечная точка — дашборд новичка выглядит
  //- сломанным. Геометрия та же (тот же класс), дуги совпадают точно
  .relative(class="h-[4.5rem] w-[4.5rem]")
    .radial-progress.absolute.inset-0(
      style="--value: 100; --thickness: 0.4rem; --size: 100%; opacity: 0.14"
      aria-hidden="true"
    )
    .radial-progress.absolute.inset-0.font-semibold(
      :class="done ? 'text-success' : 'text-primary'"
      :style="{ '--value': percent, '--thickness': '0.4rem', '--size': '100%' }"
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

<style scoped>
/* «Шляпка» конца дуги у daisyui рисуется через ::after и позиционируется
   translate(calc(var(--size) / 2 - 50%)). Проценты в translate считаются
   от самого псевдоэлемента (его ширина = --thickness), поэтому при
   --size: 100% сдвиг равен нулю: точка остаётся в центре кольца и
   накрывает цифры «N/M». Прячем её — дугу рисует ::before, круглая
   точка на 12 часах (начало дуги) сохраняется */
.radial-progress::after {
  display: none;
}
</style>
