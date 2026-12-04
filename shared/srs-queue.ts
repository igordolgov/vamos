// ============================================================
// shared/srs-queue.ts — очередь сессии карточек «Повторения».
// Тяжёлый модуль (нужен словарь): грузится только страницей
// «Повторения». Чистая логика карточек — в progress-core.
// ============================================================

import type { Progress, Word } from './types'
import { knownSet, SRS_SESSION_LIMIT } from './progress-core'
import { findWord } from './data/words'

/**
 * Очередь сессии карточек: просроченные карточки (по сроку) +
 * новые (выученные слова, у которых карточки ещё нет, — по
 * порядку уроков). Слова вне knownSet и удалённые из словаря не
 * попадают. Список обрезается лимитом сессии.
 */

export function srsQueue(progress: Progress, now: number, limit = SRS_SESSION_LIMIT): Word[] {
  const known = knownSet(progress)
  const srs = progress.srs ?? {}
  const due: Word[] = []
  const fresh: Word[] = []
  for (const id of known) {
    const word = findWord(id)
    if (!word) continue // слово удалено из словаря — пропускаем
    const card = srs[id]
    if (!card) fresh.push(word)
    else if (card.due <= now) due.push(word)
  }
  due.sort((a, b) => (srs[a.id]!.due - srs[b.id]!.due) || a.id.localeCompare(b.id))
  fresh.sort((a, b) => a.lesson - b.lesson || a.id.localeCompare(b.id))
  return [...due, ...fresh].slice(0, limit)
}
