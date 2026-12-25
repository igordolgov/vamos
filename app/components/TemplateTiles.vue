<script setup lang="ts">
// ============================================================
// TemplateTiles.vue — экран 2 конструктора: выбор шаблона.
// Плитка шаблона: группа, счётчик доступных фраз выбранного типа
// и грамотное название конструкции пилюлями (TemplateTitle —
// «существит. + estar + en + место»): названия различают шаблоны,
// на которых прежняя обобщённая схема слотов выглядела одинаковой;
// части речи в названии раскрашены той же легендой, что и слова
// собранной фразы (запрос пользователя: «части речи в виде
// раскрашенных пилюль… главное чтобы всё вмещалось в одну строку»).
// Плитки показывают только собираемые шаблоны (фильтр в constructorPools).
// ============================================================
import TemplateTitle from './TemplateTitle.vue'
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

  // Легенда обозначений в названиях конструкций
  p(class="mb-2 text-xs text-base-content/50") {{ t('cons.legend') }}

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
      // Грамотное название конструкции пилюлями — «существит. + estar + en + место»
      TemplateTitle(:title="tile.template.title" class="mt-1.5")
</template>
