<script setup lang="ts">
// ============================================================
// SessionResult.vue — итог тренировочной сессии.
// ============================================================
import { useT } from '~/composables/useI18n'
import { useSwipeActions } from '~/composables/useSwipe'
import SpeakButton from './SpeakButton.vue'

const props = defineProps<{
  correct: number
  wrong: number
  newWords: Array<{ es: string; ru: string[] }>
}>()

const emit = defineEmits<{ again: []; finish: [] }>()

const t = useT()
const total = props.correct + props.wrong
const percent = total > 0 ? Math.round((props.correct / total) * 100) : 0

// Свайп справа налево по карточке итогов = «Ещё сессия» — дубль
// основной кнопки: сессия пролистана свайпом до конца, тем же
// жестом и повторяется (кнопка остаётся запасным способом)
const { onSwipeStart, onSwipeEnd, onSwipeCancel } = useSwipeActions({
  onLeft: () => emit('again'),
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
</style>
