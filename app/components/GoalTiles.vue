<script setup lang="ts">
// ============================================================
// GoalTiles.vue — карта целей «Собери сам по цели» (план Фаза 4,
// генеративное ядро): список коммуникативных целей — «что я хочу
// сказать». Карточка: цель по-русски (goal.ru, крупно) + как строится
// по-испански (goal.es, мелко: структура не секрет — сборка всё равно
// из плиток своих слов). Цели идут по урокам от простого к сложному
// (goalPool в constructor.ts — шаблоны с goal среди играбельных).
// ============================================================
import AppIcon from './AppIcon.vue'
import { useT } from '~/composables/useI18n'
import type { Template } from '#shared/phrases/schema'

defineProps<{
  goals: Template[]
  title: string
}>()
const emit = defineEmits<{
  (e: 'pick', template: Template): void
  (e: 'back'): void
}>()

const t = useT()
</script>

<template lang="pug">
div
  .flex.items-center.gap-1.mb-2
    button.btn.btn-ghost.btn-sm.btn-circle(aria-label="←" @click="emit('back')") ←
    h2.text-lg.font-semibold {{ title }}

  .flex.flex-col(
    class="gap-2 lg:grid lg:grid-cols-2"
  )
    button.card.bg-base-100.shadow-sm.anim-rise(
      v-for="(g, i) in goals"
      :key="g.id"
      :style="{ '--anim-i': Math.min(i, 8) }"
      class="p-3 text-left transition border border-base-300 hover:border-primary"
      :aria-label="g.goal?.ru"
      @click="emit('pick', g)"
    )
      .flex.items-start.gap-2
        AppIcon(name="target" class="text-primary shrink-0 mt-0.5")
        div.min-w-0
          p.font-semibold.text-sm.leading-snug {{ g.goal?.ru }}
          //- Как строится по-испански — эталон цели (структура конструкции)
          p.text-xs(class="mt-0.5 text-base-content/50") {{ g.goal?.es }}
</template>
