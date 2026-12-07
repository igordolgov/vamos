<script setup lang="ts">
// ============================================================
// QuizSay.vue — «Скажи то же самое»: произнести фразу голосом.
// Промпт — русская фраза (что сказать), ответ — испанская
// (распознаётся микрофоном, es-ES). Нечёткая сверка —
// shared/speech.ts: без диакритики/пунктуации, ± местоимение-
// подлежащее, одна ошибка распознавания в слове от 5 букв.
// Совпало — фраза принята («сказано вслух» +1, слово считается).
// НЕ совпало — показываем, что услышали, с ПОДСВЕТКОЙ СЛОВ:
// зелёные распознались, красные нет, «+ слово» — лишнее; без
// штрафа можно повторить или засчитать верно вручную (Web Speech
// API ошибается чаще, чем человек). Браузер без распознавания
// (Firefox) — запасной путь «набрать с клавиатуры».
// ============================================================
import { computed, nextTick, onMounted, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { useSpeechRecognition } from '~/composables/useSpeechRecognition'
import { spokenCompare, type SpokenCompareResult } from '#shared/speech'
import { normalizeTyped } from '#shared/progress-core'
import { splitRuPrompt } from '#shared/phrases/ru'
import SpeakButton from './SpeakButton.vue'
import AppIcon from './AppIcon.vue'

const props = defineProps<{
  /** Русский промпт — что сказать по-испански («По субботам я пишу») */
  questionRu: string
  /** Эталонная испанская фраза (распознаём речь и сверяем с ней) */
  answerEs: string
  /** Допустимые варианты фразы (без местоимения, короткая форма) */
  altAnswers?: string[]
  /** Ответ для набора с клавиатуры (запасной путь, нижний регистр) */
  typeAnswer?: string
  /** Альтернативы набранного ответа */
  altTypeAnswers?: string[]
  /** Краткое пояснение (после ответа) */
  explanation?: string
}>()

const emit = defineEmits<{ spoken: []; answered: [correct: boolean]; next: [] }>()

const t = useT()

/** Как отвечаем: голосом (mic) или набрать (typed). supported известен
 *  синхронно при setup — без мигания микрофона в Firefox */
const inputMode = ref<'mic' | 'typed'>('mic')

const {
  supported: speechSupported,
  listening: speechListening,
  interim: speechInterim,
  failed: speechFailed,
  start: speechStart,
  stop: speechStop,
} = useSpeechRecognition({
  lang: 'es-ES',
  fallbackLang: 'es-MX',
  onFinal: (text) => acceptSpoken(text),
})

// Без распознавания в браузере (Firefox) — сразу запасной путь
if (!speechSupported) inputMode.value = 'typed'

// ============================================================
// Состояние попытки
// ============================================================
const heard = ref<string | null>(null)
/** Сверка услышанного с эталонами: совпадение + подсветка слов */
const compare = ref<SpokenCompareResult | null>(null)
const revealed = ref(false)
/** Итог попытки: показывается после revealed */
const result = ref<'correct' | 'wrong'>('correct')
const typed = ref('')
const field = ref<HTMLInputElement | null>(null)

const candidates = computed(() => [props.answerEs, ...(props.altAnswers ?? [])])

/** Подсказки в скобках внутри промпта — серым (как в «Сборке») */
const promptParts = computed(() => splitRuPrompt(props.questionRu ?? ''))

function toggleSpeech() {
  if (speechListening.value) {
    speechStop()
    return
  }
  heard.value = null
  compare.value = null
  speechStart()
}

function retrySpeech() {
  heard.value = null
  compare.value = null
  speechStart()
}

function acceptSpoken(text: string) {
  heard.value = text
  if (revealed.value) return
  compare.value = spokenCompare(text, candidates.value)
  if (!compare.value.matched) return
  // Принято: «сказано вслух» ДО answered — счётчик в прогрессе
  // должен успеть обновиться до оценки достижений (как в Сборке)
  emit('spoken')
  revealed.value = true
  result.value = 'correct'
  emit('answered', true)
}

/** «Засчитать верно»: пользователь произнёс фразу, распознавание
 *  ошиблось (шум, акцент, движок). Самооценка — без штрафа; фраза
 *  сказана вслух — счётчик тоже растёт */
function selfAccept() {
  if (revealed.value) return
  emit('spoken')
  revealed.value = true
  result.value = 'correct'
  emit('answered', true)
}

/** «Показать ответ»: сдаться после неудачных попыток — не ошибка,
 *  но и не «сказано вслух» (emit spoken нет) */
function revealWrong() {
  if (revealed.value) return
  revealed.value = true
  result.value = 'wrong'
  emit('answered', false)
}

// ------------------------------------------------------------
// Запасной путь: набрать ответ (Firefox и браузеры без API)
// ------------------------------------------------------------
const typedCorrect = computed(() => {
  const norm = normalizeTyped(typed.value)
  if (!norm) return false
  const variants = [props.typeAnswer ?? '', ...(props.altTypeAnswers ?? [])]
  return variants.some((v) => normalizeTyped(v) === norm)
})

function checkTyped() {
  if (revealed.value || !typed.value.trim()) return
  revealed.value = true
  result.value = typedCorrect.value ? 'correct' : 'wrong'
  emit('answered', typedCorrect.value)
}

onMounted(() => {
  // Автофокус поля (актуален для запасного пути ввода)
  void nextTick(() => field.value?.focus())
})
</script>

<template lang="pug">
.card.bg-base-100.shadow-lg.border.border-base-300.w-full
  .card-body(class="gap-2 sm:gap-3 p-3 sm:p-4")
    // Промпт: что сказать (подсказки в скобках — серым)
    .text-center
      p(class="text-sm text-base-content/60") {{ t('practice.sayTask') }}
      h2.text-xl.font-bold(class="sm:text-2xl")
        span(
          v-for="(p, i) in promptParts"
          :key="i"
          :class="p.hint ? 'font-normal text-base-content/50' : ''"
        ) {{ p.text }}

    // Голос: микрофон → слушаю → распознано
    .flex.flex-col.items-center.gap-2(v-if="inputMode === 'mic'")
      template(v-if="!revealed")
        button.btn.btn-lg(
          :class="speechListening ? 'btn-error text-white' : 'bg-green-800 text-white'"
          @click="toggleSpeech()"
        )
          AppIcon(:name="speechListening ? 'square' : 'mic'" class="mr-1")
          | {{ speechListening ? t('practice.micStop') : t('practice.micSay') }}
        p.text-xs(v-if="speechListening" class="text-base-content/50")
          | {{ t('practice.micListening') }} {{ speechInterim }}
        p.text-xs(v-else-if="!heard" class="text-base-content/40")
          | {{ t('practice.sayHint') }}
        // Ошибки движка — объясняющие строки
        .rounded-xl.text-center(v-if="speechFailed === 'denied'" class="bg-warning/10 p-2 border border-warning/30 w-full")
          p.text-sm {{ t('practice.micUnavailable') }}
        .rounded-xl.text-center(v-else-if="speechFailed === 'nospeech'" class="bg-warning/10 p-2 border border-warning/30 w-full")
          p.text-sm {{ t('practice.micNoSpeech') }}
        .rounded-xl.text-center(v-else-if="speechFailed === 'network'" class="bg-warning/10 p-2 border border-warning/30 w-full")
          p.text-sm {{ t('practice.micNetwork') }}
        // Распознано, но не совпало: подсветка слов, БЕЗ штрафа —
        // повторить / засчитать верно / показать ответ
        .rounded-xl.w-full(v-else-if="heard && compare" class="bg-info/10 p-2 border border-info/30")
          p.text-sm.text-center
            | {{ t('practice.micHeard') }} «{{ heard }}» — {{ t('practice.micNotAnswer') }}
          .flex.flex-wrap.justify-center.gap-x-1.mt-1
            span.text-sm.font-bold(
              v-for="(w, i) in compare.words"
              :key="i"
              :class="w.ok ? 'text-success' : 'text-error line-through'"
            ) {{ w.word }}
            span(
              class="text-sm font-medium text-base-content/50"
              v-for="(x, i) in compare.extra"
              :key="'x' + i"
            ) +{{ x }}
          p.text-xs.mt-1(class="text-base-content/50")
            | {{ t('practice.sayWordsHint') }}
          .flex.flex-wrap.justify-center.gap-1.mt-1
            button.btn.btn-xs.btn-outline(@click="retrySpeech()") {{ t('practice.micRetry') }}
            button.btn.btn-xs.btn-success(@click="selfAccept()") {{ t('practice.sayAccept') }}
            button.btn.btn-xs.btn-ghost(@click="revealWrong()") {{ t('practice.sayShow') }}
        // Эталон послушать (пока не говорим и не распознали)
        .flex.items-center.justify-center.gap-2(v-if="!speechListening && !heard")
          span.text-xs(class="text-base-content/40") {{ t('practice.micPlayRef') }}
          SpeakButton(:text="answerEs")
      // Итог попытки
      .text-center(v-else)
        p.text-2xl.font-bold(class="animate-feedback" :class="result === 'correct' ? 'text-success' : 'text-error'")
          | {{ result === 'correct' ? '✓' : '✗' }} {{ heard ?? '' }}
        .flex.items-center.justify-center.gap-2.mt-1
          span.text-2xl.font-bold.text-primary {{ answerEs }}
          SpeakButton(:text="answerEs")

    // Запасной путь: набрать ответ с клавиатуры (Firefox / кнопка)
    div(v-else)
      p.text-xs(class="text-base-content/50")
        | {{ speechSupported ? t('practice.sayTypedHint') : t('practice.micUnavailable') }}
      input.input.input-lg.w-full.text-center.text-xl(
        v-if="!revealed"
        ref="field"
        v-model="typed"
        type="text"
        :placeholder="t('practice.typeHere')"
        autocomplete="off"
        autocapitalize="none"
        spellcheck="false"
        @keyup.enter="checkTyped()"
      )
      .text-center(v-else)
        p.text-2xl.font-bold(class="animate-feedback" :class="result === 'correct' ? 'text-success' : 'text-error'")
          | {{ result === 'correct' ? '✓' : '✗' }} {{ typed.trim() }}
        p(class="text-sm text-base-content/60 mt-1" v-if="result === 'wrong'") {{ t('practice.answerWas') }}
        .flex.items-center.justify-center.gap-2.mt-1
          span.text-2xl.font-bold.text-primary {{ answerEs }}
          SpeakButton(:text="answerEs")

    // Переключатель пути: голос ⇄ клавиатура (маленькая, не мешает)
    button.btn.btn-xs.btn-ghost(
      v-if="!revealed"
      @click="inputMode = inputMode === 'mic' ? 'typed' : 'mic'"
    ) {{ inputMode === 'mic' ? t('practice.saySwitchTyped') : t('practice.saySwitchMic') }}

    // Кнопка: «Проверить» (typed) → «Дальше»
    button.btn.text-lg(
      :class="revealed ? 'btn-primary' : 'bg-green-800 text-white'"
      :disabled="inputMode === 'typed' && !revealed && !typed.trim()"
      @click="revealed ? emit('next') : checkTyped()"
      v-if="inputMode === 'typed' || revealed"
    ) {{ revealed ? t('practice.next') : t('practice.check') }}
</template>
