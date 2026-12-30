// ============================================================
// shared/practice.ts — генератор упражнений.
//
// Три типа упражнений (по выбору пользователя):
// — «choice»  — тест с 4 вариантами ответа (ES→RU и RU→ES);
// — «build»   — собрать испанскую фразу из плиток-слов;
// — «audio»   — прослушать испанское слово/фразу и выбрать перевод.
//
// Пул слов ОБЩЕЙ практики — уже встречавшийся материал (уроки,
// предыдущие сессии): незнакомые слова из будущих уроков в общую
// практику не попадают. Слово засчитывается «выученным» после
// 2 верных ответов.
// ============================================================

import type { PhraseFix, Progress, Word } from './types'
import { KNOWN_THRESHOLD } from './types'
import { ALL_WORDS, getWord, wordsByLesson } from './data/words'
import { LESSONS, lessonLevel, LEVEL_ORDER, type LevelId } from './data/lessons'
import { allTemplates, templateById } from './phrases/templates'
// Порог лестницы уровней шаблона — ОДИН источник с review.ts (точки
// прогресса на плитках Конструктора считают по тому же порогу)
import { TEMPLATE_LEVEL_OK, parsePhraseKey, duePhraseKeys, phraseReviewInit, phraseReviewNext, pushErrorLog, templateProgressOf, templateBuildCount, selfExplainFor } from './phrases/review'
import { sampleFill, countTemplate, guidedFill } from './phrases/engine'
// Формы, которые шаблоны строят на лету (pastOf/futureOf/imperfectOf/
// gerundOf, conditionalOf урока 77, participleOf урока 74) — нужны
// индексу форм, чтобы плитки этих форм раскрашивались
import { pastOf, imperfectOf, futureOf, conditionalOf, gerundOf, participleOf } from './phrases/es'
import { knownSet, normalizePhraseKey, fixKeyFor, addPhraseFix, removePhraseFix } from './progress-core'
import { phraseKey, hasHeavyAxis } from './phrases/schema'
import { WORD_TIPS, PHRASE_TIPS } from './data/word-tips'
import type { WordTip } from './data/word-tips'
import type { PartOfSpeech } from './types'
import type { Fill, PhraseKind, Template, Unit } from './phrases/schema'
// Дрилл спряжений: генератор упражнения + пулы осей (re-export выше —
// для страниц; здесь — рантайм-импорт для ветки 'conj' в makeExerciseRaw)
import { conjExercise, conjAxesFor, conjVerbsForAxis } from './conj'

// Лёгкая часть переехала в ./progress-core — re-export для совместимости
// (тесты и ленивые страницы импортируют как раньше)
export { normalizePhraseKey, phraseStarKey, starExercise, starWord, unstarWord, likePhrase, hidePhrase, normalizeTyped, fixKeyFor, addPhraseFix, removePhraseFix } from './progress-core'


// ============================================================
// Доли материалов в практике по уроку и в аудио-режиме
// ============================================================

/** Целевая доля «урочных» сборок/фраз в практике по уроку: «урочная»
 *  фраза содержит слово урока ИЛИ собрана из шаблона этого урока
 *  (грамматическая тема — например, прошедшее время в уроке
 *  indefinido). Остальные упражнения — повторение старого материала,
 *  чтобы закрепление не теряло контекст. Жребий на каждое упражнение:
 *  при наличии обеих групп доля держится около 90% (коридор 85–95%,
 *  жалоба: «сделай так чтобы больший процент фраз собирался из слов
 *  и темы урока» — было ~75%) */
export const LESSON_BUILD_SHARE = 0.9

/** Доля фраз среди аудио-упражнений: услышать ЦЕЛУЮ фразу и выбрать
 *  перевод. Остальные аудио-упражнения — отдельные слова (как раньше).
 *  В практике по уроку «урочность» фраз — та же LESSON_BUILD_SHARE */
export const AUDIO_PHRASE_SHARE = 0.5

// ============================================================
// Авто-подсказка: объяснение для слов и шаблонов без ручной
// записи в word-tips. Не так богато, как ручные подсказки, но
// при ЛЮБОМ неверном ответе пользователь видит пояснение.
// ============================================================

/** Названия частей речи по-русски — для авто-подсказки */
const POS_RU: Record<PartOfSpeech, string> = {
  pronoun: 'местоимение',
  determiner: 'артикль/определитель',
  verb: 'глагол',
  noun: 'существительное',
  adjective: 'прилагательное',
  preposition: 'предлог',
  adverb: 'наречие',
  question: 'вопросительное слово',
  conjunction: 'союз',
  number: 'числительное',
  construction: 'конструкция',
}

/**
 * Авто-подсказка по словарным данным: у существительных — род и
 * артикль, у глаголов — спряжение по лицам, у прилагательных —
 * формы рода и числа. Остальным — перевод и часть речи.
 */
export function autoWordTip(word: Word): WordTip {
  if (word.pos === 'noun') {
    const article = (word.articleGender ?? word.gender) === 'f' ? 'la' : 'el'
    const genderRu = word.gender === 'f' ? 'женского' : 'мужского'
    const trap = word.articleGender && word.gender && word.articleGender !== word.gender
    return {
      why: `«${word.es}» — существительное ${genderRu} рода${trap ? `: артикль «${article}» — исключение` : `: ${article} ${word.es}`}.`,
      hack: `Запоминай существительное сразу с артиклем — «${article} ${word.es}»: род не забудется.`,
    }
  }
  if (word.pos === 'verb' && word.verb) {
    const f = word.verb.forms
    // Безличные (llueve/nieva): формы других лиц не существуют —
    // «yo lluevo» в подсказке выдавала несуществующее за норму
    if (word.verb.impersonal) {
      return {
        why: `«${word.es}» (${word.ru[0]}) — безличный глагол: в речи есть только форма 3-го лица ед.ч. — ${f['3s']} (${word.verb.ru3s ?? ''}).`,
        hack: `О погоде говорят без подлежащего: «Nieva», «Llueve». Запомни единственную форму.`,
      }
    }
    const ending = word.es.endsWith('ar') ? '-ar' : word.es.endsWith('er') ? '-er' : '-ir'
    return {
      why: `«${word.es}» (${word.ru[0]}). Настоящее время: yo ${f['1s']}, tú ${f['2s']}, él/ella ${f['3s']}, nosotros ${f['1p']}, ustedes ${f['3p']}.`,
      hack: `Глаголы на ${ending} меняют только окончание — проговори все лица вслух, форма закрепится.`,
    }
  }
  if (word.pos === 'adjective' && word.adj) {
    const a = word.adj
    return {
      why: `«${word.es}» (${word.ru[0]}) согласуется с предметом: ${a.m} (м.р.) → ${a.f} (ж.р.), во мн.ч. — ${a.mp}/${a.fp}.`,
      hack: `Прилагательное «копирует» существительное в роде и числе: la casa ${a.f}.`,
    }
  }
  return {
    why: `«${word.es}» — это «${word.ru.join(', ')}» (${POS_RU[word.pos]}).`,
    hack: `Запомни слово сразу внутри короткой фразы — оно начнёт всплывать само.`,
  }
}

/** Авто-подсказка для шаблона фразы без ручной записи: порядок слов */
function autoPhraseTip(): WordTip {
  return {
    why: `В испанском фраза собирается по порядку: кто? → что делает? → что/кому/где. Служебные слова (a, que, hay, артикль) пропускать нельзя.`,
    hack: `Собирай структуру, а не слова по одному: подлежащее, глагол, дополнение — и фраза соберётся сама.`,
  }
}

/** Подсказка шаблона: ручная запись, если есть, иначе авто */
function phraseTip(templateId: string): WordTip {
  return PHRASE_TIPS[templateId] ?? autoPhraseTip()
}

export type ExerciseKind = 'choice' | 'build' | 'audio' | 'active' | 'say' | 'conj'

// Дрилл спряжений («Спряжения», по мотивам Conjugato): оси, пулы и
// генератор — в shared/conj.ts; re-export для страниц (practice.vue
// берёт оси для чипов из того же ленивого чанка, что и движок)
export { CONJ_AXES, conjAxesFor, conjVerbsForAxis, isIrregularVerb, type ConjAxis, type ConjAnswerMode } from './conj'

/** Одно упражнение */
export interface Exercise {
  kind: ExerciseKind
  /** Вопрос на испанском (или текст для озвучки в audio) */
  questionEs?: string
  /** Текст для озвучки (упражнение audio) */
  speak?: string
  /** Вопрос на русском (для направления RU → ES) */
  questionRu?: string
  /** Правильный испанский ответ без скобочных подсказок (RU → ES):
   *  текст для озвучки после проверки — кнопка произносит само слово,
   *  «(la) mesa» озвучивается как «mesa» */
  answerEs?: string
  /** Варианты ответа */
  options: string[]
  /** Индекс верного варианта */
  answerIndex: number
  /** Плитки для сборки (перемешанные испанские слова) */
  tiles?: string[]
  /** Правильный порядок плиток */
  answerTiles?: string[]
  /** Роль слова для каждой плитки (нижний регистр плитки → часть речи):
   *  цветовое кодирование «Сборки фразы» — глаголы красные,
   *  существительные синие, предлоги/артикли серые (учит структуре) */
  tileWords?: Record<string, PartOfSpeech>
  /** Поэтапный режим («Слова по шагам»): stages[k] — набор плиток-кандидатов
   *  для выбора k-го слова ответа: верное слово + похожие отвлекающие.
   *  Слова фразы целиком не видны — собирать приходится шаг за шагом */
  stages?: string[][]
  /** Допустимые варианты без подлежащего-местоимения: по-испански местоимение
   *  опускается, когда форму глагола не с кем перепутать («Eres alto» =
   *  «Tú eres alto»). Для неоднозначных форм (es/son) вариант не даётся */
  altAnswers?: string[]
  /** Подсказка-перевод (для build) */
  hint?: string
  /** Слова, к которым засчитывается ответ */
  wordIds: string[]
  /** Ключ фразы (если упражнение про фразу) */
  phraseKey?: string
  /** Краткое пояснение (показывается после ответа) */
  explanation?: string
  /** Почему ошибиться легко и лайфхак запоминания — показывается при НЕверном ответе */
  tip?: WordTip
  /** Что означает каждый отвлекающий вариант: текст варианта → «это …».
   *  Позволяет объяснить, почему выбранный вариант неверен
   *  («где» — это «dónde») */
  optionNotes?: Record<string, string>
  /** Активный перевод (RU → ES): каноничный ответ для ввода (нижний регистр) */
  typeAnswer?: string
  /** Допустимые варианты написания (esAlt): «teléfono» без ударения не считаем ошибкой */
  altTypeAnswers?: string[]
  /** Дрилл спряжений (kind 'conj'): ось — время/наклонение */
  conjAxis?: import('./conj').ConjAxis
  /** Дрилл спряжений: лицо (для императивных осей формы лицо одно — поле пусто) */
  conjPerson?: import('./types').VerbPerson
  /** Дрилл спряжений: безличный глагол (llueve/nieva) — спрашивается без подлежащего */
  conjImpersonal?: boolean
  /** Дрилл спряжений: фактически показанный способ ответа (набрать/сказать/выбрать) */
  conjMode?: import('./conj').ConjAnswerMode
}

// ============================================================
// Похвала-вариации: re-export из лёгкого progress-core (определение
// там — QuizChoice импортирует статически, словарь в чанк не тянет)
// ============================================================
export { PRAISES, randomPraise } from './progress-core'

/** Перемешать массив (Fisher–Yates) */
export function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Убрать пунктуацию для плиток сборки фразы. Запятые тоже: шаблоны
 *  перечислений («pan, queso y huevo») оставляли их на плитках —
 *  «pan,» стояла отдельной плиткой (аудит фраз) */
function stripPunct(s: string): string[] {
  return s
    .replace(/[¿?¡!.,;:]/g, '')
    .split(/\s+/)
    .filter(Boolean)
}

// ============================================================
// «Уже выучил»: слово или фраза попадаются реже (не исчезают)
// ============================================================






// ============================================================
// «Нравится» / «не нравится» — личная реакция на фразу:
// 👍 — фраза в коллекции, в практике встречается ЧАЩЕ;
// 👎 — фраза вообще больше не показывается.
// ============================================================




/**
 * Слово пригодно для «Активного перевода» (RU → ES вводом):
 * конструкции-формулы («estar + герундий») вводить нельзя —
 * это описание конструкции, а не испанское слово.
 */
export function typeableWord(w: Word): boolean {
  return !w.es.includes('+')
}

/**
 * Пул слов ОБЩЕЙ практики — закрепление уже встречавшегося материала:
 * сначала слова «в процессе» (были ответы, но порог «выучено» ещё не
 * набран), затем уже известные — для повторения. Слова, которых
 * пользователь ещё ни разу не видел (будущие уроки), в пул не
 * попадают: практика спрашивает то, что изучено, а новые слова
 * появляются в уроках. «Встречалось» — была хотя бы одна попытка
 * (верная или неверная) в уроке или в практике. Слова с пометкой
 * «Уже знал» — выученные: они в knownSet и попадают в группу
 * повторения наравне с остальными известными.
 */
export function practicePool(progress: Progress, maxLesson = LESSONS.length): Word[] {
  const known = knownSet(progress)
  const touched = (w: Word) => {
    const wp = progress.words[w.id]
    return !!wp && (wp.correct > 0 || wp.wrong > 0)
  }
  const inProgress = ALL_WORDS.filter(
    (w) => !known.has(w.id) && touched(w) && w.lesson <= maxLesson,
  )
  const review = ALL_WORDS.filter((w) => known.has(w.id))
  // Приоритет: закрепление недоученного, повторение изученного
  return [...shuffle(inProgress), ...shuffle(review)]
}

/**
 * Есть ли у пользователя материал для общей практики: хоть одно
 * встречавшееся или изученное слово. Если нет — в меню практики
 * показывается подсказка «пройдите урок» вместо плиток режимов.
 */
export function hasPracticeMaterial(progress: Progress): boolean {
  return practicePool(progress).length > 0
}

