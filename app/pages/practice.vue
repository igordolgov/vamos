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
import { PRACTICE_HINT_THRESHOLD, SESSION_MIN_LENGTH } from '#shared/practice'
// Схемы концептов и триггер «2 ошибки подряд» — лёгкие модули (только типы
// и словари подписей): не тянут движок в чанк страницы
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
// Звуки отклика на ответ (верно/неверно): синтез Web Audio,
// переключатель «Настройки → Звуки ответов»
const { playAnswer } = useSound()
onMounted(() => {
  void ensureLoaded()
  // Перезагрузка внутри сессии: ?mode=… в URL остался, а состояние сессии
  // потеряно — возвращаемся в меню и чистим URL (иначе меню не увидеть:
  // watcher не сработает, а mode-состояние пустое)
  if (route.query.mode) void router.replace({ query: { ...route.query, mode: undefined } })
  // Тяжёлый движок практики (словарь + шаблоны фраз) и слабые слова —
  // отдельным чанком, после первого рендера страницы: меню появляется
  // мгновенно даже на медленной сети, а к повторному визиту чанк
  // уже в прекеше service worker. Плитки включаются, когда движок готов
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

// Длина ТЕКУЩЕЙ сессии (P2, адаптивная): при пуле меньше 10 слов
// сессия равна пулу (минимум 6) — все доступные слова по разу вместо
// искусственных повторов. Фиксируется в startSession по пулу этой
// сессии (урок / слабые слова / общая практика)
const sessionLen = ref(SESSION_LENGTH)

// Тяжёлые модули грузятся лениво (см. onMounted): до готовности
// плитки практики неактивны, меню без вводящей в заблуждение подсказки
const engine = ref<Awaited<typeof import('#shared/practice')> | null>(null)
const statsApi = ref<Awaited<typeof import('#shared/stats')> | null>(null)
const engineReady = computed(() => engine.value !== null)

const mode = ref<'menu' | 'session' | 'mistakes' | 'result'>('menu')
const kind = ref<ExerciseKind | 'mixed'>('choice')
const current = ref<Exercise | null>(null)
const index = ref(0)
/** Монотонный счётчик упражнений: ключ компонента — каждое новое
 *  упражнение перемонтируется с чистым состоянием (даже при пропуске
 *  фразы через 👎, когда index не меняется) */
const seq = ref(0)
const correctCount = ref(0)
const wrongCount = ref(0)
/** Серия неверных ответов ПОДРЯД в сессии — для адаптивной сложности:
 *  сессия должна держать в потоке 70–80% успехов */
const wrongStreak = ref(0)
/** Серия верных ответов ПОДРЯД — для лестницы опор (ZPD, Волна 2):
 *  зона ближайшего развития пройдена — опора снимается постепенно
 *  (scaffoldLevel), промах возвращает её сразу */
const goodStreak = ref(0)
const newWords = ref<Array<{ es: string; ru: string[] }>>([])
const lastCorrect = ref<boolean | null>(null)
/** Очередь ошибок для повторения в конце сессии (как в Duolingo):
 *  заполняется в onAnswered, показывается в режиме 'mistakes' */
const mistakes = ref<Exercise[]>([])
/** Микро-объяснения шаблона текущей сборки (продуктивный провал):
 *  t.errorRules по ключу фразы — показываются при неверной сборке
 *  (QuizBuild). Ставится при выдаче упражнения, движок уже загружен */
const currentErrorRules = ref<Record<string, string> | undefined>(undefined)
// Адаптивная схема концепта текущей сборки: id из CONCEPT_SCHEMAS, когда
// две ошибки подряд в шаблоне контрастной группы (план п.4.3); сбрасывается
// при следующем упражнении. Пусто — схема не показывается
const currentConcept = ref<string | null>(null)

// Пул практики — только уже встречавшийся материал (слова уроков и
// предыдущих сессий). Если пользователь ещё не проходил ни одного урока
// и не отвечал на слова — в общей практике нечего спрашивать: вместо
// плиток режимов показываем подсказку «пройдите урок»
const hasMaterial = computed(() => engine.value?.hasPracticeMaterial(progress.value) ?? false)

/** Входной урок: с чего начнём, когда встречавшегося материала ещё нет */
const entry = computed(() => engine.value?.entryLesson(progress.value) ?? 0)

// Подсказка «пул мал — пройдите урок» (P3): только для общей практики —
// в режимах урока и слабых слов пул задан и подсказывать нечего.
// null при пустом пуле: новичку показываетс баннер входного урока
const poolHint = computed(() => {
  if (!engineReady.value || lessonFilter.value || weakFilter.value || conjWeakFilter.value || phraseReviewFilter.value) return null
  return engine.value?.practiceHint(progress.value) ?? null
})
// «Слово/palabra» в форме, подходящей к числу (для текста подсказки)
const hintWord = computed(() =>
  locale.value === 'ru'
    ? pluralRu(poolHint.value?.count ?? 0, ['слово', 'слова', 'слов'])
    : pluralEs(poolHint.value?.count ?? 0, 'palabra', 'palabras'),
)

// Режим «микс» чередует типы упражнений. Адаптивная сложность в
// ОБЕ стороны (ZPD): после двух ошибок подряд следующее упражнение —
// самый простой тест-выбор, чтобы вернуть пользователя в поток
// (70–80% успехов); после трёх верных подряд — усложнение: вместо
// тест-выбора — сборка/аудио/активный перевод (серия верных — сигнал,
// что простой уровень пройден и можно поднять планку). Порог
// усложнения смещает самооценка прошлой сессии (SRL, Волна 3):
// «легко» — планка раньше (2 верных), «сложно» — позже (5)
function pickKind(): ExerciseKind {
  if (kind.value !== 'mixed') return kind.value
  if (wrongStreak.value >= 2) return 'choice'
  const hardFrom = lastBias.value === 'down' ? 5 : lastBias.value === 'up' ? 2 : 3
  if (goodStreak.value >= hardFrom) {
    const hard: ExerciseKind[] = ['build', 'audio', 'active']
    return hard[Math.floor(Math.random() * hard.length)]!
  }
  const types: ExerciseKind[] = ['choice', 'build', 'audio']
  return types[Math.floor(Math.random() * types.length)]!
}

// ============================================================
// SRL (Волна 3): мониторинг — «Догадался» после верного ответа
// добавляет упражнение в очередь повторения сессии (верный ответ
// с низкой уверенностью — не закрепление); оценивание — самооценка
// сессии на итогах (SessionResult → sessionSelfNote) возвращает
// смещение сложности lastBias, его применяет pickKind выше —
// самооценка питает планирование следующей сессии. Сброс — при
// выходе в меню: явный выбор источника там — план пользователя
// сам по себе
// ============================================================
const lastBias = ref<SessionBias>(null)

function onRated(bias: SessionBias) {
  lastBias.value = bias
}

/** Честная метка «Догадался» после верного ответа: упражнение —
 *  в очередь повторения в конце сессии (как ошибка; без дублей),
 *  с toast-подтверждением. Только в основном прогоне: в повторении
 *  ошибок статистики нет — метить там нечего */
function onGuessed() {
  const ex = current.value
  if (!ex || lastCorrect.value !== true || mode.value !== 'session') return
  const sig = exerciseSignature(ex)
  if (mistakes.value.some((m) => exerciseSignature(m) === sig)) return
  mistakes.value = [...mistakes.value, ex]
  const w = window as unknown as { __vamosToast?: (text: string, icon?: string) => void }
  w.__vamosToast?.(t('practice.guessQueued'), 'repeat')
}

// ============================================================
// Лестница опор (ZPD + динамическое оценивание, Волна 2):
// подсказки перед ответом — в «Написать» спряжений и «Активном
// переводе». Уровень опоры — ПО ТЕКУЩЕМУ ВЫПОЛНЕНИЮ, не тестом
// уровня: была ошибка (серия 0–1) — полная лестница (окончание +
// маска «П ••••»); 2–3 верных подряд — только лёгкая (маска снята);
// 4+ — без кнопки (самостоятельность), промах возвращает лестницу.
// Уровень считает scaffoldLevel (shared/feedback.ts), в экзамене
// подсказок нет (QuizActive strict)
// ============================================================
const scaffold = computed<'full' | 'light' | 'none'>(() => scaffoldLevel(goodStreak.value))

// ============================================================
// «Нравится» / «Не нравится» — реакция на фразу в «Сборке фразы».
// 👍 — фраза в личной коллекции и будет показываться чаще;
// 👎 — фраза вообще больше не показывается (сразу к следующей).
// Счётчики сессии при этом не трогаются — это не ответ.
// ============================================================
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
    // скрытая фраза больше не нужна — сразу к следующей
    advanceAfterAction()
  }
}

