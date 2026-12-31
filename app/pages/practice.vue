<script setup lang="ts">
// ============================================================
// pages/practice.vue — тренировочная сессия:
// тест-выбор / сборка фразы / аудио, счёт, итоги.
// Режим закрепления урока: /practice?lesson=N — пул только из
// слов этого урока (кнопка «Практика» на странице урока).
// ============================================================
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useT, useLocale } from '~/composables/useI18n'
import { speakEs, unlockSpeech } from '~/composables/useSpeech'
import { useProgress, applyAnswer, markAlreadyKnown, likeExercise, dislikeExercise, speakExercise, fixExercisePhrase } from '~/composables/useProgress'
import { unlockSound, useSound } from '~/composables/useSound'
import { useSwipeActions } from '~/composables/useSwipe'
import { levelMaxLesson, type LevelId } from '#shared/data/lessons'
import { CHEST_MIN_ANSWERS } from '#shared/gamify'
import { pluralRu, pluralEs } from '#shared/i18n/plural'
import { PRACTICE_HINT_THRESHOLD, SESSION_MIN_LENGTH, selfExplainForPhrase, tenseOfPhrase, type SelfExplainItem } from '#shared/practice'
import { shouldShowConceptSchema } from '#shared/phrases/review'
import { schemaForTemplate } from '#shared/phrases/concept'
import { scaffoldLevel, type SessionBias } from '#shared/feedback'
import type { Exercise, ExerciseKind } from '#shared/practice'
import QuizChoice from '~/components/QuizChoice.vue'
import QuizBuild from '~/components/QuizBuild.vue'
import QuizActive from '~/components/QuizActive.vue'
import QuizSay from '~/components/QuizSay.vue'
import QuizConj from '~/components/QuizConj.vue'
import MicCompare from '~/components/MicCompare.vue'
import SessionResult from '~/components/SessionResult.vue'
import SpeakButton from '~/components/SpeakButton.vue'

const route = useRoute()
const router = useRouter()
const t = useT()
const locale = useLocale()
const {progress, progressReady, ensureLoaded, setProgressSetting} = useProgress()
const { playAnswer } = useSound()
onMounted(() => {
  void ensureLoaded()
  if (route.query.mode) void router.replace({ query: { ...route.query, mode: undefined } })
  void Promise.all([import('#shared/practice'), import('#shared/stats')]).then(
    ([practice, stats]) => {
      engine.value = practice
      statsApi.value = stats
    },
  )
})

// ============================================================
// Состояние сессии
// ============================================================
const SESSION_LENGTH = 10

const sessionLen = ref(SESSION_LENGTH)
const engine = ref<Awaited<typeof import('#shared/practice')> | null>(null)
const statsApi = ref<Awaited<typeof import('#shared/stats')> | null>(null)
const engineReady = computed(() => engine.value !== null)

const mode = ref<'menu' | 'session' | 'mistakes' | 'result'>('menu')
const kind = ref<ExerciseKind | 'mixed'>('choice')
const current = ref<Exercise | null>(null)
const index = ref(0)
const seq = ref(0)
const correctCount = ref(0)
const wrongCount = ref(0)
const wrongStreak = ref(0)
const goodStreak = ref(0)
const newWords = ref<Array<{ es: string; ru: string[] }>>([])
const lastCorrect = ref<boolean | null>(null)
const mistakes = ref<Exercise[]>([])
const currentErrorRules = ref<Record<string, string> | undefined>(undefined)
const currentTense = ref<import('#shared/phrases/schema').TenseId[] | null>(null)
const currentConcept = ref<string | null>(null)
const currentSelfExplain = ref<SelfExplainItem | null>(null)

const hasMaterial = computed(() => engine.value?.hasPracticeMaterial(progress.value) ?? false)
const entry = computed(() => engine.value?.entryLesson(progress.value) ?? 0)

const poolHint = computed(() => {
  if (!engineReady.value || lessonFilter.value || weakFilter.value || progressPoolFilter.value || conjWeakFilter.value || phraseReviewFilter.value) return null
  return engine.value?.practiceHint(progress.value) ?? null
})
const hintWord = computed(() =>
  locale.value === 'ru'
    ? pluralRu(poolHint.value?.count ?? 0, ['слово', 'слова', 'слов'])
    : pluralEs(poolHint.value?.count ?? 0, 'palabra', 'palabras'),
)

function pickKind(): ExerciseKind {
  if (kind.value !== 'mixed') return kind.value
  if (wrongStreak.value >= 2) return 'choice'
  // Целевая сессия по заданному пулу слов («слабые», «в процессе"):
  // только словные упражнения. «Сборка фразы» в них не попадает —
  // она собирается из всего встречавшегося материала (seen) и не
  // нацелена на пул: сессия должна тренировать именно заданные слова
  // (так и задумано в makeExerciseRaw: «в режиме слабых слов сессия
  // словная — без фраз»)
  if (targetPoolFilter.value) {
    const types: ExerciseKind[] = ['choice', 'audio', 'active']
    return types[Math.floor(Math.random() * types.length)]!
  }
  const hardFrom = lastBias.value === 'down' ? 5 : lastBias.value === 'up' ? 2 : 3
  if (goodStreak.value >= hardFrom) {
    const hard: ExerciseKind[] = ['build', 'audio', 'active']
    return hard[Math.floor(Math.random() * hard.length)]!
  }
  const types: ExerciseKind[] = ['choice', 'build', 'audio']
  return types[Math.floor(Math.random() * types.length)]!
}

const lastBias = ref<SessionBias>(null)

function onRated(bias: SessionBias) {
  lastBias.value = bias
}

