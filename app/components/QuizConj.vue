<script setup lang="ts">
// ============================================================
// QuizConj.vue — «Спряжения»: угадай форму глагола.
//
// По мотивам Conjugato (pronoun + infinitive → форма) и
// таблиц-подсказок Полиглота, но в механике vamos: ось (время)
// подписана ЧИПОМ, а не таблицей — одна форма за раз, только
// встречавшийся глагол.
//
// Способ ответа — три режима (запрос пользователя, чипы над
// упражнением, хранится в settings.conjMode):
// — «Написать» (type): набрать форму с клавиатуры — как было;
// — «Сказать» (say): произнести форму голосом (Web Speech API,
//   es-ES, нечёткая сверка shared/speech.ts; шкала говорения
//   учитывается, полоса в карточке не дублируется). Браузер без
//   распознавания (Firefox) — запасной путь «набрать с клавиатуры»;
// — «Выбрать» (choice): 4 варианта — дистракторы ТОГО ЖЕ глагола
//   (другие лица той же оси и то же лицо других осей — узнаёшь
//   и лицо, и время; пояснение неверного варианта: «eres — это
//   форма для "tú"»).
//
// Автоозвучка верного ответа (settings.conjAutoVoice, переключатель
// в чипах сессии): при показе ответа форма произносится сама —
// услышал форму сразу, не тянсь к кнопке 🔊 (запрос пользователя).
// Озвучка — ВМЕСТЕ с подлежащим: «tú cantas», а не голое «cantas»
// (запрос пользователя); императивы и безличные (llueve/nieva)
// подлежащего не имеют — произносится форма («No hables», «Nieva»).
//
// Проверка ввода — двухступенчатая, в духе приложения («клавиатура
// без испанской раскладки не превращается в ошибки»):
// — точное совпадение (регистр не важен, УДАРЕНИЯ ВАЖНЫ) — верно;
// — совпадение без ударений — тоже верно, но с пометкой «Проверь
//   ударение»: в спряжении ударение различает времена (hablo/habló),
//   каноничная форма с ударением показывается в фидбеке всегда.
// ============================================================
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useT } from '~/composables/useI18n'
// import { useKbReveal } from '~/composables/useKbReveal'
import { useLeadMemory } from '~/composables/useLeadMemory'
import { useProgress } from '~/composables/useProgress'
import { speakEs } from '~/composables/useSpeech'
import { useSpeechRecognition, speechRecognitionAvailable } from '~/composables/useSpeechRecognition'
import { normalizeTyped, randomPraise } from '#shared/progress-core'
import { classifyTypedDiff, pickWrongLead, hintSuffix, hintMask, type Scaffold } from '#shared/feedback'
import { spokenCompare, type SpokenCompareResult } from '#shared/speech'
import { CONJ_PRONOUNS } from '#shared/conj'
import { getRefTopic } from '#shared/data/reference'
import type { RefTopic } from '#shared/data/reference'
import type { ConjAxis } from '#shared/practice'
import type { VerbPerson } from '#shared/types'
import SpeakButton from './SpeakButton.vue'
import RefTopicBody from './RefTopicBody.vue'
import AppIcon from './AppIcon.vue'

const props = defineProps<{
  /** Инфинитив испанский (levantarse) */
  questionEs: string
  /** Русский инфинитив/перевод («вставать») */
  questionRu: string
  /** Ось (время/наклонение) */
  conjAxis: ConjAxis
  /** Лицо (для императивных осей не приходит — форма одна) */
  conjPerson?: VerbPerson
  /** Безличный глагол (llueve/nieva): подлежащего нет — спрашивается
   *  единственная форма 3-го лица ед.ч. */
  impersonal?: boolean
  /** Способ ответа: набрать / сказать / выбрать (conjMode упражнения) */
  mode?: 'type' | 'say' | 'choice'
  /** Варианты для режима «выбрать» */
  options?: string[]
  /** Индекс верного варианта */
  answerIndex?: number
  /** Пояснения дистракторов: вариант → «это форма для "tú"» */
  optionNotes?: Record<string, string>
  /** Каноничная форма для ввода (нижний регистр) */
  typeAnswer: string
  /** Каноничная форма как показывать (частицы, ударения) */
  answerEs: string
  /** Пояснение после ответа: «prefieres — ты предпочитаешь» */
  explanation?: string
  /** Лестница опор (ZPD, Волна 2): уровень подсказок перед ответом —
   *  по серии верных подряд в сессии (practice.vue → scaffoldLevel):
   *  full — обе ступени, light — только лёгкая, none — без кнопки */
  scaffold?: Scaffold
}>()

