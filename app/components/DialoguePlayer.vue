<script setup lang="ts">
// ============================================================
// DialoguePlayer.vue — проигрывание мини-диалога (волна 3),
// оформлен как переписка в WhatsApp.
//
// Карточка-«телефон»: шапка чата (аватар, имя партнёра,
// «онлайн»), лента сообщений на «обоях» — партнёр слева
// (белые пузыри с хвостиком), учащийся справа (зелёные,
// с двойными галочками и временем). У КАЖДОЙ реплики — обеих
// сторон — кнопка озвучки. Ход учащегося живёт в нижней
// панели («поле ввода»): русское задание, три испанских
// варианта. Верный выбор — реплика «отправляется» в чат
// справа и озвучивается в жесте клика; промах — без штрафа:
// кнопка краснеет, показываем перевод выбранного варианта
// («это значит: …»), считаем ошибки. В конце — итог и «Ещё раз».
// Лента автопрокручивается к новому сообщению.
//
// Разнообразие при повторах: на каждый запуск («Ещё раз» или
// повторное открытие) из каждой реплики случайно берётся базовый
// или альтернативный вариант (alt) — вопросы и ответы звучат
// немного другими словами на ту же тему.
// ============================================================
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useT } from '~/composables/useI18n'
import { speakEs } from '~/composables/useSpeech'
import { useSwipeActions } from '~/composables/useSwipe'
import type { Dialogue, DialogueOption } from '#shared/dialogues'
import SpeakButton from './SpeakButton.vue'

const props = defineProps<{
  dialogue: Dialogue
}>()

const emit = defineEmits<{ done: [mistakes: number] }>()

const t = useT()

/** Одно проигрывание: реплика диалога с выбранным вариантом формулировки */
type RunTurn =
  | { who: 'partner'; text: string; gloss: string }
  | { who: 'me'; task: string; correct: DialogueOption; wrong: DialogueOption[] }

/** Случайный выбор между базовым и альтернативными вариантами */
function pickVariant<T>(primary: T, alt: T[] | undefined): T {
  const n = 1 + (alt?.length ?? 0)
  const i = Math.floor(Math.random() * n)
  return i === 0 ? primary : alt![i - 1]!
}

/** Собрать проигрывание: для каждого хода — случайный вариант */
function buildRun(): RunTurn[] {
  return props.dialogue.turns.map((t) =>
    t.who === 'partner'
      ? { who: 'partner' as const, ...pickVariant({ text: t.text, gloss: t.gloss }, t.alt) }
      : {
          who: 'me' as const,
          ...pickVariant({ task: t.task, correct: t.correct, wrong: t.wrong }, t.alt),
        },
  )
}

/** Текущее проигрывание: реплики с выбранными вариантами */
const run = ref<RunTurn[]>(buildRun())

// Другой диалог (смена без перемонтирования) — новое проигрывание
watch(() => props.dialogue.id, () => {
  step.value = 0
  mistakes.value = 0
  pickedWrong.value = null
  times.value = []
  run.value = buildRun()
})

/** Сколько ходов учащегося уже завершено */
const step = ref(0)
const mistakes = ref(0)
/** Промахнувшийся вариант (красная кнопка + перевод «это значит …») */
const pickedWrong = ref<DialogueOption | null>(null)

/** Сколько всего ходов учащегося */
const meCount = computed(() => run.value.filter((x) => x.who === 'me').length)

/** Пройден ли диалог */
const done = computed(() => step.value >= meCount.value)

/**
 * Индекс активного хода: первый незавершённый ход «me» (или длина,
 * если диалог пройден). Всё до него — видимый разговор.
 */
const activeIdx = computed(() => {
  let me = 0
  for (let i = 0; i < run.value.length; i++) {
    const turn = run.value[i]!
    if (turn.who === 'me') {
      if (me === step.value) return i
      me++
    }
  }
  return run.value.length
})

/** Видимая часть разговора — всё до активного хода */
const visibleTurns = computed(() => run.value.slice(0, activeIdx.value))

