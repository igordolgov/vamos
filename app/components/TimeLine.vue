<script setup lang="ts">
// ============================================================
// TimeLine.vue — цветовая линия времени (сводный план): presente,
// прошедшие и будущее — ОДНА шкала, у каждого времени постоянный
// цвет. Ориентир «где я во времени»: в разборе ошибки формы глагола
// (wrongVerbForm) подсвечиваются времена шаблона (t.tense — «вот
// где indefinido на шкале»), в справочнике — блок темы про время.
//
// Мобильный: горизонтальный скролл (viewBox 640×140, min-width 640px
// — 1:1 с viewBox, текст рендерится без масштабирования и читается).
//
// Шаг точек: 110px (было 150). Проверено по ширине подписей:
// самая длинная «imperfecto» / «indefinido» — ~80px при font-size 15
// bold, зазор между соседями ≥ 30px — читается, не сливается.
//
// Цвета: 700-й оттенок для текста (контраст на светлом ≥ 4.5:1),
// 500-й для точек (заливка — достаточно 3:1); dark:-варианты для
// тёмной темы.
// ============================================================
import { computed } from 'vue'
import { useLocale, useT } from '~/composables/useI18n'
import { TENSE_ORDER, type TenseId } from '#shared/phrases/schema'

const props = withDefaults(defineProps<{ highlight?: TenseId[] }>(), {})

const t = useT()
const locale = useLocale()
const isEs = computed(() => locale.value === 'es')

/** Позиции на шкале 640×140 — шаг 110px между точками.
 *  Крайние точки: 100 и 540 — с запасом 40px под подписи
 *  («imperfecto» слева, «futuro» справа), чтобы не обрезалось. */
const POS: Record<TenseId, number> = {
  imperfecto: 100,
  indefinido: 210,
  perfecto: 320,
  presente: 430,
  futuro: 540,
}

/** Точки (крупная заливка r=10): 500-й + dark-400 — контраст ≥ 3:1
 *  на любом фоне (WCAG для non-text). */
const DOT_CLS: Record<TenseId, string> = {
  imperfecto: 'text-sky-500 dark:text-sky-400',
  indefinido: 'text-violet-500 dark:text-violet-400',
  perfecto: 'text-emerald-500 dark:text-emerald-400',
  presente: 'text-green-500 dark:text-green-400',
  futuro: 'text-orange-500 dark:text-orange-400',
}

/** Текст (мелкий, 12–15px): 700-й + dark-300 — контраст ≥ 4.5:1
 *  на светлом и на тёмном фоне. */
const TEXT_CLS: Record<TenseId, string> = {
  imperfecto: 'text-sky-700 dark:text-sky-300',
  indefinido: 'text-violet-700 dark:text-violet-300',
  perfecto: 'text-emerald-700 dark:text-emerald-300',
  presente: 'text-green-700 dark:text-green-300',
  futuro: 'text-orange-700 dark:text-orange-300',
}

const isLit = (id: TenseId) => !props.highlight?.length || props.highlight.includes(id)
const label = (id: TenseId) => t(`timeline.t.${id}`)

const lineCls = computed(() =>
  props.highlight?.length ? 'text-base-content/30' : 'text-base-content/40',
)
</script>

<template lang="pug">
.rounded-xl.text-left(class="bg-base-200/60 p-2 border border-primary/30")
  p.text-xs.font-semibold.text-primary.mb-1
    AppIcon(name="clock" class="mr-1.5 inline-block align-[-0.15em]")
    | {{ t('timeline.title') }}

  //- Горизонтальный скролл: SVG шире экрана (min-width 640px = 1:1
  //- с viewBox), нативный momentum-scroll; overscroll-x-contain — не
  //- «залипает» при прокрутке соседних секций.
  .overflow-x-auto(class="-mx-2 px-2")

    svg(
      viewBox="0 0 640 140"
      class="w-full block"
      style="min-width: 640px"
      fill="none"
      role="img"
      :aria-label="t('timeline.title')"
    )
      // ── ось времени ──
      line(
        x1="70"
        y1="70"
        x2="570"
        y2="70"
        :class="lineCls"
        stroke="currentColor"
        stroke-width="2"
      )
      path(d="M570 70l-12-6v12Z" class="text-base-content/40" fill="currentColor")

      // ── «сейчас»: пунктир + подпись НАД ним ──
      //- Три уровня по вертикали: значение (y=20), «ahora» (y=34),
      //- пунктир (46→88), основная линия (70), название (105) — без наложений.
      line(
        x1="430"
        y1="46"
        x2="430"
        y2="88"
        class="text-base-content/40"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-dasharray="4 4"
      )
      text(
        x="430"
        y="34"
        text-anchor="middle"
        class="text-base-content/70"
        font-size="12"
        font-weight="600"
        fill="currentColor"
      ) {{ isEs ? 'ahora' : 'сейчас' }}

      // ── точки времён ──
      template(v-for="id in TENSE_ORDER" :key="id")
        circle(
          :cx="POS[id]"
          :cy="70"
          :r="isLit(id) ? 10 : 5"
          :class="isLit(id) ? DOT_CLS[id] : 'text-base-content/30'"
          fill="currentColor"
          :fill-opacity="isLit(id) ? 1 : 0.6"
        )
        //- Название времени под точкой — 15px bold
        text(
          :x="POS[id]"
          :y="105"
          text-anchor="middle"
          :class="isLit(id) ? TEXT_CLS[id] : 'text-base-content/50'"
          :font-size="isLit(id) ? 15 : 12"
          :font-weight="isLit(id) ? 700 : 500"
          fill="currentColor"
        ) {{ id }}
        //- Значение (перевод/смысл) над точкой — 12px
        text(
          v-if="isLit(id)"
          :x="POS[id]"
          y="20"
          text-anchor="middle"
          :class="TEXT_CLS[id]"
          font-size="12"
          fill="currentColor"
          fill-opacity="0.9"
        ) {{ label(id) }}

  p.text-xs.mt-2(class="leading-snug text-base-content/70") {{ t('timeline.note') }}
</template>