const emit = defineEmits<{ spoken: []; answered: [correct: boolean]; next: []; guessed: [] }>()

const t = useT()
const input = ref('')
const revealed = ref(false)
/** Итог попытки (say/choice): показывается после revealed */
const result = ref<'correct' | 'wrong'>('correct')
/** Подводка к верному ответу при промахе (вероятностная обратная
 *  связь, shared/feedback.ts): направляющая «почти — сверь
 *  окончание» / мягкая «ещё не закрепилось» / обычная метка.
 *  В «выбрать» промах уже разобран pickedNote — метка остаётся */
const leadKey = ref('practice.answerWas')
const field = ref<HTMLInputElement | null>(null)
/** Кнопка «Проверить/Дальше» — useKbReveal подводит её над клавиатуру
 *  (режим «написать»: клавиатура при resizes-visual не перестраивает
 *  страницу, кнопка под полем остаётся за ней — запрос пользователя) */
const btn = ref<HTMLButtonElement | null>(null)
// useKbReveal(btn, field)

/** Подлежащее-местоимение промпта: «tú», императив «ты» — тоже «tú»,
 *  императив «вы» — «ustedes» (ось impU спрашивает множественную
 *  вежливую форму «hablen/lean», запрос пользователя).
 *  Безличные глаголы (llueve/nieva) подлежащего не имеют: «usted nieva»
 *  не существует — промпт показывает метку «безличный» */
const pron = computed(() => {
  if (props.impersonal) return ''
  if (props.conjAxis === 'impT' || props.conjAxis === 'impNeg') return 'tú'
  if (props.conjAxis === 'impU') return 'ustedes'
  return props.conjPerson ? CONJ_PRONOUNS[props.conjPerson] : ''
})

/** Метка безличного глагола вместо подлежащего */
const impersonalLabel = computed(() => t('conj.impersonal'))

/** Запрет рисуется с «No …» — каноничный ответ в данных без частицы */
const negated = computed(() => props.conjAxis === 'impNeg')
const canonical = computed(() => (negated.value ? 'No ' + props.answerEs : props.answerEs))

/** Текст озвучки (кнопка 🔊 и автоозвучка) И жирная строка ответа внизу:
 *  с подлежащим «usted gana» (запрос пользователя: внизу читается
 *  «usted gana — Вы выигрываете», перевод — explanation). Императивы
 *  и безличные — без подлежащего: «come», «No hables», «Nieva» —
 *  так эти формы и звучат в речи */
const speechText = computed(() => {
  if (props.impersonal || props.conjAxis === 'impT' || props.conjAxis === 'impU' || props.conjAxis === 'impNeg') {
    return canonical.value
  }
  const p = pron.value
  return p ? `${p} ${props.answerEs}` : props.answerEs
})

/** Заголовок задания зависит от способа ответа */
const effMode = computed(() => props.mode ?? 'type')
const taskText = computed(() =>
  effMode.value === 'say'
    ? t('conj.questionSay')
    : effMode.value === 'choice'
      ? t('conj.questionChoice')
      : t('conj.question'),
)

// ============================================================
// РЕЖИМ «СКАЗАТЬ»: микрофон (Web Speech API) + запасной ввод.
// Шкала говорения — общая с «Скажи то же самое» (spoken: +3 сам,
// +1 за эталоном; typed: +1 / штраф) — но полоса в этой компактной
// карточке не дублируется, исход только записывается.
// ============================================================
const { progress, applySpeechOutcome } = useProgress()

