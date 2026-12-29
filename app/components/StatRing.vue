<script setup lang="ts">
// ============================================================
// StatRing.vue — кольцо прогресса (DaisyUI radial-progress).
// ============================================================
import { computed } from 'vue'

const props = defineProps<{
  value: number
  total: number
  label: string
  size?: string
}>()

/** Доля 0..100 и число для daisyui radial-progress (--value) */
const percent = computed(() => (props.total > 0 ? Math.round((props.value / props.total) * 100) : 0))
const sizeClass = computed(() => props.size ?? 'size-24')
</script>

<template lang="pug">
//- Карточка: обводка + тень (используется в «Прогресс по частям речи»)
.flex.flex-col.items-center.gap-1.w-full.rounded-xl.border.border-base-300.bg-base-100.shadow-sm(
  class="px-1 py-2 lg:py-1.5"
)
  //- Кольцо на «шкале»: серый трек под дугой — при 0% видна шкала,
  //- а не крошечная точка. Размер задаёт обёртка (sizeClass)
  .relative(:class="sizeClass")
    .radial-progress.absolute.inset-0(
      style="--value: 100; --thickness: 0.45rem; --size: 100%; opacity: 0.14"
      aria-hidden="true"
    )
    .radial-progress.absolute.inset-0.text-primary.font-semibold(
      :style="{ '--value': percent, '--thickness': '0.45rem', '--size': '100%' }"
      role="progressbar"
      :aria-valuenow="percent"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-label="label"
    )
      span.text-sm {{ percent }}%
  .text-xs.text-center.font-medium.break-words.leading-tight(class="text-base-content/80 lg:text-[11px]")
    span {{ label }}
  .text-xs(class="text-base-content/50 lg:text-[11px]") {{ value }} / {{ total }}
</template>

<style scoped>
/* Размер кольца управляется обёрткой (--size: 100% растягивает
   radial-progress на неё: size-20 на мобильном, lg:size-16 — на ПК,
   11 колец в один ряд не влезают с 5rem) */
.radial-progress {
  --size: 100%;
}

/* «Шляпка» конца дуги у daisyui рисуется через ::after и позиционируется
   translate(calc(var(--size) / 2 - 50%)). Проценты в translate считаются
   от самого псевдоэлемента (его ширина = --thickness), поэтому при
   --size: 100% сдвиг равен нулю: точка остаётся в центре кольца и
   накрывает цифры. Прячем её — дугу рисует ::before, круглая точка
   на 12 часах (начало дуги) сохраняется */
.radial-progress::after {
  display: none;
}
</style>