/**
 * Входной урок обучения: первый урок, в котором есть невыученные слова.
 * Когда встречавшегося материала ещё нет (новичок открыл практику из
 * нижней панели), сессия стартует по словам этого урока — так практика
 * не превращается в глухой тупик из заблокированных плиток: первые же
 * ответы пишут прогресс и открывают общую практику.
 * 0 — словарь пройден целиком (такого не бывает: тогда есть материал).
 */
export function entryLesson(progress: Progress): number {
  const known = knownSet(progress)
  for (const lesson of LESSONS) {
    if (wordsByLesson(lesson.number).some((w) => !known.has(w.id))) {
      return lesson.number
    }
  }
  return 0
}

/** Порог малого пула практики: при меньшем числе слов меню показывает
 *  подсказку «пройдите урок» (равен длине сессии по умолчанию) */
export const PRACTICE_HINT_THRESHOLD = 10

/**
 * Подсказка меню практики: пул мал — вернуть счётчик и входной урок,
 * который его пополнит. null — пула достаточно, пула нет совсем
 * (новичок: показывается подсказка входного урока) или весь словарь
 * пройден. «Слово в пуле» — встречавшийся или изученный
 */
export function practiceHint(
  progress: Progress,
  threshold: number = PRACTICE_HINT_THRESHOLD,
): { count: number; lesson: number } | null {
  const count = practicePool(progress).length
  if (count === 0 || count >= threshold) return null
  const lesson = entryLesson(progress)
  if (!lesson) return null
  return { count, lesson }
}

/** Минимальная длина адаптивной сессии (P2): при пуле меньше шести
 *  слов сессия всё равно содержит шесть упражнений — второй круг
 *  «мешка» по тем же словам, а не обрыв после трёх вопросов */
export const SESSION_MIN_LENGTH = 6

/**
 * Длина сессии по размеру пула (P2, адаптивная длина). Раньше сессия
 * была всегда 10 вопросов: при пуле 3–8 слов половина вопросов —
 * искусственные повторы. Теперь при малом пуле сессия равна пулу
 * (минимум 6): пользователь честно проходит все доступные слова
 * по разу, рекомендация «пройдите урок M» — на итогах (P3).
 *
 * Считаются УНИКАЛЬНЫЕ слова пула: pickPool в режиме урока и слабых
 * слов дублирует недоученные — дубль не должен удлинять сессию.
 *
 * «Потренировать слабые» (?pool=weak) передаёт max = длина списка:
 * сессия проходит ВЕСЬ список слабых слов по одному разу («мешок без
 * возврата»), без среза (запрос пользователя: тренировка должна
 * использовать все слова из списка «Слабые слова»; каждый верный
 * ответ снимает слово со слабых сразу — recordAnswer).
 */
export function sessionLength(
  progress: Progress,
  opts: { lesson?: number; pool?: Word[]; maxLesson?: number; conj?: boolean } = {},
  max: number = PRACTICE_HINT_THRESHOLD,
): number {
  // Дрилл «Спряжений» в уроке без глаголов (грамматические волны):
  // реальный пул — встречавшиеся глаголы до урока (conjDrillPool),
  // а не пара маркеров урока — иначе сессия сжималась до минимума
  const pool = opts.conj
    ? conjDrillPool(progress, opts)
    : pickPool(progress, opts.lesson, opts.pool, opts.maxLesson)
  const unique = new Set(pool.map((w) => w.id)).size
  if (unique >= max) return max
  return Math.max(SESSION_MIN_LENGTH, unique)
}

/** Направление теста-выбора для слова */
type WordChoiceDir = 'es-ru' | 'ru-es'

/**
 * Отвлекающие не вводят неизученные слова: берём слова той же части
 * речи не дальше фронтира пользователя (maxLesson), вопросительные —
 * только уже изученные. Если таких меньше трёх — берём слова фронтира
 * целиком (вопросительное слово всегда учим в пакете соседних: qué
 * рядом с dónde и cómo), и лишь затем — весь словарь (вопрос должен
 * остаться разрешимым).
 */
function distractorCandidates(
  word: Word,
  all: Word[],
  maxLesson?: number,
  known?: Set<string>,
): Word[] {
  const samePos = all.filter((w) => w.pos === word.pos && w.id !== word.id)
  if (maxLesson === undefined) return samePos
  const upTo = samePos.filter((w) => w.lesson <= maxLesson)
  const allowed = upTo.filter(
    (w) => w.pos !== 'question' || (known?.has(w.id) ?? false),
  )
  if (allowed.length >= 3) return allowed
  if (upTo.length >= 3) return upTo
  return samePos
}

/**
 * Отображение испанского слова в вариантах «RU → ES»: перед
 * существительным — артикль в скобках («(la) mesa»). Серая подсказка
 * рода: учит запоминать существительное сразу с артиклем, но не
 * считается частью слова. Остальным частям речи артикль не нужен.
 */
export function esNounDisplay(w: Word): string {
  if (w.pos !== 'noun') return w.es
  const article = (w.articleGender ?? w.gender) === 'f' ? 'la' : 'el'
  return `(${article}) ${w.es}`
}

/**
 * Вопрос RU→ES для определителя: понятный ruHint БЕЗ примеров в
 * скобках. Примеры «много (mucha gente, muchos libros)» были в
 * вопросе и практики, и экзамена как «уточнение» — но подсказывали
 * ответ и сбивали: видя «mucha», пользователь вводил её, а верным
 * считался только базовый род «mucho» (жалоба пользователя). Теперь
 * вопрос — чистый перевод, примеры согласования остаются на карточке
 * слова (там они учат и ничего не подсказывают — ответ уже виден),
 * а согласованные формы принимаются как верные (activeExercise).
 */
export function determinerQuestionRu(word: Word): string {
  const hint = word.ruHint ?? word.ru[0]!
  const main = hint.split('(')[0]!.trim()
  return main || word.ru[0]!
}

/** Упражнение «выбор варианта» по слову */
export function wordChoiceExercise(
  word: Word,
  all: Word[],
  dir: WordChoiceDir,
  rand: () => number = Math.random,
  maxLesson?: number,
  known?: Set<string>,
): Exercise {
  const esRu = dir === 'es-ru'
  // Отвлекающие — той же части речи, БЕЗ дубликатов перевода:
  // два одинаковых варианта делают вопрос неразрешимым.
  // Для каждого варианта запоминаем, что он на самом деле означает —
  // после неверного ответа объясняем: «где» — это «dónde».
  // RU → ES: перед каждым существительным-вариантом серая подсказка
  // артикля — и у верного ответа, и у дистракторов (иначе подсказка
  // выдавала бы верный вариант)
  const answer = esRu ? word.ru[0]! : esNounDisplay(word)
  const seen = new Set([answer])
  const distractors: string[] = []
  const notes: Record<string, string> = {}
  for (const w of shuffle(distractorCandidates(word, all, maxLesson, known), rand)) {
    const opt = esRu ? w.ru[0]! : esNounDisplay(w)
    if (seen.has(opt)) continue
    seen.add(opt)
    distractors.push(opt)
    notes[opt] = esRu ? `это «${w.es}»` : `это «${w.ru.join(', ')}»`
    if (distractors.length === 3) break
  }
  const options = shuffle([answer, ...distractors], rand)
  const answerIndex = options.findIndex((o) => o === answer)
  // Вопрос RU→ES: у артиклей перевод-маркер («(ж.р.)») сам по себе
  // двусмысленен (la и una обе «ж.р.») — берём понятный ruHint;
  // скобочные примеры (d-mucho) из вопроса убраны — подсказывали
  // ответ (жалоба пользователя: и в практике, и в экзамене)
  const ruQuestion =
    word.pos === 'determiner' ? determinerQuestionRu(word) : word.ru[0]!
  return {
    kind: 'choice',
    questionEs: esRu ? word.es : undefined,
    questionRu: esRu ? undefined : ruQuestion,
    // RU → ES: озвучиваем само слово, без скобочной подсказки артикля
    answerEs: esRu ? undefined : word.es,
    options,
    answerIndex,
    wordIds: [word.id],
    explanation: `${word.es} — ${word.ru.join(', ')}`,
    tip: WORD_TIPS[word.id] ?? autoWordTip(word),
    optionNotes: notes,
  }
}

/** Упражнение «выбор варианта» по фразе */
export function phraseChoiceExercise(
  fill: Fill,
  templateId: string,
  kind: 'aff' | 'neg' | 'yesno' | 'qw',
  rand: () => number = Math.random,
): Exercise {
  const t = allTemplates().find((t) => t.id === templateId)!
  const es = t.render(fill, kind)
  const ru = t.ru(fill, kind)
  // Отвлекающие варианты — переводы других заполнений того же шаблона
  const distractors: string[] = []
  for (let i = 0; i < 10 && distractors.length < 3; i++) {
    const f2 = sampleFill(t, new Set(Object.values(fill).filter((v): v is Word => !!v && typeof v === 'object' && 'id' in v).map((w) => w.id)), rand)
    if (!f2) continue
    const ru2 = t.ru(f2, kind)
    if (ru2 !== ru && !distractors.includes(ru2)) distractors.push(ru2)
  }
  const options = shuffle([ru, ...distractors], rand)
  const answerIndex = options.findIndex((o) => o === ru)
  // Слова фразы — для засчитывания ответов
  const wordIds = Object.values(fill)
    .filter((v): v is Word => !!v && typeof v === 'object' && 'id' in v)
    .map((w) => w.id)
  return {
    kind: 'choice',
    questionEs: es,
    options,
    answerIndex,
    wordIds,
    phraseKey: phraseKey(t.id, [0], kind),
    explanation: `${es} — ${ru}`,
    tip: phraseTip(templateId),
  }
}

/**
 * Упражнение «аудио с фразой»: услышать ЦЕЛУЮ фразу и выбрать
 * правильный перевод. Текст фразы показывается после проверки
 * (аудио-карточка практики), после ответа фразу можно повторить
 * вслух за микрофоном. Отвлекающие варианты — переводы других
 * заполнений того же шаблона (как в тест-выборе по фразе), у каждого
 * пояснение «это «фраза»». null — если не набралось трёх отвлекающих:
 * на бедном материале вызывающий откатывается на аудио по слову.
 */
export function phraseAudioExercise(
  fill: Fill,
  templateId: string,
  kind: 'aff' | 'neg' | 'yesno' | 'qw',
  known: Set<string>,
  rand: () => number = Math.random,
): Exercise | null {
  const t = allTemplates().find((x) => x.id === templateId)!
  const es = t.render(fill, kind)
  const ru = t.ru(fill, kind)
  // Отвлекающие — переводы других заполнений ТОГО ЖЕ шаблона:
  // правдоподобные, отличаются какой-то деталью (субъект, объект,
  // место). Сначала близкие варианты — те же слова, другие формы и
  // детали («Ты высокий» / «Ты высокая»), затем любые заполнения
  // шаблона из изученного материала — три различных перевода
  // набираются надёжно
  const ownIds = new Set(
    Object.values(fill)
      .filter((v): v is Word => !!v && typeof v === 'object' && 'id' in v)
      .map((w) => w.id),
  )
  const distractors: string[] = []
  const notes: Record<string, string> = {}
  for (const scope of [ownIds, known]) {
    for (let i = 0; i < 8 && distractors.length < 3; i++) {
      const f2 = sampleFill(t, scope, rand)
      if (!f2) continue
      const ru2 = t.ru(f2, kind)
      if (ru2 === ru || distractors.includes(ru2)) continue
      distractors.push(ru2)
      notes[ru2] = `это «${t.render(f2, kind)}»`
    }
    if (distractors.length === 3) break
  }
  if (distractors.length < 3) return null
  const options = shuffle([ru, ...distractors], rand)
  const answerIndex = options.findIndex((o) => o === ru)
  const wordIds = Object.values(fill)
    .filter((v): v is Word => !!v && typeof v === 'object' && 'id' in v)
    .map((w) => w.id)
  return {
    kind: 'audio',
    questionEs: es,
    questionRu: ru,
    speak: es,
    options,
    answerIndex,
    wordIds,
    phraseKey: phraseKey(t.id, [0], kind),
    explanation: `${es} — ${ru}`,
    tip: phraseTip(templateId),
    optionNotes: notes,
  }
}

/**
 * Оценка ширины плитки в пикселях: 16px-шрифт (текст-base), паддинги
 * px-2.5 (20px), граница и перенос (gap 4px). Оценка ЗАВЫШЕННА
 * (8px/символ против фактических ~7px латиницы): пул гарантированно
 * остаётся в пределах бюджета, плитки длинных слов не занижены.
 */
export function tileWidthPx(w: string): number {
  return w.length * 8 + 26
}

/**
 * Лишние слова-дистракторы для сборки фразы: слова, виденные
 * пользователем, которых нет в ответе — без дубликатов и пунктуации.
 * Если передан known — дистракторы ТОЛЬКО из этого набора (изученные
 * и встречавшиеся слова: незнакомые слова не подмешиваются в плитки).
 * Неизученные вопросительные слова не предлагаются вовсе. Если слов
 * уровня не хватило (первые уроки) — добираем из всего словаря.
 *
 * Число дистракторов — БОЛЬШЕ прежних 2–3 (до 5: сборка требует
 * думать, а не набирать подряд), но пул ограничен ШИРИНОЙ ДВУХ СТРОК
 * на мобильном (390px → строка пула ~344px): считаем ширину плиток
 * ответа + добавленных дистракторов и останавливаемся на границе
 * бюджета. Минимум 2 — пул из одних слов фразы слишком прост
 * (набирай подряд); первые два добавляются и при превышении бюджета
 * (длинная фраза), остальные — строго в пределах двух строк.
 */
