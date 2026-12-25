<script setup lang="ts">
// ============================================================
// TemplateTiles.vue — экран 2 конструктора: выбор шаблона.
// Плитка шаблона: группа, схема слотов ([Кто] → [Действие] → [Что])
// и счётчик доступных фраз выбранного типа. Плитки показывают
// только собираемые шаблоны (фильтр в constructorPools).
// ============================================================
import { useT } from '~/composables/useI18n'
import type { Template } from '#shared/phrases/schema'
import type { ConstructorTile } from '#shared/phrases/constructor'

defineProps<{ tiles: ConstructorTile[]; title: string }>()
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
    button.card.bg-base-100.shadow-sm.border.border-base-300.anim-rise(
      v-for="(tile, i) in tiles"
      :key="tile.template.id"
      :style="{ '--anim-i': Math.min(i, 8) }"
      class="p-3 text-left transition hover:border-primary"
      @click="emit('pick', tile.template)"
    )
      .flex.flex-wrap.items-center.gap-1
        span.badge.badge-ghost.badge-sm {{ tile.template.group }}
        span.badge.badge-sm.badge-outline {{ t('cons.count', { n: tile.count }) }}
      // Схема слотов: [Кто] → [Действие] → [Что]
      .flex.flex-wrap.items-center.gap-x-1.gap-y-1(class="mt-1.5 text-xs text-base-content/60")
        template(v-for="(slot, k) in tile.slots" :key="k")
          span.badge.badge-sm(class="badge-secondary badge-outline") {{ slot }}
          span(v-if="k < tile.slots.length - 1" class="text-base-content/40") →
</template>
