// ============================================================
// test/unit/practice-template-levels.spec.ts — пошаговая сложность
// шаблона (план педагогики, Фаза 1): сборка фразы ведёт по лестнице
// «утверждение → отрицание → вопрос да/нет»; уровень шаблона считается
// из СУЩЕСТВУЮЩЕЙ статистики фраз (progress.phrases, ключ t-id|0|kind).
// Плюс: интерливинг шаблонов (две соседние фразы сессии — из разных
// шаблонов) и механизм естественности (naturalness < 3 — только B2).
// ============================================================
import { describe, it, expect } from 'vitest'
import { emptyProgress, type Progress } from '../../shared/types'
import {
  templateBuildLevel,
  pickBuildVariant,
  naturalEnough,
  makeExercise,
} from '../../shared/practice'
import { TEMPLATES } from '../../shared/phrases/templates'
import { TEMPLATE_LEVEL_OK } from '../../shared/phrases/review'
import { templateFunction, templateSituation } from '../../shared/phrases/constructor'
import { GROUP_FUNCTION, GROUP_SITUATION } from '../../shared/phrases/schema'
import { ALL_WORDS } from '../../shared/data/words'

/** Детерминированный ГПСЧ (LCG) — как в practice.spec */
function seededRand(seed = 42) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}

/** Прогресс: все слова до урока N «выучены» — фразы собираются */
function richProgress(N: number): Progress {
  const p = emptyProgress()
  for (const w of ALL_WORDS.filter((x) => x.lesson <= N)) {
    p.words[w.id] = { correct: 2, wrong: 0 }
  }
  return p
}

/** Прогресс с N верными сборками варианта шаблона */
function withPhraseCorrect(p: Progress, templateId: string, kind: 'aff' | 'neg' | 'yesno', correct: number): Progress {
  p.phrases[`${templateId}|0|${kind}`] = { practiced: correct, correct }
  return p
}

describe('Уровень шаблона (templateBuildLevel)', () => {
  it('новичок — уровень 1: только утверждения', () => {
    expect(templateBuildLevel(emptyProgress(), 't-pron-ser-adj')).toBe(1)
  })

  it('после TEMPLATE_LEVEL_OK верных утверждений — уровень 2 (+ отрицания)', () => {
    const p = withPhraseCorrect(richProgress(10), 't-pron-ser-adj', 'aff', TEMPLATE_LEVEL_OK)
    expect(templateBuildLevel(p, 't-pron-ser-adj')).toBe(2)
    // на единицу меньше порога — уровень всё ещё 1
    const p2 = withPhraseCorrect(richProgress(10), 't-pron-ser-adj', 'aff', TEMPLATE_LEVEL_OK - 1)
    expect(templateBuildLevel(p2, 't-pron-ser-adj')).toBe(1)
  })

  it('после порога и по отрицаниям — уровень 3 (+ вопросы да/нет)', () => {
    const p = withPhraseCorrect(richProgress(10), 't-pron-ser-adj', 'aff', TEMPLATE_LEVEL_OK)
    expect(templateBuildLevel(withPhraseCorrect(p, 't-pron-ser-adj', 'neg', TEMPLATE_LEVEL_OK), 't-pron-ser-adj')).toBe(3)
    // отрицаний мало — уровень 2
    expect(templateBuildLevel(withPhraseCorrect(p, 't-pron-ser-adj', 'neg', TEMPLATE_LEVEL_OK - 1), 't-pron-ser-adj')).toBe(2)
  })
})

describe('Вариант сборки по уровню (pickBuildVariant)', () => {
  const tpl = TEMPLATES.find((t) => t.id === 't-pron-ser-adj')!

  it('уровень 1: всегда утверждение', () => {
    const p = emptyProgress()
    for (const seed of [1, 7, 42, 99, 1234]) {
      expect(pickBuildVariant(tpl, p, seededRand(seed))).toBe('aff')
    }
  })

  it('уровень 2: утверждение или отрицание, вопросов ещё нет', () => {
    const p = withPhraseCorrect(emptyProgress(), 't-pron-ser-adj', 'aff', TEMPLATE_LEVEL_OK)
    for (let i = 0; i < 50; i++) {
      expect(pickBuildVariant(tpl, p, seededRand(i + 1))).toMatch(/^(aff|neg)$/)
    }
  })

  it('уровень 3: не дальше вопросов да/нет', () => {
    let p = withPhraseCorrect(emptyProgress(), 't-pron-ser-adj', 'aff', TEMPLATE_LEVEL_OK)
    p = withPhraseCorrect(p, 't-pron-ser-adj', 'neg', TEMPLATE_LEVEL_OK)
    for (let i = 0; i < 50; i++) {
      expect(pickBuildVariant(tpl, p, seededRand(i + 1))).toMatch(/^(aff|neg|yesno)$/)
    }
  })

  it('шаблон без утверждения (qw) — как раньше: свой единственный вариант', () => {
    const qw = TEMPLATES.find((t) => t.variants.length === 1 && t.variants[0] === 'qw')!
    expect(pickBuildVariant(qw, emptyProgress(), seededRand(1))).toBe('qw')
  })

  it('шаблон с парой aff+yesno (без neg): на уровне 2 отрицаний нет — остаётся утверждение', () => {
    const pair = TEMPLATES.find((t) => t.variants.includes('yesno') && !t.variants.includes('neg') && t.variants.includes('aff'))!
    const p = withPhraseCorrect(emptyProgress(), pair.id, 'aff', TEMPLATE_LEVEL_OK)
    for (let i = 0; i < 30; i++) {
      expect(pickBuildVariant(pair, p, seededRand(i + 1))).toBe('aff')
    }
  })
})

