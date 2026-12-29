<script setup lang="ts">
// ============================================================
// GameLevelStrip.vue — компактная полоса уровня и XP в самом
// верху дашборда. На мобильных и планшетах (до lg) — первая
// строка героя: уровень виден сразу, без прокрутки (жалоба:
// «нет показа XP, подними отображение уровней выше — самая
// мотивирующая информация должна помещаться на первый экран»).
// На десктопе (lg+) полоса остаётся в GameCard — здесь она
// скрыта (lg:hidden), чтобы дашборд не дублировал её и
// сохранял уложенный в один экран вид.
//
// Мотивирующая строка: «Nivel N» + полоса прогресса +
// накопленный XP; ниже — сколько XP осталось до следующего
// уровня (эффект близости цели: у финиша ускоряются). Новичку
// под полосой объясняется заполнение на 20% (endowed progress).
//
// Всё считается чистыми функциями shared/gamify.ts от
// реактивного пропа: после ответа полоса пересчитывается сама.
// ============================================================
import { computed } from 'vue'
import type { Progress } from '#shared/types'
import { levelState, WELCOME_XP } from '#shared/gamify'
import { useT } from '~/composables/useI18n'

const props = defineProps<{ progress: Progress }>()

const t = useT()

const lv = computed(() => levelState(props.progress.xp ?? WELCOME_XP))

// Накопленный XP — счёт, видимый числом (XP универсальное
// сокращение — без ключа i18n)
const xpTotal = computed(() => props.progress.xp ?? WELCOME_XP)

const barWidth = computed(() => `${Math.round(lv.value.frac * 100)}%`)

// Endowed progress: новичок стартует с полосой, заполненной на
// 20% — строка под полосой объясняет, откуда заполнение
const welcomeDone = computed(
  () => lv.value.level === 1 && xpTotal.value === WELCOME_XP,
)

// Под полосой: остаток до следующего уровня. У новичка с точным
// приветственным бонусом — объяснение полосы; на высшем уровне —
// «Nivel máximo»
const subtitle = computed(() => {
  if (lv.value.maxed) return t('game.levelMax')
  if (welcomeDone.value) return t('game.welcomeDone')
  return lv.value.remaining === 1
    ? t('game.levelLeft1', { m: lv.value.next })
    : t('game.levelLeft', { n: lv.value.remaining, m: lv.value.next })
})
</script>

<template lang="pug">
div
  //- Уровень + полоса + накопленный XP — в одну строку
  .flex.items-center.gap-2(class="text-sm")
    AppIcon(name="medal" class="text-lg text-primary shrink-0")
    span.font-bold.whitespace-nowrap {{ t('game.level', { n: lv.level }) }}
    .flex-1.h-2.rounded-full.overflow-hidden(class="bg-base-200")
      .h-full.rounded-full(
        class="bg-primary transition-all duration-500"
        :style="{ width: barWidth }"
        role="progressbar"
        :aria-valuenow="Math.round(lv.frac * 100)"
      )
    .flex.items-center(class="gap-0.5 shrink-0")
      AppIcon(name="zap" class="text-sm text-warning")
      span.text-xs.font-bold.whitespace-nowrap {{ xpTotal }} XP
  p.text-xs(class="mt-0.5 text-base-content/50") {{ subtitle }}
</template>