function onGuessed() {
  const ex = current.value
  if (!ex || lastCorrect.value !== true || mode.value !== 'session') return
  const sig = exerciseSignature(ex)
  if (mistakes.value.some((m) => exerciseSignature(m) === sig)) return
  mistakes.value = [...mistakes.value, ex]
  const w = window as unknown as { __vamosToast?: (text: string, icon?: string) => void }
  w.__vamosToast?.(t('practice.guessQueued'), 'repeat')
}

const scaffold = computed<'full' | 'light' | 'none'>(() => scaffoldLevel(goodStreak.value))

function likeCurrent() {
  if (!current.value) return
  const key = likeExercise(current.value)
  if (key) {
    const w = window as unknown as { __vamosToast?: (text: string, icon?: string) => void }
    w.__vamosToast?.(t('practice.likeToast'), 'heart')
  }
}

function dislikeCurrent() {
  if (!current.value) return
  const key = dislikeExercise(current.value)
  if (key) {
    const w = window as unknown as { __vamosToast?: (text: string, icon?: string) => void }
    w.__vamosToast?.(t('practice.dislikeToast'), 'eye-off')
    advanceAfterAction()
  }
}

const fixOpen = ref(false)
const fixEsInput = ref('')
const fixRuInput = ref('')

const fixOrigEs = computed(() =>
  current.value?.answerTiles?.join(' ') ?? current.value?.answerEs ?? current.value?.questionEs ?? current.value?.speak ?? '',
)
const fixOrigRu = computed(() =>
  current.value?.questionRu ?? current.value?.hint
    ?? (current.value && current.value.answerIndex >= 0 ? current.value.options[current.value.answerIndex] : undefined)
    ?? '',
)

function openFix() {
  if (!current.value) return
  fixEsInput.value = fixOrigEs.value
  fixRuInput.value = fixOrigRu.value
  fixOpen.value = true
}

function saveFix() {
  const fixedEs = fixEsInput.value.trim() !== fixOrigEs.value.trim() ? fixEsInput.value.trim() : undefined
  const fixedRu = fixRuInput.value.trim() !== fixOrigRu.value.trim() ? fixRuInput.value.trim() : undefined
  fixOpen.value = false
  if (!fixedEs && !fixedRu) return
  fixExercisePhrase(fixOrigEs.value, fixOrigRu.value, fixedEs, fixedRu)
  const w = window as unknown as { __vamosToast?: (text: string, icon?: string) => void }
  w.__vamosToast?.(t('practice.fixToast'), 'pencil')
}

const stagedBuild = computed(() => progress.value.settings.stagedBuild ?? false)

function toggleStaged(e: Event) {
  setProgressSetting('stagedBuild', (e.target as HTMLInputElement).checked)
}

const colorTiles = computed(() => progress.value.settings.colorTiles ?? true)

// Автоозвучка верной собранной фразы («Сборка фразы», запрос
// пользователя — «через 3 секунды как в других режимах, по
// переключателю»): через паузу после верной сборки фраза
// произносится целиком (интонация целого, как кнопка 🔊 «Послушать
// целиком», но без клика). Переключатель — в «настройках потока»
// меню практики рядом с «Поэтапной сборкой» и «Автопереходом»;
// настройка синхронизируется, по умолчанию включена
const buildAutoVoice = computed(() => progress.value.settings.buildAutoVoice !== false)

function toggleBuildVoice(e: Event) {
  setProgressSetting('buildAutoVoice', (e.target as HTMLInputElement).checked)
}

// Автоозвучка правильного ответа («Тест-выбор», запрос пользователя —
// «как в Сборке фразы, по переключателю»): правильный вариант
// произносится сам после проверки — и при верном, и при неверном
// ответе (аудио-упражнение молчит: ответ — это и есть вопрос).
// Переключатель — рядом с «Озвучкой собранной фразы»; по умолчанию
// включена
const choiceAutoVoice = computed(() => progress.value.settings.choiceAutoVoice !== false)

function toggleChoiceVoice(e: Event) {
  setProgressSetting('choiceAutoVoice', (e.target as HTMLInputElement).checked)
}

const conjAxisSel = ref<'mix' | import('#shared/practice').ConjAxis>('mix')
const conjIrregular = ref(false)

const conjMode = computed<'type' | 'say' | 'choice'>(
  () => progress.value.settings.conjMode ?? 'type',
)

const conjModeChips = computed(() => [
  { id: 'type' as const, label: t('conj.modeType') },
  { id: 'say' as const, label: t('conj.modeSay') },
  { id: 'choice' as const, label: t('conj.modeChoice') },
])

function setConjMode(m: 'type' | 'say' | 'choice') {
  setProgressSetting('conjMode', m)
}

const conjAutoVoice = computed(() => progress.value.settings.conjAutoVoice !== false)

function toggleConjAutoVoice() {
  setProgressSetting('conjAutoVoice', !conjAutoVoice.value)
}

function rebuildConjNow() {
  if (!engine.value) return
  if (mode.value !== 'session' && mode.value !== 'mistakes') return
  const ex = current.value
  if (!ex || ex.kind !== 'conj' || lastCorrect.value !== null) return
  const rebuilt = engine.value.rebuildConjExercise(
    ex,
    conjMode.value,
    conjAxisSel.value === 'mix' ? (ex.conjAxis ?? 'present') : conjAxisSel.value,
    progress.value,
    Math.random,
    {
      lesson: lessonFilter.value || undefined,
      pool: weakPool.value,
      maxLesson: maxLesson.value,
      conjIrregular: conjIrregular.value,
    },
  )
  if (rebuilt) {
    current.value = rebuilt
    lastSignature = exerciseSignature(rebuilt)
    seq.value++
    return
  }
  nextExercise()
}

watch(conjMode, rebuildConjNow)
watch(conjAxisSel, rebuildConjNow)