const speechSupported = speechRecognitionAvailable()

// ============================================================
// Автоозвучка верного ответа: при показе ответа каноничная форма
// произносится сама (тот же голос, что у кнопки 🔊 рядом).
// Переключатель — чип в сессии «Спряжений» (practice.vue), настройка
// settings.conjAutoVoice синхронизируется; по умолчанию включена.
// ПОРЯДОК «ЗВУК — ПОТОМ ДИКТОР» (запрос пользователя): звук ответа
// играется мгновенно (practice.vue onAnswered → playAnswer), а
// озвучка — через короткую паузу: колокольчик успевает прозвучать,
// потом голос. Отложенный speak разрешён: sticky-активация браузера
// уже есть (ответ — из жеста), и автопереход давно вызывает speak
// из таймера (nextExercise). Таймер гасится при уходе с вопроса
// ============================================================
const autoVoice = computed(() => progress.value.settings.conjAutoVoice !== false)

const AUTO_VOICE_DELAY_MS = 700
let voiceTimer: ReturnType<typeof setTimeout> | null = null

watch(revealed, (v) => {
  if (!v || !autoVoice.value) return
  if (voiceTimer) clearTimeout(voiceTimer)
  voiceTimer = setTimeout(() => {
    voiceTimer = null
    void speakEs(speechText.value)
  }, AUTO_VOICE_DELAY_MS)
})

/** Как отвечаем: голосом (mic) или набрать (typed) */
const inputMode = ref<'mic' | 'typed'>(speechSupported ? 'mic' : 'typed')

const {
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

/** Эталон слушали перед речью — «повтор за диктором» (+1 вместо +3) */
const refListened = ref(false)
const heard = ref<string | null>(null)
const compare = ref<SpokenCompareResult | null>(null)
const spokenAttempts = ref(false)
let spokenWrong = 0

/** Кандидаты речи: форма и «местоимение + форма» («son», «ustedes son») */
const sayCandidates = computed(() => {
  const list = [canonical.value]
  const p = pron.value
  if (p) list.push(negated.value ? `${p} no ${props.answerEs}` : `${p} ${canonical.value}`)
  return list
})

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
  compare.value = spokenCompare(text, sayCandidates.value)
  if (!compare.value.matched) {
    // Промежуточная попытка: слова учтём, если пользователь сдастся;
    // шкалой промежуточные несовпадения не наказываем
    spokenAttempts.value = true
    spokenWrong = compare.value.words.filter((w) => !w.ok).length
    return
  }
  applySpeechOutcome({ kind: 'spoken', listened: refListened.value })
  emit('spoken')
  revealed.value = true
  result.value = 'correct'
  emit('answered', true)
}

/** «Засчитать верно»: произнёс, а движок ошибся (шум, акцент) */
function selfAccept() {
  if (revealed.value) return
  applySpeechOutcome({ kind: 'self' })
  emit('spoken')
  revealed.value = true
  result.value = 'correct'
  emit('answered', true)
}

/** «Показать ответ»: сдаться после неудачных попыток (штраф мягкий).
 *  Набранного текста нет — направляющей по разнице не вывести,
 *  подводка вероятностная: мягкая тональность вместо приговора */
function revealWrong() {
  if (revealed.value) return
  const fb = useLeadMemory()
  leadKey.value = pickWrongLead('far', Math.random, fb.recentLeads())
  fb.rememberLead(leadKey.value)
  applySpeechOutcome(
    spokenAttempts.value
      ? { kind: 'failed', wrongWords: spokenWrong }
      : { kind: 'failed-silent' },
  )
  revealed.value = true
  result.value = 'wrong'
  emit('answered', false)
}

// ============================================================
// РЕЖИМ «ВЫБРАТЬ»: 4 варианта, пояснение неверного
// ============================================================
const selected = ref<number | null>(null)
const praise = ref('')

const isChoice = computed(
  () => effMode.value === 'choice' && (props.options?.length ?? 0) >= 3 && (props.answerIndex ?? -1) >= 0,
)

