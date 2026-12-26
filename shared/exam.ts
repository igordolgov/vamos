// ============================================================
// shared/exam.ts — экзамен-режим (/exam): реестр экзаменов и пул.
//
// Строгая проверка уровня: 20 вопросов из ПОЙДЕННОГО материала
// (слова и фразы уроков, которые пользователь уже встречал),
// льготы практики отключены:
// — одна попытка на вопрос (нет круга «повторение ошибок»);
// — нет адаптивной сложности (после двух ошибок не упрощаем);
// — нет XP за ответ, прогресс слов и дневная цель не трогаются
//   (экзамен — измерение, а не учёба);
// — нет «Скажи вслух»: микрофон зависит от окружения и браузера —
//   в экзамене это несправедливый фактор.
//
// Результат — процент верных (см. exam-core.ts); порог сдан →
// бейдж + разовый бонус XP. Пытаться можно сколько угодно:
// лучший результат сохраняется.
// ============================================================

import type { Progress, Word } from './types'
import { isWordKnown, KNOWN_THRESHOLD } from './types'
import { levelMaxLesson, LEVEL_ORDER, getLesson, type LevelId } from './data/lessons'
import { practicePool } from './practice'
import type { Exercise, ExerciseKind } from './practice'
import { ALL_WORDS, WORDS_BY_ID, wordsByLesson } from './data/words'
import { knownSet, starWord } from './progress-core'

// Чистая арифметика попыток — из лёгкого ядра (re-export для страниц:
// они импортируют одним модулем и не думают, где что лежит)
export {
  EXAM_QUESTIONS,
  EXAM_PASS_PERCENT,
  EXAM_BONUS_XP,
  EXAM_TIME_LIMITS,
  EXAM_TIME_DEFAULT_SEC,
  EXAM_TIMEOUT_NEXT_MS,
  examPercent,
  applyExamResult,
  mergeExamRecords,
  type ExamId,
  type ExamOutcome,
} from './exam-core'

import { EXAM_QUESTIONS, EXAM_BONUS_XP } from './exam-core'
import type { ExamId } from './exam-core'

/** Минимум материала в пуле: меньше — экзамен не показываем,
 *  иначе 20 вопросов выроются из дюжины слов и процент ничего
 *  не измерит */
export const EXAM_MIN_POOL = 30

/** Определение одного экзамена */
export interface ExamDef {
  id: ExamId
  /** Уровень, который подтверждает экзамен */
  level: LevelId
  /** Разовый бонус XP за ПЕРВУЮ сдачу (addXp учитывает бустер ×2) */
  bonusXp: number
}

/** Экзамены приложения (порядок = порядок в меню). B1/B2 добавляются
 *  сюда одной строкой + ключи i18n exam.b1/exam.b2, когда материал
 *  уровней наполнен (пул EXAM_MIN_POOL не соберётся — карточку не показываем) */
export const EXAMS: ExamDef[] = [
  // A1: уроки 1–39 — базовый словарь и настоящее время
  { id: 'a1', level: 'a1', bonusXp: EXAM_BONUS_XP.a1 },
  // A2: весь курс (1–80) — прошедшее, условное, императив; кумулятивно:
  // итоговый экзамен проверяет и материал A1
  { id: 'a2', level: 'a2', bonusXp: EXAM_BONUS_XP.a2 },
]

/** Бонус XP за первую сдачу конкретного экзамена */
export function examBonusXp(examId: ExamId): number {
  return EXAM_BONUS_XP[examId] ?? 0
}

/** Описание экзамена по id */
export function examDef(id: string): ExamDef | undefined {
  return EXAMS.find((e) => e.id === id)
}

/**
 * Пул экзамена: слова диапазона уровня, которые пользователь УЖЕ
 * встречал (уроки, практика) или выучил. Незнакомые слова будущих
 * уроков не спрашиваем — экзамен меряет пройденное, а не «вперед».
 * Для A1 — только уроки 1–39; для A2 — весь курс (кумулятивно).
 */