const conjAxisChips = computed(() => {
  if (!engine.value) return []
  const chips: Array<{ id: string; label: string; ok: boolean; gate: number }> = [
    { id: 'mix', label: t('practice.conjAxisMix'), ok: true, gate: 0 },
  ]
  for (const a of engine.value.CONJ_AXES) {
    chips.push({
      id: a.id,
      label: t('conj.axis.' + a.id),
      ok: a.gate <= maxLesson.value,
      gate: a.gate,
    })
  }
  return chips
})

const lockedAxisTitle = (gate: number) => t('conj.axisLocked', { n: gate })

const autoNext = computed(() => progress.value.settings.autoNext ?? false)

// Состояние «попробуй ещё раз» «Сборки фразы» (QuizBuild emit retrying):
// первая ошибка — попытка исправить ещё не записана как финальная, плитки
// перетаскиваются. Свайп-«Дальше» на это время выключен — горизонтальный
// жест это перестановка слов, а не листание (жалоба пользователя:
// переставлял слова в правильном порядке — происходил мгновенный переход
// к следующей фразе, и правильная сборка не успевала запомниться)
const buildRetrying = ref(false)

function onBuildRetrying(on: boolean) {
  buildRetrying.value = on
}

function toggleAutoNext(e: Event) {
  setProgressSetting('autoNext', (e.target as HTMLInputElement).checked)
}

const AUTO_NEXT_DELAY_MS = 2000
let autoTimer: ReturnType<typeof setTimeout> | null = null

function clearAutoTimer() {
  if (autoTimer) {
    clearTimeout(autoTimer)
    autoTimer = null
  }
}

watch(lastCorrect, (v) => {
  clearAutoTimer()
  if (v !== true || !autoNext.value) return
  if (mode.value !== 'session' && mode.value !== 'mistakes') return
  autoTimer = setTimeout(() => {
    autoTimer = null
    if (lastCorrect.value === true && (mode.value === 'session' || mode.value === 'mistakes')) onNext()
  }, AUTO_NEXT_DELAY_MS)
})

onUnmounted(clearAutoTimer)

const lessonFilter = computed(() => {
  const n = Number(route.query.lesson)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
})

const userLevel = computed<LevelId>(() => progress.value.settings.level ?? 'a1')
const maxLesson = computed(() => levelMaxLesson(userLevel.value))

const lessonConjAxis = computed<string | null>(() => {
  if (!engine.value || !lessonFilter.value) return null
  const hit = engine.value.CONJ_AXES.filter((a) => a.gate === lessonFilter.value)
  if (hit.length !== 1) return null
  return hit[0]!.gate <= maxLesson.value ? hit[0]!.id : null
})

const weakFilter = computed(() => route.query.pool === 'weak')
const weakPool = computed(() =>
  statsApi.value && weakFilter.value
    ? statsApi.value.weakWords(progress.value).map((w) => w.word)
    : undefined,
)

// Целевая сессия «Слова в процессе» (/practice?pool=progress — карточка
// на главной): пул — слова с верными ответами, у которых порог «выучено»
// ещё не набран. Один верный ответ доводит слово до порога — слово
// покидает список, счётчик на главной видимо уменьшается
const progressPoolFilter = computed(() => route.query.pool === 'progress')
const progressPool = computed(() =>
  statsApi.value && progressPoolFilter.value
    ? statsApi.value.inProgressWordList(progress.value)
    : undefined,
)

/** Активный заданный пул: «слабые слова» или «слова в процессе» */
const targetPool = computed(() => weakPool.value ?? progressPool.value)
const targetPoolFilter = computed(() => weakFilter.value || progressPoolFilter.value)

const conjWeakFilter = computed(() => route.query.pool === 'conj-weak')
const phraseReviewFilter = computed(() => route.query.pool === 'phrase-review')

function startWith(k: ExerciseKind | 'mixed') {
  if (!engineReady.value) return
  kind.value = k
  if (k === 'conj' && lessonConjAxis.value && conjAxisSel.value === 'mix') {
    conjAxisSel.value = lessonConjAxis.value as import('#shared/practice').ConjAxis
  }
  unlockSpeech()
  unlockSound()
  if (!hasMaterial.value && entry.value > 0 && !lessonFilter.value) {
    void router
      .push({ query: { ...route.query, lesson: String(entry.value), mode: k } })
      .catch(() => {})
      .then(() => startSession())
    return
  }
  startSession()
  void router.push({ query: { ...route.query, mode: k } }).catch(() => {})
}

function startSession() {
  index.value = 0
  correctCount.value = 0
  wrongCount.value = 0
  wrongStreak.value = 0
  goodStreak.value = 0
  newWords.value = []
  sessionLen.value = engine.value?.sessionLength(
    progress.value,
    {
      lesson: lessonFilter.value || undefined,
      pool: targetPool.value,
      maxLesson: maxLesson.value,
      conj: kind.value === 'conj',
    },
    targetPoolFilter.value
      ? Math.max(targetPool.value?.length ?? 0, SESSION_MIN_LENGTH)
      : PRACTICE_HINT_THRESHOLD,
  ) ?? SESSION_LENGTH
  mistakes.value = []
  usedWordIds.clear()
  recentTemplates.value = []
  sessionStartXp.value = progress.value.xp ?? 0
  earnedXp.value = 0
  mode.value = 'session'
  nextExercise()
}

watch(
  () => route.query.mode,
  (m) => {
    if (!m && mode.value !== 'menu') {
      mode.value = 'menu'
      index.value = 0
      current.value = null
    }
  },
)

function finishToMenu() {
  mode.value = 'menu'
  lastBias.value = null
  if (route.query.mode) void router.replace({ query: { ...route.query, mode: undefined } })
}

let lastSignature: string | null = null
const usedWordIds = new Set<string>()
const recentTemplates = ref<string[]>([])

