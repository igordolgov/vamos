// ============================================================
// test/unit/phrase-review.spec.ts — SM-2-контур фраз (план слой E,
// фаза 3): запись расписания в recordAnswer, выборка просроченных
// (duePhraseKeys), целевая сессия ?pool=phrase-review
// (opts.phraseReview — сборки только из просроченных пар
// «шаблон × вариант», приоритет contrastGroup).
// Изолированный файл: движок чувствителен к порядку инициализации
// модулей в одном spec-файле.
// ============================================================
import { describe, it, expect } from 'vitest'
import { emptyProgress } from '../../shared/types'
import type { Progress } from '../../shared/types'
import { ALL_WORDS } from '../../shared/data/words'
import {
  phraseReviewInit,
  phraseReviewNext,
  duePhraseKeys,
  parsePhraseKey,
} from '../../shared/phrases/review'
import { makeExercise, recordAnswer } from '../../shared/practice'
import { allTemplates } from '../../shared/phrases/templates'

/** Прогресс, где все слова до maxLesson «встречались» (общая практика) */
function touchedUpTo(maxLesson: number): Progress {
  const p = emptyProgress()
  for (const w of ALL_WORDS.filter((w) => w.lesson <= maxLesson)) {
    p.words[w.id] = { correct: 1, wrong: 0 }
  }
  return p
}

const NOW = 1_800_000_000_000
const DAY = 86_400_000

describe('duePhraseKeys (выборка «к повторению»)', () => {
  it('пусто/не задано — пустой список', () => {
    expect(duePhraseKeys(undefined, NOW)).toEqual([])
    expect(duePhraseKeys({}, NOW)).toEqual([])
  })

  it('только просроченные (nextReview <= now), по возрастанию срока', () => {
    const store = {
      't-a|0|aff': { nextReview: NOW - 2 * DAY, ease: 2.5, reps: 1, lapses: 0 },
      't-b|0|aff': { nextReview: NOW + DAY, ease: 2.5, reps: 1, lapses: 0 },
      't-c|0|aff': { nextReview: NOW - DAY, ease: 2.5, reps: 1, lapses: 0 },
    }
    expect(duePhraseKeys(store, NOW)).toEqual(['t-a|0|aff', 't-c|0|aff'])
  })
})

describe('recordAnswer пишет SM-2-расписание фразы', () => {
  it('верный ответ: срок = завтра, reps 0 → 1', () => {
    const p = touchedUpTo(39)
    const ex = makeExercise('build', p, Math.random, {})
    expect(ex).not.toBeNull()
    expect(ex!.phraseKey).toBeTruthy()
    const before = Date.now()
    recordAnswer(p, ex!, true, before)
    const st = p.phraseReviews?.[ex!.phraseKey!]
    expect(st).toBeDefined()
    expect(st!.reps).toBe(1)
    expect(st!.nextReview).toBeGreaterThanOrEqual(before + DAY)
    // счётчики phrases тоже растут
    expect(p.phrases[ex!.phraseKey!]?.correct).toBe(1)
  })

  it('неверный ответ: срок = сейчас, lapses +1 — фраза вернётся сегодня', () => {
    const p = touchedUpTo(39)
    const ex = makeExercise('build', p, Math.random, {})
    const at = Date.now()
    recordAnswer(p, ex!, false, at)
    const st = p.phraseReviews?.[ex!.phraseKey!]
    expect(st!.nextReview).toBe(at)
    expect(st!.reps).toBe(0)
    expect(st!.lapses).toBe(1)
  })

  it('второй верный ответ продолжает расписание (интервал 6 дней)', () => {
    const p = touchedUpTo(39)
    const ex = makeExercise('build', p, Math.random, {})
    const t1 = Date.now()
    recordAnswer(p, ex!, true, t1)
    const afterFirst = p.phraseReviews![ex!.phraseKey!]
    recordAnswer(p, ex!, true, t1 + DAY)
    const st = p.phraseReviews![ex!.phraseKey!]
    expect(st.reps).toBe(2)
    expect(st.ease).toBeCloseTo(afterFirst.ease + 0.1, 5)
    expect(st.nextReview).toBe(t1 + DAY + 6 * DAY)
  })
})