export function buildDistractors(
  answerTiles: string[],
  maxLesson: number,
  rand: () => number,
  known?: Set<string>,
  extra: string[] = [],
  maxN?: number,
): string[] {
  const n = maxN ?? (answerTiles.length <= 3 ? 4 : 5)
  const MIN = 2
  // Бюджет ширины: две строки пула на мобильном (390px минус паддинги
  // страницы/карточки = ~344px на строку)
  const TWO_ROW_BUDGET = 2 * 344
  const used = new Set(answerTiles.map((w) => w.toLowerCase()))
  let widthSum = answerTiles.reduce((s, w) => s + tileWidthPx(w), 0)
  const taken = new Set<string>()
  const out: string[] = []
  const tryPush = (es: string): boolean => {
    if (/\s/.test(es)) return false // только отдельные слова
    const key = es.toLowerCase()
    if (used.has(key) || taken.has(key) || /[¿?¡!.]/.test(key)) return false
    const w = tileWidthPx(key)
    // Первые MIN — всегда (пул без дистракторов слишком прост),
    // остальные — только в пределах двух строк
    if (out.length >= MIN && widthSum + w > TWO_ROW_BUDGET) return false
    taken.add(key)
    widthSum += w
    out.push(key)
    return true
  }
  // Семантические отвлекающие «Собери сам по цели» (род/число/лицо из
  // semanticDistractors) идут первыми: педагогика важнее случайного пула,
  // бюджет ширины общий (после первых MIN — в пределах двух строк).
  // Пустой extra — обычная жеребьевка по словарю, поведение прежнее
  for (const es of extra) {
    if (out.length >= n) return out
    tryPush(es)
  }
  const seen = new Set<string>()
  const isQw = (w: Word) => w.pos === 'question'
  const pools = [
    ALL_WORDS.filter(
      (w) =>
        w.lesson <= maxLesson &&
        (!known || known.has(w.id)) &&
        (!isQw(w) || (known?.has(w.id) ?? false)),
    ),
    ALL_WORDS.filter((w) => !isQw(w) || (known?.has(w.id) ?? false)),
  ]
  for (const pool of pools) {
    for (const w of shuffle(pool, rand)) {
      if (out.length >= n) return out
      if (seen.has(w.id)) continue
      seen.add(w.id)
      tryPush(w.es)
    }
  }
  return out
}

/**
 * Подлежащие, опустимые В ПИСЬМЕ: у глагола форма, не совпадающая
 * ни с чьей другой — soy (только yo), eres (только tú), somos
 * (только nosotros). Формы es/son у usted/él/ella и ustedes/ellos
 * совпадают — в письме местоимение обязательно (в речи опущение
 * прощается — см. pronounDroppedVariants).
 */
const DROPPABLE_SUBJECTS = new Set(['p-yo', 'p-tu', 'p-nosotros'])

/** Первое вхождение каждой строки (порядок сохранён): вариант без
 *  местоимения и alt-вариант шаблона могут совпасть — дубликат в
 *  списке кандидатов безвреден, но лишний */
function dedupeStable(arr: string[]): string[] {
  return [...new Set(arr)]
}

/**
 * Варианты фразы с опущенным подлежащим-местоимением («Eres alto»).
 *
 * Обычный режим (набор с клавиатуры, сборка из плиток) — только
 * однозначные формы: soy/eres/somos не совпадают ни с чьей другой.
 * Формы es/son у él/ella/usted и ustedes/ellos омонимичны — в ПИСЬМЕ
 * вариант не даётся, чтобы не поощрять пропуск местоимения.
 *
 * Режим speech (микрофон «Скажи вслух») — ЛЮБОЕ подлежащее: в живой
 * речи по-испански местоимение опускается свободно, смысл ясен из
 * формы глагола и русского промпта («¿Dónde está él?» → «¿Dónde
 * está?»); пропущенное местоимение не должно отменять верный ответ.
 */
function pronounDroppedVariants(fill: Fill, answerTiles: string[], speech = false): string[] {
  const out: string[] = []
  for (const val of Object.values(fill)) {
    const w = val as Word
    if (
      !w ||
      typeof w !== 'object' ||
      !('id' in w) ||
      w.pronoun?.role !== 'subject' ||
      (!speech && !DROPPABLE_SUBJECTS.has(w.id))
    ) {
      continue
    }
    const lower = w.es.toLowerCase()
    const idx = answerTiles.findIndex((t) => t.toLowerCase() === lower)
    if (idx >= 0) {
      out.push(
        [...answerTiles.slice(0, idx), ...answerTiles.slice(idx + 1)]
          .join(' ')
          .toLowerCase(),
      )
    }
  }
  return out
}

// ============================================================
// Поэтапная сборка («Слова по шагам»): усложнённый режим, в котором
// пул плиток открывается шаг за шагом. На каждом шаге — верное слово
// и похожие отвлекающие: сначала вопросительные (cómo среди qué/cuál),
// затем местоимения (te среди me/tu/se), затем формы глагола
// (llamas среди llamo/llama/llamar). Словарь расширять не нужно:
// отвлекающие берутся из форм слов, которые уже есть в данных.
// ============================================================

/** Все испанские формы слова в нижнем регистре: базовая форма,
 *  варианты написания, спряжения глагола, род/число прилагательного,
 *  множественное число существительного. Экспортирована для тестов
 *  поэтапного режима (проверка «отвлекающие — формы того же слова») */
export function wordForms(w: Word): string[] {
  const out = [w.es, ...(w.esAlt ?? [])]
  if (w.verb) {
    out.push(...Object.values(w.verb.forms))
    // Императив (уроки 33+): impT/impNeg/impU живут отдельными полями —
    // без них плитки «pon», «ven», «esperes» оставались серыми и не
    // раскрашивались как глаголы (аудит фраз)
    if (w.verb.impT) out.push(w.verb.impT)
    if (w.verb.impNeg) out.push(w.verb.impNeg)
    if (w.verb.impU) out.push(w.verb.impU)
    // Формы, которые шаблоны строят функциями: прошедшее, будущее,
    // имперфект, герундий. Без них в индексе плитки «fue», «estaré»,
    // «comiendo», «compraba» не находили своё слово и стояли серыми
    for (const p of ['1s', '2s', '3s', '1p', '2p', '3p'] as const) {
      out.push(pastOf(w, p), imperfectOf(w, p), futureOf(w, p), conditionalOf(w, p))
    }
    out.push(gerundOf(w), participleOf(w))
  }
  if (w.adj) out.push(w.adj.m, w.adj.f, w.adj.mp, w.adj.fp)
  if (w.pronoun?.forms)
    out.push(w.pronoun.forms.m, w.pronoun.forms.f, w.pronoun.forms.mp, w.pronoun.forms.fp)
  if (w.nounPlural) out.push(w.nounPlural)
  // impT/impNeg/impU у большинства глаголов пусты — отфильтровать ДО map
  const lowered = out.filter((s): s is string => !!s).map((s) => s.toLowerCase())
  // Вариант БЕЗ ударений: шаблоны пишут «Deme» без акцента, а в данных
  // «déme» — без варианта плитка не находила своё слово (аудит фраз).
  // Точный вид всё равно приоритетнее (resolve сравнивает базовую
  // форму сначала), так что «sí»/«si», «él»/«el» не путаются
  const noAccent = lowered.map((s) => s.normalize('NFD').replace(/\p{M}/gu, ''))
  return [...new Set([...lowered, ...noAccent])]
}

/** Индекс «форма слова → слова»: для плиток без слова в заполнении
 *  (служебные hay, que…) — найти источник по всему словарю.
 *  Строится лениво один раз: словарь статичен */
let FORM_INDEX: Map<string, Word[]> | null = null
function formIndex(): Map<string, Word[]> {
  if (FORM_INDEX) return FORM_INDEX
  const idx = new Map<string, Word[]>()
  for (const w of ALL_WORDS) {
    for (const f of wordForms(w)) {
      const list = idx.get(f)
      if (list) list.push(w)
      else idx.set(f, [w])
    }
  }
  FORM_INDEX = idx
  return idx
}

/**
 * Плитки-кандидаты для каждой позиции ответа (поэтапный режим).
 * stages[k] — набор плиток для выбора k-го слова: верное слово + до
 * четырёх похожих отвлекающих. Приоритет отвлекающих:
 * 1) другие формы того же слова (llamas → llamo, llama, llamar);
 * 2) слова той же части речи (вопросительные — рядом с вопросительными;
 *    местоимения и определители в одном пуле: te рядом с tu);
 * 3) любые изученные слова уровня.
 * Слова, уже собранные в начале фразы и больше не нужные, не
 * предлагаются (шум без пользы), а слова оставшейся части фразы —
 * предлагаются: попасться «рано» им не вредно.
 */
export function buildStages(
  answerTiles: string[],
  fill: Fill,
  maxLesson: number,
  rand: () => number = Math.random,
  known?: Set<string>,
): string[][] {
  const answer = answerTiles.map((w) => w.toLowerCase())
  // Плитка → слово-источник: сначала ищем среди слов заполнения (каждое
  // слово претендует на «свою» плитку), иначе — по индексу форм словаря
  const source: (Word | null)[] = answer.map(() => null)
  const claimed = new Set<string>()
  for (let k = 0; k < answer.length; k++) {
    const token = answer[k]!
    const free = Object.values(fill).filter(
      (v): v is Word => !!v && typeof v === 'object' && 'id' in v && !claimed.has(v.id),
    )
    const match = free.find((w) => wordForms(w).includes(token))
    if (match) {
      source[k] = match
      claimed.add(match.id)
    } else {
      source[k] = formIndex().get(token)?.[0] ?? null
    }
  }
  const isQw = (w: Word) => w.pos === 'question'
  const allowed = (w: Word) => w.lesson <= maxLesson && (!isQw(w) || (known?.has(w.id) ?? false))
  return answer.map((target, k) => {
    const src = source[k]
    const usedBefore = answer.slice(0, k)
    const remaining = answer.slice(k + 1)
    // Отвлекающее не равно верному слову; слово из уже собранного начала
    // предлагается, только если оно ещё понадобится в хвосте фразы
    const allowedDistractor = (w: string) =>
      w !== target && (remaining.includes(w) || !usedBefore.includes(w))
    const pools: string[][] = []
    // 1) другие формы того же слова — самые коварные отвлекающие
    if (src) pools.push(shuffle(wordForms(src).filter((f) => f !== target), rand))
    // 2) слова той же части речи; местоимения и определители — вместе
    const posList: PartOfSpeech[] = !src
      ? []
      : src.pos === 'pronoun'
        ? ['pronoun', 'determiner']
        : src.pos === 'determiner'
          ? ['determiner', 'pronoun']
          : [src.pos]
    if (posList.length) {
      pools.push(
        shuffle(
          ALL_WORDS.filter(
            (w) => posList.includes(w.pos) && w.id !== src?.id && allowed(w),
          ).map((w) => w.es.toLowerCase()),
          rand,
        ),
      )
    }
    // 3) общий пул изученных слов уровня
    pools.push(
      shuffle(ALL_WORDS.filter((w) => allowed(w)).map((w) => w.es.toLowerCase()), rand),
    )
    const poolWords = [target]
    const taken = new Set([target])
    outer: for (const pool of pools) {
      for (const w of pool) {
        if (poolWords.length >= 5) break outer
        if (/\s/.test(w) || /[¿?¡!.,]/.test(w)) continue
        if (taken.has(w) || !allowedDistractor(w)) continue
        taken.add(w)
        poolWords.push(w)
      }
    }
    return shuffle(poolWords, rand)
  })
}

/**
 * Роль слова для каждой плитки (цветовое кодирование «Сборки фразы»).
 * Ключ — плитка в нижнем регистре, значение — часть речи. Слова фразы
 * берём из заполнения (форма слова → слово, каждое слово один раз),
 * отвлекающие — по индексу форм всего словаря (формIndex).
 * Возвращает undefined, если ни одна плитка не распознана.
 */

/** Роли плиток, у которых НЕТ своего слова в словаре: склейки и
 *  захардкоженные слова шаблонов. Без них они стояли серыми посреди
 *  цветной фразы (аудит фраз) */
const TILE_POS_OVERRIDES: Record<string, PartOfSpeech> = {
  al: 'preposition', // склейка a + el
  se: 'pronoun', // возвратная частица возвратных глаголов
  tan: 'adverb', // «tan alto como»
  favor: 'noun', // por favor
  buen: 'adjective', // усечённое bueno
  pasado: 'adverb', // «la/el semana/año pasado» — в записи наречия
  pasada: 'adverb',
  luego: 'adverb',
  salud: 'noun',
  punto: 'noun',
  estados: 'noun', // Estados Unidos
  unidos: 'noun',
  duele: 'verb', // t-duele: у «doler» нет слова в словаре, формы в шаблоне
  duelen: 'verb',
  siento: 'verb', // «Lo siento» — 1-е лицо sentir
  tal: 'adverb', // «¿Qué tal?»
}

/** Вежливые императивы урока 33 (cstr-*): красятся как глаголы —
 *  «déme», «oiga», «espere» это повелительное наклонение (аудит фраз).
 *  Остальные fixed-конструкции (hola, gracias, buenos días…) —
 *  междометия, остаются нейтральными серыми */
const CSTR_VERB_IDS = new Set([
  'cstr-dame', 'cstr-dime', 'cstr-mira', 'cstr-oye', 'cstr-espera',
  'cstr-deme', 'cstr-digame', 'cstr-mire', 'cstr-oiga', 'cstr-espere',
])

