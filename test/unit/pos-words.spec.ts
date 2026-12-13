// ============================================================
// test/unit/pos-words.spec.ts — список слов кольца прогресса
// (дашборд): клик по кольцу части речи открывает её слова,
// сгруппированные по урокам. Инвариант: набор и счётчики списка
// совпадают с числами кольца (progressByPos — тот же knownSet).
// ============================================================

import { describe, expect, it } from 'vitest'
import { emptyProgress } from '../../shared/types'
import { posWordGroups } from '../../shared/pos-words'
import { progressByPos } from '../../shared/stats'
import { wordsByPos, getWord } from '../../shared/data/words'
import { getLesson } from '../../shared/data/lessons'

describe('pos-words: список слов кольца', () => {
  it('покрывает ровно слова этой части речи — счётчики совпадают с кольцом', () => {
    const progress = emptyProgress()
    // Два глагола выучены, один тронут (порога нет), один с пометкой «Уже знал»
    progress.words['v-hablar'] = { correct: 2, wrong: 0, knownAt: 1 }
    progress.words['v-comer'] = { correct: 5, wrong: 1, knownAt: 2 }
    progress.words['v-vivir'] = { correct: 1, wrong: 0 }
    progress.words['v-ser'] = { correct: 0, wrong: 2, star: 3 }

    const groups = posWordGroups(progress, 'verb')
    const all = groups.flatMap((g) => g.words)

    // Набор слов = все глаголы словаря (как total кольца)
    expect(all.length).toBe(wordsByPos('verb').length)
    expect(new Set(all.map((i) => i.word.id)).size).toBe(all.length)

    // Известных — как в кольце (knownSet: порог или «Уже знал»)
    const ring = progressByPos(progress).find((p) => p.pos === 'verb')!
    const knownCount = all.filter((i) => i.status === 'known').length
    expect(knownCount).toBe(ring.known)
    expect(ring.known).toBe(3) // hablar + comer + ser (star)
    expect(ring.total).toBe(wordsByPos('verb').length)
  })

  it('статусы: выучено / в процессе / новое', () => {
    const progress = emptyProgress()
    progress.words['v-hablar'] = { correct: 2, wrong: 0 } // порог — выучено
    progress.words['v-comer'] = { correct: 1, wrong: 3 } // попытки были, порога нет
    // v-vivir не тронуто — новое
    const statusOf = (id: string, prog = progress) =>
      posWordGroups(prog, 'verb')
        .flatMap((g) => g.words)
        .find((i) => i.word.id === id)!.status
    expect(statusOf('v-hablar')).toBe('known')
    expect(statusOf('v-comer')).toBe('progress')
    expect(statusOf('v-vivir')).toBe('new')
    // Слово с ошибками, но без верных ответов — тоже «в процессе»
    progress.words['v-estar'] = { correct: 0, wrong: 4 }
    expect(statusOf('v-estar')).toBe('progress')
  })

  it('группы — по возрастанию уроков, каждая внутри своего урока', () => {
    const groups = posWordGroups(emptyProgress(), 'noun')
    // Уроки строго по возрастанию, без дублей
    const lessons = groups.map((g) => g.lesson)
    expect([...lessons].sort((a, b) => a - b)).toEqual(lessons)
    expect(new Set(lessons).size).toBe(lessons.length)
    // Все слова группы — из своего урока; порядок внутри — как в словаре
    const dictOrder = wordsByPos('noun').map((w) => w.id)
    for (const g of groups) {
      for (const item of g.words) expect(item.word.lesson).toBe(g.lesson)
      const start = dictOrder.indexOf(g.words[0]!.word.id)
      expect(dictOrder.slice(start, start + g.words.length)).toEqual(g.words.map((i) => i.word.id))
    }
    // Полное покрытие без пересечений
    expect(groups.flatMap((g) => g.words).length).toBe(wordsByPos('noun').length)
  })

  it('заголовки групп — из урока слова («в каком уроке изучается»)', () => {
    const groups = posWordGroups(emptyProgress(), 'verb')
    const lesson4 = groups.find((g) => g.lesson === getWord('v-hablar').lesson)!
    expect(lesson4.titleRu).toBe(getLesson(lesson4.lesson)!.titleRu)
    expect(lesson4.titleEs).toBe(getLesson(lesson4.lesson)!.titleEs)
    expect(lesson4.titleRu).toBe('Базовые глаголы')
    // Счётчик группы: выучено / всего
    const progress = emptyProgress()
    progress.words['v-hablar'] = { correct: 3, wrong: 0 }
    const withKnown = posWordGroups(progress, 'verb').find(
      (g) => g.lesson === getWord('v-hablar').lesson,
    )!
    expect(withKnown.known).toBe(1)
    expect(withKnown.words.length).toBeGreaterThan(1)
  })

  it('пустой прогресс — все слова «новые», известность нулевая', () => {
    const groups = posWordGroups(emptyProgress(), 'adjective')
    const all = groups.flatMap((g) => g.words)
    expect(all.every((i) => i.status === 'new')).toBe(true)
    expect(groups.every((g) => g.known === 0)).toBe(true)
  })
})