// ============================================================
// «Исправить фразу» (✎): пользователь нашёл неудачную фразу
// генератора и вводит верный вариант. Правка сохраняется в
// прогрессе (phraseFixes) — с этого момента фраза показывается
// исправленной во всех режимах практики (applyPhraseFixes в
// makeExercise). Список правок и откат — в Настройках.
// ============================================================
const fixOpen = ref(false)
const fixEsInput = ref('')
const fixRuInput = ref('')

// Исходные тексты упражнения: испанская фраза (плитки сборки = сама
// испанская фраза) и перевод (в аудио — верный вариант)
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
  if (!fixedEs && !fixedRu) return // ничего не изменено — без шума
  fixExercisePhrase(fixOrigEs.value, fixOrigRu.value, fixedEs, fixedRu)
  const w = window as unknown as { __vamosToast?: (text: string, icon?: string) => void }
  w.__vamosToast?.(t('practice.fixToast'), 'pencil')
}

// Поэтапная сборка («Слова по шагам»): усложнённый режим — плитки
// открываются шаг за шагом, рядом с похожими словами. Настройка
// хранится в прогрессе (settings.stagedBuild) — действует и для
// «Сборки фразы», и для «Микса»
const stagedBuild = computed(() => progress.value.settings.stagedBuild ?? false)

function toggleStaged(e: Event) {
  setProgressSetting('stagedBuild', (e.target as HTMLInputElement).checked)
}

// Цветная подсветка плиток «Сборки фразы» по роли слова — переключатель
// перенесён в настройки программы: в строке упражнения на мобильном
// для него не было места (рядом с 👍/👎, ✎ и 🔊). По умолчанию включена
// (как было до переключателя); в поэтапном режиме цвет выключен всегда:
// цветная плитка выдавала бы верное слово
const colorTiles = computed(() => progress.value.settings.colorTiles ?? true)

// ============================================================
// ДРИЛЛ СПРЯЖЕНИЙ (kind 'conj', по мотивам Conjugato): ось — чипы
// над упражнением («микс» — любая доступная уровню), фильтр
// «Только неправильные». Смена оси/способа ответа РЕАКТИВНА
// (запрос пользователя): текущий вопрос перестраивается сразу —
// тот же глагол и лицо, новое время/способ (см. rebuildConjNow)
// ============================================================
const conjAxisSel = ref<'mix' | import('#shared/practice').ConjAxis>('mix')
const conjIrregular = ref(false)

// Способ ответа (запрос пользователя): «Написать» / «Сказать» /
// «Выбрать» — чипы над упражнением, хранится в настройках (синк).
// Смена чипа перестраивает текущий вопрос сразу (см. rebuildConjNow)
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

// Автоозвучка верного ответа в «Спряжениях»: при показе ответа форма
// произносится сама. Переключатель — чип в ряду способа ответа;
// настройка синхронизируется, по умолчанию включена
const conjAutoVoice = computed(() => progress.value.settings.conjAutoVoice !== false)