function tilePosMap(
  answerTiles: string[],
  distractors: string[],
  fill: Fill,
): Record<string, PartOfSpeech> | undefined {
  const map: Record<string, PartOfSpeech> = {}
  const claimed = new Set<string>()
  const fillWords = Object.values(fill).filter(
    (v): v is Word => !!v && typeof v === 'object' && 'id' in v,
  )
  const resolve = (tile: string): Word | undefined => {
    const key = tile.toLowerCase()
    const free = fillWords.find((w) => !claimed.has(w.id) && wordForms(w).includes(key))
    if (free) {
      claimed.add(free.id)
      return free
    }
    const list = formIndex().get(key)
    // Совпадение по БАЗОВОЙ форме важнее случайного совпадения формы:
    // «sal» — соль (базовая форма n-sal), а не императив salir
    return list?.find((w) => w.es.toLowerCase() === key) ?? list?.[0]
  }
  for (const tile of [...answerTiles, ...distractors]) {
    const key = tile.toLowerCase()
    if (map[key]) continue
    const w = resolve(tile)
    // Вежливый императив (cstr урока 33) — это глагол: «Deme», «Oiga»
    // красятся как «espera», «ven». Прочие fixed-конструкции — нет
    const pos =
      w && w.pos === 'construction' && CSTR_VERB_IDS.has(w.id) ? 'verb' : w?.pos
    // Нераспознанная плитка остаётся без роли (серая обводка), если это
    // не склейка/хардкод из TILE_POS_OVERRIDES
    const final = pos ?? TILE_POS_OVERRIDES[key]
    if (final) map[key] = final
  }
  return Object.keys(map).length ? map : undefined
}

/** Упражнение «сборка фразы из плиток». extraDistractors —
 *  семантические отвлекающие «Собери сам по цели» (род/число/лицо),
 *  они идут в пул первыми; maxDistractors ограничивает общий размер
 *  пула отвлекающих (guided — 0, light — 2, full — обычный 4/5) */
export function buildExercise(
  fill: Fill,
  templateId: string,
  kind: 'aff' | 'neg' | 'yesno' | 'qw',
  rand: () => number = Math.random,
  maxLesson: number = LESSONS.length,
  known?: Set<string>,
  staged = false,
  extraDistractors: string[] = [],
  maxDistractors?: number,
): Exercise {
  const t = allTemplates().find((t) => t.id === templateId)!
  const es = t.render(fill, kind)
  const answerTiles = stripPunct(es)
  const distractors = buildDistractors(answerTiles, maxLesson, rand, known, extraDistractors, maxDistractors)
  // Плитки в нижнем регистре: заглавная первая буква выдавала бы,
  // с какого слова начинается фраза. Сравнение ответа в QuizBuild
  // идёт в toLowerCase, поэтому проверка не зависит от регистра.
  const tiles = shuffle(
    [...answerTiles, ...distractors].map(
      (w) => w.toLowerCase(),
    ),
    rand,
  )
  const wordIds = Object.values(fill)
    .filter((v): v is Word => !!v && typeof v === 'object' && 'id' in v)
    .map((w) => w.id)
  // Альтернативы шаблона («Которая сумка?» → «¿Cuál bolsa?»): та же
  // нормализация, что у плиток — без пунктуации, в нижний регистр.
  // Альтернатива обязана собираться из плиток каноничного ответа
  // (подмножество слов), иначе она недостижима в упражнении
  const templateAlts = (t.altEs?.(fill, kind) ?? []).map((a) => stripPunct(a).join(' ').toLowerCase())
  const altAnswers = [...pronounDroppedVariants(fill, answerTiles), ...templateAlts]
  const stages = staged ? buildStages(answerTiles, fill, maxLesson, rand, known) : undefined
  const tileWords = tilePosMap(answerTiles, distractors, fill)
  return {
    kind: 'build',
    questionRu: t.ru(fill, kind),
    tiles,
    answerTiles,
    ...(stages ? { stages } : {}),
    ...(tileWords ? { tileWords } : {}),
    altAnswers: altAnswers.length ? altAnswers : undefined,
    hint: t.ru(fill, kind),
    options: [],
    answerIndex: -1,
    wordIds,
    phraseKey: phraseKey(t.id, [0], kind),
    explanation: es,
    tip: phraseTip(templateId),
  }
}

/**
 * «Скажи то же самое» (kind 'say'): произнести фразу голосом.
 * Промпт — русская фраза (что сказать), эталон — испанская (how).
 * Отбор материала тот же, что у «Сборки» (см. makeExercise), но
 * вместо плиток — микрофон (Web Speech API) и нечёткая сверка
 * (shared/speech.ts). Браузер без распознавания (Firefox) — запасной
 * путь «набрать с клавиатуры»: typeAnswer/altTypeAnswers как в
 * «Активном переводе».
 */
export function sayExercise(
  fill: Fill,
  templateId: string,
  kind: 'aff' | 'neg' | 'yesno' | 'qw',
  rand: () => number = Math.random,
  maxLesson: number = LESSONS.length,
  known?: Set<string>,
): Exercise {
  const t = allTemplates().find((x) => x.id === templateId)!
  const es = t.render(fill, kind)
  const answerTiles = stripPunct(es)
  const wordIds = Object.values(fill)
    .filter((v): v is Word => !!v && typeof v === 'object' && 'id' in v)
    .map((w) => w.id)
  const templateAlts = (t.altEs?.(fill, kind) ?? []).map((a) => stripPunct(a).join(' ').toLowerCase())
  // Микрофон: опущенным может быть ЛЮБОЕ подлежащее (см. режим speech
  // у pronounDroppedVariants) — пропущенное местоимение не отменяет
  // верный ответ: «¿Dónde está él?» и «¿Dónde está?» звучат одинаково
  const altAnswers = dedupeStable([
    ...pronounDroppedVariants(fill, answerTiles, true),
    ...templateAlts,
  ])
  // Набор с клавиатуры: только однозначные формы (как раньше) —
  // «es alto» в письме не поощряем, в речи прощаем
  const altTypeAnswers = dedupeStable([...pronounDroppedVariants(fill, answerTiles), ...templateAlts])
  return {
    kind: 'say',
    questionRu: t.ru(fill, kind),
    answerEs: es,
    altAnswers: altAnswers.length ? altAnswers : undefined,
    // запасной путь без микрофона: набрать ответ (как в active)
    typeAnswer: answerTiles.join(' ').toLowerCase(),
    ...(altTypeAnswers.length ? { altTypeAnswers } : {}),
    hint: t.ru(fill, kind),
    options: [],
    answerIndex: -1,
    wordIds,
    phraseKey: phraseKey(t.id, [0], kind),
    explanation: es,
    tip: phraseTip(templateId),
  }
}

/** Упражнение «аудио»: услышь и выбери перевод */
export function audioExercise(
  word: Word,
  all: Word[],
  rand: () => number = Math.random,
  maxLesson?: number,
  known?: Set<string>,
): Exercise {
  // Без дубликатов перевода — как в тест-выборе
  const answer = word.ru[0]!
  const seen = new Set([answer])
  const distractors: string[] = []
  const notes: Record<string, string> = {}
  for (const w of shuffle(distractorCandidates(word, all, maxLesson, known), rand)) {
    const opt = w.ru[0]!
    if (seen.has(opt)) continue
    seen.add(opt)
    distractors.push(opt)
    notes[opt] = `это «${w.es}»`
    if (distractors.length === 3) break
  }
  const options = shuffle([answer, ...distractors], rand)
  const answerIndex = options.findIndex((o) => o === answer)
  return {
    kind: 'audio',
    questionEs: word.es,
    speak: word.es,
    options,
    answerIndex,
    wordIds: [word.id],
    explanation: `${word.es} — ${word.ru.join(', ')}`,
    tip: WORD_TIPS[word.id] ?? autoWordTip(word),
    optionNotes: notes,
  }
}

/** Слова конкретного урока (для практики «закрепить урок») */
export function lessonPool(lesson: number): Word[] {
  return ALL_WORDS.filter((w) => w.lesson === lesson)
}

/** Упражнение «активный перевод» (RU → ES): вспомнить и ВВЕСТИ слово */
export function activeExercise(word: Word, rand: () => number = Math.random): Exercise {
  // Артикли: перевод-маркер («(ж.р.)») двусмысленен — берём понятный
  // ruHint; скобочные примеры («mucha gente…») из вопроса убраны —
  // подсказывали ответ (жалоба пользователя)
  const questionRu = word.pos === 'determiner' ? determinerQuestionRu(word) : word.ru[0]!
  const alts = (word.esAlt ?? []).map((s) => s.toLowerCase())
  // «Много»/«мало» не задают род и число существительного — испанская
  // форма согласуется с определяемым: засчитываем ЛЮБУЮ форму слова
  // (mucha/muchos/muchas у «mucho», poca/pocos/pocas у «poco»). Раньше
  // верным был только базовый род, а пример в вопросе прямо провоцировал
  // ввод согласованной формы
  if (word.pos === 'determiner' && word.adj) {
    alts.push(word.adj.f.toLowerCase(), word.adj.mp.toLowerCase(), word.adj.fp.toLowerCase())
  }
  return {
    kind: 'active',
    questionRu,
    options: [],
    answerIndex: -1,
    typeAnswer: word.es.toLowerCase(),
    ...(alts.length ? { altTypeAnswers: alts } : {}),
    wordIds: [word.id],
    explanation: `${word.es} — ${word.ru.join(', ')}`,
    tip: WORD_TIPS[word.id] ?? autoWordTip(word),
  }
}

/**
 * Пул практики: слова урока (если задан и не пуст) или общий пул.
 * В режиме урока слова, которых не хватает до «выучено» (1 верный
 * ответ) и совсем новые, дублируются в пуле — выпадают втрое чаще
 * уже известных. Так закрепление урока добивает «хвосты», и процент
 * урока быстро доходит до 100% (раньше все слова выпадали поровну
 * и отстающие висели на 50–80% даже после нескольких сессий).
 */
function pickPool(progress: Progress, lesson?: number, pool?: Word[], maxLesson?: number): Word[] {
  // Заданный пул («слабые слова»): недоученные — чаще, выученные — повторение
  if (pool && pool.length) {
    const known = knownSet(progress)
    const notKnown = pool.filter((w) => !known.has(w.id))
    const learned = pool.filter((w) => known.has(w.id))
    return [...notKnown, ...notKnown, ...shuffle(learned)]
  }
  if (lesson && lesson > 0) {
    const words = lessonPool(lesson)
    if (words.length) {
      const known = knownSet(progress)
      const unknown = words.filter((w) => !known.has(w.id))
      if (unknown.length === 0) return words // урок выучен — просто повторяем
      const inProgress = unknown.filter((w) => progress.words[w.id]?.correct)
      const fresh = unknown.filter((w) => !progress.words[w.id]?.correct)
      return [...inProgress, ...inProgress, ...fresh, ...fresh, ...shuffle(words)]
    }
  }
  return practicePool(progress, maxLesson)
}

/**
 * Пул глаголов дрилла «Спряжений»: в режиме урока — глаголы урока;
 * грамматические волны без новых глаголов (урок 74 — только маркеры
 * perfecto «esta semana / esta mañana», 75 — маркеры контраста
 * прошедших, 77–78 — условное и запрет на знакомых глаголах)
 * оставляют пул без единого глагола, и «Спряжения» молча вырождались
 * в тест-выбор (жалоба: в уроке 74 ждут he comido — показывались
 * фразы с маркерами). Дрилл урока тогда берёт ВСТРЕЧАВШИЕСЯ глаголы
 * уроков до него — именно на них урок и учит грамматику (теория
 * урока 74: «грамматика учится на глаголах прошлых уроков»).
 * Граница «не вперёд» соблюдена как в сборках фраз: только слова,
 * которые пользователь уже встречал (попытки или «Уже знал»)
 */
function conjDrillPool(progress: Progress, opts: MakeExerciseOpts): Word[] {
  const pool = pickPool(progress, opts.lesson, opts.pool, opts.maxLesson)
  if (!(opts.lesson && opts.lesson > 0)) return pool
  if (pool.some((w) => w.pos === 'verb' && w.verb)) return pool
  const known = knownSet(progress)
  return ALL_WORDS.filter((w) => {
    if (!(w.pos === 'verb' && w.verb)) return false
    if ((w.lesson ?? 0) > opts.lesson!) return false
    const wp = progress.words[w.id]
    return known.has(w.id) || (!!wp && (wp.correct > 0 || wp.wrong > 0))
  })
}

// ============================================================
// ПОШАГОВАЯ СЛОЖНОСТЬ ШАБЛОНА (план педагогики, Фаза 1): сборка фразы
// ведёт пользователя по лестнице «утверждение → отрицание → вопрос».
// Уровень считается из СУЩЕСТВУЮЩЕЙ статистики фраз (progress.phrases,
// ключ t-id|0|kind — новые счётчики не нужны; тот же порог
// TEMPLATE_LEVEL_OK, что у точек прогресса Конструктора в review.ts):
// после TEMPLATE_LEVEL_OK верных сборок утверждений открываются
// отрицания, после стольких же — вопросы да/нет. Отдельные
// «вопросительные» шаблоны (qw) живут как раньше — их варианты
// не раскладываются по лестнице
// ============================================================

/**
 * Уровень шаблона по прогрессу: 1 — утверждения, 2 — + отрицания,
 * 3 — + вопросы да/нет. Согласован с TemplateProgress.level (review.ts)
 */
export function templateBuildLevel(progress: Progress, templateId: string): 1 | 2 | 3 {
  const correctOf = (kind: PhraseKind): number =>
    progress.phrases[phraseKey(templateId, [0], kind)]?.correct ?? 0
  if (correctOf('aff') >= TEMPLATE_LEVEL_OK && correctOf('neg') >= TEMPLATE_LEVEL_OK) return 3
  if (correctOf('aff') >= TEMPLATE_LEVEL_OK) return 2
  return 1
}

/** Допустимые варианты по уровню шаблона */
const LEVEL_KINDS: Record<1 | 2 | 3, PhraseKind[]> = {
  1: ['aff'],
  2: ['aff', 'neg'],
  3: ['aff', 'neg', 'yesno'],
}

/**
 * Вариант сборки по уровню шаблона: пока утверждения не освоены
 * (TEMPLATE_LEVEL_OK верных), отрицания и вопросы не приходят.
 * Шаблоны без утверждения (qw и т.п.) — как раньше, первый вариант.
 */
export function pickBuildVariant(t: Template, progress: Progress, rand: () => number): PhraseKind {
  const allowed = LEVEL_KINDS[templateBuildLevel(progress, t.id)].filter((k) => t.variants.includes(k))
  if (!allowed.length) return t.variants[0]!
  return allowed[Math.floor(rand() * allowed.length)]!
}

