// ============================================================
// shared/phrases/review.ts — слой прогрессии и повторения фраз
// (фазы 3–4 сводного плана: SM-2 на уровне PhraseKey, прогресс
// шаблона для уровней 1–3 / masteryGate / карты задач, лог ошибок).
//
// Модуль ЛЁГКИЙ: импортирует только типы — может входить в любой
// чанк, который уже тянет Progress. Словарь и движок здесь не нужны:
// агрегация идёт по ключам progress.phrases (формат phraseKey —
// «templateId|indexes|kind», см. schema.phraseKey).
// ============================================================

import type { ErrorKind, PhraseKind } from './schema'

export type { ErrorKind, PhraseKind } from './schema'

// ============================================================
// SM-2 на уровне PhraseKey (план, слой E): расписание повторения
// отдельной ФРАЗЫ — не слова. Состояние хранится в прогрессе по
// ключу фразы; пока не подключено к «Повторению» (TODO фазы 3),
// типы и чистая логика готовы и покрыты тестами.
// ============================================================

/** Состояние повторения одной фразы (PhraseKey) */
export interface PhraseReviewState {
  /** Следующее повторение (epoch ms) */
  nextReview: number
  /** Фактор лёгкости SM-2 (2.5 по умолчанию; ошибка уменьшает) */
  ease: number
  /** Успешных повторений подряд */
  reps: number
  /** Сколько раз фраза была забыта */
  lapses: number
}

const DAY = 86_400_000

/** Минимальный/максимальный фактор лёгкости (классический SM-2) */
export const EASE_MIN = 1.3
export const EASE_MAX = 2.8

/** Начальное состояние новой фразы */
export function phraseReviewInit(now: number): PhraseReviewState {
  return { nextReview: now, ease: 2.5, reps: 0, lapses: 0 }
}

/**
 * Ключи фраз, СРОК которых наступил (nextReview <= now), по возрастанию
 * срока: сначала те, что просрочены сильнее (план, слой E — выборка
 * «к повторению» для раздела на «Повторении» и целевой сессии).
 * Ключи формата phraseKey — «templateId|indexes|kind».
 */
export function duePhraseKeys(
  store: Record<string, PhraseReviewState> | undefined,
  now: number,
): string[] {
  if (!store) return []
  const due: Array<{ key: string; nextReview: number }> = []
  for (const [key, st] of Object.entries(store)) {
    if (st.nextReview <= now) due.push({ key, nextReview: st.nextReview })
  }
  return due.sort((a, b) => a.nextReview - b.nextReview).map((d) => d.key)
}

/**
 * Следующее состояние по SM-2 (упрощение: качество ответа двоичное —
 * верно/неверно, как в остальной практике).
 * Верно: reps+1, интервал 1 → 6 → reps·interval·ease дней
 * (ease растёт на +0.1 за безошибочное повторение, кэп EASE_MAX).
 * Неверно: reps=0, lapses+1, ease −0.2 (пол EASE_MIN), повтор сразу.
 */
export function phraseReviewNext(state: PhraseReviewState, ok: boolean, now: number): PhraseReviewState {
  if (!ok) {
    return {
      nextReview: now,
      ease: Math.max(EASE_MIN, state.ease - 0.2),
      reps: 0,
      lapses: state.lapses + 1,
    }
  }
  const ease = Math.min(EASE_MAX, state.ease + 0.1)
  const reps = state.reps + 1
  const days = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(6 * Math.pow(ease, reps - 2))
  return { nextReview: now + days * DAY, ease, reps, lapses: state.lapses }
}

// ============================================================
// Прогресс шаблона (план, слой A): уровни 1–3 «утверждение →
// отрицание → вопрос», успехи и освоение — источник для точек
// прогресса на плитках, masteryGate и карты задач.
// ============================================================

/** Сколько верных сборок варианта открывают следующий уровень */
export const TEMPLATE_LEVEL_OK = 3

/** Порядок уровней: утверждение → отрицание → вопрос (KIND_ORDER) */
export const TEMPLATE_KIND_ORDER: PhraseKind[] = ['aff', 'neg', 'yesno']

/** Прогресс шаблона — агрегат по progress.phrases */
export interface TemplateProgress {
  templateId: string
  /** Верных сборок по вариантам (aff/neg/yesno) */
  correct: Record<PhraseKind, number>
  /** Всего попыток по вариантам */
  practiced: Record<PhraseKind, number>
  /** Открытый уровень 1–3 (сколько вариантов освоено, кэп 3) */
  level: 1 | 2 | 3
  /** Освоение 0..1: доля верных от порога уровня 3 (кэп 1) */
  mastery: number
}

/** Разобрать ключ фразы: «templateId|indexes|kind» → [templateId, kind] */
export function parsePhraseKey(key: string): { templateId: string; kind: PhraseKind } | null {
  const first = key.indexOf('|')
  const last = key.lastIndexOf('|')
  if (first <= 0 || last <= first) return null
  const kind = key.slice(last + 1) as PhraseKind
  if (!TEMPLATE_KIND_ORDER.includes(kind) && kind !== 'qw') return null
  return { templateId: key.slice(0, first), kind }
}

