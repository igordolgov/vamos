<script setup lang="ts">
// ============================================================
// QuizChoice.vue — упражнение «выбор из 4 вариантов».
// Показывает вопрос (ES или RU текст) и озвучку, если есть.
// После ответа результат и «Дальше» появляются в заранее
// зарезервированной зоне постоянной высоты — карточка не
// меняет размер, кнопка не сдвигается.
// Правильный ответ произносится сам (settings.choiceAutoVoice,
// по умолчанию ВКЛ; переключатель в меню практики) — как в
// «Сборке фразы» и «Спряжениях»; в экзамене и аудио-упражнении
// тишина. Испанский вопрос (ES→RU, оранжевый, 🔊 рядом) звучит
// и ДО выбора — при появлении упражнения, как в аудио-упражнении
// (запрос пользователя: новые слова должны озвучиваться и до
// выбора, и после).
// ============================================================
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useT } from '~/composables/useI18n'
import { useLeadMemory } from '~/composables/useLeadMemory'
import { randomPraise } from '#shared/progress-core'
import { splitRuPrompt } from '#shared/phrases/ru'
import { useHintFading } from '~/composables/useHintFading'

const { fade } = useHintFading()
import type { WordTip } from '#shared/data/word-tips'
import SpeakButton from './SpeakButton.vue'
import { useProgress } from '~/composables/useProgress'
import { speakEs } from '~/composables/useSpeech'

const props = defineProps<{
  questionEs?: string
  questionRu?: string
  options: string[]
  answerIndex: number
  /** Правильный испанский ответ без подсказок (RU → ES):
   *  для кнопки озвучки после проверки */
  answerEs?: string
  /** Объяснение ошибки: почему путают и как запомнить — при неверном ответе */
  tip?: WordTip
  /** Что означает каждый отвлекающий вариант: текст варианта → «это …» */
  optionNotes?: Record<string, string>
  /** Строгий режим (экзамен): без честной метки «знал/догадался» —
   *  измерение, а не учёба */
  strict?: boolean
}>()

const emit = defineEmits<{ answered: [correct: boolean]; next: []; guessed: [] }>()

const t = useT()
const fb = useLeadMemory()
const selected = ref<number | null>(null)
const revealed = ref(false)
// Похвала-вариации (Полиглот): испанские междометия вместо одной
// «¡Correcto!» — выбирается в момент ответа и держится до следующего
const praise = ref('')

function choose(index: number) {
  if (revealed.value) return
  selected.value = index
  revealed.value = true
  // Озвучка правильного ответа — авто-блок ниже (watch revealed).
  // Раньше автоматической озвучки здесь не было вовсе («звучала
  // плохо — особенно в аудио-упражнении»): запрос вернул её ПО
  // ПЕРЕКЛЮЧАТЕЛЮ, как в «Сборке фразы» и «Спряжениях». Аудио-
  // упражнение молчит само — answerEs туда не передаётся
  const correct = index === props.answerIndex
  if (correct) {
    const p = randomPraise(Math.random, fb.lastPraise())
    fb.rememberPraise(p)
    praise.value = p
  } else {
    praise.value = ''
  }
  emit('answered', correct)
}

// ============================================================
// АВТООЗВУЧКА ПРАВИЛЬНОГО ОТВЕТА (запрос пользователя: «Добавь
// автоозвучку правильного ответа (по переключателю) в Тест-выбор
// как в Сборке фразы»): как в «Спряжениях», settings.choiceAutoVoice,
// по умолчанию ВКЛ. Порядок «звук — пауза — диктор»: звук верного
// ответа играется мгновенно (practice.vue onAnswered → playAnswer),
// правильный вариант — через короткую паузу: похвала успевает
// показаться. Произносится и при НЕверном ответе: «Верный ответ: …»
// слышен сразу, 🔊 нажимать не нужно (кнопка остаётся).
// ES→RU: answerEs не передаётся — после выбора произносится сам
// вопрос (новое слово слышно и до, и после выбора).
// АУДИО-УПРАЖНЕНИЕ МОЛЧИТ САМО: ни answerEs, ни questionEs туда
// не передаётся (правильный ответ — это и есть вопрос, он уже
// произносился). В экзамене (strict) не действует: экзамен
// измеряет, а не учит. Таймер гасится при перемонте упражнения
// (onBeforeUnmount) — с автопереходом голос не звучит ПОСЛЕ смены
// упражнения
// ============================================================
const { progress } = useProgress()
const choiceAutoVoice = computed(() => progress.value.settings.choiceAutoVoice !== false)