/** Активный ход (задание + варианты) или null в конце */
const activeTurn = computed(() => {
  const turn = run.value[activeIdx.value]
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

/** «Ещё раз»: с начала диалога, с новыми случайными вариантами */
function reset() {
  step.value = 0
  mistakes.value = 0
  pickedWrong.value = null
  times.value = []
  run.value = buildRun()
  stamp(activeIdx.value)
}

// Свайп справа налево по пройденному диалогу = «Ещё раз» (дубль
// кнопки в итоговой панели). Посреди диалога жест не работает —
// ход выбирается вариантом, а не листанием
const { onSwipeStart, onSwipeEnd, onSwipeCancel } = useSwipeActions({
  onLeft: () => reset(),
  guard: () => done.value,
})

// ---------- Оформление чата ----------

/** Цвет аватара партнёра — детерминированно по id диалога */
const AVATAR_COLORS = ['#0ea5e9', '#14b8a6', '#a855f7', '#f97316', '#ec4899', '#22c55e', '#6366f1', '#eab308'] as const

const avatarColor = computed(() => {
  let h = 0
  for (const ch of props.dialogue.id) h = (h * 31 + ch.charCodeAt(0)) % 997
  return AVATAR_COLORS[h % AVATAR_COLORS.length]!
})

const avatarLetter = computed(() => props.dialogue.partner.trim().charAt(0).toUpperCase())

/** Время «отправки» каждой реплики (ЧЧ:ММ). Заполняется только на
 *  клиенте — SSR и гидратация рендерят пустой подвал одинаково */
const times = ref<string[]>([])

function nowHHMM(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function stamp(n: number) {
  if (typeof window === 'undefined') return
  for (let i = times.value.length; i < n; i++) times.value.push(nowHHMM())
}

onMounted(() => stamp(activeIdx.value))

watch(activeIdx, (idx) => stamp(idx))

/** Автопрокрутка ленты к последнему сообщению */
const chatEl = ref<HTMLElement | null>(null)

watch(
  () => visibleTurns.value.length,
  async () => {
    await nextTick()
    const el = chatEl.value
    if (el) el.scrollTop = el.scrollHeight
  },
)
</script>

<template lang="pug">
.wa-phone.w-full(
  class="touch-pan-y select-none"
  @pointerdown.passive="onSwipeStart"
  @pointerup.passive="onSwipeEnd"
  @pointercancel.passive="onSwipeCancel"
)
  //- Шапка чата: аватар-контакт, имя, статус
  .wa-header
    .wa-avatar(:style="{ background: avatarColor }") {{ avatarLetter }}
    div
      .wa-name {{ dialogue.partner }}
      .wa-status {{ t('dlg.online') }}

  //- Лента сообщений («обои» WhatsApp)
  .wa-chat(ref="chatEl")
    .wa-day {{ t('dlg.today') }}
    template(v-for="(turn, i) in visibleTurns" :key="i")
      //- Партнёр: слева, белая реплика + перевод + 🔊.
      //- Пузыри влетают с той стороны, откуда «пришло сообщение»
      .wa-row-in(v-if="turn.who === 'partner'")
        .wa-bubble-in.anim-wa-in
          .flex.items-center.gap-1
            span.font-semibold {{ turn.text }}
            SpeakButton(:text="turn.text")
          .wa-gloss {{ turn.gloss }}
          .wa-foot
            span {{ times[i] ?? '' }}
      //- Ответ учащегося: справа, зелёная реплика + 🔊 + галочки.
      //- У хода «me» текста нет — показываем выбранный верный вариант
      //- (turn.correct): раньше пузырь рендерился пустым — «мои
      //- сообщения» были не видны (жалоба пользователя)
      .wa-row-out(v-else)
        .wa-bubble-out.anim-wa-out
          .flex.items-center.gap-1
            span.font-semibold {{ turn.correct.text }}
            SpeakButton(:text="turn.correct.text")
          .wa-gloss {{ turn.correct.gloss }}
          .wa-foot
            span {{ times[i] ?? '' }}
            svg.wa-ticks(
              viewBox="0 0 16 11"
              width="15"
              height="10"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            )
              path(d="M1 5.8 4 8.8 9.2 2.2")
              path(d="M6.4 5.8 9.4 8.8 14.6 2.2")

  //- Нижняя панель («поле ввода»): задание + три варианта
  .wa-composer(v-if="activeTurn")
    p.text-sm(class="text-base-content/60") {{ t('dlg.youTask') }}
    p.font-semibold {{ activeTurn.task }}
    .flex.flex-col(class="gap-1.5 dlg-options mt-1")
      //- Обводка — полупрозрачный серый (.btn-soft-outline), как у
      //- плиток «Сборки фразы» и вариантов практики (запрос
      //- пользователя); появление — мгновенное, без каскада
      button.btn.btn-outline.justify-start.text-left.normal-case.h-auto.py-2(
        v-for="(o, i) in options"
        :key="i"
        :class="pickedWrong?.text === o.text ? 'btn-error text-error' : 'btn-soft-outline'"
        @click="pick(o)"
      ) {{ o.text }}
    p.text-sm.text-error.mt-1(v-if="pickedWrong")
      | {{ t('dlg.meaningWas', { s: pickedWrong.gloss }) }}

  //- Итог — в той же нижней панели
  .wa-composer(v-else-if="done")
    .alert(class="bg-success/10 border border-success/40")
      div
        h3.font-bold {{ t('dlg.done') }}
        p.text-sm {{ mistakes === 0 ? t('dlg.noMistakes') : t('dlg.mistakes', { n: mistakes }) }}
      button.btn.btn-sm.btn-success(@click="reset()") {{ t('dlg.retry') }}
</template>
