<script setup lang="ts">
// ============================================================
// AppIcon.vue — одноцветная inline-SVG-иконка (реестр
// ~/utils/appIcons.ts, источник — Lucide, ISC).
// Размер наследуется от font-size (width/height = 1em),
// цвет — от currentColor: иконка перекрашивается вместе
// с текстом в обеих темах и в активном состоянии.
// ============================================================
import { computed } from 'vue'
import { appIcons } from '~/utils/appIcons'

const props = defineProps<{
  name: string
  /** Толщина обводки (по умолчанию 2 — как в Lucide) */
  strokeWidth?: string
}>()

const body = computed(() => appIcons[props.name] ?? '')
</script>

<template lang="pug">
svg(
  v-if="body"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  :stroke-width="strokeWidth ?? '2'"
  stroke-linecap="round"
  stroke-linejoin="round"
  width="1em"
  height="1em"
  :data-icon="name"
  aria-hidden="true"
  v-html="body"
)
</template>