describe('Лестница в генераторе (makeExercise build)', () => {
  it('у новичка сборки — только утверждения (qw-шаблоны живут вне лестницы)', () => {
    const p = richProgress(10)
    const rand = seededRand(42)
    for (let i = 0; i < 25; i++) {
      const ex = makeExercise('build', p, rand)
      expect(ex?.phraseKey).toBeDefined()
      expect(ex!.phraseKey!.endsWith('|neg')).toBe(false)
      expect(ex!.phraseKey!.endsWith('|yesno')).toBe(false)
    }
  })

  it('освоены утверждения и отрицания у всех шаблонов — вопросы да/нет открылись', () => {
    const p = richProgress(10)
    for (const t of TEMPLATES) {
      if (t.variants.includes('aff')) {
        p.phrases[`${t.id}|0|aff`] = { practiced: TEMPLATE_LEVEL_OK, correct: TEMPLATE_LEVEL_OK }
      }
      if (t.variants.includes('neg')) {
        p.phrases[`${t.id}|0|neg`] = { practiced: TEMPLATE_LEVEL_OK, correct: TEMPLATE_LEVEL_OK }
      }
    }
    const rand = seededRand(42)
    let yesno = 0
    for (let i = 0; i < 60; i++) {
      const ex = makeExercise('build', p, rand)
      if (ex!.phraseKey!.endsWith('|yesno')) yesno++
    }
    expect(yesno).toBeGreaterThan(0)
  })
})

describe('Интерливинг шаблонов (recentTemplates)', () => {
  /** Сколько сборок пришло из «запрещённых» шаблонов */
  function bannedDraws(banned: string[], withBan: boolean): number {
    const p = richProgress(10)
    const rand = seededRand(42)
    let hits = 0
    for (let i = 0; i < 200; i++) {
      const ex = makeExercise('build', p, rand, withBan ? { recentTemplates: banned } : {})
      const tid = (ex?.phraseKey ?? '').split('|')[0]!
      if (banned.includes(tid)) hits++
    }
    return hits
  }

  it('с окном недавних шаблонов повторов почти нет; без окна — заметно', () => {
    // Баним четверть ранних шаблонов — без фильтра они выпадают часто
    const banned = TEMPLATES.filter((t) => t.lesson <= 17).slice(0, 25).map((t) => t.id)
    const without = bannedDraws(banned, false)
    const withBan = bannedDraws(banned, true)
    expect(without).toBeGreaterThan(20)
    // Мягкий пропуск: редкие слипания возможны только на поздних попытках
    expect(withBan).toBeLessThan(without / 3)
  })
})

describe('Естественность (naturalEnough)', () => {
  it('пустая оценка = норма (4): шаблон участвует всегда', () => {
    const t = { naturalness: undefined } as import('../../shared/phrases/schema').Template
    expect(naturalEnough(t, 39)).toBe(true)
  })

  it('naturalness < 3: вне генератора на уровнях ниже B2', () => {
    const t = { naturalness: 2 } as import('../../shared/phrases/schema').Template
    expect(naturalEnough(t, 39)).toBe(false)
    expect(naturalEnough(t, 80)).toBe(false)
    expect(naturalEnough(t, 120)).toBe(false)
  })

  it('naturalness < 3: на B2 можно всё', () => {
    const t = { naturalness: 1 } as import('../../shared/phrases/schema').Template
    expect(naturalEnough(t, 160)).toBe(true)
    expect(naturalEnough(t, undefined)).toBe(true)
  })

  it('naturalness 3 — порог проходится', () => {
    const t = { naturalness: 3 } as import('../../shared/phrases/schema').Template
    expect(naturalEnough(t, 39)).toBe(true)
  })
})

describe('Коммуникативные резолверы Конструктора (templateFunction/templateSituation)', () => {
  it('группа кафе и магазин: функция cafe, ситуация cafe', () => {
    expect(templateFunction({ group: 'кафе и магазин' } as never)).toBe('cafe')
    expect(templateSituation({ group: 'кафе и магазин' } as never)).toBe('cafe')
  })

  it('здоровье: ситуация «врач и аптека», функция health', () => {
    expect(templateFunction({ group: 'здоровье' } as never)).toBe('health')
    expect(templateSituation({ group: 'здоровье' } as never)).toBe('doctor')
  })

  it('сервисные группы имеют функцию по умолчанию (description), ситуации может не быть', () => {
    expect(templateFunction({ group: 'gustar' } as never)).toBe('opinion')
    expect(templateSituation({ group: 'gustar' } as never)).toBeUndefined()
  })

  it('карты групп покрывают все функции/ситуации из реестров', () => {
    const fns = new Set(Object.values(GROUP_FUNCTION))
    const sits = new Set(Object.values(GROUP_SITUATION))
    expect(fns.size).toBeGreaterThan(5)
    expect(sits.size).toBeGreaterThan(3)
    for (const f of fns) expect(f).toBeTruthy()
    for (const s of sits) expect(s).toBeTruthy()
  })
})