function exerciseSignature(ex: Exercise): string {
  if (ex.kind === 'build') return 'b:' + (ex.answerTiles ?? []).join(' ').toLowerCase()
  if (ex.kind === 'say') return 's:' + (ex.answerEs ?? '').toLowerCase()
  if (ex.kind === 'active') return 'a:' + (ex.questionRu ?? '')
  if (ex.kind === 'conj') return 'c:' + (ex.conjAxis ?? '') + '|' + (ex.conjPerson ?? '') + '|' + (ex.questionEs ?? '')
  return 'q:' + (ex.questionEs ?? '') + '|' + (ex.questionRu ?? '')
}

function generateUnique(chosen: ExerciseKind): Exercise | null {
  if (!engine.value) return null
  const opts = {
    lesson: lessonFilter.value || undefined,
    staged: stagedBuild.value,
    pool: targetPool.value,
    maxLesson: maxLesson.value,
    usedWordIds,
    recentTemplates: recentTemplates.value,
    phraseReview: phraseReviewFilter.value || undefined,
    conjAxis: chosen === 'conj' ? conjAxisSel.value : undefined,
    conjIrregular: chosen === 'conj' ? conjIrregular.value : undefined,
    conjMode: chosen === 'conj' ? conjMode.value : undefined,
    conjWeak: chosen === 'conj' && conjWeakFilter.value ? true : undefined,
  }
  let ex = engine.value.makeExercise(chosen, progress.value, Math.random, opts)
  for (let i = 0; i < 8 && ex && lastSignature && exerciseSignature(ex) === lastSignature; i++) {
    ex = engine.value.makeExercise(chosen, progress.value, Math.random, opts)
  }
  if (ex) {
    lastSignature = exerciseSignature(ex)
    for (const id of ex.wordIds) usedWordIds.add(id)
    currentErrorRules.value =
      ex.kind === 'build' ? engine.value.errorRulesForPhrase(ex.phraseKey) : undefined
    currentTense.value = ex.kind === 'build' ? tenseOfPhrase(ex.phraseKey) : null
    const tid = ex.phraseKey?.split('|')[0]
    if (tid) recentTemplates.value = [...new Set([...recentTemplates.value, tid])].slice(-2)
  }
  return ex
}

function nextExercise() {
  lastCorrect.value = null
  buildRetrying.value = false
  seq.value++
  currentConcept.value = null
  currentSelfExplain.value = null
  const chosen = pickKind()
  current.value = generateUnique(chosen)
  if (!current.value && chosen !== 'choice' && !phraseReviewFilter.value) {
    current.value = generateUnique('choice')
  }
  if (!current.value) {
    finishSession()
    return
  }
  const ex = current.value
  if (ex.kind === 'audio' && ex.speak) void speakEs(ex.speak)
}

async function onAnswered(correct: boolean, errorKind?: import('#shared/phrases/schema').ErrorKind) {
  if (!current.value || lastCorrect.value !== null) return
  playAnswer(correct)
  lastCorrect.value = correct
  if (mode.value === 'mistakes') return
  if (correct) {
    wrongStreak.value = 0
    goodStreak.value++
  } else {
    wrongStreak.value++
    goodStreak.value = 0
  }
  const newly = await applyAnswer(current.value, correct, errorKind)
  if (correct) correctCount.value++
  else wrongCount.value++
  if (newly.length) newWords.value = [...newWords.value, ...newly.map((w) => ({ es: w.es, ru: w.ru }))]
  currentConcept.value = !correct ? conceptSchemaOf(current.value) : null
  currentSelfExplain.value =
    correct && current.value.kind === 'build' && current.value.phraseKey
      ? selfExplainForPhrase(progress.value, current.value.phraseKey)
      : null
  if (!correct) {
    const sig = exerciseSignature(current.value)
    if (!mistakes.value.some((m) => exerciseSignature(m) === sig)) {
      mistakes.value = [...mistakes.value, current.value]
    }
  }
}

function conceptSchemaOf(ex: Exercise): string | null {
  const tpl = engine.value?.templateOfPhrase(ex.phraseKey)
  if (!tpl) return null
  if (!shouldShowConceptSchema(progress.value.errorLog, tpl.id)) return null
  return schemaForTemplate(tpl)?.id ?? null
}

function onSpoken() {
  if (current.value) speakExercise(current.value)
}

const left = computed(() => sessionLen.value - index.value)
const leftText = computed(() => {
  if (mode.value === 'mistakes') return t('practice.mistakesLeft', { n: mistakes.value.length })
  const w = pluralRu(left.value, ['упражнение', 'упражнения', 'упражнений'])
  return t('practice.left', { n: left.value, w })
})
const barWidth = computed(() => `${Math.round((index.value / sessionLen.value) * 100)}%`)

const sessionStartXp = ref(0)
const earnedXp = ref(0)
const sessionXp = computed(() => Math.max(0, (progress.value.xp ?? 0) - sessionStartXp.value))

function finishSession() {
  earnedXp.value = sessionXp.value
  mode.value = 'result'
}

function startMistakes() {
  earnedXp.value = sessionXp.value
  if (mistakes.value.length === 0) {
    mode.value = 'result'
    return
  }
  mode.value = 'mistakes'
  seq.value++
  current.value = mistakes.value[0] ?? null
  lastCorrect.value = null
  buildRetrying.value = false
  syncErrorRules()
}

function dropCurrentMistake() {
  mistakes.value = mistakes.value.filter((m) => m !== current.value)
}

function advanceMistakes() {
  if (mistakes.value.length === 0) {
    mode.value = 'result'
    return
  }
  seq.value++
  current.value = mistakes.value[0] ?? null
  lastCorrect.value = null
  buildRetrying.value = false
  syncErrorRules()
}