function toggleConjAutoVoice() {
  setProgressSetting('conjAutoVoice', !conjAutoVoice.value)
}

/**
 * Реактивность чипов: смена способа ответа или оси перестраивает
 * ТЕКУЩИЙ вопрос сразу — не дожидаясь «Дальше». Тот же глагол и лицо
 * («tú · preferir»), новое время/способ: в «выбрать» варианты
 * пересобираются под тот же вопрос, в «сказать» появляется микрофон.
 * Разбор уже на экране (ответ дан) — текущее не трогаем: чип
 * подействует со следующего вопроса, как раньше. Текущий глагол не
 * живёт на новой оси (императивной формы в данных нет) — свежее
 * упражнение выбранной оси, без продвижения по сессии.
 */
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
    seq.value++ // перемонтаж с чистым состоянием (ввод/варианты/микрофон)
    return
  }
  nextExercise()
}

// Чипы меняются только из сессии «Спряжений» — вотчеры безопасно
// ссылаются на объявленные ниже хелперы сессии (вызовы — после setup)
watch(conjMode, rebuildConjNow)
watch(conjAxisSel, rebuildConjNow)

/** Чипы осей: «микс» + оси, доступные уровню (гейт ≤ maxLesson);
 *  закрытые оси видны, но заперты — так видно, что открывается дальше */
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

// Автопереход при верном ответе (по мотивам Полиглота «autoswitch»):
// после верного ответа «Дальше» нажимать не нужно — следующее
// упражнение появляется само. Переключатель — рядом с «Поэтапной
// сборкой» (оба — настройки потока практики). Неверный ответ
// автопереход не трогает: разбор ошибки и подсказки важнее темпа
const autoNext = computed(() => progress.value.settings.autoNext ?? false)

function toggleAutoNext(e: Event) {
  setProgressSetting('autoNext', (e.target as HTMLInputElement).checked)
}

// Две секунды, а не «сразу»: прочитать и запомнить ответ (запрос
// пользователя). Неверный ответ автопереход не трогает: разбор
// ошибки и подсказки важнее темпа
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
    // Пока таймер шёл, пользователь мог нажать «Дальше» сам
    // (lastCorrect обнуляется в nextExercise) или выйти в меню
    if (lastCorrect.value === true && (mode.value === 'session' || mode.value === 'mistakes')) onNext()
  }, AUTO_NEXT_DELAY_MS)
})

onUnmounted(clearAutoTimer)

// Закрепление урока: /practice?lesson=N (0 или мусор — весь словарь)
const lessonFilter = computed(() => {
  const n = Number(route.query.lesson)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
})

// Уровень пользователя: слова A2 не попадают в общую практику,
// пока уровень A2 не включён на странице уроков (settings.level)
const userLevel = computed<LevelId>(() => progress.value.settings.level ?? 'a1')
const maxLesson = computed(() => levelMaxLesson(userLevel.value))

// Урок, открывающий ось дрилла (4 настоящее, 40 indefinido, 49
// imperfecto, 50 futuro, 74 perfecto, 77 condicional, 78 запрет):
// «Спряжения» по такому уроку стартуют НА ОСИ УРОКА, а не в «Миксе»
// всех открытых времён (жалоба: в уроке 74 ждут he comido — приходил
// микс всех времён). У 33 две оси (ты/вы) — обе тема урока, оставляем
// «Микс». Ось, ещё запертая уровнем (урок старшего уровня), не подставляем
const lessonConjAxis = computed<string | null>(() => {
  if (!engine.value || !lessonFilter.value) return null
  const hit = engine.value.CONJ_AXES.filter((a) => a.gate === lessonFilter.value)
  if (hit.length !== 1) return null
  return hit[0]!.gate <= maxLesson.value ? hit[0]!.id : null
})

// Слабые слова: /practice?pool=weak — сессия по словам с ошибками
// (кнопка «Потренировать слабые» на странице «Повторение»).
// Пул — ВЕСЬ список слабых (weakWords без лимита): ровно то, что
// показывает раздел «Слабые слова» (запрос пользователя: тренировка
// должна использовать все слова из списка)
const weakFilter = computed(() => route.query.pool === 'weak')
const weakPool = computed(() =>
  statsApi.value && weakFilter.value
    ? statsApi.value.weakWords(progress.value).map((w) => w.word)
    : undefined,
)

// Ошибки по временам: /practice?pool=conj-weak — целевая сессия «Спряжений»
// по слабым осям (раздел «Ошибки по временам» на «Повторении»). Мешок осей
// с весом по неразобранным ошибкам строит генератор (opts.conjWeak —
// см. makeExerciseRaw); явный чип оси важнее взвешивания
const conjWeakFilter = computed(() => route.query.pool === 'conj-weak')

// Фразы к повторению: /practice?pool=phrase-review (раздел «Фразы к
// повторению» на «Повторении», план слой E — SM-2 на фразах). Сборки —
// только из пар «шаблон × вариант» с наступившим сроком (opts.phraseReview);
// приоритет контрастных групп; всё повторено — сессия заканчивается
const phraseReviewFilter = computed(() => route.query.pool === 'phrase-review')

