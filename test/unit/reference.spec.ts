// Справочник и теория уроков: полнота и консистентность данных
// (страница /reference и шпаргалка на странице урока)
import { describe, expect, it } from 'vitest'
import { REFERENCE_TOPICS, getRefTopic } from '../../shared/data/reference'
import type { RefBlock } from '../../shared/data/reference'
import { LESSON_THEORY } from '../../shared/data/lesson-theory'
import { LESSONS } from '../../shared/data/lessons'

describe('справочник: структура', () => {
  it('темы уникальны и имеют все обязательные поля', () => {
    const ids = REFERENCE_TOPICS.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const t of REFERENCE_TOPICS) {
      expect(t.title.length, t.id).toBeGreaterThan(2)
      expect(t.titleEs.length, t.id).toBeGreaterThan(2)
      expect(t.summary.length, t.id).toBeGreaterThan(10)
      expect(t.blocks.length, t.id).toBeGreaterThan(0)
    }
  })

  it('таблицы не содержат пустых заголовков и пустых ячеек', () => {
    for (const t of REFERENCE_TOPICS) {
      for (const b of t.blocks) {
        if (b.kind !== 'table') continue
        expect(b.head.every((h) => h.length > 0), `${t.id}: заголовок`).toBe(true)
        expect(b.head.length, `${t.id}: ширина`).toBeGreaterThanOrEqual(2)
        for (const row of b.rows) {
          expect(row.length, `${t.id}: длина строки`).toBe(b.head.length)
          expect(row.every((c) => c.length > 0), `${t.id}: пустая ячейка «${row.join('|')}»`).toBe(true)
        }
      }
    }
  })

  it('примеры двуязычны и без остатков черновика', () => {
    const bad = ['TODO', 'XXX', '【', '前置']
    for (const t of REFERENCE_TOPICS) {
      for (const b of t.blocks as RefBlock[]) {
        if (b.kind !== 'examples') continue
        expect(b.items.length, t.id).toBeGreaterThan(0)
        for (const ex of b.items) {
          expect(ex.es.length, t.id).toBeGreaterThan(2)
          expect(ex.ru.length, t.id).toBeGreaterThan(2)
          for (const marker of bad) {
            expect(ex.es.includes(marker), `${t.id}: ${ex.es}`).toBe(false)
            expect(ex.ru.includes(marker), `${t.id}: ${ex.ru}`).toBe(false)
          }
        }
      }
    }
  })

  it('в справочнике есть главные темы A1 и A2', () => {
    const ids = REFERENCE_TOPICS.map((t) => t.id)
    for (const must of ['ref-ser-estar', 'ref-presente', 'ref-gustar', 'ref-imperativo', 'ref-complementos']) {
      expect(ids, must).toContain(must)
    }
    for (const must of ['ref-indefinido', 'ref-imperfecto', 'ref-futuro', 'ref-reflexivos']) {
      expect(ids, must).toContain(must)
    }
    expect(getRefTopic('ref-ser-estar')?.level).toBe('a1')
    expect(getRefTopic('ref-indefinido')?.level).toBe('a2')
  })
})

describe('теория уроков', () => {
  it('покрывает все 50 уроков', () => {
    for (const l of LESSONS) {
      const th = LESSON_THEORY[l.number]
      expect(th, `урок ${l.number} без теории`).toBeDefined()
      expect(th!.points.length, `урок ${l.number}`).toBeGreaterThanOrEqual(2)
      for (const p of th!.points) {
        expect(p.length, `урок ${l.number}`).toBeGreaterThan(10)
        expect(p.includes('TODO')).toBe(false)
      }
    }
  })
})