// ============================================================
// ОПОРА НОВИЧКА (план Фаза 4, worked example — Sweller/Renkl):
// на ПЕРВОЙ встрече с шаблоном «Сборка фразы» собирает каноничный
// пример t.guidedDefaults («yo», «casa», «libро»); дальше — случайные
// заливки (fading guidance: опора убирается, остаётся problem solving).
// В Конструкторе опора была с самого начала (generateWorkedExample);
// здесь — та же механика в практике по уроку и общей практике.
// ============================================================

/**
 * Резолвер опоры: (шаблон, пул слов, rand) → заливка по t.guidedDefaults,
 * пока у шаблона НЕТ верных сборок (templateProgressOf +
 * templateBuildCount). Без guidedDefaults или после первой успешной
 * сборки — null: обычный сэмплинг. Слова примера вне пула → guidedFill
 * сам деградирует до случайной оси — пример никогда не ломает сборку.
 * Карта прогресса шаблонов строится ОДИН раз на сессию (не на каждый
 * вызов) — вызовов много (по одному на попытку сэмплинга).
 */
export function guidedFillFor(
  progress: Progress,
): (t: Template, pool: Set<string>, rand: () => number) => Fill | null {
  const tpMap = templateProgressOf(progress)
  return (t, pool, rand) => {
    if (!t.guidedDefaults) return null
    const tp = tpMap[t.id]
    if (tp && templateBuildCount(tp) > 0) return null
    return guidedFill(t, t.guidedDefaults, pool, rand)
  }
}

// ============================================================
// «СОБЕРИ САМ ПО ЦЕЛИ» (план Фаза 4, генеративное ядро): свободная
// сборка по коммуникативной цели — пользователь видит цель по-русски
// (t.goal.ru) и собирает испанскую фразу из плиток своих слов.
// Поведенческий слой плана:
// — productive failure на B1+: ошибку не предотвращают, а разбирают
//   (retry + errorRules + эталон, как в «Сборке фразы»);
// — errorless-механика A1/A2: целевая фраза сэмплируется движком с
//   detFilter/compat/notSameNounAs (битых комбинаций не бывает), а
//   банк без отвлекающих — неверный выбор невозможен, задача — порядок;
// — cognitiveWeight: «тяжёлая» ось (> COGNITIVE_AXIS_MAX вариантов)
//   сворачивается до guidedDefaults до первой успешной сборки;
// — distractors: после раскрытия — отвлекающие ДРУГОГО рода/числа/
//   лица из выученного словаря (desirable difficulty, Bjork).
// ============================================================

/** Максимум семантических отвлекающих в банке цели (бюджет добирает
 *  buildDistractors общими словами до обычного размера пула) */
export const SEMANTIC_DISTRACTOR_MAX = 4

/**
 * Семантические отвлекающие «Собери сам по цели»: формы слов фразы с
 * ДРУГИМ родом/числом/лицом («simpática» к «simpático», «habla» к
 * «hablo», «músicas» к «música») + слова t.distractors (кураторские id
 * выученных слов, не подходящих к этой фразе — «una» к мужскому роду,
 * «le» к «мне»). Формы берутся из wordForms (все формы слова уже в
 * данных — спряжения, род/число прилагательного, мн.ч. существительного);
 * совпавшие с ответом и дубли без ударений («sí»/«si») отфильтрованы.
 */
export function semanticDistractors(
  t: Template,
  fill: Fill,
  answerTiles: string[],
  known?: Set<string>,
  rand: () => number = Math.random,
): string[] {
  const answerSet = new Set(answerTiles.map((w) => w.toLowerCase()))
  const seen = new Set<string>()
  const out: string[] = []
  const pushForm = (es: string): boolean => {
    if (!es || /\s/.test(es) || /[¿?¡!.,;:]/.test(es)) return false
    const key = es.toLowerCase()
    // Варианты без ударений (Deme/déme, sí/si) — одна и та же форма для
    // пула плиток: дедуп по ключу без акцентов. Ключ регистрируется ДО
    // проверки ответа: иначе «musica» (дубль без ударения ответа
    // «música») просочился бы в пул — неспедливая ловушка на орфографию
    const noAccent = key.normalize('NFD').replace(/\p{M}/gu, '')
    if (seen.has(noAccent)) return false
    seen.add(noAccent)
    if (answerSet.has(key)) return false
    out.push(key)
    return true
  }
  // Слова заполнения (уникальные) — их формы и дают род/число/лицо
  const fillWords: Word[] = []
  for (const v of Object.values(fill)) {
    if (v && typeof v === 'object' && 'id' in v && !fillWords.some((w) => w.id === v.id)) {
      fillWords.push(v as Word)
    }
  }
  for (const w of shuffle(fillWords, rand)) {
    for (const f of wordForms(w)) {
      pushForm(f)
      if (out.length >= SEMANTIC_DISTRACTOR_MAX) return out
    }
  }
  // Кураторские отвлекающие шаблона: выученные слова, не подходящие
  // к этой фразе (совпавшие с ответом отсеет pushForm)
  for (const id of shuffle(t.distractors ?? [], rand)) {
    if (out.length >= SEMANTIC_DISTRACTOR_MAX) break
    if (known && !known.has(id)) continue
    const w = getWord(id)
    if (!w) continue
    pushForm(w.es)
  }
  return out
}

/** Состав банка плиток цели: сколько нагрузки видит учащийся */
export type GoalBank = 'guided' | 'light' | 'full'

/**
 * План банка цели по УРОВНЮ и ОСВОЕНИЮ шаблона (сколько верных сборок):
 * — 'guided' — только слова фразы: A1/A2 (errorless — неверного выбора
 *   нет, тренируется порядок) или первая сборка шаблона с ТЯЖЁЛОЙ осью
 *   (вес оси > COGNITIVE_AXIS_MAX доступных вариантов — ось свёрнута
 *   до guidedDefaults, Sweller: нагрузка не заливает рабочую память);
 * — 'light' — слова фразы + 2 общих отвлекающих: первая сборка лёгкого
 *   шаблона на B1+ (productive failure начинается с малого);
 * — 'full' — слова фразы + семантические отвлекающие (род/число/лицо,
 *   semanticDistractors) + общие до бюджета: после первой успешной
 *   сборки оси раскрыты (fading guidance → desirable difficulty).
 */
export function goalBankPlan(t: Template, builds: number, level: LevelId, known?: Set<string>): GoalBank {
  const productive = LEVEL_ORDER[level] >= LEVEL_ORDER.b1
  if (!productive) return 'guided'
  if (builds === 0 && hasHeavyAxis(t, known)) return 'guided'
  if (builds === 0) return 'light'
  return 'full'
}

/**
 * Упражнение «Собери сам по цели»: та же механика «Сборки фразы»
 * (плитки, честная статистика, retry), но банк собран по goalBankPlan:
 * заливка уже выбрана вызывающим (guidedFill на первой сборке —
 * goalFillFor в constructor.ts), семантические отвлекающие — на 'full'.
 * kind не поддерживается шаблоном или фраза пуста — null.
 */
export function goalExercise(
  t: Template,
  fill: Fill,
  kind: PhraseKind,
  bank: GoalBank,
  rand: () => number = Math.random,
  maxLesson: number = LESSONS.length,
  known?: Set<string>,
): Exercise | null {
  if (!t.variants.includes(kind)) return null
  const es = t.render(fill, kind)
  if (!es) return null
  const answerTiles = stripPunct(es)
  if (answerTiles.length === 0) return null
  const extra = bank === 'full' ? semanticDistractors(t, fill, answerTiles, known, rand) : []
  // guided — без отвлекающих (errorless); light — ровно 2 общих;
  // full — семантические extra + общие до обычного размера пула
  const maxN = bank === 'guided' ? 0 : bank === 'light' ? 2 : undefined
  return buildExercise(fill, t.id, kind, rand, maxLesson, known, false, extra, maxN)
}

// ============================================================
// SELF-EXPLANATION (план, Фаза 4; Chi): микровопрос «почему так» о
// структуре конструкции после ВЕРНОЙ сборки — на 1-й, 3-й и 7-й
// верной сборке шаблона (SELF_EXPLAIN_AT в review.ts). Вызывается
// страницей ПОСЛЕ recordAnswer: счёт верных сборок уже учитывает
// только что собранную фразу — вопрос показывается ровно на сборке,
// которая достигла точки триггера. Статистику не пишет.
// ============================================================

/** Форма микровопроса self-explanation (selfExplain шаблона) */
export interface SelfExplainItem {
  q: string
  options: string[]
  correct: number
  why: string
}

/**
 * Микровопрос для текущей фразы сборки: шаблон по phraseKey →
 * selfExplain списка → триггер по общему числу верных сборок шаблона.
 * Без шаблона/вопросов/точки триггера — null (карточка не рисуется).
 */
export function selfExplainForPhrase(progress: Progress, key: string): SelfExplainItem | null {
  const parsed = parsePhraseKey(key)
  if (!parsed) return null
  const t = templateById(parsed.templateId)
  if (!t?.selfExplain?.length) return null
  const tp = templateProgressOf(progress)[parsed.templateId]
  if (!tp) return null
  return selfExplainFor(t.selfExplain, templateBuildCount(tp))
}

// ============================================================
// ЕСТЕСТВЕННОСТЬ (план, Фаза 1): шаблоны с naturalness < 3 не попадают
// в генератор упражнений на уровнях ниже B2 — учим только то, что
// реально скажешь в жизни. Семантика та же, что у templateNaturalness
// в constructor.ts (пусто = 4; порог 3); дублируется локально —
// constructor.ts импортирует practice (wordForms), обратный импорт
// дал бы цикл. Оценки проставляются шаблонам постепенно — TODO.md
// ============================================================
export function naturalEnough(t: Template, maxLesson: number | undefined): boolean {
  const n = t.naturalness ?? 4
  if (n >= 3) return true
  if (maxLesson === undefined) return true
  return lessonLevel(maxLesson) === 'b2'
}

// ============================================================
// КЭШ ОТБОРА ШАБЛОНОВ (задержка после «Дальше» и плитки практики —
// запрос пользователя: «Иногда после нажатия на кнопку "Дальше" или
// плитку выбора вида практики происходит задержка»). Самая дорогая
// часть генерации сборки — allTemplates().filter(countTemplate>0):
// аналитическая комбинаторика осей по каждому шаблону (~30–40 мс на
// десктопе, в разы больше на телефоне). Страница практики при повторе
// сигнатуры прошлого упражнения вызывает makeExercise ДО 8 РАЗ ПОДРЯД
// — фильтр выполнялся каждый раз, отсюда ощутимая пауза. Кэш хранит
// ПОСЛЕДНИЙ результат и валидируется по ИДЕНТИЧНОСТИ объекта progress:
// любая запись прогресса (applyAnswer, настройки, «уже знал»…) подменяет
// объект целиком на копию — кэш сбрасывается сам и не может устареть.
// Внутри одной генерации упражнения (до 8 попыток) объект один —
// дорогой фильтр выполняется один раз, остальные попытки сэмплируют
// из готового списка за миллисекунды.
// ============================================================

/** Мешок «встречавшихся» слов общей практики: слова с попытками
 *  (уроки, прошлые сессии) + изученное («Уже знал»), срез maxLesson */
let seenCache: { progress: Progress; maxLesson: number | undefined; seen: Set<string> } | null = null

function seenWordsOf(progress: Progress, maxLesson: number | undefined): Set<string> {
  if (seenCache && seenCache.progress === progress && seenCache.maxLesson === maxLesson) {
    return seenCache.seen
  }
  const seen = new Set([
    ...ALL_WORDS.filter((w) => {
      const wp = progress.words[w.id]
      return !!wp && (wp.correct > 0 || wp.wrong > 0)
    })
      .filter((w) => maxLesson === undefined || w.lesson <= maxLesson)
      .map((w) => w.id),
    ...withinMaxLesson(knownSet(progress), maxLesson),
  ])
  seenCache = { progress, maxLesson, seen }
  return seen
}

/** «allowed» практики по уроку: изученные слова + слова самого урока
 *  (урочные заливки закрепляют слова урока до порога «выучено») */
let allowedCache: { progress: Progress; lesson: number; allowed: Set<string> } | null = null

function allowedForLesson(progress: Progress, lesson: number): Set<string> {
  if (allowedCache && allowedCache.progress === progress && allowedCache.lesson === lesson) {
    return allowedCache.allowed
  }
  const allowed = new Set([...knownSet(progress), ...lessonPool(lesson).map((w) => w.id)])
  allowedCache = { progress, lesson, allowed }
  return allowed
}

/** Шаблоны, собирающиеся из набора слов, — с кэшем (см. блок выше).
 *  lesson различает общую практику (0) и практику по уроку; natural
 *  сохраняет прежнее поведение места вызова (у аудио-фраз общей
 *  практики фильтра естественности не было) */
let buildableCache: {
  progress: Progress
  maxLesson: number | undefined
  lesson: number
  natural: boolean
  set: Set<string>
  templates: Template[]
} | null = null

function buildableTemplates(
  progress: Progress,
  set: Set<string>,
  maxLesson: number | undefined,
  lesson: number,
  natural: boolean,
): Template[] {
  if (
    buildableCache &&
    buildableCache.progress === progress &&
    buildableCache.maxLesson === maxLesson &&
    buildableCache.lesson === lesson &&
    buildableCache.natural === natural &&
    buildableCache.set === set
  ) {
    return buildableCache.templates
  }
  const templates = natural
    ? allTemplates().filter((t) => countTemplate(t, set) > 0 && naturalEnough(t, maxLesson))
    : allTemplates().filter((t) => countTemplate(t, set) > 0)
  buildableCache = { progress, maxLesson, lesson, natural, set, templates }
  return templates
}

