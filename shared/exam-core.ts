// ============================================================
// shared/exam-core.ts — чистая логика экзамена без словаря.
//
// Отдельный модуль, чтобы лёгкие импортеры (useProgress.ts,
// mergeProgress) не тянули движок практики и словарь: здесь
// только арифметика попыток — результат, порог, слияние при синке.
// Реестр экзаменов и пул материала — в shared/exam.ts.
// ============================================================

import type { ExamResult, Progress } from './types'

/** Вопросов в экзамене (фиксированная длина — честный порог в процентах) */
export const EXAM_QUESTIONS = 20

/** Порог сдачи: процент верных ответов */
export const EXAM_PASS_PERCENT = 80

/** Идентификатор экзамена */
export type ExamId = 'a1' | 'a2'

/**
 * Лимит времени на вопрос экзамена, секунды. Спокойный таймер:
 * лимит в 2–3 раза больше медианного времени ответа на знакомый
 * материал — цель не «подгонять», а мягко ограничивать зависание.
 * Опора: время узнавания слова у изучающих L2 — ~1,5–4 с
 * (de Groot & Poot, 1997; Kroll & Stewart), чтение промпта и
 * вариантов добавляет ещё ~3–5 с; производство (сборка фразы по
 * Левелту: мысль → форма → артикуляция) и набор с клавиатуры на
 * сенсорном экране (~150–250 мс/символ) заметно дольше. Время вышло —
 * вопрос засчитывается как неверный, показывается верный ответ, и
 * экзамен продолжается со следующим вопросом (пауза EXAM_TIMEOUT_NEXT_MS
 * — успеть прочитать и запомнить).
 */
export const EXAM_TIME_LIMITS: Record<'choice' | 'build' | 'audio' | 'active', number> = {
  // Узнавание (4 варианта): медиана ответа ~4–7 с → 15 с без давления
  choice: 15,
  // Аудио: прослушивание + возможный повтор + выбор перевода
  audio: 20,
  // Сборка фразы из плиток: производство, а не узнавание
  build: 30,
  // Ввод с клавиатуры: только набор 2–4 слов на мобильном ~10–15 с
  active: 35,
}

/** Страховочный лимит для типа без строки в таблице */
export const EXAM_TIME_DEFAULT_SEC = 30

/** Пауза после «время вышло» перед автопереходом, мс: за это время
 *  можно прочитать и запомнить верный ответ (попросил пользователь) */
export const EXAM_TIMEOUT_NEXT_MS = 3000

/**
 * Разовый бонус XP за ПЕРВУЮ сдачу экзамена (добавляет useProgress
 * через addXp — бустер ×2 учитывается). Здесь, а не в exam.ts,
 * чтобы лёгкие импортеры не тянули словарь ради двух констант.
 */
export const EXAM_BONUS_XP: Record<ExamId, number> = {
  a1: 100,
  a2: 150,
}

/** Процент верных ответов попытки (0..100, округление к ближайшему) */
export function examPercent(correct: number, wrong: number): number {
  const total = correct + wrong
  if (total <= 0) return 0
  return Math.round((correct / total) * 100)
}

/** Исход попытки: сдан ли порог и открыт ли он впервые */
export interface ExamOutcome {
  /** Порог взят этой попыткой */
  passed: boolean
  /** Порог взят впервые (бонус XP начисляется только за неё) */
  firstPass: boolean
  /** Новый лучший результат (попытка побила прежний best) */
  newBest: boolean
  /** Сколько XP начислено (0 — порог не взят или уже был сдан) */
  bonusXp: number
}

/**
 * Записать попытку в прогресс (мутирует). best — максимум, attempts —
 * счётчик, ts — последняя попытка, passedAt — первая сдача.
 * Попытки не «отчисляют»: лучший результат сохраняется навсегда.
 */
export function applyExamResult(
  progress: Progress,
  examId: ExamId,
  percent: number,
  now: number,
  bonusXp: number,
): ExamOutcome {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)))
  const passed = clamped >= EXAM_PASS_PERCENT
  const rec: ExamResult = progress.exams?.[examId] ?? { best: 0, ts: now, attempts: 0 }
  const firstPass = passed && rec.passedAt === undefined
  const newBest = clamped > rec.best
  const next: ExamResult = {
    best: Math.max(rec.best, clamped),
    ts: now,
    attempts: rec.attempts + 1,
    ...(rec.passedAt !== undefined ? { passedAt: rec.passedAt } : firstPass ? { passedAt: now } : {}),
  }
  progress.exams = { ...(progress.exams ?? {}), [examId]: next }
  return { passed, firstPass, newBest, bonusXp: firstPass ? bonusXp : 0 }
}

/**
 * Записать попытку ЗАЧЁТА ПО УРОКУ (/exam?lesson=N) — «перепрыгнуть
 * урок с проверкой» (запрос пользователя: кнопка «отметить все слова
 * урока выученными» или экзамен на эти слова; порог тот же — 80%).
 * Учёт попыток — как у экзамена уровня (best/attempts/ts/passedAt),
 * но XP-бонуса нет: награда зачёта — сам переход, отметку слов
 * («Уже знал») делает вызывающий код при firstPass (markLessonKnown
 * в exam.ts — там словарь).
 */
export function applyLessonTestResult(
  progress: Progress,
  lesson: number,
  percent: number,
  now: number,
): ExamOutcome {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)))
  const passed = clamped >= EXAM_PASS_PERCENT
  const key = String(lesson)
  const rec: ExamResult = progress.lessonTests?.[key] ?? { best: 0, ts: now, attempts: 0 }
  const firstPass = passed && rec.passedAt === undefined
  const newBest = clamped > rec.best
  const next: ExamResult = {
    best: Math.max(rec.best, clamped),
    ts: now,
    attempts: rec.attempts + 1,
    ...(rec.passedAt !== undefined ? { passedAt: rec.passedAt } : firstPass ? { passedAt: now } : {}),
  }
  progress.lessonTests = { ...(progress.lessonTests ?? {}), [key]: next }
  return { passed, firstPass, newBest, bonusXp: 0 }
}

/**
 * Слияние экзаменов при синке: best и attempts — максимум,
 * ts — позднее, passedAt — раннее (экзамен остаётся сданным,
 * даже если второе устройство ещё «не знает» о первой сдаче).
 */
export function mergeExamRecords(
  local: Record<string, ExamResult> = {},
  remote: Record<string, ExamResult> = {},
): Record<string, ExamResult> {
  const merged: Record<string, ExamResult> = { ...local }
  for (const [id, r] of Object.entries(remote)) {
    const l = merged[id]
    if (!l) {
      merged[id] = r
      continue
    }
    const passedAt = l.passedAt !== undefined && r.passedAt !== undefined
      ? Math.min(l.passedAt, r.passedAt)
      : (l.passedAt ?? r.passedAt)
    merged[id] = {
      best: Math.max(l.best, r.best),
      ts: Math.max(l.ts, r.ts),
      attempts: Math.max(l.attempts, r.attempts),
      ...(passedAt !== undefined ? { passedAt } : {}),
    }
  }
  return merged
}