export function examPool(progress: Progress, examId: ExamId): Word[] {
  const def = examDef(examId)
  if (!def) return []
  const max = levelMaxLesson(def.level)
  // practicePool уже даёт «встречавшийся материал» (в процессе +
  // выученное), но «выученное» не ограничивает уроками — слова A2
  // просочились бы в экзамен A1. Фильтруем диапазон сами
  return practicePool(progress, max).filter((w) => w.lesson <= max)
}

/** Результат гейта экзамена */
export interface ExamGate {
  /** Экзамен можно сдавать */
  ok: boolean
  /** Слов в пуле (для сообщений) */
  count: number
  /** Причина отказа: пусто / мало материала / уровень экзамена не включён */
  reason?: 'empty' | 'few' | 'level'
}

/** Гейт экзамена: достаточно ли материала (и включён ли уровень экзамена).
 *  Сравнение LEVEL_ORDER (не строк!): пользователь уровня b1 продолжает
 *  видеть экзамен a2 — тот ниже по курсу; экзамен выше активного уровня
 *  заперт, пока уровень не включён на странице уроков */
export function examGate(progress: Progress, examId: ExamId): ExamGate {
  const def = examDef(examId)
  if (!def) return { ok: false, count: 0, reason: 'empty' }
  // Экзамен подтверждает свой уровень — сам уровень должен быть
  // включён на странице уроков (settings.level), иначе сдача «на бумаге»
  const active = progress.settings.level ?? 'a1'
  if (LEVEL_ORDER[def.level] > LEVEL_ORDER[active]) {
    return { ok: false, count: 0, reason: 'level' }
  }
  const count = examPool(progress, examId).length
  if (count === 0) return { ok: false, count, reason: 'empty' }
  if (count < EXAM_MIN_POOL) return { ok: false, count, reason: 'few' }
  return { ok: true, count }
}

/**
 * Набор типов вопросов экзамена: фиксированная смесь БЕЗ адаптивности —
 * каждый тип представлен в каждой попытке. «Скажи вслух» исключён
 * (микрофон — несправедливый фактор: шум, браузер, права).
 * Раскладка на 20: выбор 6, сборка 6, аудио 4, ввод 4.
 */
export function examKindBag(rand: () => number = Math.random): ExerciseKind[] {
  const bag: ExerciseKind[] = [
    ...Array<ExerciseKind>(6).fill('choice'),
    ...Array<ExerciseKind>(6).fill('build'),
    ...Array<ExerciseKind>(4).fill('audio'),
    ...Array<ExerciseKind>(4).fill('active'),
  ]
  // Fisher–Yates на месте
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[bag[i], bag[j]] = [bag[j]!, bag[i]!]
  }
  return bag
}

/** Есть ли хоть какой-то сдабываемый экзамен (карточка на дашборде) */
export function hasExamMaterial(progress: Progress): boolean {
  return EXAMS.some((e) => examGate(progress, e.id).ok)
}

/**
 * Урок упражнения (для разбора попытки по темам — по мотивам
 * Полиглота, где экзамен показывает оценку по каждому уроку).
 * Фраза смешивает слова разных уроков — берём МАКСИМАЛЬНЫЙ: тема
 * фразы всегда моложе своих слов (шаблон урока N живёт на словаре
 * 1–N), поэтому старший урок слова — честный прокси темы вопроса.
 * Для словного упражнения это точный номер урока.
 */
export function exerciseLesson(ex: Exercise): number {
  let lesson = 0
  for (const id of ex.wordIds) {
    const w = WORDS_BY_ID[id]
    if (w && w.lesson > lesson) lesson = w.lesson
  }
  return lesson
}

/** Слагаемое разбора: урок → верных/неверных в этой попытке */
export interface ExamLessonStat {
  lesson: number
  correct: number
  wrong: number
}

/**
 * Разбор попытки по урокам: только темы с ошибками, отсортированные
 * по числу промахов (сверху — то, что стоит потренировать перед
 * пересдачей). Чистые темы не показываем: они не требуют действия.
 */