function syncErrorRules() {
  const ex = current.value
  currentErrorRules.value =
    ex && ex.kind === 'build' ? engine.value?.errorRulesForPhrase(ex.phraseKey) : undefined
  currentTense.value = ex && ex.kind === 'build' ? tenseOfPhrase(ex.phraseKey) : null
  currentSelfExplain.value = null
}

function onNext() {
  if (mode.value === 'mistakes') {
    if (lastCorrect.value === null) return
    const ex = current.value
    if (ex && !lastCorrect.value) {
      mistakes.value = [...mistakes.value.filter((m) => m !== ex), ex]
    } else {
      dropCurrentMistake()
    }
    advanceMistakes()
    return
  }
  goNext()
}

function goNext() {
  index.value++
  if (index.value >= sessionLen.value) {
    startMistakes()
    return
  }
  nextExercise()
}

function advanceAfterAction(resetSignature = true) {
  if (mode.value === 'mistakes') {
    dropCurrentMistake()
    advanceMistakes()
    return
  }
  if (resetSignature) lastSignature = null
  nextExercise()
}

function speakAudio() {
  if (current.value?.speak) speakEs(current.value.speak)
}

function speakBuilt() {
  const tiles = current.value?.answerTiles
  if (tiles?.length) void speakEs(tiles.join(' '))
}

function markKnown() {
  if (!current.value) return
  markAlreadyKnown(current.value)
  const w = window as unknown as { __vamosToast?: (text: string, icon?: string) => void }
  w.__vamosToast?.(t('practice.starToast'), 'sparkle')
  advanceAfterAction(false)
}

const { onSwipeStart, onSwipeEnd, onSwipeCancel } = useSwipeActions({
  onLeft: onNext,
  onRight: onNext,
  guard: () => lastCorrect.value !== null && !buildRetrying.value,
})
</script>

<template lang="pug">
h1.text-2xl.font-bold.text-primary(v-if="mode !== 'session' && mode !== 'mistakes'") {{ t('practice.title') }}

.alert.mb-2(v-if="lessonFilter" class="bg-primary/10 py-2 border border-primary/40")
  span.text-sm.font-medium {{ t('practice.lessonMode', { n: lessonFilter }) }}
  NuxtLink.btn.btn-ghost.btn-xs(to="/practice") {{ t('practice.lessonAll') }}

.alert.mb-2(v-if="weakFilter && (weakPool?.length ?? 0) > 0" class="bg-secondary/10 py-2 border border-secondary/40")
  span.text-sm.font-medium {{ t('practice.weakMode', { n: weakPool?.length ?? 0 }) }}
  NuxtLink.btn.btn-ghost.btn-xs(to="/practice") {{ t('practice.lessonAll') }}

.alert.mb-2(v-if="progressPoolFilter && (progressPool?.length ?? 0) > 0" class="bg-secondary/10 py-2 border border-secondary/40")
  span.text-sm.font-medium {{ t('practice.progressMode', { n: progressPool?.length ?? 0 }) }}
  NuxtLink.btn.btn-ghost.btn-xs(to="/practice") {{ t('practice.lessonAll') }}

.alert.mb-2(v-if="conjWeakFilter" class="bg-error/10 py-2 border border-error/40")
  span.text-sm.font-medium {{ t('practice.conjWeakMode') }}
  NuxtLink.btn.btn-ghost.btn-xs(to="/practice") {{ t('practice.lessonAll') }}

.alert.mb-2(v-if="phraseReviewFilter" class="bg-info/10 py-2 border border-info/40")
  span.text-sm.font-medium {{ t('practice.phraseReviewMode') }}
  NuxtLink.btn.btn-ghost.btn-xs(to="/practice") {{ t('practice.lessonAll') }}

.alert.mb-2(
  v-if="(mode === 'menu' || mode === 'result') && poolHint"
  class="bg-info/10 py-2 border border-info/40"
)
  span.text-sm {{ t('practice.poolHint', { n: poolHint.count, w: hintWord, m: poolHint.lesson }) }}
  NuxtLink.btn.btn-ghost.btn-xs(:to="'/lessons/' + poolHint.lesson") {{ t('practice.poolHintGo') }}

