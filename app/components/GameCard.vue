<script setup lang="ts">
// ============================================================
// GameCard.vue — карточка геймификации дашборда:
// полоса уровня («ещё N XP до уровня M» — эффект близости цели:
// люди ускоряются у финиша) и тепловая карта занятий в стиле
// GitHub («не разрывай картину», работает на неприязнь к потерям).
//
// Всё считается чистыми функциями shared/gamify.ts от реактивного
// пропа прогресса: после ответа полоса и карта пересчитываются сами.
// Карта — 26 недель × 7 дней ≈ 182 span'а с классами-литералами,
// пересчёт только при смене прогресса — накладных расходов нет.
// ============================================================
import { computed } from 'vue'
import type { Progress } from '#shared/types'
import { heatmapWeeks, levelState, WELCOME_XP, type HeatCell } from '#shared/gamify'
import { pluralRu } from '#shared/i18n/plural'
import { useT, useLocale } from '~/composables/useI18n'

const props = defineProps<{ progress: Progress }>()

const t = useT()
const locale = useLocale()

const lv = computed(() => levelState(props.progress.xp ?? WELCOME_XP))

// Справа на полосе — сколько XP осталось до следующего уровня
const levelRight = computed(() => {
  if (lv.value.maxed) return t('game.levelMax')
  return lv.value.remaining === 1
    ? t('game.levelLeft1', { m: lv.value.next })
    : t('game.levelLeft', { n: lv.value.remaining, m: lv.value.next })
})

const barWidth = computed(() => `${Math.round(lv.value.frac * 100)}%`)

// Endowed progress: новичок стартует с полосой, заполненной на 20%
// («приветственный курс пройден») — с бóльшей вероятностью продолжит
const welcomeDone = computed(() => lv.value.level === 1 && (props.progress.xp ?? WELCOME_XP) === WELCOME_XP)

// Тепловая карта: колонки-недели от реактивного прогресса
const columns = computed(() => heatmapWeeks(props.progress))

// Интенсивность → классы-литералы (Tailwind видит строки в исходнике)
const HEAT_CLASS = [
  'bg-base-200/70',
  'bg-success/30',
  'bg-success/55',
  'bg-success/75',
  'bg-success',
] as const

function cellClass(c: HeatCell): string {
  return c.future ? 'invisible' : HEAT_CLASS[c.level]
}

/** Подсказка ячейки: «13 дек · 20 ответов» / «13 dic · 20 respuestas» */
function cellTip(c: HeatCell): string | undefined {
  if (c.future) return undefined
  const isRu = locale.value === 'ru'
  const date = new Date(c.iso + 'T12:00:00').toLocaleDateString(isRu ? 'ru-RU' : 'es-ES', {
    day: 'numeric',
    month: 'short',
  })
  if (c.count === 0) return date
  const word = isRu ? pluralRu(c.count, ['ответ', 'ответа', 'ответов']) : 'respuestas'
  return `${date} · ${c.count} ${word}`
}
</script>

<template lang="pug">
//- mb-2 не здесь, а у обёртки: на /progress карточка живёт в сетке
//- в две колонки рядом со счётчиками (запрос пользователя) — отступ
//- управляется родителем
section.card.bg-base-100.shadow-sm.border.border-base-300.anim-rise(:aria-label="t('game.activity')")
  .card-body(class="gap-1.5 p-3 sm:p-4 lg:p-2.5")
    //- Полоса уровня: значок + «Уровень N» + бар + сколько XP до следующего.
    //- На мобильных (до lg) полоса переехала в самый верх дашборда
    //- (GameLevelStrip в герое) — здесь остаётся только на десктопе:
    //- без дубля и без ломки уложенного в один экран дашборда
    .flex.items-center.gap-2(class="hidden lg:flex text-sm")
      AppIcon(name="medal" class="text-primary text-lg shrink-0")
      span.font-bold.whitespace-nowrap {{ t('game.level', { n: lv.level }) }}
      .flex-1.h-2.rounded-full.overflow-hidden(class="bg-base-200")
        .h-full.rounded-full(
          class="bg-primary transition-all duration-500"
          :style="{ width: barWidth }"
          role="progressbar"
          :aria-valuenow="Math.round(lv.frac * 100)"
        )
      span.text-xs.whitespace-nowrap(class="text-base-content/60") {{ levelRight }}
    //- Приветственный курс: новичок видит объяснение заполненной полосы
    //- (только десктоп — на мобиле строка в GameLevelStrip наверху)
    p.text-xs(v-if="welcomeDone" class="hidden lg:block -mt-0.5 text-base-content/50") {{ t('game.welcomeDone') }}
    //- Тепловая карта: 26 недель по 7 дней (понедельник — начало колонки);
    //- на мобильном горизонтальная прокрутка (26 × 12px ≈ 312px — влезает),
    //- на десктопе клетки крупнее и карта центрируется в своей колонке
    //- (карта живёт в сетке в две колонки рядом со счётчиками)
    .overflow-x-auto
      .flex(role="img" :aria-label="t('game.activity')" class="gap-[2px] w-max mx-auto lg:gap-[3px]")
        .flex.flex-col(
          v-for="(col, ci) in columns"
          :key="ci"
          class="gap-[2px] lg:gap-[3px]"
        )
          span(class="rounded-sm size-2.5 lg:size-3"
            v-for="c in col"
            :key="c.iso"
            :class="cellClass(c)"
            :title="cellTip(c)"
          )
    //- Легенда интенсивности
    .flex.items-center.justify-end.gap-1(class="text-xs text-base-content/50")
      span {{ t('game.less') }}
      span.size-2.rounded-sm(v-for="(cls, i) in HEAT_CLASS" :key="i" :class="cls")
      span {{ t('game.more') }}
</template>