export function examLessonBreakdown(stats: Record<number, { correct: number; wrong: number }>): ExamLessonStat[] {
  return Object.entries(stats)
    .map(([n, s]) => ({ lesson: Number(n), correct: s.correct, wrong: s.wrong }))
    .filter((s) => s.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong || b.lesson - a.lesson)
}

// ============================================================
// ЗАЧЁТ ПО УРОКУ (/exam?lesson=N) — «перепрыгнуть урок с проверкой».
// Запрос пользователя: «кнопка отметить все слова урока выученными?
// Или экзамен на эти слова? Или хотя бы предупредить, что было в уроке».
// Здесь все три: зачёт спрашивает слова И фразы урока (правила тоже
// спросятся), сдача (80%) отмечает незнакомые слова «Уже знал», а
// карточка зачёта заранее объясняет, что в уроке и что произойдёт.
// ============================================================

/**
 * Пул зачёта: ВСЕ слова урока, включая ещё не встречавшиеся — зачёт,
 * в отличие от экзамена уровня, проверяет знание ВПЕРЁД: человек
 * заявляет «этот урок я знаю» и доказывает это.
 */
export function lessonTestWords(lesson: number): Word[] {
  return getLesson(lesson) ? wordsByLesson(lesson) : []
}

/** Гейт зачёта */
export interface LessonTestGate {
  /** Зачёт имеет смысл: урок существует и есть незнакомые слова */
  ok: boolean
  /** Незнакомых слов урока (ровно их зачёт и отметит при сдаче) */
  unknown: number
  /** Всего слов урока */
  total: number
}

/**
 * Гейт зачёта: все слова известны — отмечать нечего, зачёт бессмыслен
 * (карточка объясняет это вместо кнопки старта).
 */
export function lessonTestGate(progress: Progress, lesson: number): LessonTestGate {
  const words = lessonTestWords(lesson)
  const known = knownSet(progress)
  const unknown = words.filter((w) => !known.has(w.id))
  return { ok: words.length > 0 && unknown.length > 0, unknown: unknown.length, total: words.length }
}

/**
 * Отметить все НЕИЗВЕСТНЫЕ слова урока «Уже знал» (звёздочка — тот же
 * механизм, что кнопка «Уже знал» на странице «Слова»: слово идёт в
 * knownSet, включается во фразы, SRS его не спрашивает). Уже звёздные
 * и выученные порогом не считаются: повторная сдача зачёта не надувает
 * счётчик. Возвращает только что помеченные слова.
 */
export function markLessonKnown(progress: Progress, lesson: number, now: number = Date.now()): Word[] {
  const marked: Word[] = []
  for (const w of lessonTestWords(lesson)) {
    if (isWordKnown(progress.words[w.id])) continue
    starWord(progress, w.id, now)
    marked.push(w)
  }
  return marked
}

/**
 * Синтетический прогресс для ГЕНЕРАЦИИ зачёта: сдавая зачёт по уроку N,
 * человек заявляет знание материала ДО урока включительно — поэтому
 * слова префикса 1–N считаются встречавшимися и известными. Без этого
 * сборка фраз на чистом прогрессе не собирается вовсе: в allowed были
 * бы только слова урока, а без связок ранних уроков (артикли,
 * местоимения) испанская фраза не синтезируется. Приоритет урочных
 * заливок держит pickLessonFill (LESSON_BUILD_SHARE) — сборки остаются
 * на материале урока, префикс — только связки и обзор.
 * Прогресс живёт ТОЛЬКО в генераторе: статистика слов в зачёте не
 * пишется (экзамен — измерение, а не учёба), синтетические счётчики
 * в реальный прогресс не попадают.
 */
export function lessonTestProgress(base: Progress, lesson: number): Progress {
  const synthetic: Progress = { ...base, words: { ...base.words } }
  for (const w of ALL_WORDS) {
    if (w.lesson <= lesson && !synthetic.words[w.id]) {
      synthetic.words[w.id] = { correct: KNOWN_THRESHOLD, wrong: 0 }
    }
  }
  return synthetic
}