const AUTO_VOICE_DELAY_MS = 700
const QUESTION_VOICE_DELAY_MS = 500
let voiceTimer: ReturnType<typeof setTimeout> | null = null
let questionTimer: ReturnType<typeof setTimeout> | null = null

watch(revealed, (v) => {
  if (!v) return
  // Ответ пришёл раньше «до»-озвучки — гасим её: после ответа
  // звучит только «после»-озвучка (иначе одно слово два раза подряд)
  if (questionTimer) { clearTimeout(questionTimer); questionTimer = null }
  if (!choiceAutoVoice.value || props.strict) return
  const text = props.answerEs ?? props.questionEs
  if (!text) return
  if (voiceTimer) clearTimeout(voiceTimer)
  voiceTimer = setTimeout(() => {
    voiceTimer = null
    void speakEs(text)
  }, AUTO_VOICE_DELAY_MS)
})

// ============================================================
// АВТООЗВУЧКА ВОПРОСА ДО ВЫБОРА (запрос пользователя: «оранжевые
// слова со значком динамика (новые, сверху) не автоозвучиваются —
// они должны озвучиваться и до выбора и после»): в ES→RU вопрос —
// испанское слово или фраза (оранжевый, 🔊 рядом), и услышать
// произношение ДО выбора перевода — то же, что делает аудио-
// упражнение (фраза звучит сразу при появлении вопроса). Пауза
// 500 мс — карточка успевает отрисоваться. RU→ES молчит: вопрос
// русский, а испанский ответ озвучивать до выбора нельзя — он и
// есть ответ. Тот же переключатель choiceAutoVoice и тишина на
// экзамене (strict). Быстрый выбор до паузы гасит таймер (см.
// watch revealed). Упражнение перемонтируется с :key="seq" —
// onMounted срабатывает на каждом новом вопросе
// ============================================================
onMounted(() => {
  const text = props.questionEs
  if (!text || props.strict || !choiceAutoVoice.value) return
  questionTimer = setTimeout(() => {
    questionTimer = null
    void speakEs(text)
  }, QUESTION_VOICE_DELAY_MS)
})

onBeforeUnmount(() => {
  if (voiceTimer) clearTimeout(voiceTimer)
  if (questionTimer) clearTimeout(questionTimer)
})

const isCorrect = computed(() => selected.value === props.answerIndex)

/** Пояснение выбранного неверного варианта: «где» — это «dónde» */
const pickedNote = computed(() => {
  if (selected.value === null || selected.value === props.answerIndex) return null
  const opt = props.options[selected.value]
  const note = props.optionNotes?.[opt]
  return note ? `«${opt}» — ${note}` : null
})

/** Класс кнопки-варианта: обычный / верный / ошибочный.
 *  Обводка до ответа — полупрозрачный серый (.btn-soft-outline),
 *  как у плиток «Сборки фразы» (просьба пользователя: сплошная
 *  обводка btn-outline слишком яркая) */
function btnClass(index: number): string {
  if (!revealed.value) return 'btn-outline btn-soft-outline'
  if (index === props.answerIndex) return 'btn-success'
  if (index === selected.value) return 'btn-error'
  return 'btn-ghost'
}