/** Опции генератора упражнений */
export interface MakeExerciseOpts {
  /** Практика по уроку: пул — только слова этого урока */
  lesson?: number
  /** Верхняя граница уроков (уровень A1/A2): слова A2 не попадают
   *  в общую практику, пока уровень A2 выключен (settings.level) */
  maxLesson?: number
  /** Поэтапная сборка («Слова по шагам»): плитки-кандидаты выдаются
   *  по одному шагу, с похожими отвлекающими */
  staged?: boolean
  /** Заданный пул слов (например, «слабые слова» из /review):
   *  тест-выбор, аудио и ввод — только по нему. Имеет приоритет над
   *  уроком; недоученные слова пула спрашиваются чаще (как в уроке) */
  pool?: Word[]
  /** Показанные в этой сессии слова («мешок без возврата»): пока в
   *  пуле есть неиспользованные, выбор идёт только из них — сессия
   *  не крутит одни и те же слова (жалобы первых занятий) */
  usedWordIds?: Set<string>
  /** Дрилл спряжений: выбранная ось («mix» — любая доступная) */
  conjAxis?: import('./conj').ConjAxis | 'mix'
  /** Дрилл спряжений: фильтр «Только неправильные» */
  conjIrregular?: boolean
  /** Дрилл спряжений: способ ответа — набрать/сказать/выбрать (settings.conjMode) */
  conjMode?: import('./conj').ConjAnswerMode
  /** Дрилл спряжений: целевая сессия по слабым осям (?pool=conj-weak,
   *  раздел «Ошибки по временам») — жребий оси из мешка неразобранных
   *  ошибок (вес = unresolved); все разобраны — равномерно по всем осям */
  conjWeak?: boolean
  /** Шаблоны последних фраз сессии (интерливинг, план Фаза 1): сессия
   *  10–15 фраз собирается так, чтобы две соседние не брались из одного
   *  шаблона — смена контекста заставляет вспоминать структуру заново
   *  (веса недавних сэмплы избегают; при бедном материале — смиряемся) */
  recentTemplates?: string[]
  /** Целевая сессия «Фразы к повторению» (?pool=phrase-review, план
   *  слой E — SM-2 на фразах): сборки идут ТОЛЬКО из пар «шаблон ×
   *  вариант», срок которых наступил (progress.phraseReviews,
   *  nextReview <= now); приоритет — контрастные группы (contrastGroup).
   *  Просроченных нет — null (сессия заканчивается, не переключаясь
   *  на общий материал) */
  phraseReview?: boolean
}

/**
 * Интерливинг шаблонов: сэмпл шаблона не должен повторять последних двух.
 * Порог attempts: первые попытки недавние шаблоны пропускаются, последние
 * — разрешены (при бедном материале фраза собирается, а не сессия обрывается).
 */
function templateInterleaved(t: Template, recent: string[] | undefined, attempt: number): boolean {
  if (!recent?.length || !recent.includes(t.id)) return true
  return attempt >= 7
}

/**
 * Выбор заливки для целевой сессии «Фразы к повторению»
 * (?pool=phrase-review, план слой E — SM-2 на фразах).
 *
 * Из расписания progress.phraseReviews берутся пары «шаблон × вариант»,
 * срок которых наступил (nextReview <= now); каждая собирается заливкой
 * из встречавшихся слов (seen). Жребий взвешен: пары контрастных групп
 * (contrastGroup — ser↔estar, imperf↔indef, por↔para) попадают в мешок
 * ×4 — повторение «двойников» вперемешку закрепляет различение, ради
 * которого контрастные шаблоны и вводятся. Скрытые 👎 заливки
 * пропускаются (10 попыток). null — просроченных пар нет (или они
 * не собираются из встречавшегося материала).
 */
function phraseReviewPick(
  progress: Progress,
  seen: Set<string>,
  rand: () => number,
): FillPick | null {
  const store = progress.phraseReviews
  const due = duePhraseKeys(store, Date.now())
  if (!due.length) return null
  const templates = allTemplates().filter((t) => countTemplate(t, seen) > 0)
  const byId = new Map(templates.map((t) => [t.id, t]))
  const bag: Array<{ tpl: Template; kind: PhraseKind }> = []
  for (const key of due) {
    const parsed = parsePhraseKey(key)
    if (!parsed) continue
    const tpl = byId.get(parsed.templateId)
    if (!tpl || !tpl.variants.includes(parsed.kind)) continue
    const weight = tpl.contrastGroup ? 4 : 1
    for (let i = 0; i < weight; i++) bag.push({ tpl, kind: parsed.kind })
  }
  for (let i = 0; i < 10 && bag.length > 0; i++) {
    const { tpl, kind } = bag[Math.floor(rand() * bag.length)]!
    const fill = sampleFill(tpl, seen, rand)
    if (!fill) continue
    if (progress.hiddenPhrases?.[normalizePhraseKey(tpl.render(fill, kind))]) continue
    return { fill, templateId: tpl.id, variant: kind }
  }
  return null
}

/**
 * Выбор заливки в ПРАКТИКЕ ПО УРОКУ: ~LESSON_BUILD_SHARE упражнений —
 * «урочные», остальные — обзор пройденного материала.
 *
 * Раньше шаблон выбирался равномерно из всех доступных, и тема урока
 * выпадала в ~17% сборок («практика включает остальные фразы, но не
 * урока»). Кроме того, приоритет 👍 «нравится» перебивал «урочность»:
 * залюбленная фраза старого материала показывалась вместо урочной.
 *
 * Теперь кандидаты собираются в три группы (внутри группы приоритет:
 * 👍 «нравится» → нейтральная → ⭐ «уже выучил», 👎 «не нравится» не
 * показывается вовсе):
 * — «фраза со словом урока» — СЛОВО УРОКА в заливке (тема урока
 *   словами: «No hay pan», «Yo quiero el queso»). Верхний приоритет:
 *   практика по уроку закрепляет именно его слова;
 * — «шаблон урока» — грамматическая тема урока (t.lesson), но в
 *   заливке слов урока нет (например, вопросительные шаблоны
 *   «¿Qué escribes?». Запас, когда слова урока в заливки не ложатся);
 * — «обзор» — остальной пройденный материал.
 *
 * Какая группа пойдёт в упражнение — решает жребий LESSON_BUILD_SHARE:
 * при наличии обеих групп доля «урочных» держится в коридоре 85–95%,
 * а внутри «урочных» почти всегда побеждает фраза СО СЛОВОМ урока.
 *
 * Заливка сэмплируется из allowed (изученные слова + слова урока,
 * даже ещё не выученные — их и закрепляем; раньше были только
 * выученные, и «Сборка фразы» показывала один старый материал).
 */
function pickLessonFill(
  templates: Template[],
  lessonTemplates: Template[],
  lessonIds: Set<string>,
  lesson: number,
  hiddenPhrases: Record<string, number>,
  likedPhrases: Record<string, number>,
  starredPhrases: Record<string, number>,
  allowed: Set<string>,
  rand: () => number,
  /** Вариант по уровню шаблона (пошаговая сложность): задан в сборке/говорении,
   *  аудио-распознавание работает как раньше — по равномерному жребию */
  variantOf?: (t: Template) => PhraseKind,
  /** Опора новичка (guidedFill): на первой встрече с шаблоном — каноничный
   *  пример t.guidedDefaults; null — обычный сэмплинг */
  guidedOf?: (t: Template) => Fill | null,
): FillPick | null {
  const usesLessonWord = (fill: Fill): boolean =>
    Object.values(fill).some(
      (v) => !!v && typeof v === 'object' && lessonIds.has((v as Word).id),
    )
  // Ранг кандидата в группе: 👍 — 0, нейтральная — 1, ⭐ «уже выучил» — 2
  const rank = (key: string): number => (likedPhrases[key] ? 0 : starredPhrases[key] ? 2 : 1)
  // ФАЗА 1 — «урочные» шаблоны: ищем заливку СО СЛОВОМ УРОКА (перестаём,
  // когда найден кандидат лучше нейтральной). ФАЗА 2 — добор недостающих
  // групп на любых шаблонах. Посвящённые попытки надёжнее собирают
  // «урочный» кандидат: тема урока не выпадает только из-за неудачного
  // сэмплирования
  const TOPIC_ATTEMPTS = 14
  const EXTRA_ATTEMPTS = 8
  let fillWord: FillPick | null = null
  let fillWordRank = 3
  let lessonTpl: FillPick | null = null
  let lessonTplRank = 3
  let review: FillPick | null = null
  let reviewRank = 3
  const tryFill = (t: Template): void => {
    const pickVariant = (): PhraseKind =>
      variantOf ? variantOf(t) : t.variants[Math.floor(rand() * t.variants.length)]!
    // Опора новичка (план Фаза 4): первая встреча с шаблоном — каноничный
    // пример t.guidedDefaults; скрыт 👎 — обычный сэмплинг (пример не
    // должен отнимать попытку, когда его фраза в коллекции «не нравится»)
    let fill = guidedOf?.(t) ?? null
    let variant: PhraseKind | null = null
    if (fill) {
      variant = pickVariant()
      if (hiddenPhrases[normalizePhraseKey(t.render(fill, variant))]) {
        fill = null
        variant = null
      }
    }
    if (!fill) fill = sampleFill(t, allowed, rand)
    if (!fill) return
    if (!variant) variant = pickVariant()
    const key = normalizePhraseKey(t.render(fill, variant))
    if (hiddenPhrases[key]) return // 👎 — даже в запас не берём
    const r = rank(key)
    if (usesLessonWord(fill)) {
      if (r < fillWordRank) {
        fillWordRank = r
        fillWord = { fill, templateId: t.id, variant }
      }
    } else if (t.lesson === lesson) {
      if (r < lessonTplRank) {
        lessonTplRank = r
        lessonTpl = { fill, templateId: t.id, variant }
      }
    } else if (r < reviewRank) {
      reviewRank = r
      review = { fill, templateId: t.id, variant }
    }
  }
  const src1 = lessonTemplates.length ? lessonTemplates : templates
  for (let i = 0; i < TOPIC_ATTEMPTS && fillWordRank > 1; i++) {
    const t = src1[Math.floor(rand() * src1.length)]!
    // Если шаблон вообще может собрать «урочную» фразу — ищем внутри
    // него до трёх заливок: у шаблонов с редкими словами урока
    // «урочная» заливка выпадает лишь в ~15% сэмплов, и без добора
    // внутри шаблона тема урока терялась из-за неудачного сэмплинга
    for (let k = 0; k < 3 && fillWordRank > 1; k++) {
      tryFill(t)
    }
  }
  const src2 = templates
  for (let i = 0; i < EXTRA_ATTEMPTS && (!fillWord || !review); i++) {
    tryFill(src2[Math.floor(rand() * src2.length)]!)
  }
  // Жребий: ~LESSON_BUILD_SHARE упражнений — урок (приоритет фразе со
  // словом урока; шаблон урока без слов урока — запас), остальные —
  // обзор; когда одна из групп не собралась — берём что есть
  const topic = fillWord ?? lessonTpl
  return rand() < LESSON_BUILD_SHARE ? (topic ?? review) : (review ?? topic)
}

/** Шаблоны урока: принадлежат уроку (грамматическая тема), требуют его
 *  слова (requires) или держат слово в статическом пуле юнита */
function lessonFocusedTemplates(
  templates: Template[],
  lesson: number,
  lessonIds: Set<string>,
): Template[] {
  const unitTouchesLesson = (u: Unit): boolean =>
    Object.values(u).some(
      (v) => Array.isArray(v) && v.some(
        (x) => !!x && typeof x === 'object' && lessonIds.has((x as Word).id),
      ),
    )
  return templates.filter(
    (t) =>
      t.lesson === lesson ||
      t.requires.some((id) => lessonIds.has(id)) ||
      t.units.some(unitTouchesLesson),
  )
}

/**
 * Идентификаторы слов, укладывающиеся в диапазон уроков (maxLesson).
 * knownSet — просто набор id без урока, поэтому для строгих сценариев
 * (экзамен A1 не должен собирать фразы из выученных слов A2) урок
 * смотрится у слова через getWord. Без maxLesson — без изменений.
 */
function withinMaxLesson(ids: Iterable<string>, maxLesson?: number): string[] {
  if (maxLesson === undefined) return [...ids]
  return [...ids].filter((id) => (getWord(id)?.lesson ?? Infinity) <= maxLesson)
}

/**
 * Аудио с фразой для makeExercise: в практике по уроку — «урочная»
 * заливка (та же LESSON_BUILD_SHARE, что у сборок), в общей практике —
 * встречавшийся материал. null — фраза не собралась (мало материала):
 * вызывающий откатывается на аудио по слову.
 */
function makePhraseAudio(
  progress: Progress,
  known: Set<string>,
  opts: MakeExerciseOpts,
  rand: () => number,
): Exercise | null {
  const hiddenPhrases = progress.hiddenPhrases ?? {}
  const likedPhrases = progress.likedPhrases ?? {}
  const starredPhrases = progress.starredPhrases ?? {}
  if (opts.lesson && opts.lesson > 0) {
    // Слова урока участвуют в заливке, даже если ещё не набрали порог
    // «выучено»: практика по уроку закрепляет именно их (жалоба:
    // аудио-фразы собирали только старый материал, без слов урока).
    // Слова ДРУГИХ непройденных уроков по-прежнему не просачиваются
    const lessonIds = new Set(lessonPool(opts.lesson).map((w) => w.id))
    const allowed = allowedForLesson(progress, opts.lesson)
    const templates = buildableTemplates(progress, allowed, opts.maxLesson, opts.lesson, true)
    if (templates.length === 0) return null
    const lessonTemplates = lessonFocusedTemplates(templates, opts.lesson, lessonIds)
    const pick = pickLessonFill(
      templates, lessonTemplates, lessonIds, opts.lesson,
      hiddenPhrases, likedPhrases, starredPhrases, allowed, rand,
    )
    return pick ? phraseAudioExercise(pick.fill, pick.templateId, pick.variant, allowed, rand) : null
  }
  // Общая практика: встречавшийся материал — слова с попытками (уроки,
  // предыдущие сессии) + изученное (knownSet, «Уже знал»).
  // opts.maxLesson (если задан) режет и этот набор: экзамен A1 не должен
  // собирать фразы из слов A2, даже выученных
  const seen = seenWordsOf(progress, opts.maxLesson)
  const templates = buildableTemplates(progress, seen, opts.maxLesson, 0, true)
  for (let i = 0; i < 10; i++) {
    const t = templates[Math.floor(rand() * templates.length)]
    if (!t) break
    // Интерливинг: недавние шаблоны пропускаем до поздних попыток
    if (!templateInterleaved(t, opts.recentTemplates, i)) continue
    const fill = sampleFill(t, seen, rand)
    if (!fill) continue
    const variant = t.variants[Math.floor(rand() * t.variants.length)]
    // 👎 — скрытая фраза не показывается вовсе
    if (hiddenPhrases[normalizePhraseKey(t.render(fill, variant))]) continue
    const ex = phraseAudioExercise(fill, t.id, variant, seen, rand)
    if (ex) return ex
  }
  return null
}

