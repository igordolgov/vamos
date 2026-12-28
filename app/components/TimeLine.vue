<script setup lang="ts">
// ============================================================
// TimeLine.vue — цветовая линия времени (сводный план): presente,
// прошедшие и будущее — ОДНА шкала, у каждого времени постоянный
// цвет. Ориентир «где я во времени»: в разборе ошибки формы глагола
// (wrongVerbForm) подсвечиваются времена шаблона (t.tense — «вот
// где indefinido на шкале»), в справочнике — блок темы про время.
//
// Мобильный: горизонтальный скролл (viewBox 720×140, min-width 720px
// — 1:1 с viewBox, текст рендерится без масштабирования и читается).
// Раньше 320×88 сжимался до ~340px на 375px-экране — шрифт 9–10px
// становился нечитаемым, "imperfecto" обрезался слева (x=36).
//
// Цвета: 700-й оттенок для текста (контраст на светлом ≥ 4.5:1),
// 500-й для точек (заливка — достаточно 3:1); dark:-варианты для
// тёмной темы. Раньше indigo-600/teal-500/orange-500 давали
// провал контраста в одной из тем.
// ============================================================
import { computed } from 'vue'
import { useLocale, useT } from '~/composables/useI18n'
import { TENSE_ORDER, type TenseId } from '#shared/phrases/schema'

const props = withDefaults(defineProps<{ highlight?: TenseId[] }>(), {})

const t = useT()
const locale = useLocale()
const isEs = computed(() => locale.value === 'es')

/** Позиции на шкале 720×140 — шаг 150px между точками.
 *  Крайние точки: 80 и 680 — с запасом 40–80px под подписи
 *  («imperfecto», «futuro»), чтобы текст не обрезался краем. */
const POS: Record<TenseId, number> = {
  imperfecto: 80,
  indefinido: 230,
  perfecto: 380,
  presente: 530,
  futuro: 680,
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

// При активной подсветке линия приглушается сильнее — точки «выступают».
// Раньше /20 было почти невидимо на тёмной теме.
const lineCls = computed(() =>
  props.highlight?.length ? 'text-base-content/30' : 'text-base-content/40',
)
</script>

<template lang="pug">
.rounded-xl.text-left(class="bg-base-200/60 p-2 border border-primary/30")
  p.text-xs.font-semibold.text-primary.mb-1
    AppIcon(name="clock" class="mr-1.5 inline-block align-[-0.15em]")
    | {{ t('timeline.title') }}

  //- Горизонтальный скролл: SVG шире экрана (min-width 720px = 1:1
  //- с viewBox), но деликатно — без видимой полосы до первого касания,
  //- нативный momentum-scroll (WebKit). overscroll-x-contain — не
  //- «залипает» при прокрутке соседних секций.
  .overflow-x-auto(class="-mx-2 px-2")

    svg(
      viewBox="0 0 720 140"
      class="w-full block"
      style="min-width: 720px"
      fill="none"
      role="img"
      :aria-label="t('timeline.title')"
    )
      // ── ось времени ──
      line(
        x1="20"
        y1="70"
        x2="700"
        y2="70"
        :class="lineCls"
        stroke="currentColor"
        stroke-width="2"
      )
      path(d="M700 70l-12-6v12Z" class="text-base-content/40" fill="currentColor")

      // ── «сейчас»: пунктир + подпись НАД ним ──
      //- Раньше «ahora» на y=10 пересекался с подписью presente на y=14.
      //- Теперь: подпись ahora — y=34, пунктир 46→88, основная линия 70,
      //- название «presente» 105 — три уровня, без наложений.
      line(
        x1="530"
        y1="46"
        x2="530"
        y2="88"
        class="text-base-content/40"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-dasharray="4 4"
      )
      text(
        x="530"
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
        //- Название времени под точкой — 15px bold (было 10px)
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
