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
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { useLeadMemory } from '~/composables/useLeadMemory'
import { useSpeechRecognition } from '~/composables/useSpeechRecognition'
import { useProgress } from '~/composables/useProgress'
import { spokenCompare, type SpokenCompareResult } from '#shared/speech'
import { speechLevelIndex, type SpeechOutcome } from '#shared/speech-meter'
import { normalizeTyped } from '#shared/progress-core'
import { classifyTypedDiff, pickWrongLead } from '#shared/feedback'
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

const emit = defineEmits<{ spoken: []; answered: [correct: boolean]; next: []; guessed: [] }>()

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
// Шкала говорения: накопительная полоса 0..100 (общая для
// приложения, живёт в Progress.speech — правила в
// shared/speech-meter.ts). Награда: +3 — сказал сам, не слушая
// эталон; +1 — повторил за диктором. Штраф: −(неверные слова),
// не глубже −5, только за ЗАВЕРШЁННУЮ неудачу — промежуточные
// несовпадения микрофона не наказываются (не отпугиваем).
// ============================================================
const { progress, applySpeechOutcome } = useProgress()
const speakMeter = computed(() => progress.value.speech?.meter ?? 0)
const speakLevel = computed(() => speechLevelIndex(speakMeter.value))

/** Дельта последнего исхода — пилюля над полосой (+3% / −2%) */
const lastDelta = ref<number | null>(null)
/** Счётчик исходов — перезапуск CSS-анимаций через смену ключа */
const deltaSeq = ref(0)
/** Одноразовый блик при пополнении / красная вспышка при штрафе */
const fx = ref<'up' | 'down' | null>(null)
const shimmerOn = ref(false)
/** Pop названия уровня при переходе порога (25/50/75/100) */
const levelKey = ref(0)
const levelPop = ref(false)
let fxTimer: ReturnType<typeof setTimeout> | null = null
let popTimer: ReturnType<typeof setTimeout> | null = null

function recordOutcome(outcome: SpeechOutcome) {
  const res = applySpeechOutcome(outcome)
  if (res.delta === 0) return
  lastDelta.value = res.delta
  deltaSeq.value++
  fx.value = res.delta > 0 ? 'up' : 'down'
  shimmerOn.value = res.delta > 0
  if (fxTimer) clearTimeout(fxTimer)
  fxTimer = setTimeout(() => {
    fx.value = null
    shimmerOn.value = false
  }, 900)
  if (res.levelUp) {
    levelKey.value++
    levelPop.value = true
    if (popTimer) clearTimeout(popTimer)
    popTimer = setTimeout(() => {
      levelPop.value = false
    }, 600)
  }
}

onUnmounted(() => {
  if (fxTimer) clearTimeout(fxTimer)
  if (popTimer) clearTimeout(popTimer)
})

/** Эталон слушали перед речью в этом упражнении — «повтор за диктором» */
const refListened = ref(false)
/** Были ли речевые попытки и сколько слов последняя не совпала */
const spokenAttempts = ref(false)
const spokenWrong = ref(0)

// ============================================================
// Состояние попытки
// ============================================================
const heard = ref<string | null>(null)
/** Сверка услышанного с эталонами: совпадение + подсветка слов */
const compare = ref<SpokenCompareResult | null>(null)
const revealed = ref(false)
/** Итог попытки: показывается после revealed */
const result = ref<'correct' | 'wrong'>('correct')
/** Подводка к верному ответу при промахе (вероятностная обратная
 *  связь, shared/feedback.ts): направляющая «почти — сверь…» /
 *  мягкая «ещё не закрепилось» / обычная метка. У «показать ответ»
 *  (микрофон) набранного нет — подводка вероятностная */
const leadKey = ref('practice.answerWas')
const typed = ref('')
const field = ref<HTMLInputElement | null>(null)

