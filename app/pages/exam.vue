<script setup lang="ts">
// ============================================================
// pages/exam.vue — экзамен-режим: строгая проверка уровня.
//
// Отличия от практики (см. shared/exam.ts):
// — фиксированные 20 вопросов из ПОЙДЕННОГО материала уровня;
// — одна попытка на вопрос: нет круга «повторение ошибок»,
//   нет адаптивного упрощения после серии ошибок;
// — без льгот: нет 👍/👎/✎/⭐, нет XP за ответ, статистика слов
//   и дневная цель не трогаются (измерение, а не учёба);
// — «Скажи вслух» исключён (микрофон — несправедливый фактор);
// — порог 80% → бейдж + разовый бонус XP (recordExam);
// — цвета плиток «Сборки» выключены (расцвечивание = подсказка
//   о части речи — экзамен измеряет, а не учит);
// — спокойный таймер вопроса: тонкая тающая линия без цифр и
//   красного (лимиты — EXAM_TIME_LIMITS, в 2–3 раза больше медианного
//   времени ответа). Время вышло — вопрос неверный, верный ответ
//   показывается, и через EXAM_TIMEOUT_NEXT_MS экзамен продолжается сам.
//
// Выход из сессии (навигация/перезагрузка) = попытка не записана:
// состояние сессии живёт только на этой странице.
// ============================================================
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useT, useLocale } from '~/composables/useI18n'
import { speakEs, unlockSpeech } from '~/composables/useSpeech'
import { useProgress } from '~/composables/useProgress'
import { unlockSound, useSound } from '~/composables/useSound'
import { useSwipeActions } from '~/composables/useSwipe'
import { levelMaxLesson, getLesson, lessonLevel, LEVEL_ORDER } from '#shared/data/lessons'
import { pluralRu, pluralEs } from '#shared/i18n/plural'
import type { Exercise, ExerciseKind } from '#shared/practice'
import type { ExamId } from '#shared/exam-core'
import { EXAM_TIME_DEFAULT_SEC, EXAM_TIME_LIMITS, EXAM_TIMEOUT_NEXT_MS } from '#shared/exam-core'
import QuizChoice from '~/components/QuizChoice.vue'
import QuizBuild from '~/components/QuizBuild.vue'
import QuizActive from '~/components/QuizActive.vue'
import MicCompare from '~/components/MicCompare.vue'
import SpeakButton from '~/components/SpeakButton.vue'

const t = useT()
const locale = useLocale()
const route = useRoute()
const { progress, progressReady, ensureLoaded, recordExam, recordLessonTest, markLessonWordsKnown } = useProgress()
const { playAnswer } = useSound()

// Зачёт по уроку (?lesson=N): «перепрыгнуть урок с проверкой» —
// сдача порога (80%) отмечает незнакомые слова урока «Уже знал»
// (запрос пользователя: кнопка «отметить все слова урока выученными»,
// экзамен на эти слова или хотя бы предупреждение — здесь всё три).
// Режим читается из URL один раз: страница экзамена не ждёт
// навигации между режимами в рамках одной сессии
const lessonTest = ref<number | null>(null)
{
  const q = Number(route.query.lesson)
  if (Number.isInteger(q) && q > 0 && getLesson(q)) lessonTest.value = q
}

onMounted(() => {
  void ensureLoaded()
  // Тяжёлые модули (движок практики + реестр экзаменов) — лениво,
  // как на странице практики: меню появляется мгновенно
  void import('#shared/practice').then((practice) => {
    engine.value = practice
    // exam.ts импортирует practice.ts — грузятся одним чанком,
    // но импортируем явно: реестр экзаменов приходит с ним же
    void import('#shared/exam').then((examApi) => {
      exam.value = examApi
    })
  })
})

// Ленивые API: движок упражнений + экзаменационный слой
const engine = ref<Awaited<typeof import('#shared/practice')> | null>(null)
const exam = ref<Awaited<typeof import('#shared/exam')> | null>(null)
const ready = computed(() => engine.value !== null && exam.value !== null)

/** Синтетический прогресс зачёта (префикс урока — заявленно известен;
 *  строится на старте зачёта, в сессии статистика слов не пишется) */
const testProgress = ref<import('#shared/types').Progress | null>(null)

// ============================================================
// Состояние
// ============================================================
const mode = ref<'menu' | 'session' | 'result'>('menu')
const examId = ref<ExamId | null>(null)
const current = ref<Exercise | null>(null)
const index = ref(0)
/** Монотонный счётчик: ключ компонента — чистое состояние упражнения */
const seq = ref(0)
const correctCount = ref(0)
const wrongCount = ref(0)
const lastCorrect = ref<boolean | null>(null)
/** Тип каждого из 20 вопросов — фиксированный «мешок» без адаптивности */
const kindBag = ref<ExerciseKind[]>([])
/** Начало попытки — для «Время: m:ss» в итогах */
const startedAt = ref(0)
/** Текущий вопрос засчитан как «время вышло» (неверный без выбора) */
const timedOut = ref(false)
/** Разбор попытки по урокам (по мотивам Полиглота: «оценка по каждому
 *  уроку»): урок → верных/неверных. Накапливается в onAnswered */
