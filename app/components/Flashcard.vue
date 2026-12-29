<script setup lang="ts">
// ============================================================
// Flashcard.vue — карточка интервального повторения.
// Лицо — русский перевод: нужно вспомнить слово по-испански,
// перевернуть карточку (озвучка — в жесте клика, браузеры не
// блокируют) и честно оценить себя: «Знаю» / «Учить ещё».
// Оценка двигает карточку по уровням Лейтнера (shared/srs.ts),
// поэтому важна честность — подсказки на лице нет.
//
// Листание (по просьбе пользователя): свайп ВЛЕВО — «Знаю»
// (карточка уходит «для продолжения»), свайп ВПРАВО — «Учить
// ещё» (вернётся в конце сессии). Свайп работает и мышью
// (Pointer Events), и пальцем; до переворота листание отключено —
// сначала честно вспомнить, потом оценить. Кнопки остаются
// как запасной способ (и для тестов/доступности: стрелки ← →).
// ============================================================
import { computed, onBeforeUnmount, ref } from 'vue'
import type { Word } from '#shared/types'
import { useT } from '~/composables/useI18n'
import { speakEs } from '~/composables/useSpeech'
import { splitRuPrompt } from '#shared/phrases/ru'
import { useHintFading } from '~/composables/useHintFading'
import SpeakButton from './SpeakButton.vue'

// withDefaults: Vue приводит отсутствующий boolean-проп к false —
// а озвучка переворота должна быть ВКЛЮЧЕНА, когда переключатель
// не трогали (тот же приём, что colorTiles в QuizBuild)
const props = withDefaults(
  defineProps<{
    /** Слово карточки (выученное: из knownSet) */
    word: Word
    /** Озвучка при перевороте (запрос пользователя: переключатель
     *  отключения озвучивания в «Карточках» — settings.cardAutoVoice).
     *  По умолчанию ВКЛЮЧЕНА: переворот произносит слово сам (в жесте
     *  клика — браузеры не блокируют); false — только ручная кнопка 🔊
     *  на обороте. Настройка — переключатель на странице «Карточек» */
    autoVoice?: boolean
  }>(),
  { autoVoice: true },
)

const emit = defineEmits<{ rate: [ok: boolean] }>()

const t = useT()
const flipped = ref(false)

/** Подсказки в скобках русского промпта («Вы (вежл.)») — серым */
// Fading подсказок (Renkl/Atkinson): на B1/B2 служебные скобки скрыты;
// смысловые скобки перевода остаются («курица (мясо)»)
const { fade } = useHintFading()
const frontParts = computed(() => splitRuPrompt(fade(props.word.ru[0] ?? '')))

function flip() {
  if (flipped.value) return
  flipped.value = true
  // Озвучка внутри жеста клика — не блокируется политикой активации;
  // выключается переключателем на странице «Карточек» (review.vue):
  // ручная кнопка 🔊 на обороте остаётся всегда
  if (props.autoVoice) void speakEs(props.word.es)
}

// ============================================================
// Листание: влево — «Знаю», вправо — «Учить ещё»
// ============================================================
/** Порог срабатывания (px): дальше — оценка, ближе — возврат */
const SWIPE_THRESHOLD = 80

/** Смещение карточки при перетаскивании (px) */
const dragX = ref(0)
/** Идёт перетаскивание (без transition — следует за пальцем) */
const dragging = ref(false)
/** Карточка улетела: 'know' (влево) | 'learn' (вправо) */
const flyOut = ref<'know' | 'learn' | null>(null)
/** Начальные координаты жеста */
let startX = 0
let startY = 0
/** Жест стал горизонтальным (вертикальный — это скролл страницы) */
let horizontal = false
/** Защита от двойной оценки (уликает + кнопка) */
let rated = false
/** Таймер улёта: снимается при размонтировании — иначе emit уходит
 *  в никуда после смены карточки/ухода со страницы */
let rateTimer: ReturnType<typeof setTimeout> | null = null

/** Стиль карточки: следование за пальцем / улёт / покой */
const cardStyle = computed(() => {
  if (flyOut.value) {
    const dir = flyOut.value === 'know' ? -1 : 1
    return {
      transform: `translateX(${dir * 120}%) rotate(${dir * 14}deg)`,
      opacity: '0',
      transition: 'transform 0.18s ease-in, opacity 0.18s ease-in',
    }
  }
  if (dragging.value) {
    return {
      transform: `translateX(${dragX.value}px) rotate(${dragX.value / 24}deg)`,
      transition: 'none',
    }
  }
  return { transform: 'translateX(0) rotate(0deg)', transition: 'transform 0.15s ease-out' }
})

/** Подсветка краёв: насколько жест близок к порогу (0..1) */
const knowGlow = computed(() => (dragX.value < 0 ? Math.min(-dragX.value / SWIPE_THRESHOLD, 1) : 0))
const learnGlow = computed(() => (dragX.value > 0 ? Math.min(dragX.value / SWIPE_THRESHOLD, 1) : 0))