/** Скрытое/коллекционное заполнение шаблона для генератора упражнений */
type FillPick = { fill: Fill; templateId: string; variant: 'aff' | 'neg' | 'yesno' | 'qw' }

/**
 * Сгенерировать случайное упражнение заданного типа.
 * Для «choice» направление ES→RU / RU→ES чередуется случайно.
 * opts.lesson — практика по конкретному уроку (закрепление).
 */
// ============================================================
// Исправление ошибочных фраз (см. progress-core.addPhraseFix):
// пользователь правит неудачную фразу генератора — здесь
// исправление применяется к каждому новому упражнению.
// ============================================================

/** Нормализация для сравнения текстов полей: регистр и пунктуация не важны */
function normText(s: string): string {
  return normalizePhraseKey(s)
}

/** Тексты полей упражнения, в которых живёт фраза, заменяются точным
 *  совпадением с исходником. Плитки пересобираются из исправленного
 *  текста (дистракторы сохраняются — они не мешают сборке). */
function replaceText(ex: Exercise, from: string, to: string): Exercise {
  const out: Exercise = { ...ex }
  if (!from || !to || from === to) return ex
  const fromNorm = normText(from)
  // Текстовые поля: точное совпадение или совпадение без пунктуации/регистра
  const swap = (s: string | undefined): string | undefined =>
    s === undefined || s === '' ? s : s === from || normText(s) === fromNorm ? to : s
  if (out.questionEs !== undefined) out.questionEs = swap(out.questionEs)
  if (out.questionRu !== undefined) out.questionRu = swap(out.questionRu)
  if (out.speak !== undefined) out.speak = swap(out.speak)
  if (out.answerEs !== undefined) out.answerEs = swap(out.answerEs)
  if (out.hint !== undefined) out.hint = swap(out.hint)
  if (out.explanation !== undefined) out.explanation = swap(out.explanation)
  // Варианты ответа (аудио/тест): замена + пересчёт индекса верного
  if (out.options.some((o) => o === from || normText(o) === fromNorm)) {
    const options = out.options.map((o) => (o === from || normText(o) === fromNorm ? to : o))
    const answerText = out.options[out.answerIndex]
    out.options = options
    const newIdx = options.findIndex((o) => o === to)
    // верный вариант заменился — индекс на его новое место;
    // заменился дистрактор — индекс не трогаем
    if (newIdx >= 0 && (answerText === from || normText(answerText) === fromNorm)) {
      out.answerIndex = newIdx
    }
  }
  // Плитки сборки: эталон пересобирается из исправленного текста
  const tilesMatch = out.answerTiles && normText(out.answerTiles.join(' ')) === fromNorm
  if (out.answerTiles && (out.answerTiles.join(' ') === from || tilesMatch)) {
    const newTiles = stripPunct(to)
    const oldSet = new Set(out.answerTiles.map((w) => w.toLowerCase()))
    // старые дистракторы остаются — лишняя похожая плитка не мешает
    const distractors = (out.tiles ?? []).filter((w) => !oldSet.has(w.toLowerCase()))
    out.answerTiles = newTiles
    out.tiles = shuffle([...newTiles.map((w) => w.toLowerCase()), ...distractors])
    // поэтапный режим и цвет плиток для новой фразы не пересчитать —
    // фиксированная фраза собирается в обычном режиме
    out.stages = undefined
    out.tileWords = undefined
  }
  // Ввод ответа (active/say без микрофона) и допустимые варианты
  if (out.typeAnswer !== undefined && normText(out.typeAnswer) === fromNorm) {
    out.typeAnswer = normText(to)
  }
  if (out.altTypeAnswers?.length) {
    out.altTypeAnswers = out.altTypeAnswers.map((a) => (normText(a) === fromNorm ? normText(to) : a))
  }
  if (out.altAnswers?.length) {
    out.altAnswers = out.altAnswers.map((a) => (normText(a) === fromNorm ? normText(to) : a))
  }
  return out
}

/**
 * Применить исправления фраз к упражнению: каждое сохранённое
 * исправление проверяется по текстам упражнения (испанская фраза
 * и перевод), совпавшие поля заменяются на верный вариант.
 * Вызывается в makeExercise — исправленные фразы показываются
 * исправленными во всех режимах практики.
 */
export function applyPhraseFixes(ex: Exercise, fixes: Record<string, PhraseFix> | undefined): Exercise {
  if (!fixes || Object.keys(fixes).length === 0) return ex
  // Ключ упражнения: нормализованные тексты обеих сторон (в «Сборке»
  // плитки бывают и испанской фразой, и переводом — смотря какое
  // приложение), пробуем оба ключа
  const esText = ex.answerTiles?.join(' ') ?? ex.answerEs ?? ex.questionEs ?? ex.speak ?? ''
  const ruText = ex.questionRu ?? ex.hint ?? (ex.answerIndex >= 0 ? ex.options[ex.answerIndex] : undefined) ?? ''
  const esKey = normalizePhraseKey(esText)
  const ruKey = normalizePhraseKey(ruText)
  const fix = (esKey && fixes[esKey]) || (ruKey && fixes[ruKey])
  if (!fix) return ex
  let out = ex
  if (fix.fixedEs) out = replaceText(out, fix.es, fix.fixedEs)
  if (fix.fixedRu) out = replaceText(out, fix.ru, fix.fixedRu)
  return out
}

export function makeExercise(
  kind: ExerciseKind,
  progress: Progress,
  rand: () => number = Math.random,
  opts: MakeExerciseOpts = {},
): Exercise | null {
  const ex = makeExerciseRaw(kind, progress, rand, opts)
  // Исправление ошибочных фраз: пользовательские правки применяются
  // к каждому упражнению (см. applyPhraseFixes)
  return ex ? applyPhraseFixes(ex, progress.phraseFixes) : ex
}

/**
 * Перестроить ТЕКУЩЕЕ упражнение-дрилл на новый способ ответа или ось
 * (реактивные чипы «Спряжений», запрос пользователя: «при выборе способа
 * ответа и выборе времени всё реактивно менялось»): тот же глагол, лицо
 * сохраняется — та же карточка «tú · preferir», другая форма/время.
 *
 * mode — новый способ ответа; axis — ось чипа ('mix' к этому моменту
 * уже развёрнут в конкретную ось показанного упражнения). Возвращает
 * null, если глагол не живёт на новой оси (императивной формы в данных
 * нет) — страница тогда берёт свежее упражнение выбранной оси.
 */
export function rebuildConjExercise(
  ex: Exercise,
  mode: import('./conj').ConjAnswerMode,
  axis: import('./conj').ConjAxis,
  progress: Progress,
  rand: () => number = Math.random,
  opts: MakeExerciseOpts = {},
): Exercise | null {
  if (ex.kind !== 'conj') return null
  const verb = getWord(ex.wordIds[0] ?? '')
  if (!verb || !verb.verb) return null
  // Лицо сохраняем (Conjugato: то же местоимение, другое время/способ);
  // императивная ось лица не показывает (форма одна) — undefined, и
  // conjExercise сам зафиксирует '2s'. С императивной на обычную — лицо
  // выбирается заново (старого нет)
  const person = ex.conjPerson
  // Пул — как у генерации (урок / слабые слова / общая практика),
  // с той же подменой на встречавшиеся глаголы в уроках без глаголов:
  // добивка дистракторов «выбрать» не шире материала сессии
  const pool = conjDrillPool(progress, opts)
  const otherVerbs = conjVerbsForAxis(pool, axis, opts.conjIrregular === true).filter(
    (w) => w.id !== verb.id,
  )
  const axes = conjAxesFor(opts.maxLesson ?? LESSONS.length).map((a) => a.id)
  return conjExercise(verb, axis, rand, mode, axes, otherVerbs, person)
}