const lessonStats = ref<Record<number, { correct: number; wrong: number }>>({})

// Мешок без возврата (как в практике): слова этой попытки не повторяются
const usedWordIds = new Set<string>()
let lastSignature: string | null = null

function exerciseSignature(ex: Exercise): string {
  if (ex.kind === 'build') return 'b:' + (ex.answerTiles ?? []).join(' ').toLowerCase()
  return 'q:' + (ex.questionEs ?? '') + '|' + (ex.questionRu ?? '') + '|' + (ex.speak ?? '')
}

/** Итоги попытки (заполняется в finishExam) */
interface ExamOutcomeView {
  /** Процент ЭТОЙ попытки (кольцо показывает её, не рекорд) */
  percent: number
  passed: boolean
  firstPass: boolean
  newBest: boolean
  bonusXp: number
  record: { best: number; attempts: number }
  /** Зачёт: сколько слов урока отмечено «Уже знал» при сдаче */
  marked?: number
  /** Это была попытка зачёта (не экзамена уровня) */
  lessonTest?: boolean
}
const outcome = ref<ExamOutcomeView | null>(null)

// ============================================================
// Карточка зачёта в меню: гейт, замок уровня, сдан ли раньше
// ============================================================
const lessonTestInfo = computed(() => {
  if (!exam.value || lessonTest.value === null) return null
  const lesson = getLesson(lessonTest.value)
  if (!lesson) return null
  const gate = exam.value.lessonTestGate(progress.value, lessonTest.value)
  // Урок уровня ВЫШЕ активного — замок, как на странице уроков:
  // сдать зачёт «на бумаге» нельзя, сначала включите уровень
  const lvl = lessonLevel(lessonTest.value)
  const active: import('#shared/data/lessons').LevelId = progress.value.settings.level ?? 'a1'
  return {
    lesson,
    gate,
    levelLocked: LEVEL_ORDER[lvl] > LEVEL_ORDER[active],
    lockedLevel: lvl.toUpperCase(),
    passed: progress.value.lessonTests?.[String(lessonTest.value)],
  }
})

/** Следующий урок (для «Следующий урок» после зачёта) */
const nextLesson = computed(() =>
  lessonTest.value !== null && getLesson(lessonTest.value + 1) ? lessonTest.value + 1 : null,
)

// «Отметить выученными без зачёта»: явный выбор пользователя перепрыгнуть
// урок без проверки. Вместо confirm-диалога — двухкликовая страховка:
// первый клик вооружает кнопку (на 3 с), второй — отмечает
const skipArmed = ref(false)
const skipMarked = ref<number | null>(null)
let skipArmTimer: number | undefined

function skipTest() {
  if (lessonTest.value === null) return
  if (!skipArmed.value) {
    skipArmed.value = true
    window.clearTimeout(skipArmTimer)
    skipArmTimer = window.setTimeout(() => {
      skipArmed.value = false
    }, 3000)
    return
  }
  skipArmed.value = false
  const lesson = lessonTest.value
  void markLessonWordsKnown(lesson).then((n) => {
    if (mode.value === 'menu') void navigateTo(`/lessons/${lesson}`)
    else skipMarked.value = n
  })
}

// ============================================================
// Меню: карточки экзаменов с гейтом и рекордом
// ============================================================
// Иконка карточки экзамена по уровню (b1/b2 появятся вместе с самими
// экзаменами — EXAMS, см. shared/exam.ts)
const EXAM_ICONS: Record<string, string> = {
  a1: 'medal',
  a2: 'graduation-cap',
}
const examIcon = (id: string): string => EXAM_ICONS[id] ?? 'graduation-cap'

const examCards = computed(() => {
  if (!exam.value) return []
  return exam.value.EXAMS.map((def) => {
    const gate = exam.value!.examGate(progress.value, def.id)
    const record = progress.value.exams?.[def.id]
    // Текст гейта собираем в script: для «мало материала» нужен
    // плюрализм слова ({n} слов/слова/слов)
    let gateText = ''
    if (!gate.ok) {
      if (gate.reason === 'level') gateText = t('exam.gateLevel', { level: def.level.toUpperCase() })
      else if (gate.reason === 'few') {
        const w = locale.value === 'ru'
          ? pluralRu(gate.count, ['слово', 'слова', 'слов'])
          : pluralEs(gate.count, 'palabra', 'palabras')
        gateText = t('exam.gateFew', { n: gate.count, w, m: exam.value!.EXAM_MIN_POOL })
      } else {
        gateText = t('exam.gateEmpty')
      }
    }
    return { def, gate, record, gateText }
  })
})

