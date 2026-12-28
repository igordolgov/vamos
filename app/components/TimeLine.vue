<script setup lang="ts">
// ============================================================
// TimeLine.vue — цветовая линия времени (сводный план): presente,
// прошедшие и будущее — ОДНА шкала, у каждого времени постоянный
// цвет. Ориентир «где я во времени»: в разборе ошибки формы глагола
// (wrongVerbForm) подсвечиваются времена шаблона (t.tense — «вот
// где indefinido на шкале»), в справочнике — блок темы про время.
//
// Мобильный: горизонтальный скролл (viewBox 500×140, min-width 500px
// — 1:1 с viewBox, текст рендерится без масштабирования и читается).
//
// Шаг точек: 100px. Первая точка x=55 → левый край подписи
// «imperfecto» = 15px от края SVG (минимум без обрезки). Последняя
// x=455, стрелка на 485, правый край 500 → зазор 15px.
//
// ФИКС: убраны dark: варианты. Tailwind darkMode по умолчанию = media
// (prefers-color-scheme), а DaisyUI переключает тему через data-theme.
// При «ОС тёмная + приложение светлая» dark:-классы применялись к
// светлой теме → бледно-зелёный/бледно-фиолетовый на кремовом, не
// читалось. Теперь только -700/-800 оттенки — на светлом контраст
// 4.5:1+. Тёмная тема получает те же тёмные цвета (компромисс,
// приемлемо до настройки darkMode: ['selector', '[data-theme="dark"]']).
//
// ФИКС: подпись «сделаю / буду делать» у futuro центрировалась на
// x=455 → уходила до 525 за viewBox 500. Для futuro — text-anchor="end"
// (правый край по точке, левый ~315), не обрезается.
// ============================================================
import { computed } from 'vue'
import { useLocale, useT } from '~/composables/useI18n'
import { TENSE_ORDER, type TenseId } from '#shared/phrases/schema'

const props = withDefaults(defineProps<{ highlight?: TenseId[] }>(), {})

const t = useT()
const locale = useLocale()
const isEs = computed(() => locale.value === 'es')

const POS: Record<TenseId, number> = {
  imperfecto: 55,
  indefinido: 155,
  perfecto: 255,
  presente: 355,
  futuro: 455,
}

/** Точки (заливка r=10): 600–700-й — на светлом контраст ≥ 3:1
 *  (WCAG SC 1.4.11 для non-text). */
const DOT_CLS: Record<TenseId, string> = {
  imperfecto: 'text-sky-600',
  indefinido: 'text-violet-600',
  perfecto: 'text-emerald-600',
  presente: 'text-green-700',
  futuro: 'text-orange-700',
}

/** Текст (12–15px): 700–800-й — на светлом контраст ≥ 4.5:1 (WCAG AA).
 *  dark: не используем — см. комментарий выше. */
const TEXT_CLS: Record<TenseId, string> = {
  imperfecto: 'text-sky-700',
  indefinido: 'text-violet-700',
  perfecto: 'text-emerald-700',
  presente: 'text-green-700',
  futuro: 'text-orange-800',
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

  .overflow-x-auto(class="-mx-2 px-2")

    svg(
      viewBox="0 0 500 140"
      class="w-full block"
      style="min-width: 500px"
      fill="none"
      role="img"
      :aria-label="t('timeline.title')"
    )
      line(
        x1="45"
        y1="70"
        x2="485"
        y2="70"
        :class="lineCls"
        stroke="currentColor"
        stroke-width="2"
      )
      path(d="M485 70l-12-6v12Z" class="text-base-content/40" fill="currentColor")

      line(
        x1="355"
        y1="46"
        x2="355"
        y2="88"
        class="text-base-content/40"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-dasharray="4 4"
      )
      text(
        x="355"
        y="34"
        text-anchor="middle"
        class="text-base-content/70"
        font-size="12"
        font-weight="600"
        fill="currentColor"
      ) {{ isEs ? 'ahora' : 'сейчас' }}

      template(v-for="id in TENSE_ORDER" :key="id")
        circle(
          :cx="POS[id]"
          :cy="70"
          :r="isLit(id) ? 10 : 5"
          :class="isLit(id) ? DOT_CLS[id] : 'text-base-content/30'"
          fill="currentColor"
          :fill-opacity="isLit(id) ? 1 : 0.6"
        )
        text(
          :x="POS[id]"
          :y="105"
          text-anchor="middle"
          :class="isLit(id) ? TEXT_CLS[id] : 'text-base-content/50'"
          :font-size="isLit(id) ? 15 : 12"
          :font-weight="isLit(id) ? 700 : 500"
          fill="currentColor"
        ) {{ id }}
        //- ФИКС: futuro — text-anchor="end", x=490, чтобы длинная подпись
        //- «сделаю / буду делать» не обрезалась правым краем SVG.
        //- Остальные — centered на точке, влезают.
        text(
          v-if="isLit(id)"
          :x="id === 'futuro' ? 490 : POS[id]"
          y="20"
          :text-anchor="id === 'futuro' ? 'end' : 'middle'"
          :class="TEXT_CLS[id]"
          font-size="12"
          fill="currentColor"
          fill-opacity="0.9"
        ) {{ label(id) }}

  p.text-xs.mt-2(class="leading-snug text-base-content/70") {{ t('timeline.note') }}
</template>