/**
 * Агрегат прогресса по шаблонам из progress.phrases. Ключей фраз у
 * давнего пользователя сотни — агрегация дешёвая (строки без словаря),
 * вызывать в computed.
 */
export function templateProgressOf(progress: {
  phrases: Record<string, { practiced: number; correct: number }>
}): Record<string, TemplateProgress> {
  const out: Record<string, TemplateProgress> = {}
  for (const [key, pp] of Object.entries(progress.phrases)) {
    const parsed = parsePhraseKey(key)
    if (!parsed) continue
    let tp = out[parsed.templateId]
    if (!tp) {
      tp = {
        templateId: parsed.templateId,
        correct: { aff: 0, neg: 0, yesno: 0, qw: 0 },
        practiced: { aff: 0, neg: 0, yesno: 0, qw: 0 },
        level: 1,
        mastery: 0,
      }
      out[parsed.templateId] = tp
    }
    tp.practiced[parsed.kind] = (tp.practiced[parsed.kind] ?? 0) + pp.practiced
    tp.correct[parsed.kind] = (tp.correct[parsed.kind] ?? 0) + pp.correct
  }
  // Уровень: варианты осваиваются по порядку aff → neg → yesno
  // (утверждение → отрицание → вопрос); qw не участвует —
  // вопросительные шаблоны без других вариантов остаются на уровне 1
  for (const tp of Object.values(out)) {
    let level = 1
    if ((tp.correct.aff ?? 0) >= TEMPLATE_LEVEL_OK) level = 2
    if (level === 2 && (tp.correct.neg ?? 0) >= TEMPLATE_LEVEL_OK) level = 3
    let okCount = 0
    for (const kind of TEMPLATE_KIND_ORDER) {
      okCount += Math.min(tp.correct[kind] ?? 0, TEMPLATE_LEVEL_OK)
    }
    tp.level = Math.min(3, level) as 1 | 2 | 3
    tp.mastery = Math.min(1, okCount / (TEMPLATE_LEVEL_OK * TEMPLATE_KIND_ORDER.length))
  }
  return out
}

// ============================================================
// Лог ошибок (план, слой A/D): события «шаблон × тип ошибки × время»
// — источник адаптивных схем (2 ошибки подряд в шаблоне с conceptId)
// и приоритизации разбора. Хранится в прогрессе ограниченно
// (последние N), пока — тип и хелперы.
// ============================================================

export interface ErrorLogEntry {
  templateId: string
  errorType: ErrorKind
  ts: number
}

/** Сколько последних ошибок хранить в прогрессе */
export const ERROR_LOG_MAX = 200

/** Добавить ошибку в лог (обрезка до ERROR_LOG_MAX) */
export function pushErrorLog(
  log: ErrorLogEntry[] | undefined,
  entry: ErrorLogEntry,
): ErrorLogEntry[] {
  const next = [...(log ?? []), entry]
  return next.length > ERROR_LOG_MAX ? next.slice(next.length - ERROR_LOG_MAX) : next
}

/**
 * Триггер адаптивной схемы (план, слой C, п.4.3): 2 ошибки одного
 * шаблона подряд (по времени, без чужих ошибок между ними).
 */
export function shouldShowConceptSchema(
  log: ErrorLogEntry[] | undefined,
  templateId: string,
): boolean {
  if (!log || log.length < 2) return false
  const tail = log.slice(-2)
  return tail[0]!.templateId === templateId && tail[1]!.templateId === templateId
}

// ============================================================
// Self-explanation (план, слой A/F; Chi): микровопрос «почему так»
// о СТРУКТУРЕ конструкции (не о конкретной фразе) после верной
// сборки — на 1-й, 3-й и 7-й верной сборке шаблона (интервальное
// повторение объяснения). Вопросы лежат в шаблоне (selfExplain из
// schema); показ идёт ТОЛЬКО после успеха: сначала результат —
// потом осмысление. Статистику вопрос не пишет — это рефлексия,
// а не оценка.
// ============================================================

/** Верные сборки шаблона, после которых показывается вопрос */
export const SELF_EXPLAIN_AT: number[] = [1, 3, 7]

/** Общее число верных сборок шаблона (по всем вариантам aff/neg/yesno/qw) */
export function templateBuildCount(tp: TemplateProgress): number {
  return (tp.correct.aff ?? 0) + (tp.correct.neg ?? 0) + (tp.correct.yesno ?? 0) + (tp.correct.qw ?? 0)
}

/**
 * Вопрос для показа после верной сборки: N-я верная сборка шаблона
 * (N ∈ SELF_EXPLAIN_AT) показывает вопрос списка по кругу (у шаблона
 * с одним вопросом все триггера дают его). Вне точек триггера
 * (0, 2, 4, 5… верных) — null: вопрос НЕ повторяется подряд.
 * Если счёт перескочил точку (массовое слияние устройств) — показ
 * пропускается: следующий триггер придёт на следующей точке.
 */
export function selfExplainFor<T extends { q: string; options: string[]; correct: number; why: string }>(
  items: readonly T[] | undefined,
  builds: number,
): T | null {
  if (!items?.length) return null
  const idx = SELF_EXPLAIN_AT.indexOf(builds)
  if (idx < 0) return null
  return items[idx % items.length] ?? null
}