/** Артикль-подсказка в скобках перед существительными («(la) mesa»)
 *  — серым, как подсказки-скобки в русских промптах */
function optionParts(option: string) {
  // Fading: на B1/B2 артикль-подсказка «(la) mesa» скрывается
  return splitRuPrompt(fade(option))
}

// ============================================================
// SRL-мониторинг (Волна 3): честная метка после ВЕРНОГО ответа —
// «Знал» или «Догадался». «Догадался» emit('guessed') → практика
// добавит упражнение в очередь повторения сессии: верный ответ с
// низкой уверенностью — не закрепление, и повтор в конце честно
// об этом позаботится (метапознание с реальным следствием).
// Ряд стоит НИЖЕ кнопки «Дальше» — как tip-блок: карточка
// дорастает вниз, кнопка не сдвигается. В экзамене (strict) метки
// нет — экзамен измеряет, а не учит
// ============================================================
const tagged = ref(false)
function tag(knew: boolean) {
  tagged.value = true
  if (!knew) emit('guessed')
}

// ============================================================
// «Время вышло» (экзамен): вопрос раскрывается как НЕВЕРНЫЙ БЕЗ
// выбора — верный вариант подсвечивается зелёным, зона фидбека
// показывает верный ответ (pickedNote не показывается: выбранного
// варианта нет). Экзамен-страница после этого сама переходит
// к следующему вопросу ( пауза EXAM_TIMEOUT_NEXT_MS)
// ============================================================
function revealTimeout() {
  if (revealed.value) return
  selected.value = null
  revealed.value = true
  praise.value = ''
  emit('answered', false)
}

defineExpose({ revealTimeout })

/** Вопрос RU→ES тоже содержит служебные скобки: «вы (вежл.)»,
 *  «его (вин. п)» — скобочная часть серым, как в остальных местах */
const questionParts = computed(() => splitRuPrompt(fade(props.questionRu ?? '')))
</script>

