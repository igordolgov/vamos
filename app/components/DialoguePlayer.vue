<script setup lang="ts">
// ============================================================
// DialoguePlayer.vue — проигрывание мини-диалога (волна 3).
//
// Партнёр говорит по-испански (реплика + русский перевод,
// кнопка 🔊 послушать). Ход учащегося: задание — русское
// предложение («что сказать»), три кнопки-варианта на испанском.
// Верный выбор — реплика встаёт в разговор (зелёная, справа) и
// озвучивается; промах — без штрафа: кнопка краснеет, показываем
// перевод выбранного варианта («это значит: …»), считаем ошибки.
// В конце — итог: «Диалог пройден» + число промахов + «Ещё раз».
// Варианты перемешиваются на каждом ходе.
// ============================================================
import { computed, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { speakEs } from '~/composables/useSpeech'
import type { Dialogue, DialogueOption } from '#shared/dialogues'
import SpeakButton from './SpeakButton.vue'

const props = defineProps<{
  dialogue: Dialogue
}>()

const emit = defineEmits<{ done: [mistakes: number] }>()

const t = useT()

/** Сколько ходов учащегося уже завершено */
const step = ref(0)
const mistakes = ref(0)
/** Промахнувшийся вариант (красная кнопка + перевод «это значит …») */
const pickedWrong = ref<DialogueOption | null>(null)

/** Сколько всего ходов учащегося */
const meCount = computed(() => props.dialogue.turns.filter((x) => x.who === 'me').length)

/** Пройден ли диалог */
const done = computed(() => step.value >= meCount.value)

/**
 * Индекс активного хода: первый незавершённый ход «me» (или длина,
 * если диалог пройден). Всё до него — видимый разговор.
 */
const activeIdx = computed(() => {
  let me = 0
  for (let i = 0; i < props.dialogue.turns.length; i++) {
    const turn = props.dialogue.turns[i]!
    if (turn.who === 'me') {
      if (me === step.value) return i
      me++
    }
  }
  return props.dialogue.turns.length
})

/** Видимая часть разговора — всё до активного хода */
const visibleTurns = computed(() => props.dialogue.turns.slice(0, activeIdx.value))

/** Активный ход (задание + варианты) или null в конце */
const activeTurn = computed(() => {
  const turn = props.dialogue.turns[activeIdx.value]
  return turn && turn.who === 'me' ? turn : null
})

/** Варианты активного хода: верный + два отвлекающих, перемешаны.
 *  Пересобираются при смене хода — кнопки не прыгают во время выбора */
const options = computed<DialogueOption[]>(() => {
  const turn = activeTurn.value
  if (!turn) return []
  const arr: DialogueOption[] = [turn.correct, ...turn.wrong]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j]!, arr[i]!]
  }
  return arr
})

/** Выбор варианта: верный — реплика в разговор и озвучка; промах —
 *  красная кнопка + перевод выбранного (учимся на значении), ошибки +1 */
function pick(opt: DialogueOption) {
  const turn = activeTurn.value
  if (!turn || done.value) return
  if (opt.text === turn.correct.text) {
    pickedWrong.value = null
    // Озвучка — внутри жеста клика: iOS/Safari требуют активацию
    void speakEs(opt.text)
    step.value++
    if (done.value) emit('done', mistakes.value)
    return
  }
  pickedWrong.value = opt
  mistakes.value++
}

/** «Ещё раз»: с начала диалога */
function reset() {
  step.value = 0
  mistakes.value = 0
  pickedWrong.value = null
}
</script>

<template lang="pug">
.w-full
  // Пройденная часть разговора
  .flex.flex-col(class="gap-1.5")
    template(v-for="(turn, i) in visibleTurns" :key="i")
      // Партнёр: слева, испанский + перевод + 🔊
      .chat.chat-start(v-if="turn.who === 'partner'")
        .chat-bubble(class="bg-base-200 text-base-content")
          .flex.items-center.gap-1
            span.font-semibold {{ turn.text }}
            SpeakButton(:text="turn.text")
          .text-xs(class="mt-0.5 opacity-70") {{ turn.gloss }}
      // Ответ учащегося: справа, зелёная реплика
      .chat.chat-end(v-else)
        .chat-bubble.bg-primary(class="text-primary-content")
          span.font-semibold {{ turn.text }}
          .text-xs(class="mt-0.5 opacity-80") {{ turn.gloss }}

  // Активный ход: задание + три варианта
  .card.bg-base-100.shadow-sm.border.border-base-300.w-full.mt-2(v-if="activeTurn")
    .card-body(class="gap-2 p-3")
      p.text-sm(class="text-base-content/60") {{ t('dlg.youTask') }}
      p.font-semibold {{ activeTurn.task }}
      .flex.flex-col(class="gap-1.5 dlg-options")
        button.btn.btn-outline.justify-start.text-left.normal-case.h-auto.py-2(
          v-for="(o, i) in options"
          :key="i"
          :class="pickedWrong?.text === o.text ? 'btn-error btn-outline text-error' : ''"
          @click="pick(o)"
        ) {{ o.text }}
      p.text-sm.text-error(v-if="pickedWrong")
        | {{ t('dlg.meaningWas', { s: pickedWrong.gloss }) }}

  // Итог
  .alert.mt-2(v-if="done" class="bg-success/10 border border-success/40")
    div
      h3.font-bold {{ t('dlg.done') }}
      p.text-sm {{ mistakes === 0 ? t('dlg.noMistakes') : t('dlg.mistakes', { n: mistakes }) }}
    button.btn.btn-sm.btn-success(@click="reset()") {{ t('dlg.retry') }}
</template>