function startWith(k: ExerciseKind | 'mixed') {
  // Движок ещё не догрузился (медленная сеть) — плитка кликабельна
  // только после готовности; на всякий случай тихо игнорируем клик
  if (!engineReady.value) return
  kind.value = k
  // Дрилл урока, открывающего время (74 → Perfecto, 40 → Indefinido…):
  // фокус на оси урока. Явный выбор пользователя ценнее: чип,
  // переключённый вручную в этой сессии, не перебиваем
  if (k === 'conj' && lessonConjAxis.value && conjAxisSel.value === 'mix') {
    conjAxisSel.value = lessonConjAxis.value as import('#shared/practice').ConjAxis
  }
  // iOS/Safari: разблокировка речи обязана случиться в жесте клика —
  // поэтому вызываем синхронно здесь, до возможного await навигации
  unlockSpeech()
  // Тем же жестом открываем AudioContext для звуков отклика —
  // тогда звук сработает и на асинхронных результатах микрофона
  unlockSound()
  // Пул общей практики ещё пуст (новичок): первый сеанс — по словам
  // входного урока (pickPool урока принимает и не встречавшиеся слова).
  // ?lesson добавляем в URL и ждём завершения навигации, чтобы
  // lessonFilter (computed от route.query) уже был с уроком при генерации
  // первого упражнения — иначе сессия мгновенно свернётся в «Итоги»
  if (!hasMaterial.value && entry.value > 0 && !lessonFilter.value) {
    void router
      .push({ query: { ...route.query, lesson: String(entry.value), mode: k } })
      .catch(() => {})
      .then(() => startSession())
    return
  }
  startSession()
  // Сессия получает свой шаг истории (?mode=build): жест «назад» и
  // повторный клик по «Практике» в нижней панели возвращают в меню
  // выбора источника, а не покидают раздел (см. watch ниже)
  void router.push({ query: { ...route.query, mode: k } }).catch(() => {})
}

function startSession() {
  index.value = 0
  correctCount.value = 0
  wrongCount.value = 0
  wrongStreak.value = 0
  goodStreak.value = 0
  newWords.value = []
  // Адаптивная длина (P2): по уникальным словам пула этой сессии;
  // движок ещё не готов — сессия не запускается (startWith проверяет).
  // Слабые слова: сессия проходит ВЕСЬ список по одному разу
  // («мешок без возврата») — max равен длине списка, без среза
  // (запрос пользователя: тренировка — все слова из списка)
  sessionLen.value = engine.value?.sessionLength(
    progress.value,
    {
      lesson: lessonFilter.value || undefined,
      pool: weakPool.value,
      maxLesson: maxLesson.value,
      conj: kind.value === 'conj',
    },
    weakFilter.value
      ? Math.max(weakPool.value?.length ?? 0, SESSION_MIN_LENGTH)
      : PRACTICE_HINT_THRESHOLD,
  ) ?? SESSION_LENGTH
  // Очередь повторения ошибок чиста для новой сессии
  mistakes.value = []
  // Мешок слов тоже: новая сессия — без повторов предыдущей
  usedWordIds.clear()
  recentTemplates.value = []
  sessionStartXp.value = progress.value.xp ?? 0
  earnedXp.value = 0
  mode.value = 'session'
  nextExercise()
}

// ============================================================
// Выход из сессии в меню без потери «предыдущего раздела»:
// жест «назад» стирает ?mode из URL, повторный клик по «Практике»
// нижней панели ведёт на /practice без ?mode — в обоих случаях
// возвращаемся в меню выбора источника
// ============================================================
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

/** Итоги → меню: чистим ?mode из URL (не оставляем шаг истории).
 *  Самооценка сессии тоже сбрасывается: выбор источника в меню —
 *  план пользователя сам по себе (SRL) */
function finishToMenu() {
  mode.value = 'menu'
  lastBias.value = null
  if (route.query.mode) void router.replace({ query: { ...route.query, mode: undefined } })
}

// ============================================================
// Без повторов: два одинаковых предложения (или слова) подряд —
// скучно. Сигнатура — само предложение; повторяем генерацию,
// пока не получим другое (при маленьком пуле — смиряемся с повтором)
// ============================================================
let lastSignature: string | null = null

// «Мешок без возврата» (P1): слова, уже показанные в этой сессии.
// Генератор выбирает только неиспользованные, пока мешок не исчерпан;
// чистится в startSession — новая сессия, новый мешок
const usedWordIds = new Set<string>()

// Интерливинг шаблонов (план Фаза 1): id шаблонов последних фраз сессии —
// генератор не ставит две соседние фразы из одного шаблона (смена
// контекста заставляет вспомнить структуру заново). Чистится в startSession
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
    pool: weakPool.value,
    maxLesson: maxLesson.value,
    usedWordIds,
    recentTemplates: recentTemplates.value,
    // «Фразы к повторению» (SM-2): только просроченные пары;
    // всё повторено — generateUnique вернёт null и сессия завершится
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
    // Слова упражнения — в мешок: следующие упражнения сессии их не повторят
    for (const id of ex.wordIds) usedWordIds.add(id)
    // Микро-объяснения шаблона для сборок (errorRules — правил частых
    // ошибок ser/estar, gustar…): undefined — правил нет
    currentErrorRules.value =
      ex.kind === 'build' ? engine.value.errorRulesForPhrase(ex.phraseKey) : undefined
    // Шаблон фразы — в окно интерливинга (последние два): следующая
    // фраза сессии возьмётся из другого шаблона, если есть выбор
    const tid = ex.phraseKey?.split('|')[0]
    if (tid) recentTemplates.value = [...new Set([...recentTemplates.value, tid])].slice(-2)
  }
  return ex
}

function nextExercise() {
  lastCorrect.value = null
  seq.value++
  // Схема концепта прошлой ошибки не переезжает на новое упражнение
  currentConcept.value = null
  const chosen = pickKind()
  current.value = generateUnique(chosen)
  // Страховка: если выбранный тип не собрался (например, в миксе попалась
  // сборка без подходящих шаблонов) — пробуем тест-выбор, и только потом
  // завершаем сессию. В целевой сессии «Фраз к повторению» фолбэка нет:
  // просроченных пар больше нет — сессия честно заканчивается
  if (!current.value && chosen !== 'choice' && !phraseReviewFilter.value) {
    current.value = generateUnique('choice')
  }
  if (!current.value) {
    finishSession()
    return
  }
  // Автоозвучка аудио-упражнения — синхронно в контексте жеста
  // (клик по кнопке типа / «Дальше» / свайп). Отложенный по таймеру
  // speak() десктопные браузеры блокируют (строгая политика
  // активации), синхронный вызов разрешён везде. iOS: первый speak()
  // обязан случиться в жесте — это делает unlockSpeech() в startWith
  const ex = current.value
  if (ex.kind === 'audio' && ex.speak) void speakEs(ex.speak)
}