<template lang="pug">
.card.bg-base-100.shadow-lg.border.border-base-300.w-full
  .card-body(class="gap-2 sm:gap-4 p-3 sm:p-4")
    //- Вопрос (на мобильном чуть меньше — карточка должна уместиться
    //- на экране вместе с вариантами и фидбеком). Скобочные подсказки
    //- («вы (вежл.)», «его (вин. п)») — серым, как варианты и промпты
    .text-center
      p.text-2xl.font-bold.mb-1(class="sm:mb-2 text-base-content/60 sm:text-3xl" v-if="questionRu")
        span(
          v-for="(p, i) in questionParts"
          :key="i"
          :class="p.hint ? 'font-normal text-base-content/50' : ''"
        ) {{ p.text }}
      .flex.items-center.justify-center.gap-2(v-if="questionEs")
        h2.text-2xl.font-bold.text-primary(class="sm:text-3xl") {{ questionEs }}
        SpeakButton(:text="questionEs")

    //- Варианты — 2 колонки (и на мобильных, и на десктопе);
    //- на телефоне высота кнопки ~44px (минимальный тап-таргет),
    //- на sm+ — крупнее и просторнее
    .grid.grid-cols-2(class="gap-1.5 sm:gap-2")
      //- Появление вариантов мгновенное: каскад anim-pop при каждом
      //- новом упражнении выглядел как мелькание (запрос пользователя)
      button.btn.justify-start.text-left.normal-case(
        class="py-2.5 px-2 sm:p-3 h-auto"
        v-for="(option, i) in options"
        :key="i"
        :class="btnClass(i)"
        :disabled="revealed && i !== answerIndex && i !== selected"
        @click="choose(i)"
      )
        span.text-base(class="sm:text-lg")
          span(
            v-for="(p, j) in optionParts(option)"
            :key="j"
            :class="p.hint ? 'font-normal text-base-content/50' : ''"
          ) {{ p.text }}
        //- Значок всегда в DOM (невидимым плейсхолдером): ширина правой
        //- части кнопки постоянна → перенос строк не меняется при ответе
        span.ml-auto(v-if="revealed && i === answerIndex") ✓
        span.ml-auto(v-else-if="revealed && i === selected") ✗
        span.ml-auto.invisible(v-else) ✓

    //- Результат и «Дальше» — зарезервированная зона постоянной высоты:
    //- существует до ответа (пустая), поэтому карточка не растёт и кнопка
    //- не сдвигается при появлении результата. Подпись «Верный ответ:»
    //- и сам ответ — на отдельных строках; min-h-20 (5rem) держит
    //- подпись + две строки длинного ответа (максимум 43 символа)
    .min-h-10.flex.items-center.justify-center
      div.text-center.animate-feedback(v-if="revealed")
        template(v-if="isCorrect")
          .flex.items-center.justify-center.gap-2
            p.text-2xl.font-bold.text-success ✓ {{ praise || t('practice.correct') }}
            //- RU → ES: правильное слово и озвучка сразу после проверки
            span.text-2xl.font-bold.text-primary(v-if="answerEs") {{ answerEs }}
            SpeakButton(v-if="answerEs" :text="answerEs")
        template(v-else)
          //- Почему выбранный вариант неверен: что он на самом деле означает
          p.text-lg.font-semibold(class="mt-0.5 text-error" v-if="pickedNote") {{ pickedNote }}
          //- RU → ES: правильное слово — показать и озвучить
          .flex.items-center.justify-center.gap-2(v-if="answerEs")
            p.text-base.font-semibold(class="text-base-content/60") {{ t('practice.answerWas') }}
            span.text-2xl.font-bold.text-primary {{ answerEs }}
            SpeakButton(:text="answerEs")

    button.btn.btn-primary.text-lg(
      :class="revealed ? 'visible' : 'invisible'"
      :tabindex="revealed ? 0 : -1"
      @click="emit('next')"
    ) {{ t('practice.next') }}

    //- SRL-мониторинг: честная метка после верного ответа — ниже
    //- кнопки («Дальше» не сдвигается), в экзамене нет
    .flex.items-center.justify-center.gap-2(v-if="revealed && isCorrect && !strict && !tagged")
      p.text-xs(class="text-base-content/50") {{ t('srl.tagTitle') }}
      button.btn.btn-ghost.btn-xs(@click="tag(true)") {{ t('srl.knew') }}
      button.btn.btn-ghost.btn-xs(@click="tag(false)") {{ t('srl.guessed') }}

    //- Объяснение ошибки: почему легко путать и лайфхак запоминания,
    //- пример употребления. Стоит ПОСЛЕ кнопки «Дальше»: появляясь при
    //- неверном ответе, она НЕ сдвигает кнопку вниз — «Дальше» остаётся
    //- под большим пальцем, карточка дорастает вниз (запрос пользователя:
    //- появляющиеся блоки не должны двигать то, во что пользователь
    //- целится кликом)
    .w-full(v-if="revealed && !isCorrect && tip")
      .rounded-xl.text-left(class="bg-warning/10 p-2 border border-warning/30")
        p.text-sm(class="leading-snug")
          AppIcon(name="lightbulb" class="mr-1.5 inline-block align-[-0.15em]")
          | {{ tip.why }}
        p.text-sm(class="mt-0.5 leading-snug")
          AppIcon(name="lightbulb" class="mr-1.5 inline-block align-[-0.15em]")
          | <b>{{ t('practice.tipHack') }}:</b> {{ tip.hack }}
        p.text-sm(class="mt-0.5 leading-snug" v-if="tip.ex")
          AppIcon(name="message-circle" class="mr-1.5 inline-block align-[-0.15em]")
          | <b>{{ t('practice.tipEx') }}:</b> «{{ tip.ex.es }}» — {{ tip.ex.ru }}
</template>