// ============================================================
// SRL-мониторинг (Волна 3): честная метка после ВЕРНОГО ответа
// (и голосом, и запасным набором — догадка возможна в обоих).
// «Догадался» emit('guessed') → практика добавит упражнение в
// очередь повторения сессии. Ряд НИЖЕ кнопки — карточка дорастает
// вниз, «Дальше» не сдвигается
// ============================================================
const tagged = ref(false)
function tag(knew: boolean) {
  tagged.value = true
  if (!knew) emit('guessed')
}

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
  if (!compare.value.matched) {
    // Промежуточная попытка: слова учтём для штрафа, если пользователь
    // сдастся; саму попытку шкалой НЕ наказываем — микрофон ошибается сам
    spokenAttempts.value = true
    spokenWrong.value = compare.value.words.filter((w) => !w.ok).length
    return
  }
  // Шкала говорения: +3 сам / +1 за эталоном
  recordOutcome({ kind: 'spoken', listened: refListened.value })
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
  // Сказано вслух, но машина не поняла: +1 — голос был, а верность
  // подтвердил сам человек (ниже машинного совпадения)
  recordOutcome({ kind: 'self' })
  emit('spoken')
  revealed.value = true
  result.value = 'correct'
  emit('answered', true)
}

/** «Показать ответ»: сдаться после неудачных попыток — не ошибка,
 *  но и не «сказано вслух» (emit spoken нет). Штраф — мягкий:
 *  −(неверные слова последней попытки), а без попыток — 0 */