/** Сколько верных нужно для порога (16 из 20) — для текста провала */
const requiredCorrect = computed(() => Math.ceil((exam.value?.EXAM_PASS_PERCENT ?? 80) / 100 * (exam.value?.EXAM_QUESTIONS ?? 20)))

// ============================================================
// Сессия
// ============================================================
function startExam(id: ExamId) {
  if (!ready.value) return
  // iOS/Safari: разблокировка речи и звука — в жесте клика
  unlockSpeech()
  unlockSound()
  examId.value = id
  startSession()
}

/** Старт зачёта по уроку: та же строгая сессия, материал — урок */
function startLessonTest() {
  if (!ready.value || lessonTest.value === null) return
  unlockSpeech()
  unlockSound()
  examId.value = null
  skipMarked.value = null
  // Синтетический прогресс на сессию: сдавая зачёт по уроку N, человек
  // заявляет знание материала до N — слова префикса известны (связки
  // для сборок). Статистика слов в зачёте не пишется — синтетика
  // никогда не попадает в реальный прогресс
  testProgress.value = exam.value!.lessonTestProgress(progress.value, lessonTest.value)
  startSession()
}

/** Общая подготовка сессии (экзамен уровня и зачёт различаются
 *  только источником материала и итогом) */
function startSession() {
  kindBag.value = exam.value!.examKindBag()
  index.value = 0
  correctCount.value = 0
  wrongCount.value = 0
  outcome.value = null
  usedWordIds.clear()
  lastSignature = null
  lessonStats.value = {}
  startedAt.value = Date.now()
  timedOut.value = false
  stopTimer()
  clearAutoNext()
  mode.value = 'session'
  nextQuestion()
}

function generateExamExercise(kind: ExerciseKind): Exercise | null {
  if (!engine.value || !exam.value) return null
  if (lessonTest.value !== null) {
    // Зачёт по уроку: материал УРОКА (makeExercise с opts.lesson —
    // та же генерация, что в «Практике по уроку»: слова урока в
    // выбор/вводе, урочные шаблоны в сборках и фразах-аудио) —
    // правила урока проверяются сборками, слова — выбором и вводом.
    // Генерация — на синтетическом прогрессе (префикс известен),
    // см. lessonTestProgress / startLessonTest
    const genProgress = testProgress.value ?? progress.value
    const lessonOpts = () => ({ lesson: lessonTest.value!, usedWordIds })
    let ex = engine.value.makeExercise(kind, genProgress, Math.random, lessonOpts())
    for (let i = 0; i < 8 && ex && lastSignature && exerciseSignature(ex) === lastSignature; i++) {
      ex = engine.value.makeExercise(kind, genProgress, Math.random, lessonOpts())
    }
    if (ex) {
      lastSignature = exerciseSignature(ex)
      for (const wid of ex.wordIds) usedWordIds.add(wid)
    }
    return ex
  }
  if (!examId.value) return null
  const def = exam.value.examDef(examId.value)
  if (!def) return null
  const opts = {
    // Пул слов — строго диапазон экзамена (встречавшийся материал);
    // maxLesson режет и фразовый материал (ветка сборки и фраз-аудио)
    pool: exam.value.examPool(progress.value, examId.value),
    maxLesson: levelMaxLesson(def.level),
    usedWordIds,
  }
  let ex = engine.value.makeExercise(kind, progress.value, Math.random, opts)
  for (let i = 0; i < 8 && ex && lastSignature && exerciseSignature(ex) === lastSignature; i++) {
    ex = engine.value.makeExercise(kind, progress.value, Math.random, opts)
  }
  if (ex) {
    lastSignature = exerciseSignature(ex)
    for (const wid of ex.wordIds) usedWordIds.add(wid)
  }
  return ex
}

function nextQuestion() {
  lastCorrect.value = null
  seq.value++
  const kind = kindBag.value[index.value] ?? 'choice'
  current.value = generateExamExercise(kind)
  // Страховка: тип не собрался (мало материала для сборки) — тест-выбор
  if (!current.value && kind !== 'choice') current.value = generateExamExercise('choice')
  if (!current.value) {
    finishExam()
    return
  }
  // Таймер вопроса: лимит по ФАКТИЧЕСКОМУ типу (страховка могла
  // понизить тип до «выбора»)
  startTimer(current.value.kind)
  // Аудио — синхронно в контексте жеста (клик «Старт»/«Дальше»/свайп)
  const ex = current.value
  if (ex.kind === 'audio' && ex.speak) void speakEs(ex.speak)
}

// ============================================================
// Таймер вопроса (запрос пользователя: «красивый, но не пугающий»):
// тонкая тающая линия — без цифр, без красного и без звука; на
// исходе (5 с) линия плавно теплеет до янтарной. Лимит — по типу
// вопроса (EXAM_TIME_LIMITS: в 2–3 раза больше медианного времени
// ответа — не подгоняет, а мягко ограничивает зависание).
// Тикает раз в секунду, плавность ширины делает CSS-переход:
// каждая новая ширина доезжает за 1 с линейно — линия тает без
// рывков и без кадрового цикла. Время вышло: вопрос — неверный
// (без звука ошибки), компонент раскрывает верный ответ, и через
// EXAM_TIMEOUT_NEXT_MS экзамен продолжается сам
// ============================================================
const limitSec = ref(0)
const leftSec = ref(0)
let timerInt: number | undefined
let autoNextTimer: number | undefined