function onPointerDown(e: PointerEvent) {
  if (!flipped.value || flyOut.value || rated) return
  dragging.value = true
  horizontal = false
  startX = e.clientX
  startY = e.clientY
  dragX.value = 0
  // Держим указатель за пределами карточки (палец «уехал») — события продолжаются
  try {
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  } catch {
    // старые браузеры без setPointerCapture — работаем как есть
  }
}

function onPointerMove(e: PointerEvent) {
  if (!dragging.value) return
  const dx = e.clientX - startX
  const dy = e.clientY - startY
  // Пока жест не определён: горизонталь сильнее вертикали — листание,
  // иначе (вертикальный свайп) — отдаём скроллу страницы
  if (!horizontal) {
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return
    if (Math.abs(dy) > Math.abs(dx)) {
      dragging.value = false
      dragX.value = 0
      return
    }
    horizontal = true
  }
  dragX.value = dx
}

function onPointerUp() {
  if (!dragging.value) return
  dragging.value = false
  const dx = dragX.value
  dragX.value = 0
  if (Math.abs(dx) >= SWIPE_THRESHOLD) rate(dx < 0)
}

/** Оценка с улётом карточки: свайп/клавиши и кнопки — один путь */
function rate(ok: boolean) {
  if (rated) return
  rated = true
  flyOut.value = ok ? 'know' : 'learn'
  // Даём увидеть улёт (0.18s transition) — и только потом смена карточки
  if (rateTimer) clearTimeout(rateTimer)
  rateTimer = setTimeout(() => {
    rateTimer = null
    emit('rate', ok)
  }, 170)
}

onBeforeUnmount(() => {
  if (rateTimer) clearTimeout(rateTimer)
})

/** Клавиатура: ← «Знаю», → «Учить ещё» (доступность + десктоп) */
function onKey(e: KeyboardEvent) {
  if (!flipped.value) return
  if (e.key === 'ArrowLeft') rate(true)
  if (e.key === 'ArrowRight') rate(false)
}
</script>

<template lang="pug">
div
  //- Лицо карточки: вспомнить испанское слово и перевернуть.
  //- Новая карточка появляется мгновенно (перемонт по seq в review.vue):
  //- «выпрыгивание» каждой карточки выглядело мельканием (запрос
  //- пользователя)
  .card.bg-base-100.shadow-lg.border.border-base-300.w-full.cursor-pointer.select-none(
    v-if="!flipped"
    role="button"
    tabindex="0"
    class="min-h-44"
    :aria-label="t('review.flip')"
    @click="flip()"
    @keydown.enter="flip()"
  )
    .card-body.items-center.justify-center(class="gap-1 p-4")
      p(class="text-sm text-base-content/60") {{ t('review.front') }}
      h2.font-bold.text-base-content(class="text-3xl sm:text-4xl")
        span(
          v-for="(p, i) in frontParts"
          :key="i"
          :class="p.hint ? 'font-normal text-xl text-base-content/50 sm:text-2xl' : ''"
        ) {{ p.text }}
      p.mt-2(class="text-xs text-base-content/40") {{ t('review.flip') }}

  //- Оборот: испанское слово + листание (влево «Знаю», вправо «Учить ещё»)
  .relative(
    v-else
  )
    //- Подсветка-подсказка направления (до порога — только намёк)
    .absolute.inset-y-2.left-0.z-10.flex.items-center.pl-2.pointer-events-none(
      class="rounded-lg"
      :style="{ opacity: knowGlow }"
    )
      span.badge.badge-success.badge-lg.font-semibold ✓ {{ t('review.know') }}
    .absolute.inset-y-2.right-0.z-10.flex.items-center.pr-2.pointer-events-none(
      class="rounded-lg"
      :style="{ opacity: learnGlow }"
    )
      span.badge.badge-error.badge-lg.font-semibold {{ t('review.dontKnow') }} ↻
    .card.items-center.justify-center.bg-base-100.shadow-lg.border.w-full.select-none.touch-pan-y(
      tabindex="0"
      class="border-primary/40 min-h-44 cursor-grab active:cursor-grabbing"
      :aria-label="t('review.swipeHint')"
      :style="cardStyle"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @keydown="onKey"
    )
      .card-body.items-center.justify-center(class="gap-1 p-4")
        .flex.items-center.justify-center.gap-2
          h2.font-bold.text-primary(class="text-3xl sm:text-4xl") {{ word.es }}
          SpeakButton(:text="word.es")
        p.font-medium(class="text-base-content/80") {{ word.ru.join(', ') }}
        p(v-if="word.ruHint" class="text-sm text-base-content/55") {{ word.ruHint }}

  //- Самооценка — только после переворота; порядок кнопок = направлению
  //- свайпа: слева «Знаю», справа «Учить ещё» (крупные — главные кнопки экрана)
  .grid.grid-cols-2.gap-2.mt-2(v-if="flipped")
    button.btn.btn-success.text-base(@click="rate(true)")
      | ✓ {{ t('review.know') }}
    button.btn.btn-outline.btn-error.text-base(@click="rate(false)")
      | ↻ {{ t('review.dontKnow') }}
  p.mt-1.text-center(class="text-xs text-base-content/45" v-if="flipped") {{ t('review.swipeHint') }}
</template>