div.mb-2(v-if="mode === 'menu' && progressReady")
  h2.card-title.text-lg.mb-2(class="sm:text-xl") {{ t('practice.source') }}
  .alert.mb-2(v-if="!hasMaterial && entry > 0" class="bg-primary/10 py-2 border border-primary/40")
    span.text-sm {{ t('practice.entryLesson', { n: entry }) }}
    NuxtLink.btn.btn-ghost.btn-xs(to="/lessons") {{ t('nav.lessons') }}
  .alert.mb-2(v-else-if="engineReady && !hasMaterial" class="bg-primary/10 py-2 border border-primary/40")
    span.text-sm {{ t('practice.needLesson') }}
  //- Сетка источников. lg:grid-cols-8 — теперь 8 плиток (7 режимов +
  //- «Конструктор»): одна строка на десктопе. На sm 2 ряда по 4,
  //- на мобильном 4 ряда по 2 — меню остаётся компактным.
  .grid.grid-cols-2.w-full(class="gap-2.5 sm:gap-3 sm:grid-cols-4 lg:grid-cols-8")
    button.glass-card.glass-card--success.anim-fade(type="button" :style="{ '--anim-i': 0 }" :disabled="!engineReady || (!hasMaterial && entry === 0)" :class="{ 'opacity-50': !engineReady || (!hasMaterial && entry === 0) }" @click="startWith('choice')")
      AppIcon(name="circle-check" class="glass-card-icon")
      span.glass-card-label {{ t('practice.choice') }}
    button.glass-card.glass-card--accent.anim-fade(type="button" :style="{ '--anim-i': 1 }" :disabled="!engineReady || (!hasMaterial && entry === 0)" :class="{ 'opacity-50': !engineReady || (!hasMaterial && entry === 0) }" @click="startWith('build')")
      AppIcon(name="puzzle" class="glass-card-icon")
      span.glass-card-label {{ t('practice.build') }}
    button.glass-card.glass-card--info.anim-fade(type="button" :style="{ '--anim-i': 2 }" :disabled="!engineReady || (!hasMaterial && entry === 0)" :class="{ 'opacity-50': !engineReady || (!hasMaterial && entry === 0) }" @click="startWith('audio')")
      AppIcon(name="volume-2" class="glass-card-icon")
      span.glass-card-label {{ t('practice.audio') }}
    button.glass-card.glass-card--primary.anim-fade(type="button" :style="{ '--anim-i': 3 }" :disabled="!engineReady || (!hasMaterial && entry === 0)" :class="{ 'opacity-50': !engineReady || (!hasMaterial && entry === 0) }" @click="startWith('mixed')")
      AppIcon(name="dices" class="glass-card-icon")
      span.glass-card-label {{ t('practice.mixed') }}
    button.glass-card.anim-fade(type="button" :style="{ '--anim-i': 4 }" :disabled="!engineReady || (!hasMaterial && entry === 0)" :class="{ 'opacity-50': !engineReady || (!hasMaterial && entry === 0) }" @click="startWith('active')")
      AppIcon(name="keyboard" class="glass-card-icon")
      span.glass-card-label {{ t('practice.active') }}
    button.glass-card.glass-card--success.anim-fade(type="button" :style="{ '--anim-i': 5 }" :disabled="!engineReady || (!hasMaterial && entry === 0)" :class="{ 'opacity-50': !engineReady || (!hasMaterial && entry === 0) }" @click="startWith('say')")
      AppIcon(name="mic" class="glass-card-icon")
      span.glass-card-label {{ t('practice.say') }}
    button.glass-card.glass-card--accent.anim-fade(type="button" :style="{ '--anim-i': 6 }" :disabled="!engineReady || (!hasMaterial && entry === 0)" :class="{ 'opacity-50': !engineReady || (!hasMaterial && entry === 0) }" @click="startWith('conj')")
      AppIcon(name="letter-text" class="glass-card-icon")
      span.glass-card-label {{ t('practice.conj') }}
    //- ФИКС: «Конструктор» перенесён из нижнего ряда в сетку, рядом
    //- со «Спряжениями». Это NuxtLink (страница /phrases), а не
    //- кнопка-режим: сессия не запускается, поэтому disabled не нужен
    //- (страница сама показывает пустое состояние при 0 слов).
    //- no-underline — гасим подчёркивание ссылки; цвет плитки —
    //- primary (терракота), чтобы визуально отличалась от соседей
    //- (у «Спряжений» — accent-янтарь, у «Микса» — primary; от
    //- «Микса» отличается иконкой и не запускает сессию).
    NuxtLink.glass-card.glass-card--primary.anim-fade(
      to="/phrases"
      :style="{ '--anim-i': 7 }"
      class="no-underline"
    )
      AppIcon(name="hammer" class="glass-card-icon")
      span.glass-card-label {{ t('nav.constructor') }}

  //- Настройки потока: поэтапная сборка (усложнение), автопереход
  //- при верном ответе (упрощение, по мотивам Полиглота «autoswitch»),
  //- автоозвучка собранной фразы («Сборка фразы») и автоозвучка
  //- правильного ответа («Тест-выбор»)
  .flex.flex-col.items-center.gap-1.mt-3.mb-2(v-if="engineReady && (hasMaterial || entry > 0)" class="mx-auto max-w-2xl")
    label.flex.items-center.gap-2.cursor-pointer.select-none
      input.toggle.toggle-sm.toggle-primary(type="checkbox" :checked="stagedBuild" @change="toggleStaged($event)")
      span.text-sm.font-medium {{ t('practice.staged') }}
    p.text-xs.text-center(class="max-w-md text-base-content/50") {{ t('practice.stagedHint') }}
    label.flex.items-center.gap-2.cursor-pointer.select-none.mt-2
      input.toggle.toggle-sm.toggle-primary(type="checkbox" :checked="autoNext" @change="toggleAutoNext($event)")
      span.text-sm.font-medium {{ t('practice.autoNext') }}
    p.text-xs.text-center(class="max-w-md text-base-content/50") {{ t('practice.autoNextHint') }}
    label.flex.items-center.gap-2.cursor-pointer.select-none.mt-2
      input.toggle.toggle-sm.toggle-primary(type="checkbox" :checked="buildAutoVoice" @change="toggleBuildVoice($event)")
      span.text-sm.font-medium {{ t('practice.buildVoice') }}
    p.text-xs.text-center(class="max-w-md text-base-content/50") {{ t('practice.buildVoiceHint') }}
    label.flex.items-center.gap-2.cursor-pointer.select-none.mt-2
      input.toggle.toggle-sm.toggle-primary(type="checkbox" :checked="choiceAutoVoice" @change="toggleChoiceVoice($event)")
      span.text-sm.font-medium {{ t('practice.choiceVoice') }}
    p.text-xs.text-center(class="max-w-md text-base-content/50") {{ t('practice.choiceVoiceHint') }}

  //- Экзамен остался на прежнем месте. «Конструктор» убран отсюда —
  //- живёт в сетке источников выше (плитка рядом со «Спряжениями»)
  .flex.justify-center.gap-2.mt-2.mb-1
    NuxtLink.btn.btn-ghost.btn-sm(to="/exam")
      AppIcon(name="medal" class="text-base")
      | {{ t('practice.examLink') }}