/** Минимальный интерфейс активного упражнения: показать верный ответ
 *  при «время вышло» (раскрывается как неверный БЕЗ выбора) */
type QuizReveal = { revealTimeout: () => void }
/** Активный компонент упражнения ( QuizChoice/QuizBuild/QuizActive) */
const quizEl = ref<QuizReveal | null>(null)

/** Ширина тающей линии (0–100%): плавно доезжает CSS-переходом */
const timerWidth = computed(() =>
  limitSec.value > 0 ? `${Math.max(0, (leftSec.value / limitSec.value) * 100)}%` : '100%',
)

function stopTimer() {
  if (timerInt !== undefined) {
    window.clearInterval(timerInt)
    timerInt = undefined
  }
}

function clearAutoNext() {
  if (autoNextTimer !== undefined) {
    window.clearTimeout(autoNextTimer)
    autoNextTimer = undefined
  }
}

/** Запустить таймер текущего вопроса: лимит — по типу упражнения */
function startTimer(kind: ExerciseKind) {
  stopTimer()
  limitSec.value = EXAM_TIME_LIMITS[kind as keyof typeof EXAM_TIME_LIMITS] ?? EXAM_TIME_DEFAULT_SEC
  leftSec.value = limitSec.value
  timerInt = window.setInterval(() => {
    leftSec.value = Math.max(0, leftSec.value - 1)
    if (leftSec.value <= 0) {
      stopTimer()
      onExpired()
    }
  }, 1000)
}

/** Время вышло: вопрос засчитывается как неверный. Компонент
 *  раскрывает верный ответ (quizEl — активное упражнение), onAnswered
 *  после этого сам запланирует автопереход */
function onExpired() {
  if (mode.value !== 'session' || lastCorrect.value !== null || !current.value) return
  timedOut.value = true
  quizEl.value?.revealTimeout()
}

onBeforeUnmount(() => {
  stopTimer()
  clearAutoNext()
  window.clearTimeout(skipArmTimer)
})

/** Ответ экзаменуемого: одна попытка, статистика слов НЕ пишется */
function onAnswered(correct: boolean) {
  if (!current.value || lastCorrect.value !== null) return
  // «Время вышло» — без звукового сигнала ошибки: таймер не пугает
  if (!timedOut.value) playAnswer(correct)
  stopTimer()
  lastCorrect.value = correct
  if (correct) correctCount.value++
  else wrongCount.value++
  // Разбор по урокам: тема вопроса — старший урок его слов
  // (exerciseLesson в exam.ts; и слова, и фразы отвечают темой)
  const les = exam.value?.exerciseLesson(current.value) ?? 0
  if (les > 0) {
    const s = lessonStats.value[les] ?? { correct: 0, wrong: 0 }
    if (correct) s.correct++
    else s.wrong++
    lessonStats.value = { ...lessonStats.value, [les]: s }
  }
  // Автопереход после «время вышло»: пауза — успеть прочитать
  // и запомнить верный ответ (запрос пользователя). Ручное
  // «Дальше»/свайп отменяют таймер (onNext гасит autoNextTimer)
  if (timedOut.value) {
    autoNextTimer = window.setTimeout(onNext, EXAM_TIMEOUT_NEXT_MS)
  }
}

/** Темы с ошибками этой попытки: сверху — то, что стоит потренировать
 *  перед пересдачей (exam.ts: только уроки с промахами) */
const weakLessons = computed(() =>
  exam.value ? exam.value.examLessonBreakdown(lessonStats.value) : [],
)

function onNext() {
  clearAutoNext()
  timedOut.value = false
  if (mode.value !== 'session' || lastCorrect.value === null) return
  index.value++
  if (index.value >= (exam.value?.EXAM_QUESTIONS ?? 20)) {
    finishExam()
    return
  }
  nextQuestion()
}

async function finishExam() {
  stopTimer()
  clearAutoNext()
  if (!exam.value) return
  const percent = exam.value.examPercent(correctCount.value, wrongCount.value)
  // Зачёт по уроку: попытка + при первой сдаче — отметка слов урока;
  // XP нет — награда зачёта сам переход (см. recordLessonTest)
  if (lessonTest.value !== null) {
    const res = await recordLessonTest(lessonTest.value, percent)
    outcome.value = {
      percent,
      passed: res.passed,
      firstPass: res.firstPass,
      newBest: res.newBest,
      bonusXp: 0,
      record: { best: res.record.best, attempts: res.record.attempts },
      marked: res.marked,
      lessonTest: true,
    }
    mode.value = 'result'
    return
  }
  if (!examId.value) return
  const res = await recordExam(examId.value, percent)
  outcome.value = {
    percent,
    passed: res.passed,
    firstPass: res.firstPass,
    newBest: res.newBest,
    bonusXp: res.bonusXp,
    record: { best: res.record.best, attempts: res.record.attempts },
  }
  mode.value = 'result'
}