/** Похвала без повтора подряд (память сессии, useLeadMemory) */
function nextPraise(): string {
  const fb = useLeadMemory()
  const p = randomPraise(Math.random, fb.lastPraise())
  fb.rememberPraise(p)
  return p
}

function choose(index: number) {
  if (revealed.value || !isChoice.value) return
  selected.value = index
  revealed.value = true
  const correct = index === props.answerIndex
  praise.value = correct ? nextPraise() : ''
  result.value = correct ? 'correct' : 'wrong'
  emit('answered', correct)
}

/** Пояснение выбранного неверного варианта: «eres — это форма для "tú"» */
const pickedNote = computed(() => {
  if (selected.value === null || selected.value === props.answerIndex) return null
  const opt = props.options?.[selected.value]
  const note = opt ? props.optionNotes?.[opt] : undefined
  return note ?? null
})

const isChoiceCorrect = computed(() => selected.value === props.answerIndex)

function choiceBtnClass(index: number): string {
  if (!revealed.value) return 'btn-outline btn-soft-outline'
  if (index === props.answerIndex) return 'btn-success'
  if (index === selected.value) return 'btn-error'
  return 'btn-ghost'
}

// ============================================================
// ВВОД (type и запасной путь say): двухступенчатая проверка
// ============================================================
/** Точное совпадение: регистр не важен, ударения ВАЖНЫ */
const isExact = computed(() => {
  const typed = input.value.trim().toLowerCase()
  if (!typed) return false
  if (typed === props.typeAnswer.toLowerCase()) return true
  // Запрет показывается с «no»: разрешаем ввод с частицей и без
  if (negated.value) {
    const withNo = 'no ' + props.typeAnswer.toLowerCase()
    return typed === withNo
  }
  return false
})

/** Совпадение без ударений/пунктуации (нормализация приложения) */
const isLoose = computed(() => {
  const typed = normalizeTyped(input.value)
  if (!typed) return false
  return typedVariants.value.some((v) => normalizeTyped(v) === typed)
})

/** Допустимые эталонные варианты набранного: для запретных осей —
 *  и с частицей «no», и без (isExact принимает обе формы) */
const typedVariants = computed(() => {
  const list = [props.typeAnswer]
  if (negated.value) list.push('no ' + props.typeAnswer)
  return list
})

const isCorrect = computed(() => isExact.value || isLoose.value)

// ============================================================
// ЛЕСТНИЦА ОПОР (ZPD, Волна 2): подсказка ПЕРЕД ответом — ступень 1
// «конец формы» (направляющая: окончание несёт лицо/время, ответ не
// раскрывает), ступень 2 — маска «H ••••». Доступность ступеней
// приходит из практики (scaffold — по серии верных подряд; снятая
// опора возвращается после промаха). Ряд живёт внутри
// зарезервированной зоны ввода — «Проверить»/«Дальше» не сдвигаются
// ============================================================
const scaffoldLv = computed(() => props.scaffold ?? 'full')
const canHint = computed(() => scaffoldLv.value !== 'none' && !isChoice.value)
const hintMax = computed(() => (scaffoldLv.value === 'full' ? 2 : 1))
const hintLevel = ref(0)
const hintText = computed(() => {
  if (hintLevel.value <= 0) return ''
  if (hintLevel.value === 1) {
    const end = hintSuffix(props.typeAnswer)
    return negated.value ? t('conj.hintNoEnd', { end }) : t('conj.hintEnding', { end })
  }
  return hintMask(props.typeAnswer)
})
const hintMore = computed(() => hintLevel.value < hintMax.value)
function showHint() {
  if (hintLevel.value < hintMax.value) hintLevel.value++
}
/** Верно без ударения — считаем верным (политика приложения), но
 *  подсвечиваем: в спряжении ударение различает формы (hablo/habló) */
const accentMiss = computed(() => !isExact.value && isLoose.value)