div.mb-2(v-else-if="mode === 'menu'" aria-busy="true")
  .skeleton.h-6.w-40.mb-2(class="sm:w-52")
  //- Скелетон синхронизирован с сеткой: 8 плиток, lg:grid-cols-8
  .grid.grid-cols-2.w-full(class="gap-2.5 sm:gap-3 sm:grid-cols-4 lg:grid-cols-8")
    .skeleton.w-full(v-for="i in 8" :key="i" class="aspect-2/1 sm:aspect-square")
  .flex.flex-col.items-center.gap-1.mt-3.mb-2(class="mx-auto max-w-2xl")
    .skeleton.h-5.w-36
    .skeleton.h-3.w-72

//- ФИКС: overflow-x-clip — страховка от -mx-1 на чипах ниже (не даёт
//- горизонтальному оверфлоу расширить layout viewport и сдвинуть fixed-навбар)
.max-w-xl.mx-auto.overflow-x-clip(
  v-else-if="mode === 'session' || mode === 'mistakes'"
  class="touch-pan-y select-none"
  @pointerdown.passive="onSwipeStart"
  @pointerup.passive="onSwipeEnd"
  @pointercancel.passive="onSwipeCancel"
)
  .flex.flex-wrap.items-center.mb-1(class="gap-1 sm:grid sm:grid-cols-3")
    p(class="flex-1 sm:justify-self-start order-1 min-w-0 text-sm text-base-content/60 sm:whitespace-nowrap") {{ leftText }}
    .flex.items-center.justify-center(class="gap-1 order-3 sm:order-2 w-full sm:w-auto min-w-0")
      template(v-if="current?.kind === 'build' && current.answerTiles")
        button.btn.btn-md.border-success(
          class="h-7 min-h-0"
          :title="t('practice.like')"
          :aria-label="t('practice.like')"
          @click="likeCurrent()"
        )
          AppIcon(name="thumbs-up")
        button.btn.btn-md.border-error(
          class="h-7 min-h-0"
          :title="t('practice.dislike')"
          :aria-label="t('practice.dislike')"
          @click="dislikeCurrent()"
        )
          AppIcon(name="thumbs-down")
        button.btn.btn-md.border-gray-500(
          class="h-7 min-h-0"
          :title="t('practice.fix')"
          :aria-label="t('practice.fix')"
          @click="openFix()"
        )
          AppIcon(name="pencil")
        button.btn.btn-md.border-primary(
          v-if="lastCorrect !== null"
          class="h-7 min-h-0"
          :title="t('practice.listenAll')"
          :aria-label="t('practice.listenAll')"
          @click="speakBuilt()"
        )
          AppIcon(name="volume-2")
      template(v-else)
        button.btn.btn-md.border-gray-500(
          class="h-7 min-h-0"
          :title="t('practice.fix')"
          :aria-label="t('practice.fix')"
          @click="openFix()"
        )
          AppIcon(name="pencil")
        button.btn.btn-md(
          class="h-7 min-h-0 text-base-content/70"
          @click="markKnown()"
        )
          AppIcon(name="sparkle" class="text-sm")
          | {{ t('practice.alreadyKnown') }}
    p(class="justify-self-end order-2 sm:order-3 text-sm whitespace-nowrap shrink-0")
      span(class="font-bold text-success") {{ correctCount }} ✓
      span(class="ml-2 font-bold text-error") {{ wrongCount }} ✗

  .alert.mb-1(
    v-if="mode === 'mistakes'"
    class="bg-warning/10 py-2 border border-warning/40"
  )
    span.text-sm {{ t('practice.mistakesBanner') }}

  .flex.items-center.gap-2.mb-2
    .h-1.rounded-full.overflow-hidden.flex-1(class="bg-base-200/80 h-1.5" role="progressbar" :aria-valuenow="index" aria-valuemin="0" :aria-valuemax="sessionLen")
      .h-full.rounded-full(class="bg-primary transition-all duration-300" :style="{ width: barWidth }")
    p.flex.items-center.justify-end.gap-1.shrink-0(class="min-w-16 font-bold tabular-nums text-warning text-xs" :class="sessionXp > 0 ? '' : 'invisible'")
      AppIcon(name="zap" class="text-sm")
      | +{{ sessionXp }} XP

  template(v-if="current")
    //- ФИКС: touch-pan-x — родитель имеет touch-pan-y (наследуется!),
    //- без этого чипы не скроллились пальцем на тач-устройствах
    .flex.gap-1.mb-1.overflow-x-auto.touch-pan-x(v-if="current.kind === 'conj'" class="-mx-1 px-1 pb-1")
      button.btn.btn-xs.flex-shrink-0(
        v-for="m in conjModeChips"
        :key="m.id"
        type="button"
        :class="conjMode === m.id ? 'btn-primary' : 'btn-outline'"
        @click="setConjMode(m.id)"
      ) {{ m.label }}
      button.btn.btn-xs.flex-shrink-0(
        type="button"
        :class="conjAutoVoice ? 'btn-warning' : 'btn-outline'"
        :title="t('conj.autoVoice')"
        :aria-pressed="conjAutoVoice"
        @click="toggleConjAutoVoice()"
      )
        AppIcon(name="volume-2" class="text-sm")
        | {{ t('conj.autoVoice') }}
    //- ФИКС: touch-pan-x — та же причина
    .flex.gap-1.overflow-x-auto.touch-pan-x.mb-2(v-if="current.kind === 'conj' && conjAxisChips.length" class="-mx-1 px-1 pb-1")
      button.btn.btn-xs.btn-outline.flex-shrink-0(
        v-for="c in conjAxisChips"
        :key="c.id"
        type="button"
        :class="conjAxisSel === c.id ? 'btn-primary' : ''"
        :disabled="!c.ok"
        :title="c.ok ? c.label : lockedAxisTitle(c.gate)"
        @click="conjAxisSel = c.id"
      ) {{ c.label }}
      button.btn.btn-xs.flex-shrink-0(
        type="button"
        :class="conjIrregular ? 'btn-warning' : 'btn-outline'"
        :title="t('conj.irrOnly')"
        @click="conjIrregular = !conjIrregular"
      ) ✳ {{ t('conj.irrOnly') }}

    QuizChoice(
      v-if="current.kind === 'choice'"
      :key="seq"
      :question-es="current.questionEs"
      :question-ru="current.questionRu"
      :options="current.options"
      :answer-index="current.answerIndex"
      :answer-es="current.answerEs"
      :tip="current.tip"
      :option-notes="current.optionNotes"
      @answered="onAnswered"
      @guessed="onGuessed"
      @next="onNext"
    )

    QuizBuild(
      v-else-if="current.kind === 'build'"
      :key="seq"
      :tiles="current.tiles ?? []"
      :answer-tiles="current.answerTiles ?? []"
      :tile-words="current.tileWords"
      :stages="current.stages"
      :alt-answers="current.altAnswers"
      :hint="current.hint ?? ''"
      :tip="current.tip"
      :color-tiles="colorTiles"
      :error-rules="currentErrorRules"
      :tense="currentTense ?? undefined"
      :concept-id="currentConcept ?? undefined"
      :self-explain="currentSelfExplain"
      :allow-retry="true"
      @retrying="onBuildRetrying"
      @answered="onAnswered"
      @guessed="onGuessed"
      @next="onNext"
    )

    QuizActive(
      v-else-if="current.kind === 'active'"
      :key="seq"
      :question-ru="current.questionRu ?? ''"
      :type-answer="current.typeAnswer ?? ''"
      :alt-type-answers="current.altTypeAnswers"
      :explanation="current.explanation"
      :scaffold="scaffold"
      @answered="onAnswered"
      @guessed="onGuessed"
      @next="onNext"
    )

    QuizSay(
      v-else-if="current.kind === 'say'"
      :key="seq"
      :question-ru="current.questionRu ?? ''"
      :answer-es="current.answerEs ?? ''"
      :alt-answers="current.altAnswers"
      :type-answer="current.typeAnswer"
      :alt-type-answers="current.altTypeAnswers"
      :explanation="current.explanation"
      @spoken="onSpoken"
      @answered="onAnswered"
      @guessed="onGuessed"
      @next="onNext"
    )

    QuizConj(
      v-else-if="current.kind === 'conj'"
      :key="seq"
      :question-es="current.questionEs ?? ''"
      :question-ru="current.questionRu ?? ''"
      :conj-axis="current.conjAxis ?? 'present'"
      :conj-person="current.conjPerson"
      :impersonal="current.conjImpersonal === true"
      :mode="current.conjMode ?? 'type'"
      :options="current.options"
      :answer-index="current.answerIndex"
      :option-notes="current.optionNotes"
      :type-answer="current.typeAnswer ?? ''"
      :answer-es="current.answerEs ?? ''"
      :explanation="current.explanation"
      :scaffold="scaffold"
      @spoken="onSpoken"
      @answered="onAnswered"
      @guessed="onGuessed"
      @next="onNext"
    )

    template(v-else-if="current.kind === 'audio'")
      .card.bg-base-100.shadow-lg.border.border-base-300.w-full.mb-2
        .card-body.p-3.items-center(class="gap-1.5")
          button.btn.btn-circle.btn-md.btn-success(
            @click="speakAudio()" :aria-label="t('practice.listen')"
            v-if="lastCorrect == null && current.speak"
            )
            svg(
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="w-7 h-7 text-white"
              aria-hidden="true"
            )
              path(d="M11 5 6 9H2v6h4l5 4V5Z")
              path(d="M15.54 8.46a5 5 0 0 1 0 7.07")
              path(d="M19.07 4.93a10 10 0 0 1 0 14.14")

          .min-h-9.flex.items-center.justify-center.gap-4.mt-2
            .animate-feedback.flex.items-center.gap-2(v-if="lastCorrect !== null && current.speak")
              span.text-2xl.font-bold.text-primary {{ current.speak }}
              SpeakButton(:text="current.speak")

            MicCompare(v-if="lastCorrect !== null && current.speak" :reference="current.speak")

      QuizChoice(
        :key="'audio-' + seq"
        :options="current.options"
        :answer-index="current.answerIndex"
        :tip="current.tip"
        :option-notes="current.optionNotes"
        @answered="onAnswered"
        @guessed="onGuessed"
        @next="onNext"
      )

