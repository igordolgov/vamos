<script setup lang="ts">
// ============================================================
// SentenceTypeTiles.vue — экран 1 конструктора: тип предложения.
// Три плитки: повествовательное | вопросительное | отрицательное.
// Плитка без доступных шаблонов — disabled с замком и подсказкой
// (гейт по данным, в UI нет if (level === 'A1')).
// ============================================================
import { computed } from 'vue'
import { useT } from '~/composables/useI18n'
import type { ConstructorType } from '#shared/phrases/constructor'

const props = defineProps<{ counts: Record<ConstructorType, number> }>()
const emit = defineEmits<{ (e: 'pick', type: ConstructorType): void }>()

const t = useT()

const tiles = computed(() => [
  { id: 'statement' as const, icon: 'message-circle', key: 'cons.type.statement' },
  { id: 'question' as const, icon: 'circle-question-mark', key: 'cons.type.question' },
  { id: 'negative' as const, icon: 'triangle-alert', key: 'cons.type.negative' },
])
</script>

<template lang="pug">
div
  p(class="mb-2 text-sm text-base-content/60") {{ t('cons.subtitle') }}
  .grid.grid-cols-3.gap-2
    button.card.bg-base-100.shadow-sm.border.border-base-300(
      v-for="tile in tiles"
      :key="tile.id"
      class="p-3 sm:p-4 text-left transition hover:border-primary"
      :class="counts[tile.id] === 0 ? 'opacity-50 cursor-not-allowed hover:border-base-300' : ''"
      :disabled="counts[tile.id] === 0"
      :aria-label="t(tile.key)"
      @click="emit('pick', tile.id)"
    )
      AppIcon(:name="tile.icon" class="text-2xl text-primary")
      .font-semibold(class="mt-1 text-sm sm:text-base") {{ t(tile.key) }}
      .text-xs(v-if="counts[tile.id] > 0" class="text-base-content/60") {{ t('cons.templatesN', { n: counts[tile.id] }) }}
      .text-xs.flex.items-center.gap-1(v-else class="text-base-content/50")
        AppIcon(name="lock" class="w-3 h-3")
        span {{ t('cons.locked') }}
</template>
