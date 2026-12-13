<script setup lang="ts">
// ============================================================
// SessionResult.vue — итог тренировочной сессии.
//
// Сундук (props.chest — сессия заслужила награду): переменное
// подкрепление в конце сессии — случайный бонус XP, бустер ×2 или
// заморозка серии (см. shared/gamify.ts). Открытие применяется
// claimChest() из useProgress: награда в прогрессе и синке сразу.
// ============================================================
import { computed, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { useSwipeActions } from '~/composables/useSwipe'
import SpeakButton from './SpeakButton.vue'
import type { ChestReward } from '#shared/gamify'

const props = defineProps<{
  correct: number
  wrong: number
  newWords: Array<{ es: string; ru: string[] }>
  /** Сессия заслужила сундук (≥ CHEST_MIN_ANSWERS ответов) */
  chest?: boolean
  /** XP, заработанный в сессии (без бонуса сундука) — «+N XP» под кольцом */
  xp?: number
}>()

const emit = defineEmits<{ again: []; finish: [] }>()

const t = useT()
const { claimChest } = useProgress()
const total = props.correct + props.wrong
const percent = total > 0 ? Math.round((props.correct / total) * 100) : 0

// Свайп справа налево по карточке итогов = «Ещё сессия» — дубль
// основной кнопки: сессия пролистана свайпом до конца, тем же
// жестом и повторяется (кнопка остаётся запасным способом)
const { onSwipeStart, onSwipeEnd, onSwipeCancel } = useSwipeActions({
  onLeft: () => emit('again'),
})

// ============================================================
// Сундук: закрытый — до клика, открытый — показывает награду.
// rollChest/applyChest внутри claimChest; компонент только
// отображает то, что вернул стор
// ============================================================
const opened = ref(false)
const reward = ref<ChestReward | null>(null)

function openChest(): void {
  if (opened.value) return
  reward.value = claimChest()
  opened.value = true
}

const rewardIcon = computed(() => {
  if (reward.value?.kind === 'xp') return 'zap'
  if (reward.value?.kind === 'boost') return 'rocket'
  return 'flame'
})

const rewardText = computed(() => {
  const r = reward.value
  if (!r) return ''
  if (r.kind === 'xp') return t('game.chestXp', { n: r.xp ?? 0 })
  if (r.kind === 'boost') return t('game.chestBoost', { n: r.boost ?? 0 })
  return t('game.chestFreeze')
})
</script>

<template lang="pug">
.card.bg-base-100.shadow-lg.border.border-base-300.w-full.max-w-md.mx-auto(
  class="touch-pan-y select-none"
  @pointerdown.passive="onSwipeStart"
  @pointerup.passive="onSwipeEnd"
  @pointercancel.passive="onSwipeCancel"
)
  .card-body(class="p-4 sm:p-5 gap-3 sm:gap-4 items-center text-center")
    h2.text-2xl.font-bold.text-primary.anim-pop {{ t('practice.result') }}

    // Кольцо результата на «шкале»: трек (--value 100, приглушённый)
    // виден и при 0%, дуги совпадают по геометрии
    .relative.h-24.w-24
      .radial-progress.absolute.inset-0(
        style="--value: 100; --thickness: 0.5rem; --size: 100%; opacity: 0.14"
        aria-hidden="true"
      )
      .radial-progress.absolute.inset-0.text-primary.font-semibold.anim-pop(
        :style="{ '--value': percent, '--thickness': '0.5rem', '--size': '100%', '--anim-i': 1 }"
        role="progressbar"
        :aria-valuenow="percent"
      )
        span.text-lg {{ percent }}%

    // XP сессии: очки за каждое действие — итог сразу под кольцом.
    // «XP» — универсальное сокращение, без ключа i18n. Бонус сундука
    // показывается отдельно ниже — он добавляется после этой строки
    p.flex.items-center.justify-center.gap-1.font-bold.anim-pop(
      v-if="xp && xp > 0"
      class="text-warning"
    )
      AppIcon(name="zap" class="text-lg")
      | +{{ xp }} XP

    p(class="text-base-content/70")
      | {{ t('practice.resultCorrect') }}: {{ correct }} ·
      | {{ t('practice.resultWrong') }}: {{ wrong }}

    // Новые выученные слова
    .w-full(v-if="newWords.length")
      p.text-success.font-semibold.anim-pop {{ t('practice.newWords', { n: newWords.length }) }}
      .flex.flex-wrap.gap-1.justify-center(class="mt-1.5")
        span.badge.badge-success.badge-outline.anim-pop(
          v-for="(w, i) in newWords"
          :key="w.es"
          :style="{ '--anim-i': Math.min(i, 8) + 2 }"
        )
          | {{ w.es }} — {{ w.ru[0] }}

    // Сундук: закрытый (качается, приглашает открыть) → награда.
    // Переменное подкрепление — самый цепляющий механизм: награда
    // случайная, поэтому сессию хочется завершить снова
    .w-full(v-if="chest")
      button.btn.btn-warning.w-full.anim-pop(v-if="!opened" @click="openChest()")
        AppIcon(name="package" class="text-xl anim-swing")
        | {{ t('game.chest') }}
      .flex.items-center.justify-center.gap-2.rounded-xl.px-3.py-2.border(
        v-else=''
        class="bg-warning/15 border-warning/40 anim-pop"
      )
        AppIcon(:name="rewardIcon" class="text-2xl text-warning")
        p.font-semibold {{ rewardText }}

    .flex.gap-2(class="mt-1.5")
      button.btn.btn-primary(@click="emit('again')") {{ t('practice.again') }}
      button.btn.btn-ghost(@click="emit('finish')") {{ t('practice.toDashboard') }}

    // Подсказка жеста: свайп обнаруживается плохо — честно показываем
    p(class="text-xs text-base-content/45") {{ t('practice.swipeHint') }}
</template>

<style scoped>
/* «Шляпка» конца дуги у daisyui рисуется через ::after и позиционируется
   translate(calc(var(--size) / 2 - 50%)). Проценты в translate считаются
   от самого псевдоэлемента (его ширина = --thickness), поэтому при
   --size: 100% сдвиг равен нулю: точка остаётся в центре кольца и
   накрывает проценты. Прячем её — дугу рисует ::before, круглая точка
   на 12 часах (начало дуги) сохраняется */
.radial-progress::after {
  display: none;
}

/* Качание закрытого сундука: «живая» приманка без тяжёлой анимации
   (transform-only, композитинг GPU, батарея не жрёт) */
@keyframes chest-swing {
  0%,
  100% {
    transform: rotate(0deg);
  }
  25% {
    transform: rotate(-8deg);
  }
  75% {
    transform: rotate(8deg);
  }
}
.anim-swing {
  animation: chest-swing 1.6s ease-in-out infinite;
}
</style>