// ============================================================
// SRL-мониторинг (Волна 3): честная метка после ВЕРНОГО ответа —
// «Знал» или «Догадался» (и на вводе, и в «выбрать», и в голосе:
// догадка возможна в любом способе ответа). «Догадался»
// emit('guessed') → практика добавит упражнение в очередь
// повторения сессии: верный ответ с низкой уверенностью — не
// закрепление. Ряд НИЖЕ кнопки — карточка дорастает вниз,
// «Дальше» не сдвигается
// ============================================================
const tagged = ref(false)
function tag(knew: boolean) {
  tagged.value = true
  if (!knew) emit('guessed')
}

function check() {
  if (revealed.value || !input.value.trim()) return
  const ok = isCorrect.value
  // Вероятностная подводка: чем набранное отличается от эталона
  // (shared/feedback.ts) — «почти — сверь окончание» и т.п.; недавние
  // формулировки не повторяются (память сессии)
  if (!ok) {
    const fb = useLeadMemory()
    leadKey.value = pickWrongLead(classifyTypedDiff(input.value, typedVariants.value), Math.random, fb.recentLeads())
    fb.rememberLead(leadKey.value)
  }
  revealed.value = true
  result.value = ok ? 'correct' : 'wrong'
  emit('answered', ok)
}

/** Ввод в режиме «Сказать» без микрофона — исход тоже идёт в шкалу */
function checkSayTyped() {
  if (revealed.value || !input.value.trim()) return
  const ok = isCorrect.value
  if (!ok) {
    const fb = useLeadMemory()
    leadKey.value = pickWrongLead(classifyTypedDiff(input.value, typedVariants.value), Math.random, fb.recentLeads())
    fb.rememberLead(leadKey.value)
  }
  applySpeechOutcome(
    ok
      ? { kind: 'typed', correct: true, wrongWords: 0 }
      : { kind: 'typed', correct: false, wrongWords: spokenCompare(input.value, sayCandidates.value).words.filter((w) => !w.ok).length },
  )
  revealed.value = true
  result.value = ok ? 'correct' : 'wrong'
  emit('answered', ok)
}

function onNext() {
  emit('next')
}

// ============================================================
// СПРАВКА О ФОРМЕ (запрос пользователя): чип оси под заданием
// («Настоящее», «Imperfecto»…) кликабелен — открывает модалку с темой
// справочника про эту форму: когда употребляется, как строится,
// чему соответствует по-русски. Данные — общий Справочник
// (shared/data/reference.ts), тот же рендер (RefTopicBody), что и на
// странице «Справочник»
// ============================================================
const AXIS_REF: Record<ConjAxis, string> = {
  present: 'ref-presente',
  impT: 'ref-imperativo',
  impU: 'ref-imperativo',
  impNeg: 'ref-imperativo-neg',
  indefinido: 'ref-indefinido',
  imperfecto: 'ref-imperfecto',
  futuro: 'ref-futuro',
  perfecto: 'ref-perfecto',
  condicional: 'ref-condicional',
  subjuntivo: 'ref-subjuntivo',
}

const refTopic = ref<RefTopic | null>(null)
const refModalEl = ref<HTMLDialogElement | null>(null)

function openFormRef() {
  refTopic.value = getRefTopic(AXIS_REF[props.conjAxis]) ?? null
  if (!refTopic.value) return
  // Блокируем скролл фона, пока модалка открыта (как в /reference);
  // showModal — нативный dialog (Esc и бекдроп закрывают сами)
  document.documentElement.style.overflow = 'hidden'
  const el = refModalEl.value
  if (el && !el.open && typeof el.showModal === 'function') el.showModal()
}

/** Идемпотентно: @close срабатывает и от Esc/бекдропа нативного dialog */
function onRefClose() {
  refTopic.value = null
  document.documentElement.style.overflow = ''
}

function closeRefModal() {
  refModalEl.value?.close()
  onRefClose()
}

onUnmounted(() => {
  // Страховки при уходе с вопроса/сессии: не оставить
  // заблокированный скролл и висящий таймер озвучки
  if (refModalEl.value?.open) refModalEl.value.close()
  document.documentElement.style.overflow = ''
  if (voiceTimer) clearTimeout(voiceTimer)
})