function revealWrong() {
  if (revealed.value) return
  // Набранного текста нет — направляющей по разнице не вывести;
  // вероятностный тон: мягкая формулировка вместо приговора,
  // недавние формулировки не повторяются (память сессии)
  const fb = useLeadMemory()
  leadKey.value = pickWrongLead('far', Math.random, fb.recentLeads())
  fb.rememberLead(leadKey.value)
  recordOutcome(
    spokenAttempts.value
      ? { kind: 'failed', wrongWords: spokenWrong.value }
      : { kind: 'failed-silent' },
  )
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

/** Варианты эталона для подсчёта неверных слов набранного ответа */
const typedVariants = computed(() => {
  const list = [props.typeAnswer ?? '', ...(props.altTypeAnswers ?? [])].filter((v) => v.trim())
  return list.length ? list : [props.answerEs]
})

function checkTyped() {
  if (revealed.value || !typed.value.trim()) return
  const ok = typedCorrect.value
  // Вероятностная подводка по разнице с эталоном (shared/feedback.ts)
  if (!ok) {
    const fb = useLeadMemory()
    leadKey.value = pickWrongLead(classifyTypedDiff(typed.value, typedVariants.value), Math.random, fb.recentLeads())
    fb.rememberLead(leadKey.value)
  }
  if (ok) {
    // Набрано верно: голоса не было — +1 (ниже речи вслух)
    recordOutcome({ kind: 'typed', correct: true, wrongWords: 0 })
  } else {
    const wrong = spokenCompare(typed.value, typedVariants.value).words.filter((w) => !w.ok).length
    recordOutcome({ kind: 'typed', correct: false, wrongWords: wrong })
  }
  revealed.value = true
  result.value = ok ? 'correct' : 'wrong'
  emit('answered', ok)
}

onMounted(() => {
  // Автофокус поля (актуален для запасного пути ввода)
  void nextTick(() => field.value?.focus())
})
</script>

<template lang="pug">
.card.bg-base-100.shadow-lg.border.border-base-300.w-full
  .card-body(class="gap-2 sm:gap-3 p-3 sm:p-4")
    //- Шкала говорения: накопительный индикатор уверенной речи
    //- (0..100, общая для приложения). Вся анимация — transform/
    //- opacity (compositor-слои, без пересчёта раскладки)
    .speech-meter
      .flex.items-baseline.justify-between(class="gap-2")
        span.text-xs(class="text-base-content/55")
          span.font-semibold {{ t('practice.speakMeter') }}
          span.mx-1(class="text-base-content/30") ·
          span.speech-meter-level.font-medium.text-success(
            :key="levelKey"
            class="align-middle"
            :class="{ 'speech-meter-level--pop': levelPop }"
          ) {{ t('practice.speakLevel' + (speakLevel + 1)) }}
        span.text-xs.font-bold(class="tabular-nums text-base-content/70") {{ speakMeter }}%
      .speech-meter-track.mt-1
        .speech-meter-fill(
          :style="{ transform: 'scaleX(' + speakMeter / 100 + ')' }"
          :class="speakMeter >= 100 ? 'speech-meter-fill--gold' : fx === 'down' ? 'speech-meter-fill--down' : ''"
        )
        .speech-meter-shimmer(v-if="shimmerOn" :key="'shimmer-' + deltaSeq")
      .speech-meter-pill(
        v-if="lastDelta !== null"
        :key="'delta-' + deltaSeq"
        :class="lastDelta > 0 ? 'speech-meter-pill--up' : 'speech-meter-pill--down'"
      ) {{ lastDelta > 0 ? '+' : '' }}{{ lastDelta }}%

    //- Промпт: что сказать (подсказки в скобках — серым)
    .text-center
      p(class="text-sm text-base-content/60") {{ t('practice.sayTask') }}
      h2.text-xl.font-bold(class="sm:text-2xl")
        span(
          v-for="(p, i) in promptParts"
          :key="i"
          :class="p.hint ? 'font-normal text-base-content/50' : ''"
        ) {{ p.text }}

    //- Голос: микрофон → слушаю → распознано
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
        //- Ошибки движка — объясняющие строки
        .rounded-xl.text-center(v-if="speechFailed === 'denied'" class="bg-warning/10 p-2 border border-warning/30 w-full")
          p.text-sm {{ t('practice.micUnavailable') }}
        .rounded-xl.text-center(v-else-if="speechFailed === 'nospeech'" class="bg-warning/10 p-2 border border-warning/30 w-full")
          p.text-sm {{ t('practice.micNoSpeech') }}
        .rounded-xl.text-center(v-else-if="speechFailed === 'network'" class="bg-warning/10 p-2 border border-warning/30 w-full")
          p.text-sm {{ t('practice.micNetwork') }}
        //- Распознано, но не совпало: подсветка слов, БЕЗ штрафа —
        //- повторить / засчитать верно / показать ответ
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
        //- Эталон послушать (пока не говорим и не распознали).
        //- Клик по эталону = «повтор за диктором» → награда +1 вместо
        //- +3: запоминаем прослушивание (capture — раньше кнопки)
        .flex.items-center.justify-center.gap-2(v-if="!speechListening && !heard")
          span.text-xs(class="text-base-content/40") {{ t('practice.micPlayRef') }}
          span(@click.capture="refListened = true")
            SpeakButton(:text="answerEs")
      //- Итог попытки
      .text-center(v-else)
        p.text-2xl.font-bold(class="animate-feedback" :class="result === 'correct' ? 'text-success' : 'text-error'")
          | {{ result === 'correct' ? '✓' : '✗' }} {{ heard ?? '' }}
        .flex.items-center.justify-center.gap-2.mt-1
          span.text-2xl.font-bold.text-primary {{ answerEs }}
          SpeakButton(:text="answerEs")

    //- Запасной путь: набрать ответ с клавиатуры (Firefox / кнопка).
    //- Зона ввода/результата зарезервирована (min-h на высоту результата):
    //- карточка не вырастает при проверке (запрос пользователя)
    div(v-else)
      p.text-xs(class="text-base-content/50")
        | {{ speechSupported ? t('practice.sayTypedHint') : t('practice.micUnavailable') }}
      div(class="min-h-[92px] flex flex-col justify-center")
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
          p(class="text-sm text-base-content/60 mt-1" v-if="result === 'wrong'") {{ t(leadKey) }}
          .flex.items-center.justify-center.gap-2.mt-1
            span.text-2xl.font-bold.text-primary {{ answerEs }}
            SpeakButton(:text="answerEs")

    //- Переключатель пути: голос ⇄ клавиатура (маленькая, не мешает)
    button.btn.btn-xs.btn-ghost(
      v-if="!revealed"
      @click="inputMode = inputMode === 'mic' ? 'typed' : 'mic'"
    ) {{ inputMode === 'mic' ? t('practice.saySwitchTyped') : t('practice.saySwitchMic') }}

    //- Кнопка: «Проверить» (typed) → «Дальше»
    button.btn.text-lg(
      :class="revealed ? 'btn-primary' : 'bg-green-800 text-white'"
      :disabled="inputMode === 'typed' && !revealed && !typed.trim()"
      @click="revealed ? emit('next') : checkTyped()"
      v-if="inputMode === 'typed' || revealed"
    ) {{ revealed ? t('practice.next') : t('practice.check') }}

    //- SRL-мониторинг: честная метка после верного ответа — ниже
    //- кнопки («Дальше» не сдвигается)
    .flex.items-center.justify-center.gap-2(v-if="revealed && result === 'correct' && !tagged")
      p.text-xs(class="text-base-content/50") {{ t('srl.tagTitle') }}
      button.btn.btn-ghost.btn-xs(@click="tag(true)") {{ t('srl.knew') }}
      button.btn.btn-ghost.btn-xs(@click="tag(false)") {{ t('srl.guessed') }}
</template>