SessionResult(
  v-else=''
  :correct="correctCount"
  :wrong="wrongCount"
  :new-words="newWords"
  :chest="correctCount + wrongCount >= CHEST_MIN_ANSWERS"
  :xp="earnedXp"
  @again="startSession"
  @rated="onRated"
  @finish="finishToMenu"
)

.modal(v-if="fixOpen" class="modal-open")
  .modal-box.bg-base-100(class="max-w-lg")
    h3.font-bold.text-lg {{ t('practice.fixTitle') }}
    p.mt-1.text-sm(class="text-base-content/60") {{ t('practice.fixHint') }}
    label.form-control.mt-3
      .label.pb-0
        span.label-text.font-medium {{ t('practice.fixEs') }}
      input.input.input-bordered.input-sm.w-full(v-model="fixEsInput" type="text")
    label.form-control.mt-2
      .label.pb-0
        span.label-text.font-medium {{ t('practice.fixRu') }}
      input.input.input-bordered.input-sm.w-full(v-model="fixRuInput" type="text")
    .modal-action.mt-4
      button.btn.btn-ghost.btn-sm(@click="fixOpen = false") {{ t('common.cancel') }}
      button.btn.btn-primary.btn-sm(@click="saveFix()") {{ t('practice.fixSave') }}
  .modal-backdrop(@click="fixOpen = false")
</template>