async function onAnswered(correct: boolean, errorKind?: import('#shared/phrases/schema').ErrorKind) {
  if (!current.value || lastCorrect.value !== null) return
  // Звук отклика — мгновенно, до записи прогресса: отклик важнее
  playAnswer(correct)
  lastCorrect.value = correct
  // Повторение ошибок — второй шанс без статистики: счётчики сессии,
  // цель дня, серия дней и прогресс слов в нём не участвуют
  if (mode.value === 'mistakes') return
  // Адаптивная сложность: считаем серии ошибок и верных подряд
  // (pickKind учитывает обе; scaffoldLevel — лестницу опор)
  if (correct) {
    wrongStreak.value = 0
    goodStreak.value++
  } else {
    wrongStreak.value++
    goodStreak.value = 0
  }
  // applyAnswer лениво подтягивает движок и достижения (динамический
  // импорт): отклик интерфейса не ждёт сеть — «Дальше» доступно сразу.
  // errorKind (тип ошибки сборки) попадает в лог ошибок progress.errorLog
  const newly = await applyAnswer(current.value, correct, errorKind)
  if (correct) correctCount.value++
  else wrongCount.value++
  if (newly.length) newWords.value = [...newWords.value, ...newly.map((w) => ({ es: w.es, ru: w.ru }))]
  // Адаптивная схема концепта (план п.4.3): две ошибки ПОДРЯД в шаблоне
  // контрастной группы (лог ошибок уже дополнен в applyAnswer) — в разборе
  // сборки появится SVG-схема («ядро/оболочка» ser/estar, «фон и точка»…)
  currentConcept.value = !correct ? conceptSchemaOf(current.value) : null
  // Ошибленное упражнение берём в очередь повторения в конце сессии
  // (без дублей: одна и та же фраза — один раз, как в Duolingo)
  if (!correct) {
    const sig = exerciseSignature(current.value)
    if (!mistakes.value.some((m) => exerciseSignature(m) === sig)) {
      mistakes.value = [...mistakes.value, current.value]
    }
  }
}

/** id схемы концепта текущей сборки: у шаблона есть контрастная группа
 *  (schemaForTemplate) и две последние ошибки — оба этот шаблон
 *  (shouldShowConceptSchema). null — триггер не сработал */
function conceptSchemaOf(ex: Exercise): string | null {
  const tpl = engine.value?.templateOfPhrase(ex.phraseKey)
  if (!tpl) return null
  if (!shouldShowConceptSchema(progress.value.errorLog, tpl.id)) return null
  return schemaForTemplate(tpl)?.id ?? null
}

/** Фраза произнесена вслух (микрофон «Сборки» распознал верно):
 * счётчик «сказано вслух» +1 — до applyAnswer, чтобы достижения
 * увидели свежий счётчик (говорил ли пользователь, а не собирал) */
function onSpoken() {
  if (current.value) speakExercise(current.value)
}

// «Осталось N упражнений» — эффект Зейгарник: недоделанное действие
// тянет завершить его. Текст + полоса сверху вместо «Вопрос N из 10»
// (N — длина текущей сессии: 10, или пул, если он меньше — P2)
const left = computed(() => sessionLen.value - index.value)
const leftText = computed(() => {
  // В повторении ошибок слева — сколько ошибок осталось исправить
  if (mode.value === 'mistakes') return t('practice.mistakesLeft', { n: mistakes.value.length })
  const w = pluralRu(left.value, ['упражнение', 'упражнения', 'упражнений'])
  return t('practice.left', { n: left.value, w })
})
const barWidth = computed(() => `${Math.round((index.value / sessionLen.value) * 100)}%`)

// ============================================================
// XP сессии — очки за каждое действие видны сразу: счётчик справа
// от полосы прогресса растёт с каждым ответом (+5 верный, +1
// неверный, бустер ×2 учтён внутри addXp). На итогах — итоговое
// «+N XP» (earnedXp). Значение фиксируется в момент перехода к
// итогам, чтобы бонус открытого сундука не прирастал к сессии
// ============================================================
const sessionStartXp = ref(0)
const earnedXp = ref(0)
const sessionXp = computed(() => Math.max(0, (progress.value.xp ?? 0) - sessionStartXp.value))

/** Переход к итогам: зафиксировать заработанный XP до сундука */
function finishSession() {
  earnedXp.value = sessionXp.value
  mode.value = 'result'
}

// ============================================================
// Повторение ошибок в конце сессии (как в Duolingo): упражнения,
// где был неверный ответ, проходят ещё раз — каждое до верного
// ответа. Очередь ошибок заполняется в onAnswered; после основного
// прогона очередь показывается по кругу: верный ответ выводит
// упражнение из очереди, неверный ставит его в конец.
// ============================================================

/** Основной прогон закончен: если ошибки были — режим повторения,
 *  иначе сразу итоги. XP сессии фиксируется по ОСНОВНОМУ прогону:
 *  повторение — второй шанс без статистики и XP */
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
  syncErrorRules()
}

/** Текущее упражнение выбывает из очереди (верный ответ / 👍 / 👎 /
 *  «Уже выучил») */
function dropCurrentMistake() {
  mistakes.value = mistakes.value.filter((m) => m !== current.value)
}

/** Показать голову очереди ошибок (общий шаг для onNext и
 *  advanceAfterAction): очередь пуста — итоги */