function makeExerciseRaw(
  kind: ExerciseKind,
  progress: Progress,
  rand: () => number = Math.random,
  opts: MakeExerciseOpts = {},
): Exercise | null {
  const pool = pickPool(progress, opts.lesson, opts.pool, opts.maxLesson)
  if (pool.length === 0) return null
  // «Мешок без возврата»: пока есть слова, ещё не показанные в этой
  // сессии, выбираем только из них; повтор возможен, лишь когда мешок
  // исчерпан (второй круг) — при пуле от 10 слов повторов в сессии нет
  const bag = opts.usedWordIds?.size
    ? pool.filter((w) => !opts.usedWordIds!.has(w.id))
    : pool
  // Мешок пуст (все слова пула уже показаны) — второй круг: весь пул
  const source = bag.length ? bag : pool
  const word = source[Math.floor(rand() * source.length)]
  // Фронтир пользователя: варианты ответов не заходят в будущие уроки,
  // вопросительные слова — только изученные (knownSet, с «Уже выучил»)
  const known = knownSet(progress)
  const frontier = pool.reduce((m, w) => Math.max(m, w.lesson), 0)
  if (kind === 'choice') {
    const dir: WordChoiceDir = rand() < 0.5 ? 'es-ru' : 'ru-es'
    return wordChoiceExercise(word, ALL_WORDS, dir, rand, frontier, known)
  }
  if (kind === 'audio') {
    // АУДИО С ФРАЗАМИ: часть аудио-упражнений — целые фразы (услышь
    // фразу — выбери перевод), остальные — отдельные слова. В практике
    // по уроку фразы «урочные» с той же долей LESSON_BUILD_SHARE, что
    // и сборки. В режиме слабых слов (opts.pool) сессия словная — без
    // фраз. Фраза не собралась (мало материала) — откат на слово:
    // аудио-упражнение возвращается всегда
    if (!opts.pool && rand() < AUDIO_PHRASE_SHARE) {
      const phraseEx = makePhraseAudio(progress, known, opts, rand)
      if (phraseEx) return phraseEx
    }
    return audioExercise(word, ALL_WORDS, rand, frontier, known)
  }
  if (kind === 'active') {
    // Вводить можно не всё: формулы-конструкции («estar + герундий»)
    // исключаем; за несколько попыток ищем пригодное слово мешка
    let word2 = word
    for (let i = 0; i < 6 && !typeableWord(word2); i++) {
      word2 = source[Math.floor(rand() * source.length)]!
    }
    if (!typeableWord(word2)) return null
    return activeExercise(word2, rand)
  }
  if (kind === 'conj') {
    // ДРИЛЛ СПРЯЖЕНИЙ («Спряжения», по мотивам Conjugato): пул —
    // встречавшиеся ГЛАГОЛЫ того же мешка, ось — выбранная чипом или
    // любая доступная уровню («микс»). В режиме урока без глаголов
    // (грамматические волны 74/75/77–78) conjDrillPool подставляет
    // встречавшиеся глаголы уроков до него. Императивные оси живут
    // только на глаголах с хранимыми формами (урок 33+); если на оси
    // пула нет (уровень не дошёл / фильтр неправильных выхолостил ось)
    // — за 6 попыток пробуем другие оси, иначе null → откат на тест-выбор
    const verbs = conjDrillPool(progress, opts).filter((w) => w.pos === 'verb' && w.verb)
    if (!verbs.length) return null
    const vbag = opts.usedWordIds?.size
      ? verbs.filter((w) => !opts.usedWordIds!.has(w.id))
      : verbs
    const vsource = vbag.length ? vbag : verbs
    const axes = conjAxesFor(opts.maxLesson ?? LESSONS.length)
    const axisIds = axes.map((a) => a.id)
    const wanted: import('./conj').ConjAxis[] =
      opts.conjAxis && opts.conjAxis !== 'mix'
        ? [opts.conjAxis]
        : axes.map((a) => a.id)
    // Целевая сессия «Ошибок по временам» (?pool=conj-weak): жребий оси —
    // из мешка слабых осей, вес — число неразобранных ошибок (что хуже,
    // спрашивается чаще; кэп 6 — одна ось не глушит остальные). Явно
    // выбранная чипом ось важнее взвешивания (сессия по времени X —
    // значит X). Все ошибки разобраны — обычный равномерный выбор
    const weakBag: import('./conj').ConjAxis[] =
      opts.conjWeak && wanted.length > 1
        ? axes.flatMap((a) => {
            const n = Math.min(progress.conjAxes?.[a.id]?.unresolved ?? 0, 6)
            return Array.from({ length: n }, () => a.id)
          })
        : []
    const axisBag = weakBag.length ? weakBag : wanted
    for (let i = 0; i < 6; i++) {
      const axis = axisBag[Math.floor(rand() * axisBag.length)]
      if (!axis) break
      const compat = conjVerbsForAxis(vsource, axis, opts.conjIrregular === true)
      if (!compat.length) continue
      const verb = compat[Math.floor(rand() * compat.length)]!
      // otherVerbs — добивка дистракторов режима «выбрать» на императивных
      // осях (у одного глагола там 1–2 формы): только глаголы ТОЙ ЖЕ оси
      return conjExercise(
        verb,
        axis,
        rand,
        opts.conjMode ?? 'type',
        axisIds,
        compat.filter((w) => w.id !== verb.id),
      )
    }
    return null
  }
  // build / say — только фразы. «Сборка фразы» — плитки, «Скажи то же
  // самое» — произнести фразу голосом (промпт на русском). Отбор
  // материала общий: ОБЩАЯ ПРАКТИКА — закрепление: фразы собираются
  // ТОЛЬКО из материала, который пользователь уже встречал (слова с
  // ответами из уроков и практики) или изучил (knownSet, «Уже знал»).
  // Слова будущих уроков, которых пользователь ещё не видел, во фразы
  // не попадают — раньше движок «расширял уровень» вверх по урокам,
  // и в практику просачивались незнакомые слова. Если на встречавшемся
  // материале фразы ещё не собираются (первые два урока — местоимения
  // и артикли), makeExercise вернёт null: practice.vue откатится на
  // тест-выбор по словам, а плитки «Сборки» появятся после урока 3.
  //
  // Фразы, отмеченные «уже выучил», пропускаем: пробуем другие заполнения
  // шаблона, а отмеченную держим как запасную (если другого материала нет).
  // Приоритет: 👍 «нравится» (личная коллекция — показывать чаще) →
  // нейтральная → «уже выучил» (запас). 👎 «не нравится» — НЕ показываем
  // вовсе: заполнение с такой фразой пропускаем без запасной.
  // ПРАКТИКА ПО УРОКУ — во фразах изученные слова + слова самого урока
  // (их и закрепляем; неизученные слова ДРУГИХ уроков не просачиваются).
  // Если даже с словами урока фразы не собираются (первые два урока —
  // местоимения и артикли) — сборки нет: practice.vue откатывается на
  // тест-выбор по словам.
  const hiddenPhrases = progress.hiddenPhrases ?? {}
  const likedPhrases = progress.likedPhrases ?? {}
  const starredPhrases = progress.starredPhrases ?? {}
  // «Скажи то же самое»: тот же отбор фраз, но упражнение для голоса
  const sayMode = kind === 'say'
  if (opts.lesson && opts.lesson > 0) {
    // Слова урока участвуют в сборке, даже если ещё не набрали порог
    // «выучено»: практика по уроку закрепляет именно их. Жалоба:
    // «в Практике по уроку только Тест-выбор использует слова и тему
    // из урока» — заливка сэмплировалась только из выученных слов, и
    // урок 21 «Еда и напитки I» собирал фразы без единого слова урока.
    // Остальные слова — только изученные: слова будущих уроков
    // по-прежнему не просачиваются (гарантия «закрепление, не вперед»).
    // Долю «урочных» сборок ведёт pickLessonFill (LESSON_BUILD_SHARE)
    const lessonIds = new Set(lessonPool(opts.lesson).map((w) => w.id))
    const allowed = allowedForLesson(progress, opts.lesson)
    const templates = buildableTemplates(progress, allowed, opts.maxLesson, opts.lesson, true)
    if (templates.length === 0) return null
    const knownMaxLesson = ALL_WORDS.filter((w) => known.has(w.id)).reduce(
      (m, w) => Math.max(m, w.lesson), 0,
    )
    const lessonTemplates = lessonFocusedTemplates(templates, opts.lesson, lessonIds)
    // Пошаговая сложность (план Фаза 1): утверждение → отрицание → вопрос —
    // уровень шаблона считается из верных сборок (progress.phrases)
    const variantOf = (t: Template) => pickBuildVariant(t, progress, rand)
    // Опора новичка (план Фаза 4): первая встреча с шаблоном — каноничный пример
    const guidedOf = guidedFillFor(progress)
    const picked = pickLessonFill(
      templates, lessonTemplates, lessonIds, opts.lesson,
      progress.hiddenPhrases ?? {}, progress.likedPhrases ?? {}, progress.starredPhrases ?? {},
      allowed, rand, variantOf,
      (t) => guidedOf(t, allowed, rand),
    )
    return picked
      ? sayMode
        ? sayExercise(picked.fill, picked.templateId, picked.variant, rand, Math.max(knownMaxLesson, opts.lesson), allowed)
        : buildExercise(picked.fill, picked.templateId, picked.variant, rand, Math.max(knownMaxLesson, opts.lesson), allowed, opts.staged === true)
      : null
  }
  let fallback: FillPick | null = null
  let likedFallback: FillPick | null = null
  // Встречавшийся материал: слово с хотя бы одной попыткой (урок или
  // практика) + изученное. Неизученные вопросительные слова в seen не
  // попадают сами — их просто не было в ответах пользователя.
  // opts.maxLesson режет диапазон (экзамен A1: фразы только из уроков 1–39)
  const seen = seenWordsOf(progress, opts.maxLesson)
  // Шаблоны, в которых собирается хотя бы одна фраза из встречавшихся слов
  // (кэш: фильтр countTemplate — самая дорогая часть генерации, см. выше)
  const templates = buildableTemplates(progress, seen, opts.maxLesson, 0, true)
  // Пошаговая сложность (план Фаза 1): утверждение → отрицание → вопрос —
  // уровень шаблона считается из верных сборок (progress.phrases)
  const variantOf = (t: Template) => pickBuildVariant(t, progress, rand)
  // Опора новичка (план Фаза 4): первая встреча с шаблоном — каноничный пример
  const guidedOf = guidedFillFor(progress)
  // Целевая сессия «Фразы к повторению» (?pool=phrase-review, план слой E):
  // сборки ТОЛЬКО из просроченных по SM-2 пар «шаблон × вариант». Ничего
  // не просрочено — null: сессия заканчивается, не переключаясь на общий
  // материал (фолбэк на тест-выбор в nextExercise отключён для этого режима)
  if (opts.phraseReview) {
    const due = phraseReviewPick(progress, seen, rand)
    if (!due) return null
    return sayMode
      ? sayExercise(due.fill, due.templateId, due.variant, rand, frontier, seen)
      : buildExercise(due.fill, due.templateId, due.variant, rand, frontier, seen, opts.staged === true)
  }
  for (let i = 0; i < 10; i++) {
    if (templates.length === 0) break
    const t = templates[Math.floor(rand() * templates.length)]
    // Интерливинг: две соседние фразы сессии — из разных шаблонов
    // (первые попытки недавние пропускаем; при бедном материале — смиряемся)
    if (!templateInterleaved(t, opts.recentTemplates, i)) continue
    // Опора новичка (план Фаза 4): первая встреча с шаблоном — каноничный
    // пример t.guidedDefaults; скрыт 👎 — обычный сэмплинг (пример не
    // должен отнимать попытку, когда его фраза в коллекции «не нравится»)
    let fill = guidedOf(t, seen, rand)
    let kind2: PhraseKind | null = fill ? variantOf(t) : null
    if (fill && kind2 && hiddenPhrases[normalizePhraseKey(t.render(fill, kind2))]) {
      fill = null
      kind2 = null
    }
    if (!fill) fill = sampleFill(t, seen, rand)
    if (!fill) continue
    if (!kind2) kind2 = variantOf(t)
    const key = normalizePhraseKey(t.render(fill, kind2))
    // 👎 — скрытая фраза не показывается вовсе
    if (hiddenPhrases[key]) continue
    // 👍 — коллекция: показываем сразу, это приоритет
    if (likedPhrases[key]) {
      if (!likedFallback) likedFallback = { fill, templateId: t.id, variant: kind2 }
      continue
    }
    if (starredPhrases[key]) {
      // ⭐ «уже выучил»: держим первую как запасную (если другого материала
      // нет — вернём её), повторные звёздные сэмплы тоже пропускаем.
      // Раньше проверка `!fallback && starredPhrases[key]` при уже
      // установленной запасной проваливалась дальше, и повторно
      // выпавшая помеченная фраза возвращалась как «нейтральная»
      // (флейк теста + помеченные фразы приходили снова)
      if (!fallback) fallback = { fill, templateId: t.id, variant: kind2 }
      continue
    }
    // нейтральная фраза — обычный путь (лучше запасной «уже выучил»)
    return sayMode
      ? sayExercise(fill, t.id, kind2, rand, frontier, seen)
      : buildExercise(fill, t.id, kind2, rand, frontier, seen, opts.staged === true)
  }
  const picked = likedFallback ?? fallback
  return picked
    ? sayMode
      ? sayExercise(picked.fill, picked.templateId, picked.variant, rand, frontier, seen)
      : buildExercise(picked.fill, picked.templateId, picked.variant, rand, frontier, seen, opts.staged === true)
    : null
}

/**
 * Микро-объяснения шаблона по ключу фразы (продуктивный провал):
 * «Сборка фразы» показывает правило частой ошибки ЭТОГО шаблона
 * (errorRules из schema) при неверной сборке — тип ошибки определяет
 * detectErrorKind (diff-hint). undefined — у шаблона нет правил.
 */
export function errorRulesForPhrase(
  phraseKey: string | undefined,
): Record<string, string> | undefined {
  if (!phraseKey) return undefined
  const first = phraseKey.indexOf('|')
  if (first <= 0) return undefined
  return templateById(phraseKey.slice(0, first))?.errorRules
}

/** Шаблон фразы по ключу (templateId|indexes|kind): для адаптивных
 *  схем концептов — резолвер схемы по контрастной группе шаблона */
export function templateOfPhrase(
  phraseKey: string | undefined,
): import('./phrases/schema').Template | undefined {
  if (!phraseKey) return undefined
  const first = phraseKey.indexOf('|')
  return first > 0 ? templateById(phraseKey.slice(0, first)) : undefined
}

/** Времена шаблона на линии времени (null — шаблон вне шкалы):
 *  подсветка в разборе ошибки формы глагола — «вот где indefinido» */
export function tenseOfPhrase(
  phraseKey: string | undefined,
): import('./phrases/schema').TenseId[] | null {
  const tpl = templateOfPhrase(phraseKey)
  return tpl?.tense && tpl.tense.length ? tpl.tense : null
}

/** Записать ответ в прогресс: возвращает слова, которые стали выученными.
 *  errorKind — тип ошибки сборки (detectErrorKind в QuizBuild): попадает
 *  в лог ошибок (progress.errorLog) — источник адаптивных схем концептов */
export function recordAnswer(
  progress: Progress,
  ex: Exercise,
  correct: boolean,
  now: number = Date.now(),
  errorKind?: import('./phrases/schema').ErrorKind,
): Word[] {
  const newlyKnown: Word[] = []
  for (const id of ex.wordIds) {
    const wp = progress.words[id] ?? { correct: 0, wrong: 0 }
    if (correct) {
      wp.correct++
      // Верный ответ ОТРАБАТЫВАЕТ все ошибки слова разом (запрос
      // пользователя: «ошибок: 32 — это что, тренировать слово 32 раза?
      // Столько повторов не нужно для усвоения» и позже: «слова в разделе
      // Слабые слова не уменьшаются, даже если я выполнил тренировку
      // слабых»). Счётчик wrong — НЕРАЗОБРАННЫЕ ошибки, а не план
      // повторений: один верный ответ закрывает их все — слово сразу
      // выходит из «Слабых слов» (подсказка раздела обещает ровно это);
      // гашение по одной ошибке (wrong--) оставляло слово с накопленным
      // счётчиком в списке на десятки повторов. Новый промах снова
      // увеличивает счётчик. Суммарный answers.wrong не трогаем — он
      // исторический; SRS ведёт свой график повторений и от wrong
      // не зависит
      wp.wrong = 0
    } else wp.wrong++
    // Верный ответ фиксирует «известность»; неверный не сбрасывает её
    if (correct && wp.correct >= KNOWN_THRESHOLD && !wp.knownAt) {
      wp.knownAt = now
      try {
        newlyKnown.push(getWord(id))
      } catch {
        // слово могло быть удалено — пропускаем
      }
    }
    progress.words[id] = wp
  }
  if (correct) progress.answers.correct++
  else progress.answers.wrong++
  if (ex.phraseKey) {
    const pp = progress.phrases[ex.phraseKey] ?? { practiced: 0, correct: 0 }
    pp.practiced++
    if (correct) pp.correct++
    progress.phrases[ex.phraseKey] = pp
    // SM-2 (план слой E): расписание повторения фразы. Верно — интервал
    // 1 → 6 → reps·ease дней (ease +0.1, кэп 2.8); неверно — срок = сейчас
    // (фраза вернётся в целевой сессии ?pool=phrase-review сегодня же).
    // Гранулярность — та же, что у счётчиков phrases: «шаблон × вариант»
    const prev = progress.phraseReviews?.[ex.phraseKey]
    const next = phraseReviewNext(prev ?? phraseReviewInit(now), correct, now)
    progress.phraseReviews = { ...(progress.phraseReviews ?? {}), [ex.phraseKey]: next }
  }
  // Лог ошибок (план, слой A/D): неверный ответ на фразовое упражнение —
  // событие «шаблон × тип ошибки × время». Две ошибки ПОДРЯД в одном
  // шаблоне (shouldShowConceptSchema) показывают в разборе SVG-схему
  // концепта: ser/estar «ядро/оболочка», времена — «фон и точка»
  if (!correct && ex.phraseKey) {
    const tid = ex.phraseKey.slice(0, ex.phraseKey.indexOf('|'))
    if (tid) {
      progress.errorLog = pushErrorLog(progress.errorLog, {
        templateId: tid,
        errorType: errorKind ?? 'other',
        ts: now,
      })
    }
  }
  // «Спряжения»: статистика по осям (временам) — id оси → счётчики.
  // correct/wrong — вся история (рейтинг «какие времена чаще ошибаются»
  // в разделе «Ошибки по временам» на «Повторении»); unresolved —
  // неразобранные ошибки в духе «Слабых слов»: верный ответ снимает
  // их РАЗОМ — время выходит из списка слабых осей и из целевой
  // сессии ?pool=conj-weak (подсказка раздела обещает ровно это)
  if (ex.kind === 'conj' && ex.conjAxis) {
    const st = progress.conjAxes?.[ex.conjAxis] ?? { correct: 0, wrong: 0, unresolved: 0 }
    if (correct) {
      st.correct++
      st.unresolved = 0
    } else {
      st.wrong++
      st.unresolved++
    }
    progress.conjAxes = { ...(progress.conjAxes ?? {}), [ex.conjAxis]: st }
  }
  return newlyKnown
}