/** Нижняя кнопка: в «Сказать» голосом до ответа её нет (микрофон рулит) */
const showBottomBtn = computed(() => {
  if (effMode.value === 'say' && inputMode.value === 'mic') return revealed.value
  return true
})

/** Что показывать в теле карточки: ввод / микрофон / варианты (взаимоисключающе) */
const showInput = computed(
  () => !isChoice.value && (effMode.value !== 'say' || inputMode.value === 'typed'),
)
const showMic = computed(() => !isChoice.value && effMode.value === 'say' && inputMode.value === 'mic')

/** Большая кнопка: Дальше / Проверить / (в вариантах до ответа — но-оп) */
function onMainButton() {
  if (revealed.value) {
    onNext()
    return
  }
  if (isChoice.value) return
  if (effMode.value === 'say') checkSayTyped()
  else check()
}

/** На вводе «Проверить» активна только с непустым ответом */
const needInput = computed(
  () => (effMode.value === 'type' || (effMode.value === 'say' && inputMode.value === 'typed')) && !revealed.value,
)

onMounted(() => {
  // Автофокус: ввод формы — клавиатура нужна сразу (в «Сказать»
  // голосом поля нет — фокус не нужен)
  void nextTick(() => {
    if (inputMode.value === 'typed') field.value?.focus()
  })
})
</script>