function advanceMistakes() {
  if (mistakes.value.length === 0) {
    mode.value = 'result'
    return
  }
  seq.value++
  current.value = mistakes.value[0] ?? null
  lastCorrect.value = null
  syncErrorRules()
}

/** errorRules текущей сборки (продуктивный провал): для упражнений из
 *  очереди ошибок — отдельный путь (startMistakes/advanceMistakes),
 *  движок там уже загружен; undefined — не сборка или правил нет */
function syncErrorRules() {
  const ex = current.value
  currentErrorRules.value =
    ex && ex.kind === 'build' ? engine.value?.errorRulesForPhrase(ex.phraseKey) : undefined
}

/** «Дальше» и свайп: в повторении — шаг очереди ошибок (неверный
 *  ответ снова в КОНЕЦ очереди — он уйдёт только после верного
 *  ответа), в основном прогоне — следующее упражнение.
 *  В повторении без ответа «Дальше» ничего не делает: ошибку нельзя
 *  «проскочить» — она уходит из очереди только верным ответом
 *  (или 👍 / 👎 / «Уже выучил») */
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
    // Основной прогон закончен: ошибки повторяются до верного ответа,
    // с чистой очередью — сразу итоги (как раньше)
    startMistakes()
    return
  }
  nextExercise()
}

/** После 👍/👎/«Уже выучил»: в повторении ошибок текущее упражнение
 *  выбывает из очереди и показывается следующее; в основном прогоне —
 *  просто следующее упражнение. resetSignature — как раньше при
 *  👎 (сброс запрета на повтор сигнатуры), «Уже выучил» без сброса */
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

/** «Послушать целиком» в «Сборке фразы»: кнопка в шапке рядом с 👍/👎 —
 *  после проверки, интонация целой фразы (а не отдельных слов).
 *  Раньше отдельная строка в карточке — на мобильном съедала экран */
function speakBuilt() {
  const tiles = current.value?.answerTiles
  if (tiles?.length) void speakEs(tiles.join(' '))
}

/** «Уже выучил»: пометить слово/фразу — будут попадаться реже,
 *  и сразу показать следующее упражнение (без подсчёта в сессию) */
function markKnown() {
  if (!current.value) return
  markAlreadyKnown(current.value)
  const w = window as unknown as { __vamosToast?: (text: string, icon?: string) => void }
  w.__vamosToast?.(t('practice.starToast'), 'sparkle')
  advanceAfterAction(false)
}

// ============================================================
// Свайп-жест: после ответа горизонтальный свайп по экрану = «Дальше»
// (кнопка тоже работает — жест лишь ускоряет привычный путь).
// Основное направление — справа налево; слева направо — тоже «Дальше»
// (как было). Pointer Events: работает и пальцем, и мышью —
// раньше (тач-события) на десктопе жест не приходил вовсе.
// ============================================================
const { onSwipeStart, onSwipeEnd, onSwipeCancel } = useSwipeActions({
  onLeft: onNext,
  onRight: onNext,
  guard: () => lastCorrect.value !== null,
})
</script>

<template lang="pug">
// Заголовок — только в меню и в итогах: в сессии он съедает пол-экрана
// на мобильном, а контекст и так есть в строке «осталось N упражнений»
h1.text-2xl.font-bold.text-primary(v-if="mode !== 'session' && mode !== 'mistakes'") {{ t('practice.title') }}

// Баннер режима закрепления урока
.alert.mb-2(v-if="lessonFilter" class="bg-primary/10 py-2 border border-primary/40")
  span.text-sm.font-medium {{ t('practice.lessonMode', { n: lessonFilter }) }}
  NuxtLink.btn.btn-ghost.btn-xs(to="/practice") {{ t('practice.lessonAll') }}

// Баннер режима слабых слов (счётчик — слова в пуле сессии)
.alert.mb-2(v-if="weakFilter && (weakPool?.length ?? 0) > 0" class="bg-secondary/10 py-2 border border-secondary/40")
  span.text-sm.font-medium {{ t('practice.weakMode', { n: weakPool?.length ?? 0 }) }}
  NuxtLink.btn.btn-ghost.btn-xs(to="/practice") {{ t('practice.lessonAll') }}

// Баннер целевой сессии «Ошибок по временам» (?pool=conj-weak):
// оси дрилла — с весом по неразобранным ошибкам; явный чип оси важнее
.alert.mb-2(v-if="conjWeakFilter" class="bg-error/10 py-2 border border-error/40")
  span.text-sm.font-medium {{ t('practice.conjWeakMode') }}
  NuxtLink.btn.btn-ghost.btn-xs(to="/practice") {{ t('practice.lessonAll') }}

// Баннер целевой сессии «Фразы к повторению» (?pool=phrase-review):
// сборки только из пар «шаблон × вариант» с наступившим сроком (SM-2)
.alert.mb-2(v-if="phraseReviewFilter" class="bg-info/10 py-2 border border-info/40")
  span.text-sm.font-medium {{ t('practice.phraseReviewMode') }}
  NuxtLink.btn.btn-ghost.btn-xs(to="/practice") {{ t('practice.lessonAll') }}

// Пул мал, но материал есть: рекомендуем входной урок, который его
// пополнит — в меню и на итогах сессии (P3). В режимах урока и слабых
// слов подсказки нет (пул задан); при пустом пуле — баннер входного урока
.alert.mb-2(
  v-if="(mode === 'menu' || mode === 'result') && poolHint"
  class="bg-info/10 py-2 border border-info/40"
)
  span.text-sm {{ t('practice.poolHint', { n: poolHint.count, w: hintWord, m: poolHint.lesson }) }}
  NuxtLink.btn.btn-ghost.btn-xs(:to="'/lessons/' + poolHint.lesson") {{ t('practice.poolHintGo') }}

