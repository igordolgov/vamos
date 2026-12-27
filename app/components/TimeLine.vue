<script setup lang="ts">
// ============================================================
// TimeLine.vue — цветовая линия времени (сводный план): presente,
// прошедшие и будущее — ОДНА шкала, у каждого времени постоянный
// цвет. Ориентир «где я во времени»: в разборе ошибки формы глагола
// (wrongVerbForm) подсвечиваются времена шаблона (t.tense — «вот
// где indefinido на шкале»), в справочнике — блок темы про время.
// Цвета — tailwind-текстовые классы (fill/stroke = currentColor),
// работают в обеих темах, как в ConceptSchema.
// ============================================================
import { computed } from 'vue'
import { useLocale, useT } from '~/composables/useI18n'
import { TENSE_ORDER, type TenseId } from '#shared/phrases/schema'

const props = withDefaults(defineProps<{ highlight?: TenseId[] }>(), {})

const t = useT()
const locale = useLocale()
const isEs = computed(() => locale.value === 'es')

/** Позиция точки на шкале (viewBox 320×88): прошедшие слева,
 *  perfecto — «окно» до настоящего, presente — «сейчас», futuro справа */
const POS: Record<TenseId, number> = {
  imperfecto: 36,
  indefinido: 102,
  perfecto: 168,
  presente: 232,
  futuro: 296,
}

/** Постоянный цвет времени (контрастные tailwind-цвета) */
const COLOR: Record<TenseId, string> = {
  imperfecto: 'text-sky-500',
  indefinido: 'text-indigo-600',
  perfecto: 'text-teal-500',
  presente: 'text-green-600',
  futuro: 'text-orange-500',
}

const isLit = (id: TenseId) => !props.highlight?.length || props.highlight.includes(id)
const label = (id: TenseId) => t(`timeline.t.${id}`)
const lineCls = computed(() => (props.highlight?.length ? 'text-base-content/20' : 'text-base-content/30'))
</script>

<template lang="pug">
.rounded-xl.text-left(class="bg-base-200/60 p-2 border border-primary/30")
  p.text-xs.font-semibold.text-primary
    AppIcon(name="clock" class="mr-1.5 inline-block align-[-0.15em]")
    | {{ t('timeline.title') }}
  svg(viewBox="0 0 320 88" class="w-full max-w-md mx-auto text-base-content" fill="none" role="img" :aria-label="t('timeline.title')")
    // ось времени
    line(x1="16" y1="44" x2="308" y2="44" :class="lineCls" stroke="currentColor" stroke-width="1.5")
    path(d="M308 44l-8-4v8Z" class="text-base-content/30" fill="currentColor")
    // «сейчас» — вертикальная метка presente
    line(x1="232" y1="14" x2="232" y2="70" class="text-base-content/25" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3")
    text(x="232" y="10" text-anchor="middle" class="text-base-content/50" font-size="9" fill="currentColor") {{ isEs ? 'ahora' : 'сейчас' }}
    template(v-for="id in TENSE_ORDER" :key="id")
      // точка времени: подсвеченная — крупная цветная, приглушённая — маленькая серая
      circle(
        :cx="POS[id]"
        :cy="44"
        :r="isLit(id) ? 9 : 5"
        :class="isLit(id) ? COLOR[id] : 'text-base-content/30'"
        fill="currentColor"
        :stroke="isLit(id) ? 'currentColor' : 'none'"
        stroke-width="1.5"
        :fill-opacity="isLit(id) ? 1 : 0.7"
      )
      // имя времени под точкой
      text(
        :x="POS[id]"
        :y="isLit(id) ? 66 : 60"
        text-anchor="middle"
        :class="isLit(id) ? COLOR[id] : 'text-base-content/40'"
        :font-size="isLit(id) ? 10 : 9"
        :font-weight="isLit(id) ? 700 : 500"
        fill="currentColor"
      ) {{ id }}
      // русская/испанская метка значения
      text(
        v-if="isLit(id)"
        :x="POS[id]"
        y="14"
        text-anchor="middle"
        class="text-base-content/70"
        font-size="9"
        fill="currentColor"
      ) {{ label(id) }}
  p.text-xs.mt-1(class="leading-snug text-base-content/70") {{ t('timeline.note') }}
</template>