/** Пересдача: та же сессия заново (новый мешок типов и вопросов) */
function retake() {
  if (lessonTest.value !== null) startLessonTest()
  else if (examId.value) startExam(examId.value)
}

function toMenu() {
  stopTimer()
  clearAutoNext()
  mode.value = 'menu'
  examId.value = null
  current.value = null
}

// «Время: m:ss» попытки в итогах
const elapsed = computed(() => {
  if (!startedAt.value) return ''
  const s = Math.max(0, Math.round((Date.now() - startedAt.value) / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
})

// Прогресс-бар попытки
const barWidth = computed(() =>
  `${Math.round((index.value / (exam.value?.EXAM_QUESTIONS ?? 20)) * 100)}%`,
)

// Свайп после ответа = «Дальше» (как в практике)
const { onSwipeStart, onSwipeEnd, onSwipeCancel } = useSwipeActions({
  onLeft: onNext,
  onRight: onNext,
  guard: () => lastCorrect.value !== null,
})

function speakAudio() {
  if (current.value?.speak) speakEs(current.value.speak)
}
</script>

<template lang="pug">
h1.text-2xl.font-bold.text-primary {{ lessonTest !== null ? t('exam.lessonTitle', { n: lessonTest }) : t('exam.title') }}

//- ============================================================
//- МЕНЮ ЗАЧЁТА: одна карточка урока — что внутри, что произойдёт
//- при сдаче/провале (предупреждение — третья часть запроса)
//- ============================================================
div(v-if="mode === 'menu' && lessonTest !== null && progressReady")
  p.mt-1(class="text-base-content/60") {{ t('exam.lessonDesc', { unknown: lessonTestInfo?.gate.unknown ?? 0, total: lessonTestInfo?.gate.total ?? 0 }) }}
  .alert.mt-2(class="bg-success/10 py-2 border border-success/40")
    span.text-sm {{ t('exam.lessonOnPass', { n: exam?.EXAM_PASS_PERCENT ?? 80 }) }}
  p.text-xs.mt-1(class="text-base-content/50") {{ t('exam.lessonOnFail') }}
  p.text-xs.mt-1(class="text-base-content/50") {{ t('exam.rules') }}

  .card.bg-base-100.shadow-sm.border.border-base-300.mt-3.max-w-xl(class="anim-rise")
    .card-body(class="p-3 gap-2 sm:p-4 sm:gap-2.5")
      .flex.items-start.gap-3
        .flex.flex-col.items-center.gap-1.shrink-0
          AppIcon(name="award" class="text-primary text-3xl")
          //- Зачёт уже сдан раньше — бейдж
          .badge.badge-success.badge-sm.gap-1(v-if="lessonTestInfo?.passed?.passedAt")
            AppIcon(name="circle-check" class="text-xs")
            | {{ t('exam.passBadge') }}
        .flex-1.min-w-0
          h2.card-title.text-lg {{ t('exam.lessonTitle', { n: lessonTest }) }}
          p.text-sm(class="text-base-content/60") {{ locale === 'ru' ? lessonTestInfo?.lesson.titleRu : lessonTestInfo?.lesson.titleEs }}
          p.text-xs.mt-1(v-if="lessonTestInfo?.passed" class="text-base-content/50")
            | {{ t('exam.best', { n: lessonTestInfo.passed.best }) }} ·
            | {{ t('exam.attempts', { n: lessonTestInfo.passed.attempts }) }}

      //- Замок уровня — как на странице уроков (прямая ссылка извне)
      .alert.py-2.border(v-if="lessonTestInfo?.levelLocked" class="bg-warning/10 border-warning/40")
        span.text-sm {{ t('exam.lessonLocked', { level: lessonTestInfo.lockedLevel }) }}
      //- Все слова уже известны — отмечать нечего
      .alert.py-2.border(v-else-if="lessonTestInfo && !lessonTestInfo.gate.ok" class="bg-success/10 border-success/40")
        span.text-sm {{ t('exam.lessonAllKnown') }}
      template(v-else-if="lessonTestInfo")
        button.btn.btn-primary.btn-sm.w-full.mt-1(@click="startLessonTest()")
          | {{ lessonTestInfo.passed ? t('exam.retake') : t('exam.lessonStart') }}
        //- Явный отказ от проверки: двухкликовая страховка вместо confirm
        button.btn.btn-ghost.btn-sm.w-full(
          class="mt-0.5"
          v-if="!lessonTestInfo.passed?.passedAt"
          :class="skipArmed ? 'btn-warning text-warning' : ''"
          @click="skipTest()"
        ) {{ skipArmed ? t('exam.lessonSkipArm') : t('exam.lessonSkip') }}

  p.text-sm.mt-2.text-success(v-if="skipMarked !== null") {{ t('exam.lessonMarked', { n: skipMarked }) }}
  NuxtLink.btn.btn-ghost.btn-sm.mt-1(:to="`/lessons/${lessonTest}`") {{ t('exam.lessonBack', { n: lessonTest }) }}

//- ============================================================
//- МЕНЮ: карточки экзаменов
//- ============================================================
div(v-else-if="mode === 'menu' && progressReady")
  p.mt-1(class="text-base-content/60") {{ t('exam.subtitle') }}
  .alert.mt-2(class="bg-info/10 py-2 border border-info/40")
    span.text-sm {{ t('exam.menuHint') }}
  p.text-xs.mt-1(class="text-base-content/50") {{ t('exam.rules') }}

  //- Скелетон: тяжёлые модули ещё едут
  .grid.grid-cols-1.gap-2.mt-3(v-if="!ready" aria-busy="true")
    .skeleton.h-36.w-full(v-for="i in 2" :key="i")

  .grid.grid-cols-1.gap-2.mt-3.max-w-xl(v-else)
    //- Карточка экзамена: медаль/академическая шапочка, рекорд, гейт
    .card.bg-base-100.shadow-sm.border.border-base-300(
      v-for="(c, i) in examCards"
      :key="c.def.id"
      class="anim-rise"
      :style="{ '--anim-i': i }"
    )
      .card-body(class="p-3 gap-2 sm:p-4 sm:gap-2.5")
        .flex.items-start.gap-3
          .flex.flex-col.items-center.gap-1.shrink-0
            AppIcon(:name="examIcon(c.def.id)" class="text-primary text-3xl")
            //- Медаль «сдан» — экзамен уже засчитан
            .badge.badge-success.badge-sm.gap-1(v-if="c.record?.passedAt")
              AppIcon(name="circle-check" class="text-xs")
              | {{ t('exam.passBadge') }}
          .flex-1.min-w-0
            h2.card-title.text-lg {{ t(`exam.${c.def.id}.title`) }}
            p.text-sm(class="text-base-content/60") {{ t(`exam.${c.def.id}.desc`) }}
            p.text-xs.mt-1(class="text-base-content/50")
              | {{ t('exam.best', { n: c.record?.best ?? 0 }) }} ·
              | {{ t('exam.attempts', { n: c.record?.attempts ?? 0 }) }}

        //- Гейт: что мешает сдаче
        .alert.py-2.border(
          v-if="!c.gate.ok"
          class="bg-warning/10 border-warning/40"
        )
          span.text-sm {{ c.gateText }}
        //- Материал готов: счётчик пула + порог сдачи
        template(v-else)
          p.text-xs(class="text-base-content/50")
            | {{ t('exam.poolReady', { n: c.gate.count }) }} ·
            | {{ t('exam.needPercent', { n: exam?.EXAM_PASS_PERCENT ?? 80 }) }}
          button.btn.btn-primary.btn-sm.w-full.mt-1(@click="startExam(c.def.id)")
            | {{ (c.record?.attempts ?? 0) > 0 ? t('exam.retake') : t('exam.start') }}

//- Скелетон меню до чтения прогресса
div(v-else-if="mode === 'menu'" aria-busy="true")
  .skeleton.h-6.w-56.mt-1
  .skeleton.h-10.w-full.mt-2
  .skeleton.h-36.w-full.mt-3
  .skeleton.h-36.w-full.mt-2

//- ============================================================
//- СЕССИЯ: строгий экзамен
//- ============================================================
.max-w-xl.mx-auto(
  v-else-if="mode === 'session'"
  class="touch-pan-y select-none"
  @pointerdown.passive="onSwipeStart"
  @pointerup.passive="onSwipeEnd"
  @pointercancel.passive="onSwipeCancel"
)
  //- Баннер строгого режима: льгот практики здесь нет
  .alert.mb-2(class="bg-warning/10 py-2 border border-warning/40")
    span.text-sm.font-medium {{ lessonTest !== null ? t('exam.lessonMode') : t('exam.examMode') }}

  //- Верхняя строка: «Вопрос N из 20» + счёт
  .flex.items-center.justify-between.mb-1
    p.text-sm(class="text-base-content/60")
      | {{ t('practice.progress', { n: index + 1, total: exam?.EXAM_QUESTIONS ?? 20 }) }}
    p.text-sm.whitespace-nowrap
      span.font-bold.text-success {{ correctCount }} ✓
      span.ml-2.font-bold.text-error {{ wrongCount }} ✗

  //- Полоса прогресса попытки
  .h-1.rounded-full.overflow-hidden.mb-2(class="bg-base-200/80 h-1.5" role="progressbar" :aria-valuenow="index" aria-valuemin="0" :aria-valuemax="exam?.EXAM_QUESTIONS ?? 20")
    .h-full.rounded-full(class="bg-warning transition-all duration-300" :style="{ width: barWidth }")

  //- Таймер вопроса: тонкая тающая линия — «красивый, но не пугающий»
  //- (запрос пользователя): без цифр, без красного и без звука; на
  //- исходе (5 с) линия плавно теплеет до янтарной. Время вышло —
  //- на месте линии спокойная метка, верный ответ показывается, и
  //- экзамен продолжается сам через 3 с (строка постоянной высоты —
  //- карточка не прыгает ни при исчезновении линии, ни при метке)
  .h-4.flex.items-center.mb-2(v-if="current")
    .h-1.rounded-full.overflow-hidden.w-full(
      v-if="lastCorrect === null && !timedOut && limitSec > 0"
      :key="seq"
      aria-hidden="true"
      class="bg-base-200/70"
    )
      .h-full.rounded-full.exam-timer-fill(
        :class="leftSec <= 5 ? 'bg-warning/70' : 'bg-base-content/25'"
        :style="{ width: timerWidth }"
      )
    .flex.items-center.min-w-0(v-else-if="timedOut" class="gap-1.5")
      AppIcon(name="clock" class="text-base shrink-0 text-base-content/50")
      span.text-xs.truncate(class="text-base-content/60") {{ t('exam.timeUp') }}

  template(v-if="current")
    QuizChoice(
      v-if="current.kind === 'choice'"
      :key="seq"
      ref="quizEl"
      :question-es="current.questionEs"
      :question-ru="current.questionRu"
      :options="current.options"
      :answer-index="current.answerIndex"
      :answer-es="current.answerEs"
      :tip="current.tip"
      :option-notes="current.optionNotes"
      :strict="true"
      @answered="onAnswered"
      @next="onNext"
    )

    //- Цвета плиток в экзамене ВЫКЛЮЧЕНЫ (запрос пользователя):
    //- расцвечивание — подсказка о части речи, экзамен измеряет, а не учит
    QuizBuild(
      v-else-if="current.kind === 'build'"
      :key="seq"
      ref="quizEl"
      :tiles="current.tiles ?? []"
      :answer-tiles="current.answerTiles ?? []"
      :tile-words="current.tileWords"
      :alt-answers="current.altAnswers"
      :hint="current.hint ?? ''"
      :tip="current.tip"
      :color-tiles="false"
      :strict="true"
      @answered="onAnswered"
      @next="onNext"
    )

    QuizActive(
      v-else-if="current.kind === 'active'"
      :key="seq"
      ref="quizEl"
      :question-ru="current.questionRu ?? ''"
      :type-answer="current.typeAnswer ?? ''"
      :alt-type-answers="current.altTypeAnswers"
      :explanation="current.explanation"
      :strict="true"
      @answered="onAnswered"
      @next="onNext"
    )

    //- Аудио: озвучка + выбор перевода (как в практике, без микрофона
    //- до ответа — сравнение с эталоном после проверки)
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
        ref="quizEl"
        :options="current.options"
        :answer-index="current.answerIndex"
        :tip="current.tip"
        :option-notes="current.optionNotes"
        :strict="true"
        @answered="onAnswered"
        @next="onNext"
      )

//- ============================================================
//- ИТОГИ ПОПЫТКИ: процент, порог, рекорд, бонус
//- ============================================================
.card.bg-base-100.shadow-lg.border.border-base-300.w-full.max-w-md.mx-auto(
  v-else-if="mode === 'result' && outcome"
  class="anim-rise"
)
  .card-body(class="p-4 sm:p-5 gap-3 items-center text-center")
    //- Баннер: сдан / не сдан (у зачёта — свой текст: «Урок зачтён!»)
    .alert.w-full.py-2.border(
      :class="outcome.passed ? 'bg-success/10 border-success/40' : 'bg-warning/10 border-warning/40'"
    )
      span.font-semibold {{ outcome.passed ? (outcome.lessonTest ? t('exam.lessonPassedTitle') : t('exam.passed')) : t('exam.failed') }}

    //- Кольцо процента (как в итогах сессии)
    .relative.h-24.w-24
      .radial-progress.absolute.inset-0(
        style="--value: 100; --thickness: 0.5rem; --size: 100%; opacity: 0.14"
        aria-hidden="true"
      )
      .radial-progress.absolute.inset-0.font-semibold.anim-pop(
        :class="outcome.passed ? 'text-success' : 'text-warning'"
        :style="{ '--value': outcome.percent, '--thickness': '0.5rem', '--size': '100%' }"
        role="progressbar"
        :aria-valuenow="outcome.percent"
      )
        span.text-lg {{ outcome.percent }}%

    p(class="text-base-content/70")
      | {{ t('practice.resultCorrect') }}: {{ correctCount }} ·
      | {{ t('practice.resultWrong') }}: {{ wrongCount }}
    p.text-sm(class="text-base-content/60") {{ t('exam.time', { t: elapsed }) }}

    //- Разбор порога при провале: сколько верных не хватило
    .alert.w-full.py-2.border(v-if="!outcome.passed" class="bg-warning/10 border-warning/40")
      span.text-sm {{ t('exam.failedBanner', { n: exam?.EXAM_PASS_PERCENT ?? 80, m: requiredCorrect, total: exam?.EXAM_QUESTIONS ?? 20 }) }}

    //- Зачёт: сдача отметила слова урока (обещание карточки выполнено)
    p.text-sm.text-success(v-if="outcome.lessonTest && outcome.passed && outcome.marked") {{ t('exam.lessonMarked', { n: outcome.marked }) }}
    //- Зачёт провален, но пользователь выбрал «всё равно отметить»
    .alert.w-full.py-2.border(v-if="skipMarked !== null" class="bg-success/10 border-success/40")
      span.text-sm {{ t('exam.lessonMarked', { n: skipMarked }) }}

    //- Разбор по темам (Полиглот: «оценка по каждому уроку»): уроки с
    //- ошибками этой попытки, сверху — где промахов больше. Названия —
    //- реестр уроков (lessons.ts); клик ведёт на страницу урока
    .w-full.text-left(v-if="weakLessons.length")
      p.text-sm.font-semibold(class="text-base-content/70") {{ t('exam.lessonsTitle') }}
      NuxtLink.flex.items-center.justify-between.gap-2.w-full.mt-1.rounded-lg(
        v-for="s in weakLessons"
        :key="s.lesson"
        to="/lessons"
        class="bg-warning/10 hover:bg-warning/20 border border-warning/30 px-2 py-1.5"
      )
        span.text-sm.min-w-0.truncate
          b {{ t('exam.lessonsLesson', { n: s.lesson }) }} · {{ locale === 'ru' ? (getLesson(s.lesson)?.titleRu ?? '') : (getLesson(s.lesson)?.titleEs ?? '') }}
        span.text-xs.shrink-0(class="text-base-content/60") ✓ {{ s.correct }} · ✗ {{ s.wrong }}
    p.text-sm.text-success(v-else-if="wrongCount === 0") {{ t('exam.lessonsClean') }}

    //- Новый лучший результат: со ВТОРОЙ попытки — на первой он и так
    //- неизбежен (0 → N) и в радости не нуждается
    p.text-success.font-semibold.anim-pop(v-if="outcome.newBest && outcome.record.attempts > 1") {{ t('exam.newBest') }}

    //- Разовый бонус за первую сдачу
    p.flex.items-center.justify-center.gap-1.font-bold.anim-pop(v-if="outcome.bonusXp > 0" class="text-warning")
      AppIcon(name="zap" class="text-lg")
      | {{ t('exam.bonus', { n: outcome.bonusXp }) }}

    //- Рекорд попыток
    p.text-sm(class="text-base-content/50")
      | {{ t('exam.best', { n: outcome.record.best }) }} ·
      | {{ t('exam.attempts', { n: outcome.record.attempts }) }}

    //- Кнопки итогов. Зачёт: при сдаче или после «всё равно отметить» —
    //- переходы по урокам (перепрыгивание сшивается: сдан — вперёд к
    //- следующему); при провале — пересдача и явный отказ от проверки
    template(v-if="outcome.lessonTest")
      .flex.gap-2.flex-wrap.w-full(class="mt-1.5" v-if="outcome.passed || skipMarked !== null")
        NuxtLink.btn.btn-primary(v-if="nextLesson" :to="`/lessons/${nextLesson}`") {{ t('exam.lessonNext') }}
        NuxtLink.btn.btn-ghost(:to="`/lessons/${lessonTest}`") {{ t('exam.lessonBack', { n: lessonTest }) }}
      .flex.gap-2.flex-wrap.w-full.justify-center(v-else class="mt-1.5")
        button.btn.btn-primary(@click="retake()") {{ t('exam.again') }}
        button.btn.btn-ghost(
          :class="skipArmed ? 'btn-warning text-warning' : ''"
          @click="skipTest()"
        ) {{ skipArmed ? t('exam.lessonSkipArm') : t('exam.lessonSkip') }}
    .flex.gap-2(v-else class="mt-1.5")
      button.btn.btn-primary(@click="retake()") {{ t('exam.again') }}
      button.btn.btn-ghost(@click="toMenu()") {{ t('exam.toMenu') }}
</template>

<style scoped>
/* «Шляпка» конца дуги у daisyui рисуется через ::after и позиционируется
   translate(calc(var(--size) / 2 - 50%)). Проценты в translate считаются
   от самого псевдоэлемента (его ширина = --thickness), поэтому при
   --size: 100% сдвиг равен нулю: зелёная точка остаётся в центре кольца
   и накрывает проценты (скриншот пользователя). Прячем её — дугу рисует
   ::before; та же правка уже стоит в SessionResult/GoalRing/StatRing */
.radial-progress::after {
  display: none;
}
</style>