// Меню выбора типа упражнения: клик по карточке сразу запускает
// сессию. Стеклянные карточки (.glass-card в main.css):
// на мобильном 2 колонки, низкая пропорция 2:1 — всё меню
// вмещается на экран телефона, от sm — 3, от lg — 5,
// ширина ограничена (max-w-3xl)
div.mb-2(v-if="mode === 'menu' && progressReady")
  h2.card-title.text-lg.mb-2(class="sm:text-xl") {{ t('practice.source') }}
  // Нет пройденного материала — практика начнётся со слов входного
  // урока (entry), а не покажет глухую стену заблокированных плиток.
  // Случай «совсем нечего показать» (entry === 0 при пустом пуле)
  // на практике недостижим — оставляем прежнюю подсказку
  .alert.mb-2(v-if="!hasMaterial && entry > 0" class="bg-primary/10 py-2 border border-primary/40")
    span.text-sm {{ t('practice.entryLesson', { n: entry }) }}
    NuxtLink.btn.btn-ghost.btn-xs(to="/lessons") {{ t('nav.lessons') }}
  .alert.mb-2(v-else-if="engineReady && !hasMaterial" class="bg-primary/10 py-2 border border-primary/40")
    span.text-sm {{ t('practice.needLesson') }}
  .grid.grid-cols-2.w-full(class="gap-2.5 sm:gap-3 sm:grid-cols-4 lg:grid-cols-7")
    // Каскад появления: только fade — transform с backdrop-blur
    // («стекло») заставил бы пересчитывать размытие на каждый кадр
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
    // Спряжения (Conjugato-style дрилл): одна форма за раз, ось — чипом
    button.glass-card.glass-card--accent.anim-fade(type="button" :style="{ '--anim-i': 6 }" :disabled="!engineReady || (!hasMaterial && entry === 0)" :class="{ 'opacity-50': !engineReady || (!hasMaterial && entry === 0) }" @click="startWith('conj')")
      AppIcon(name="letter-text" class="glass-card-icon")
      span.glass-card-label {{ t('practice.conj') }}

  // Настройки потока: поэтапная сборка (усложнение) и автопереход
  // при верном ответе (упрощение, по мотивам Полиглота «autoswitch»)
  .flex.flex-col.items-center.gap-1.mt-3.mb-2(v-if="engineReady && (hasMaterial || entry > 0)" class="mx-auto max-w-2xl")
    label.flex.items-center.gap-2.cursor-pointer.select-none
      input.toggle.toggle-sm.toggle-primary(type="checkbox" :checked="stagedBuild" @change="toggleStaged($event)")
      span.text-sm.font-medium {{ t('practice.staged') }}
    p.text-xs.text-center(class="max-w-md text-base-content/50") {{ t('practice.stagedHint') }}
    label.flex.items-center.gap-2.cursor-pointer.select-none.mt-2
      input.toggle.toggle-sm.toggle-primary(type="checkbox" :checked="autoNext" @change="toggleAutoNext($event)")
      span.text-sm.font-medium {{ t('practice.autoNext') }}
    p.text-xs.text-center(class="max-w-md text-base-content/50") {{ t('practice.autoNextHint') }}

  // Экзамен: строгая проверка уровня — вход из меню практики
  // (отдельная страница /exam: 20 вопросов без льгот практики).
  // Рядом «Конструктор» (запрос пользователя: «Фразы перенесём
  // в Практику») — случайные фразы из выученных слов, страница
  // /phrases («Конструктор»)
  .flex.justify-center.gap-2.mt-2.mb-1
    NuxtLink.btn.btn-ghost.btn-sm.text-orange-500(to="/phrases")
      AppIcon(name="hammer")
      | {{ t('nav.constructor') }}
    NuxtLink.btn.btn-ghost.btn-sm(to="/exam")
      AppIcon(name="medal" class="text-base")
      | {{ t('practice.examLink') }}

// Скелетон меню практики: пока прогресс не прочитан, hasMaterial неизвестен
// (SSR рисует баннер «пройдите урок» и запертые плитки, которые потом
// прыгают в рабочее состояние) — вместо этого та же сетка из плиток
div.mb-2(v-else-if="mode === 'menu'" aria-busy="true")
  .skeleton.h-6.w-40.mb-2(class="sm:w-52")
  .grid.grid-cols-2.w-full(class="gap-2.5 sm:gap-3 sm:grid-cols-4 lg:grid-cols-7")
    .skeleton.w-full(v-for="i in 7" :key="i" class="aspect-2/1 sm:aspect-square")
  .flex.flex-col.items-center.gap-1.mt-3.mb-2(class="mx-auto max-w-2xl")
    .skeleton.h-5.w-36
    .skeleton.h-3.w-72

