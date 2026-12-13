// ============================================================
// shared/pos-words.ts — слова кольца прогресса (дашборд).
//
// Клик по кольцу «Прогресс по частям речи» открывает список слов
// ТОЛЬКО этой части речи — ровно тот набор, который считается
// в кольце (known/total из progressByPos: тот же knownSet, те же
// слова). Слова сгруппированы по урокам: видно, в каком уроке
// какое слово изучается; у группы — счётчик «выучено / всего».
//
// Модуль лёгкий (словарь + заголовки уроков + knownSet, без
// фразового движка) — тянется только в чанк модалки и не попадает
// в стартовый бандл дашборда.
// ============================================================

import type { PartOfSpeech, Progress, Word } from './types'
import { ALL_WORDS } from './data/words'
import { getLesson } from './data/lessons'
import { knownSet } from './progress-core'

/** Статус слова в списке кольца */
export type PosWordStatus = 'known' | 'progress' | 'new'

/** Слово кольца со статусом изучения */
export interface PosWordItem {
  word: Word
  status: PosWordStatus
}

/** Слова одной части речи в пределах одного урока */
export interface PosWordGroup {
  /** Номер урока (Word.lesson) */
  lesson: number
  /** Заголовок урока (для строки «урок N · название») */
  titleRu: string
  titleEs: string
  /** Сколько слов группы выучено */
  known: number
  /** Слова группы в исходном порядке словаря */
  words: PosWordItem[]
}

/**
 * Слова части речи, сгруппированные по урокам (по возрастанию номеров
 * уроков; внутри урока — исходный порядок словаря, как на странице
 * урока). Статусы: known — порог верных ответов или «Уже знал»
 * (knownSet — тот же, что в кольце и фразах); progress — попытки были,
 * порога нет; new — не тронуто.
 */
export function posWordGroups(progress: Progress, pos: PartOfSpeech): PosWordGroup[] {
  const known = knownSet(progress)
  // Словарь упорядочен по частям речи (не по урокам), поэтому собираем
  // в Map по номерам уроков и обходим уроки по возрастанию номеров
  const byLesson = new Map<number, PosWordItem[]>()
  for (const w of ALL_WORDS) {
    if (w.pos !== pos) continue
    const status: PosWordStatus = known.has(w.id)
      ? 'known'
      : progress.words[w.id]
        ? 'progress'
        : 'new'
    const list = byLesson.get(w.lesson)
    if (list) list.push({ word: w, status })
    else byLesson.set(w.lesson, [{ word: w, status }])
  }
  return [...byLesson.keys()]
    .sort((a, b) => a - b)
    .map((lesson) => {
      const words = byLesson.get(lesson)!
      const meta = getLesson(lesson)
      return {
        lesson,
        titleRu: meta?.titleRu ?? '',
        titleEs: meta?.titleEs ?? '',
        known: words.filter((item) => item.status === 'known').length,
        words,
      }
    })
}
