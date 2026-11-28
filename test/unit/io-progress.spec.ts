// ============================================================
// test/unit/io-progress.spec.ts — импорт/экспорт прогресса
// (настройки → «Импорт и экспорт»): валидация файла, замена
// прогресса, дозаполнение полей дефолтами.
// ============================================================

import { describe, expect, it } from 'vitest'
import {
  exportFileName,
  exportProgressJson,
  importProgressJson,
} from '../../app/composables/useProgress'
import { emptyProgress } from '../../shared/types'

describe('Импорт/экспорт прогресса', () => {
  it('имя файла экспорта — vamos-progress-YYYY-MM-DD.json', () => {
    expect(exportFileName()).toMatch(/^vamos-progress-\d{4}-\d{2}-\d{2}\.json$/)
  })

  it('битый JSON — ошибка parse', () => {
    expect(importProgressJson('{не json')).toEqual({ ok: false, error: 'parse' })
  })

  it('не прогресс (без словаря слов и счётчиков) — ошибка format', () => {
    expect(importProgressJson('{"foo": 1}')).toEqual({ ok: false, error: 'format' })
    expect(importProgressJson('[]')).toEqual({ ok: false, error: 'format' })
    expect(importProgressJson('{"version": 2, "words": {}, "answers": {}}')).toEqual({
      ok: false,
      error: 'format',
    })
  })

  it('валидный файл заменяет прогресс и попадает в экспорт', () => {
    const src = emptyProgress()
    src.words['n-casa'] = { correct: 5, wrong: 1, knownAt: 123 }
    src.answers = { correct: 40, wrong: 7 }
    src.srs = { 'n-casa': { box: 2, due: 1_700_000_000_000 } }
    const res = importProgressJson(JSON.stringify(src))
    expect(res).toEqual({ ok: true })
    // экспорт возвращает ровно то, что импортировали (updatedAt освежается)
    const out = JSON.parse(exportProgressJson()) as typeof src
    expect(out.words['n-casa']).toEqual({ correct: 5, wrong: 1, knownAt: 123 })
    expect(out.answers).toEqual({ correct: 40, wrong: 7 })
    expect(out.srs).toEqual({ 'n-casa': { box: 2, due: 1_700_000_000_000 } })
  })

  it('файл со старой версии без части полей дозаполняется дефолтами', () => {
    const minimal = { version: 1, words: { 'v-ser': { correct: 2, wrong: 0 } }, answers: { correct: 2, wrong: 0 } }
    const res = importProgressJson(JSON.stringify(minimal))
    expect(res).toEqual({ ok: true })
    const out = JSON.parse(exportProgressJson()) as Record<string, unknown>
    expect(out.streakDates).toEqual([])
    expect(out.achievements).toEqual({})
    expect(out.settings).toBeTruthy()
  })
})