// Сессия: свайп после ответа листает к следующему упражнению.
// touch-pan-y — вертикальную прокрутку ведёт браузер, горизонталь — жест;
// select-none — drag мышью не выделяет текст (и не срабатывает как свайп
// из-за выделения); поля ввода остаются выделяемыми (правило в main.css)
.max-w-xl.mx-auto(
  v-else-if="mode === 'session' || mode === 'mistakes'"
  class="touch-pan-y select-none"
  @pointerdown.passive="onSwipeStart"
  @pointerup.passive="onSwipeEnd"
  @pointercancel.passive="onSwipeCancel"
)
  // Верхняя строка сессии. На sm+ — три РАВНЫЕ колонки одного ряда:
  // «осталось N» слева, реакция на фразу в центре, счёт справа
  // (flex justify-between прижимал кнопки к краям — grid-cols-3
  // делит строку поровну). На мобильном (до sm) одна строка не
  // помещалась ни в одном режиме (скриншоты пользователя): длинное
  // «осталось N упражнений», четыре кнопки реакции или кнопка с
  // подписью «Уже выучил» и счёт не влезали в колонки по ~125px на
  // 390px — grid с minmax(auto, 1fr) раздувал колонку под nowrap-
  // текст, строка перекашивалась. Разводка на мобильном — два ряда:
  // сверху тексты («осталось N» и счёт), ниже кнопки реакции во всю
  // ширину по центру — места хватает в любом режиме. DOM один:
  // на мобиле — flex-wrap с order (тексты в первый ряд, кнопки
  // w-full — во второй), на sm+ — сетка на три колонки (order
  // 1-2-3 = DOM-порядок: авто-раскладка даёт те же ровные колонки).
  // В «Сборке фразы» кнопки — 👍/👎, ✎ «Исправить фразу» и после
  // проверки 🔊 «Послушать целиком»; в остальных режимах — ✎ и
  // «Уже выучил». В повторении ошибок слева — сколько ошибок
  // осталось исправить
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
        // «Исправить фразу»: пользователь нашёл неудачную фразу
        // генератора — диалог ниже под строкой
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

  // Баннер повторения ошибок: основной прогон закончен, теперь
  // каждое ошибенное упражнение — до верного ответа
  .alert.mb-1(
    v-if="mode === 'mistakes'"
    class="bg-warning/10 py-2 border border-warning/40"
  )
    span.text-sm {{ t('practice.mistakesBanner') }}

  // Полоса прогресса урока + XP сессии: сколько пройдено из 10 (эффект
  // Зейгарник: недоделанное тянет завершить) и очки за каждое действие —
  // счётчик справа от полосы растёт с каждым ответом. Тонкая,
  // transform-free — только width, перерисовка дешёвая
  // XP-счётчик существует в DOM с самого начала (до первого ответа —
  // невидимый): строка не добавляется по ходу урока и НЕ сдвигает
  // карточку упражнения вниз (запрос пользователя), ширина зарезервирована
  // (min-w-16, justify-end, tabular-nums) — полоса не дёргается при росте
  .flex.items-center.gap-2.mb-2
    .h-1.rounded-full.overflow-hidden.flex-1(class="bg-base-200/80 h-1.5" role="progressbar" :aria-valuenow="index" aria-valuemin="0" :aria-valuemax="sessionLen")
      .h-full.rounded-full(class="bg-primary transition-all duration-300" :style="{ width: barWidth }")
    // XP сессии: невидимый до первого ответа, дальше растёт до конца сессии
    p.flex.items-center.justify-end.gap-1.shrink-0(class="min-w-16 font-bold tabular-nums text-warning text-xs" :class="sessionXp > 0 ? '' : 'invisible'")
      AppIcon(name="zap" class="text-sm")
      | +{{ sessionXp }} XP

  template(v-if="current")
    // Способ ответа в «Спряжениях»: Написать / Сказать / Выбрать —
    // чип перестраивает текущий вопрос сразу (rebuildConjNow);
    // хранится в настройках. Рядом — чип автоозвучки верного ответа
    // (settings.conjAutoVoice); горизонтальный скролл — как у осей:
    // 4 чипа на 390px впритык
    .flex.gap-1.mb-1.overflow-x-auto(v-if="current.kind === 'conj'" class="-mx-1 px-1 pb-1")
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
    // Чипы осей дрилла спряжений: ось перестраивает текущий вопрос
    // сразу — тот же глагол, новое время (rebuildConjNow); запертые
    // видны (title «после урока N») — видно, что откроется дальше.
    // Горизонтальный скролл: 9 чипов в одну строку не влезают на 390px
    .flex.gap-1.overflow-x-auto.mb-2(v-if="current.kind === 'conj' && conjAxisChips.length" class="-mx-1 px-1 pb-1")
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
    // Вход упражнения: без анимации — карточка меняется мгновенно.
    // Подъезд снизу (anim-rise) и каскад вариантов при каждом новом
    // упражнении выглядели как мелькание и раздражали (запрос
    // пользователя); ключ seq по-прежнему перемонтирует компонент
    // с чистым состоянием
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
      :concept-id="currentConcept ?? undefined"
      :allow-retry="true"
      @answered="onAnswered"
      @guessed="onGuessed"
      @next="onNext"
    )

    // Активный перевод (RU → ES): вспомнить слово и ввести.
    // scaffold — лестница опор по текущему выполнению (ZPD)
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

    // Скажи то же самое: произнести фразу голосом (RU → ES голосом)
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

    // Спряжения: угадай форму (Conjugato-style дрилл); способ ответа —
    // из самого упражнения, чипы способа/оси перестраивают текущий
    // вопрос сразу (rebuildConjNow — новый ключ seq). scaffold —
    // лестница опор по текущему выполнению (ZPD, Волна 2)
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

    // Аудио: озвучка + выбор перевода. Компактная карточка — на мобильном
    // нужно уместить вместе с вариантами и микрофоном
    template(v-else-if="current.kind === 'audio'")
      .card.bg-base-100.shadow-lg.border.border-base-300.w-full.mb-2
        .card-body.p-3.items-center(class="gap-1.5")
          //- p(class="text-sm text-base-content/60") {{ t('practice.listen') }}
          // Белая иконка на зелёном: рупор + две звуковые волны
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

          // Написание услышанного — после ответа: звук и буквы вместе.
          // Зона зарезервирована (min-h-9), чтобы карточка не прыгала
          .min-h-9.flex.items-center.justify-center.gap-4.mt-2
            .animate-feedback.flex.items-center.gap-2(v-if="lastCorrect !== null && current.speak")
              span.text-2xl.font-bold.text-primary {{ current.speak }}
              SpeakButton(:text="current.speak")

            // Микрофон: записать себя и сравнить с эталоном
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

// Итоги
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

// Диалог «Исправить фразу»: два поля — испанская фраза и перевод.
// Правится любая сторона; правка сохраняется в прогрессе и действует
// во всех последующих упражнениях с этой фразой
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