<template lang="pug">
.card.bg-base-100.shadow-lg.border.border-base-300.w-full
  .card-body(class="gap-2 sm:gap-3 p-3 sm:p-4")
    //- Задание: ось чипом (клик — справка о форме) + инфинитив + местоимение
    .text-center
      p(class="text-sm text-base-content/60") {{ taskText }}
      button.badge.badge-sm.badge-primary.badge-outline.mb-1.cursor-pointer.inline-flex.items-center(
        class="gap-1 hover:bg-primary/10 focus-visible:bg-primary/10 transition-colors"
        :title="t('conj.formRef')"
        :aria-label="t('conj.formRef')"
        @click="openFormRef()"
      )
        AppIcon(name="book-open" class="text-xs")
        span {{ t('conj.axis.' + conjAxis) }}
      h2.text-xl.font-bold.text-base-content(class="sm:text-2xl")
        | {{ questionEs }}
      p(class="text-sm text-base-content/60") {{ questionRu }}
      p.font-semibold(:class="impersonal ? 'text-base-content/50' : 'text-primary'")
        template(v-if="impersonal") {{ impersonalLabel }}
        template(v-else-if="negated") No · {{ pron }}
        template(v-else) {{ pron }}

    //- ВВОД: режим «Написать» и запасной путь «Сказать». Зона
    //- зарезервирована (min-h), карточка не прыгает при проверке
    div(v-if="showInput" class="flex flex-col justify-center min-h-[92px]")
      template(v-if="!revealed")
        input.input.input-lg.w-full.text-center.text-xl(
          ref="field"
          v-model="input"
          type="text"
          :placeholder="t('practice.typeHere')"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          @keyup.enter="effMode === 'say' ? checkSayTyped() : check()"
        )
        //- Лестница опор: кнопка/подсказка в зарезервированной строке
        //- (min-h-7) — карточка не прыгает при показе ступеней. Пока
        //- подсказка не открыта, строку занимает ПЛАН (SRL, Волна 3):
        //- «кто делает? → время → окончание». План — не опора: ответ
        //- не раскрывает и живёт на всех уровнях лестницы
        .flex.items-center.justify-center.gap-2.min-h-7.mt-1
          p.text-sm.font-medium(class="text-primary/80" v-if="hintText") {{ hintText }}
          p.text-xs(v-else class="text-base-content/40") {{ t('srl.planConj') }}
          button.btn.btn-ghost.btn-xs(v-if="canHint && hintMore" @click="showHint()")
            AppIcon(name="lightbulb" class="text-sm")
            | {{ hintLevel === 0 ? t('practice.hint') : t('practice.hintMore') }}
      .text-center(v-else)
        p.text-2xl.font-bold(class="animate-feedback" :class="result === 'correct' ? 'text-success' : 'text-error'")
          | {{ result === 'correct' ? '✓' : '✗' }} {{ input.trim() }}
        p(class="mt-1 text-sm text-base-content/60" v-if="result === 'wrong'") {{ t(leadKey) }}
        .flex.items-center.justify-center.gap-2.mt-1
          span.text-2xl.font-bold.text-primary {{ speechText }}
          SpeakButton(:text="speechText")
        //- Совпадение без ударений: верно, но ударение в форме значимо
        p.text-xs.mt-1(v-if="accentMiss" class="text-warning")
          | {{ t('conj.accentNote') }} {{ canonical }}
        p(class="mt-1 text-sm" v-if="explanation" :class="result === 'correct' ? 'text-base-content/60' : 'text-base-content/70'") {{ explanation }}

    //- СКАЗАТЬ: микрофон → слушаю → распознано
    .flex.flex-col.items-center.gap-2(v-else-if="showMic")
      template(v-if="!revealed")
        button.btn.btn-lg(
          :class="speechListening ? 'btn-error text-white' : 'bg-green-800 text-white'"
          @click="toggleSpeech()"
        )
          AppIcon(:name="speechListening ? 'square' : 'mic'" class="mr-1")
          | {{ speechListening ? t('practice.micStop') : t('conj.micSay') }}
        p.text-xs(v-if="speechListening" class="text-base-content/50")
          | {{ t('practice.micListening') }} {{ speechInterim }}
        p.text-xs(v-else-if="!heard" class="text-base-content/40")
          | {{ t('conj.sayHint') }}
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
              class="font-medium text-sm text-base-content/50"
              v-for="(x, i) in compare.extra"
              :key="'x' + i"
            ) +{{ x }}
          .flex.flex-wrap.justify-center.gap-1.mt-1
            button.btn.btn-xs.btn-outline(@click="retrySpeech()") {{ t('practice.micRetry') }}
            button.btn.btn-xs.btn-success(@click="selfAccept()") {{ t('practice.sayAccept') }}
            button.btn.btn-xs.btn-ghost(@click="revealWrong()") {{ t('practice.sayShow') }}
        //- Эталон послушать (пока не говорим). Клик = «повтор за
        //- диктором» → награда +1 вместо +3 (capture — раньше кнопки)
        .flex.items-center.justify-center.gap-2(v-if="!speechListening && !heard")
          span.text-xs(class="text-base-content/40") {{ t('practice.micPlayRef') }}
          span(@click.capture="refListened = true")
            SpeakButton(:text="speechText")
      //- Итог попытки — как во вводе
      .text-center.w-full(v-else class="flex flex-col justify-center min-h-[92px]")
        p.text-2xl.font-bold(class="animate-feedback" :class="result === 'correct' ? 'text-success' : 'text-error'")
          | {{ result === 'correct' ? '✓' : '✗' }} {{ heard ?? input.trim() }}
        p(class="mt-1 text-sm text-base-content/60" v-if="result === 'wrong'") {{ t(leadKey) }}
        .flex.items-center.justify-center.gap-2.mt-1
          span.text-2xl.font-bold.text-primary {{ speechText }}
          SpeakButton(:text="speechText")
        p(class="mt-1 text-sm" v-if="explanation" :class="result === 'correct' ? 'text-base-content/60' : 'text-base-content/70'") {{ explanation }}

    //- Переключатель пути: голос ⇄ клавиатура (только когда микрофон
    //- вообще есть — без Web Speech API переключаться не во что).
    //- Вне веток ввода: доступен и в голосе, и в запасном наборе
    button.btn.btn-xs.btn-ghost(
      v-if="!revealed && effMode === 'say' && !isChoice && speechSupported"
      @click="inputMode = inputMode === 'mic' ? 'typed' : 'mic'"
    ) {{ inputMode === 'mic' ? t('conj.sayTypedHint') : t('practice.saySwitchMic') }}

    //- ВЫБРАТЬ: 4 варианта — формы того же глагола (лицо и время).
    //- Независимый v-if: showInput / showMic / isChoice взаимоисключающи
    template(v-if="isChoice")
      .grid.grid-cols-2(class="gap-1.5 sm:gap-2")
        button.btn.justify-start.text-left.normal-case(
          class="sm:p-3 px-2 py-2.5 h-auto"
          v-for="(option, i) in options"
          :key="i"
          :class="choiceBtnClass(i)"
          :disabled="revealed && i !== answerIndex && i !== selected"
          @click="choose(i)"
        )
          span.text-base(class="sm:text-lg") {{ option }}
          span.ml-auto(v-if="revealed && i === answerIndex") ✓
          span.ml-auto(v-else-if="revealed && i === selected") ✗
          span.ml-auto.invisible(v-else) ✓

      //- Результат — зарезервированная зона постоянной высоты
      .min-h-12.flex.items-center.justify-center
        div.text-center.animate-feedback(v-if="revealed")
          template(v-if="isChoiceCorrect")
            p.text-lg.font-bold.text-success ✓ {{ praise }}
          template(v-else)
            p.text-sm.font-semibold(class="text-error" v-if="pickedNote") {{ pickedNote }}
            p.text-sm.font-semibold(class="text-base-content/60") {{ t('practice.answerWas') }}
          .flex.items-center.justify-center.gap-2.mt-1
            span.text-2xl.font-bold.text-primary {{ speechText }}
            SpeakButton(:text="speechText")
          p(class="mt-1 text-sm" v-if="explanation" :class="isChoiceCorrect ? 'text-base-content/60' : 'text-base-content/70'") {{ explanation }}

    //- Кнопка: «Проверить» → «Дальше» на том же месте (в «выбрать» до
    //- ответа невидима — зона кнопки резервируется, раскладка не скачет)
    button.btn.text-lg(
      ref="btn"
      v-if="showBottomBtn"
      :class="isChoice ? (revealed ? 'btn-primary' : 'btn-primary invisible') : revealed ? 'btn-primary' : 'bg-green-800 text-white'"
      :disabled="needInput && !input.trim()"
      :tabindex="isChoice && !revealed ? -1 : 0"
      @click="onMainButton()"
    ) {{ revealed ? t('practice.next') : t('practice.check') }}

    //- SRL-мониторинг: честная метка после верного ответа — ниже
    //- кнопки («Дальше» не сдвигается), во всех способах ответа
    .flex.items-center.justify-center.gap-2(v-if="revealed && result === 'correct' && !tagged")
      p.text-xs(class="text-base-content/50") {{ t('srl.tagTitle') }}
      button.btn.btn-ghost.btn-xs(@click="tag(true)") {{ t('srl.knew') }}
      button.btn.btn-ghost.btn-xs(@click="tag(false)") {{ t('srl.guessed') }}

    //- Справка о форме (клик по чипу оси): модалка с темой справочника —
    //- когда употребляется форма, как строится, чему соответствует
    //- по-русски. Sticky-шапка — заголовок и крест видны при скролле
    dialog.modal(ref="refModalEl" @close="onRefClose")
      .modal-box(class="max-w-3xl overflow-y-auto")
        .sticky.top-0.z-10.flex.items-start.justify-between.gap-3(
          class="bg-base-100 mb-2 pb-2 border-base-300 border-b"
        )
          h2.card-title.text-lg.truncate {{ refTopic?.title }}
          button.btn.btn-ghost.btn-sm.btn-circle(
            :aria-label="t('common.close')"
            :title="t('common.close')"
            @click="closeRefModal"
          )
            AppIcon(name="x" class="text-base")
        .flex.flex-col.gap-3(v-if="refTopic")
          RefTopicBody(:blocks="refTopic.blocks" lang="es" :speak="speakEs" :tap-hint="t('reference.tapToHear')")
          p.text-xs(class="text-base-content/50" v-if="refTopic.lesson") {{ t('reference.lesson') }} {{ refTopic.lesson }}
      form(method="dialog").modal-backdrop
        button(:aria-label="t('common.close')")
</template>
