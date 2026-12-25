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

  it('в справочнике есть главные темы A1–B2', () => {
    const ids = REFERENCE_TOPICS.map((t) => t.id)
    for (const must of ['ref-ser-estar', 'ref-presente', 'ref-gustar', 'ref-imperativo', 'ref-complementos']) {
      expect(ids, must).toContain(must)
    }
    for (const must of ['ref-indefinido', 'ref-imperfecto', 'ref-futuro', 'ref-reflexivos']) {
      expect(ids, must).toContain(must)
    }
    // B1: subjuntivo-волна, условные, косвенная речь, пассив se
    for (const must of [
      'ref-subjuntivo', 'ref-subj-quiero', 'ref-subj-emociones', 'ref-subj-duda',
      'ref-cuando-subj', 'ref-relatives-subj', 'ref-subj-imperfecto', 'ref-si-condicional',
      'ref-aunque', 'ref-opinion', 'ref-indirecto', 'ref-indirecto-preguntas', 'ref-pasiva-se',
    ]) {
      expect(ids, must).toContain(must)
    }
    // B2: перфектные формы haber, коннекторы, глаголы с предлогами,
    // se accidental, молва, идиомы, косвенная речь III
    for (const must of [
      'ref-cond-compuesto', 'ref-si-hubiera', 'ref-fut-perfecto', 'ref-conectores',
      'ref-verbo-prep', 'ref-se-accidental', 'ref-se-dice', 'ref-idiomas-b2', 'ref-indirecto-futuro',
    ]) {
      expect(ids, must).toContain(must)
    }
    expect(getRefTopic('ref-ser-estar')?.level).toBe('a1')
    expect(getRefTopic('ref-indefinido')?.level).toBe('a2')
    expect(getRefTopic('ref-subjuntivo')?.level).toBe('b1')
    expect(getRefTopic('ref-pasiva-se')?.level).toBe('b1')
    expect(getRefTopic('ref-cond-compuesto')?.level).toBe('b2')
    expect(getRefTopic('ref-se-accidental')?.level).toBe('b2')
  })

  it('темы B1/B2 ссылаются на уроки своих уровней с теорией', () => {
    for (const t of REFERENCE_TOPICS.filter((x) => x.level === 'b1')) {
      expect(t.lesson, t.id).toBeDefined()
      expect(t.lesson! >= 81 && t.lesson! <= 120, `${t.id}: урок ${t.lesson}`).toBe(true)
      expect(LESSON_THEORY[t.lesson!], `${t.id}: теории нет`).toBeDefined()
    }
    for (const t of REFERENCE_TOPICS.filter((x) => x.level === 'b2')) {
      expect(t.lesson, t.id).toBeDefined()
      expect(t.lesson! >= 121 && t.lesson! <= 160, `${t.id}: урок ${t.lesson}`).toBe(true)
      expect(LESSON_THEORY[t.lesson!], `${t.id}: теории нет`).toBeDefined()
    }
  })
})

describe('справочник: алфавит и правила чтения', () => {
  const letters =
    getRefTopic('ref-alphabet')?.blocks.flatMap((b) => (b.kind === 'letters' ? b.items : [])) ?? []

  it('алфавит: 27 букв + диграфы ll/rr, включая ñ', () => {
    const singles = letters.filter((l) => l.letter.length === 1).map((l) => l.letter)
    expect(singles.length, 'односимвольных букв').toBe(27)
    expect(new Set(singles)).toEqual(new Set('abcdefghijklmnñopqrstuvwxyz'.split('')))
    for (const digraph of ['ll', 'rr']) {
      expect(letters.some((l) => l.letter === digraph), digraph).toBe(true)
    }
    expect(letters.length).toBe(29)
  })

  it('у каждой буквы есть название, подсказка и озвучиваемый пример', () => {
    for (const l of letters) {
      expect(l.name.length, l.letter).toBeGreaterThan(0)
      expect(l.hint.length, l.letter).toBeGreaterThan(0)
      expect(l.example.length, l.letter).toBeGreaterThan(1)
      // «yo = я», «web = сайт» — короткие переводы допустимы
      expect(l.exampleTr.length, l.letter).toBeGreaterThan(0)
    }
  })

  it('у TTS-капризных букв есть надёжная озвучка названия (say)', () => {
    // Короткие слоги-не-слова TTS читает по словарям чужих языков:
    // «be» — как англ. «би», «elle» — как франц., «ye» — как англ. «йи»
    const byLetter = new Map(letters.map((l) => [l.letter, l]))
    expect(byLetter.get('b')?.say).toBe('bé')
    expect(byLetter.get('ll')?.say).toBe('doble ele')
    expect(byLetter.get('y')?.say).toBe('i griega')
  })

  it('темы чтения идут первыми и на своих уровнях', () => {
    expect(REFERENCE_TOPICS[0].id).toBe('ref-alphabet')
    expect(getRefTopic('ref-acentos')?.level).toBe('a1')
    expect(getRefTopic('ref-letras')?.level).toBe('a1')
    expect(getRefTopic('ref-diptongos')?.level).toBe('a2')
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