describe('Целевая сессия «Фразы к повторению» (opts.phraseReview)', () => {
  it('сборка идёт ТОЛЬКО из просроченных пар «шаблон × вариант»', () => {
    const p = touchedUpTo(39)
    // Два ключа просрочены, остальные пары — в будущем (или их нет)
    const dueKeys = new Set(['t-ser-un-np|0|aff', 't-pron-ser-adj|0|aff'])
    const reviews: Progress['phraseReviews'] = {}
    for (const key of dueKeys) {
      reviews![key] = { nextReview: Date.now() - DAY, ease: 2.5, reps: 1, lapses: 0 }
    }
    // пара «в будущем» — не должна выпадать
    reviews!['t-cafe-quiero|0|aff'] = { nextReview: Date.now() + 10 * DAY, ease: 2.5, reps: 1, lapses: 0 }
    p.phraseReviews = reviews
    for (let i = 0; i < 10; i++) {
      const ex = makeExercise('build', p, Math.random, { phraseReview: true })
      expect(ex).not.toBeNull()
      const parsed = parsePhraseKey(ex!.phraseKey!)
      expect(parsed).not.toBeNull()
      const key = `${parsed!.templateId}|0|${parsed!.kind}`
      expect(dueKeys.has(key), `выпало «${key}» из недпросроченных`).toBe(true)
    }
  })

  it('просроченных нет — null (сессия заканчивается, без общего материала)', () => {
    const p = touchedUpTo(39)
    p.phraseReviews = {
      't-cafe-quiero|0|aff': { nextReview: Date.now() + DAY, ease: 2.5, reps: 1, lapses: 0 },
    }
    expect(makeExercise('build', p, Math.random, { phraseReview: true })).toBeNull()
    expect(makeExercise('build', touchedUpTo(39), Math.random, { phraseReview: true })).toBeNull()
  })

  it('приоритет contrastGroup: контрастные пары попадают в жребий чаще (×4)', () => {
    const p = touchedUpTo(39)
    const reviews: Progress['phraseReviews'] = {}
    // Контрастный шаблон + нейтральный (БЕЗ contrastGroup), оба просрочены.
    // Нейтральный — именно t-pron-v-do: у t-hay-noun тоже есть своя
    // контрастная пара (hay-estar), против него разницы не было бы (50/50),
    // и тест мигал (падал в ~30% прогонов на 200 случайных бросках)
    reviews!['t-ser-un-np|0|aff'] = { nextReview: Date.now() - DAY, ease: 2.5, reps: 1, lapses: 0 }
    reviews!['t-pron-v-do|0|aff'] = { nextReview: Date.now() - DAY, ease: 2.5, reps: 1, lapses: 0 }
    p.phraseReviews = reviews
    const serUnNp = allTemplates().find((t) => t.id === 't-ser-un-np')
    expect(serUnNp?.contrastGroup).toBeTruthy()
    const pronVDo = allTemplates().find((t) => t.id === 't-pron-v-do')
    expect(pronVDo?.contrastGroup).toBeFalsy()
    // Статистика выпадений: контрастный должен встречаться чаще
    let contrast = 0
    let plain = 0
    for (let i = 0; i < 200; i++) {
      const ex = makeExercise('build', p, Math.random, { phraseReview: true })
      expect(ex).not.toBeNull()
      const tid = ex!.phraseKey!.split('|')[0]
      if (tid === 't-ser-un-np') contrast++
      else if (tid === 't-pron-v-do') plain++
    }
    expect(contrast + plain).toBe(200)
    // Вес ×4: контрастный выпадает примерно в 4 раза чаще нейтрального —
    // допускаем широкий коридор (биномиальное на 200 бросках)
    expect(contrast).toBeGreaterThan(plain)
    expect(contrast).toBeGreaterThan(100)
  })
})
