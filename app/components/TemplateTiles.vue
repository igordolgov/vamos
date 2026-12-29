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
// Точки прогресса уровней 1–3 (сводный план п.2.2): утверждение →
// отрицание → вопрос — сколько вариантов освоено (≥ 3 верных
// сборок на вариант; review.templateProgressOf). Пока индикатор,
// жёсткий гейтинг — фаза 3 (masteryGate).
// Плитки показывают только собираемые шаблоны (фильтр в constructorPools).
// ============================================================
import TemplateTitle from './TemplateTitle.vue'
import AppIcon from './AppIcon.vue'
import { useT } from '~/composables/useI18n'
import type { Template } from '#shared/phrases/schema'
import type { ConstructorTile, TemplateLock } from '#shared/phrases/constructor'

const props = defineProps<{
  tiles: ConstructorTile[]
  title: string
  /** Уровень освоения 1–3 по шаблону (пусто — без точек) */
  levels?: Record<string, number>
  /** Замки masteryGate (mastery learning, Bloom): порог не набран —
   *  плитка приглушена с замком, путь вперёд не прячется */
  locks?: Record<string, TemplateLock>
}>()
const emit = defineEmits<{
  (e: 'pick', template: Template): void
  (e: 'back'): void
}>()

const t = useT()

/** Уровень шаблона (1–3); без истории — 1 */
function levelOf(id: string): number {
  return props.levels?.[id] ?? 1
}

/** Замок шаблона (masteryGate): порог не набран — плитка с замком */
function lockOf(id: string): TemplateLock | null {
  return props.locks?.[id] ?? null
}

/** Сколько верных сборок осталось до открытия (0 — открыта) */
function lockLeft(id: string): number {
  const lock = props.locks?.[id]
  return lock ? lock.threshold - lock.have : 0
}
</script>

<template lang="pug">
div
  .flex.items-center.gap-1.mb-2
    button.btn.btn-ghost.btn-sm.btn-circle(aria-label="←" @click="emit('back')") ←
    h2.text-lg.font-semibold {{ title }}

  //- Легенда обозначений в названиях конструкций
  p(class="mb-2 text-xs text-base-content/50") {{ t('cons.legend') }}

  .flex.flex-col(
    class="gap-2 lg:grid lg:grid-cols-2"
  )
    button.card.bg-base-100.shadow-sm.anim-rise(
      v-for="(tile, i) in tiles"
      :key="tile.template.id"
      :style="{ '--anim-i': Math.min(i, 8) }"
      class="p-3 text-left transition"
      :class="lockOf(tile.template.id) ? 'opacity-55 border border-base-300' : 'border border-base-300 hover:border-primary'"
      :aria-label="lockOf(tile.template.id) ? t('cons.lockedTip', { n: lockLeft(tile.template.id) }) : undefined"
      @click="emit('pick', tile.template)"
    )
      .flex.flex-wrap.items-center.gap-1
        span.badge.badge-ghost.badge-sm {{ tile.template.group }}
        span.badge.badge-sm.badge-outline {{ t('cons.count', { n: tile.count }) }}
        //- Замок masteryGate: «откроется после ещё N верных сборок»
        span.badge.badge-sm.badge-warning.flex.items-center.gap-1(
          v-if="lockOf(tile.template.id)"
          class="font-normal"
        )
          AppIcon(name="lock" class="w-3 h-3")
          | {{ t('cons.lockedTip', { n: lockLeft(tile.template.id) }) }}
        //- Точки уровней 1–3 (план п.2.2): заполненные — освоенные
        //- варианты (утверждение → отрицание → вопрос). title — подсказка
        span.flex.items-center(v-if="levels" class="gap-0.5 ml-0.5"
          :title="t('cons.levelTip', { n: levelOf(tile.template.id) })"
          :aria-label="t('cons.levelTip', { n: levelOf(tile.template.id) })"
        )
          span.rounded-full.inline-block(
            v-for="d in 3"
            :key="d"
            class="w-1.5 h-1.5 transition-colors"
            :class="d <= levelOf(tile.template.id) ? 'bg-success' : 'bg-base-300'"
          )
      //- Грамотное название конструкции пилюлями — «существит. + estar + en + место»
      TemplateTitle(:title="tile.template.title" class="mt-1.5")
</template>
