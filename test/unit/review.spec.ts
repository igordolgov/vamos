// ============================================================
// test/unit/review.spec.ts — слой прогрессии и повторения фраз
// (сводный план, фазы 1/3/4):
// 1) SM-2 на уровне PhraseKey (phraseReviewNext);
// 2) агрегат прогресса шаблона — уровни 1–3 «утверждение →
//    отрицание → вопрос» (templateProgressOf) и освоение;
// 3) планировщик «Микс шаблонов» — ≤ 2 подряд из одного шаблона
//    (pickMixTemplate);
// 4) «Шаблон недели» — детерминированный выбор (templateOfWeek);
// 5) тип ошибки сборки для errorRules (detectErrorKind);
// 6) микро-объяснения шаблона по ключу фразы (errorRulesForPhrase);
// 7) консистентность данных: errorRules/naturalness/masteryGate
//    у шаблонов ссылаются на существующие сущности.
// ============================================================
import { describe, it, expect } from 'vitest'
import {
  phraseReviewInit,
  phraseReviewNext,
  templateProgressOf,
  parsePhraseKey,
  pushErrorLog,
  shouldShowConceptSchema,
  ERROR_LOG_MAX,
  TEMPLATE_LEVEL_OK,
  EASE_MIN,
  selfExplainFor,
  templateBuildCount,
  SELF_EXPLAIN_AT,
} from '../../shared/phrases/review'
import {
  pickMixTemplate,
  templateOfWeek,
  isoWeekKey,
  templateNaturalness,
  templateSituation,
  NATURALNESS_MIN,
} from '../../shared/phrases/constructor'
import { detectErrorKind } from '../../shared/phrases/diff-hint'
import { errorRulesForPhrase, selfExplainForPhrase } from '../../shared/practice'
import { emptyProgress } from '../../shared/types'
import { allTemplates } from '../../shared/phrases/templates'
import type { Template } from '../../shared/phrases/schema'
import type { ErrorKind } from '../../shared/phrases/schema'

// ============================================================
// SM-2 на PhraseKey
// ============================================================

const DAY = 86_400_000

describe('SM-2 фраз (phraseReviewNext)', () => {
  it('новая фраза: репс 0, ease 2.5, к повторению сразу', () => {
    const s = phraseReviewInit(1000)
    expect(s).toEqual({ nextReview: 1000, ease: 2.5, reps: 0, lapses: 0 })
  })

  it('верное повторение: интервал 1 день → 6 дней → рост по ease', () => {
    const s0 = phraseReviewInit(0)
    const s1 = phraseReviewNext(s0, true, 0)
    expect(s1.reps).toBe(1)
    expect(s1.nextReview).toBe(1 * DAY)
    const s2 = phraseReviewNext(s1, true, 0)
    expect(s2.reps).toBe(2)
    expect(s2.nextReview).toBe(6 * DAY)
    const s3 = phraseReviewNext(s2, true, 0)
    expect(s3.reps).toBe(3)
    // reps 3: 6 · ease^1, ease после двух безошибочных повторений = 2.8
    // → 6 · 2.8 = 16.8 → 17 дней
    expect(s3.nextReview).toBe(17 * DAY)
    // ease подрастает за безошибочные повторения (2.5 → 2.6 → 2.7 → 2.8, кэп EASE_MAX)
    expect(s3.ease).toBeCloseTo(2.8, 5)
  })

  it('ошибка: reps=0, lapses+1, ease падает (пол EASE_MIN), повтор сразу', () => {
    const s0 = phraseReviewInit(0)
    const s1 = phraseReviewNext(phraseReviewNext(s0, true, 0), true, 0)
    const easeBefore = s1.ease
    const fail = phraseReviewNext(s1, false, 5000)
    expect(fail.reps).toBe(0)
    expect(fail.lapses).toBe(1)
    expect(fail.nextReview).toBe(5000)
    expect(fail.ease).toBeCloseTo(easeBefore - 0.2, 5)
    // пол ease: много ошибок не роняют фактор ниже EASE_MIN
    let s = s1
    for (let i = 0; i < 20; i++) s = phraseReviewNext(s, false, 0)
    expect(s.ease).toBeCloseTo(EASE_MIN, 5)
    expect(s.lapses).toBe(20)
  })
})

// ============================================================
// Агрегат прогресса шаблона: уровни 1–3
// ============================================================

function key(tpl: string, kind: string): string {
  return `${tpl}|0|${kind}`
}

describe('templateProgressOf: уровни 1–3 (утверждение → отрицание → вопрос)', () => {
  it('без истории — уровень 1, mastery 0', () => {
    const agg = templateProgressOf({ phrases: {} })
    expect(Object.keys(agg)).toHaveLength(0)
  })

  it('2 верных утверждения — уровень 1 (порог TEMPLATE_LEVEL_OK = 3)', () => {
    const agg = templateProgressOf({
      phrases: {
        [key('t-a', 'aff')]: { practiced: 2, correct: 2 },
      },
    })
    expect(agg['t-a']!.level).toBe(1)
    expect(agg['t-a']!.correct.aff).toBe(2)
  })

  it('3 верных утверждения — открыт уровень 2 (отрицание)', () => {
    const agg = templateProgressOf({
      phrases: {
        [key('t-a', 'aff')]: { practiced: 3, correct: 3 },
      },
    })
    expect(agg['t-a']!.level).toBe(2)
    expect(TEMPLATE_LEVEL_OK).toBe(3)
  })

  it('aff ≥ 3 и neg ≥ 3 — открыт уровень 3 (вопрос)', () => {
    const agg = templateProgressOf({
      phrases: {
        [key('t-a', 'aff')]: { practiced: 5, correct: 4 },
        [key('t-a', 'neg')]: { practiced: 3, correct: 3 },
      },
    })
    expect(agg['t-a']!.level).toBe(3)
  })

  it('отрицания без утверждений не открывают уровень 2 (порядок уровней)', () => {
    const agg = templateProgressOf({
      phrases: {
        [key('t-b', 'neg')]: { practiced: 10, correct: 10 },
      },
    })
    expect(agg['t-b']!.level).toBe(1)
  })

  it('mastery — доля освоения от 3×3 верных, кэп 1; несколько ключей суммируются', () => {
    const agg = templateProgressOf({
      phrases: {
        [key('t-c', 'aff')]: { practiced: 3, correct: 3 },
        [key('t-c|1', 'aff')]: { practiced: 0, correct: 0 }, // другой ключ — не t-c
        [`${'t-c'}|2|aff`]: { practiced: 2, correct: 2 },
        [key('t-c', 'neg')]: { practiced: 3, correct: 3 },
        [key('t-c', 'yesno')]: { practiced: 3, correct: 3 },
      },
    })
    expect(agg['t-c']!.correct.aff).toBe(5)
    expect(agg['t-c']!.level).toBe(3)
    expect(agg['t-c']!.mastery).toBe(1)
  })

  it('мусорные ключи игнорируются, qw не участвует в уровнях', () => {
    const agg = templateProgressOf({
      phrases: {
        'мусор-без-разделителей': { practiced: 4, correct: 4 },
        [key('t-q', 'qw')]: { practiced: 9, correct: 9 },
      },
    })
    expect(agg['мусор-без-разделителей']).toBeUndefined()
    expect(agg['t-q']!.level).toBe(1)
    expect(agg['t-q']!.correct.qw).toBe(9)
  })

  it('parsePhraseKey разбирает формат «templateId|indexes|kind»', () => {
    expect(parsePhraseKey('t-ser-un-np|0.1|aff')).toEqual({ templateId: 't-ser-un-np', kind: 'aff' })
    expect(parsePhraseKey('junk')).toBeNull()
    expect(parsePhraseKey('t|no-kind')).toBeNull()
  })
})

// ============================================================
// Лог ошибок: триггер адаптивной схемы
// ============================================================

describe('лог ошибок (ErrorLog)', () => {
  it('pushErrorLog копит и обрезает до ERROR_LOG_MAX', () => {
    let log = pushErrorLog(undefined, { templateId: 't', errorType: 'wrongOrder', ts: 1 })
    for (let i = 0; i < ERROR_LOG_MAX + 10; i++) {
      log = pushErrorLog(log, { templateId: 't', errorType: 'wrongWord', ts: i + 2 })
    }
    expect(log.length).toBe(ERROR_LOG_MAX)
    expect(log[log.length - 1]!.ts).toBe(ERROR_LOG_MAX + 11)
  })

  it('shouldShowConceptSchema: 2 ошибки одного шаблона подряд — да; между ними чужая — нет', () => {
    const serErr = (ts: number): { templateId: string; errorType: ErrorKind; ts: number } => ({
      templateId: 't-ser', errorType: 'wrongVerbForm', ts,
    })
    const log = [
      { templateId: 't-gustar', errorType: 'wrongOrder' as ErrorKind, ts: 0 },
      serErr(1),
      serErr(2),
    ]
    expect(shouldShowConceptSchema(log, 't-ser')).toBe(true)
    expect(shouldShowConceptSchema([...log.slice(0, 2), { templateId: 't-gustar', errorType: 'wrongOrder' as ErrorKind, ts: 3 }], 't-ser')).toBe(false)
    expect(shouldShowConceptSchema([serErr(1), { templateId: 't-gustar', errorType: 'wrongOrder' as ErrorKind, ts: 2 }, serErr(3)], 't-ser')).toBe(false)
    expect(shouldShowConceptSchema([serErr(1)], 't-ser')).toBe(false)
  })
})

// ============================================================
// «Микс шаблонов»: ≤ 2 подряд из одного шаблона
// ============================================================

function tpl(id: string): Template {
  return {
    id,
    title: id,
    lesson: 1,
    group: 'g',
    requires: [],
    variants: ['aff'],
    units: [],
    render: () => id,
    ru: () => id,
  }
}

describe('pickMixTemplate: интерливинг шаблонов', () => {
  const pool = [tpl('a'), tpl('b'), tpl('c'), tpl('d')]

  it('пустой пул — null', () => {
    expect(pickMixTemplate([], [])).toBeNull()
  })

  it('≤ 2 подряд: шаблоны из окна последних двух исключаются, если есть альтернативы', () => {
    for (let i = 0; i < 50; i++) {
      const picked = pickMixTemplate(pool, ['a', 'a'], () => 0.1)
      expect(['b', 'c', 'd']).toContain(picked!.id)
    }
    // один в окне — только он исключён
    for (let i = 0; i < 30; i++) {
      const picked = pickMixTemplate(pool, ['x', 'a'], () => 0.5)
      expect(['b', 'c', 'd']).toContain(picked!.id)
    }
  })

  it('когда кроме окна ничего нет — берём из окна (не null)', () => {
    const two = [tpl('a'), tpl('b')]
    expect(pickMixTemplate(two, ['a', 'b'])!.id).toMatch(/^[ab]$/)
  })

  it('взвешивание: недавний шаблон выпадает реже свежих (детерминированный rand)', () => {
    // r = 0 всегда берёт первого кандидата с ненулевым весом;
    // убедимся, что недавний (вес ниже) не первый при наличии другого
    const picked = pickMixTemplate([tpl('a'), tpl('b')], ['a'], () => 0)
    expect(picked!.id).toBe('b')
  })
})

// ============================================================
// «Шаблон недели»: детерминированный выбор
// ============================================================

describe('templateOfWeek + isoWeekKey', () => {
  it('одинаковая неделя — один и тот же шаблон', () => {
    const pool = ['x', 'y', 'z'].map(tpl)
    const w1 = templateOfWeek(pool, '2026-W05')
    const w2 = templateOfWeek(pool, '2026-W05')
    expect(w1!.id).toBe(w2!.id)
  })

  it('пустой пул — null', () => {
    expect(templateOfWeek([], '2026-W05')).toBeNull()
  })

  it('isoWeekKey: формат «ГГГГ-Wnn», смена недели меняет ключ', () => {
    expect(isoWeekKey(new Date(Date.UTC(2026, 0, 1)))).toBe('2026-W01')
    // 4 января 2026 — воскресенье, конец недели 1; 5 января — понедельник недели 2
    expect(isoWeekKey(new Date(Date.UTC(2026, 0, 5)))).toBe('2026-W02')
  })
})

// ============================================================
// Естественность (резолвер)
// ============================================================

describe('templateNaturalness', () => {
  it('без поля — 4; явное значение проходит насквозь; порог фильтра = 3', () => {
    expect(templateNaturalness(tpl('a'))).toBe(4)
    expect(templateNaturalness({ ...tpl('b'), naturalness: 2 })).toBe(2)
    expect(NATURALNESS_MIN).toBe(3)
    // порог в границах шкалы
    expect(NATURALNESS_MIN).toBeGreaterThanOrEqual(1)
    expect(NATURALNESS_MIN).toBeLessThanOrEqual(5)
  })
})

// ============================================================
// Ситуация общения (фильтр «Ситуация» в Конструкторе)
// ============================================================

describe('templateSituation', () => {
  it('свой тег шаблона > типовой ситуации группы; пусто — undefined', () => {
    // кафе-шаблон без своего situation → ситуация группы «кафе и магазин»
    const cafe = allTemplates().find((x) => x.id === 't-cafe-quiero')
    expect(cafe).toBeDefined()
    expect(templateSituation(cafe!)).toBe('cafe')
    // явный тег сильнее группы
    expect(templateSituation({ ...tpl('s'), situation: 'doctor' })).toBe('doctor')
    // у группы без типовой ситуации — undefined
    expect(templateSituation(tpl('a'))).toBeUndefined()
  })
})

// ============================================================
// detectErrorKind: тип ошибки для errorRules
// ============================================================

describe('detectErrorKind (diff-hint)', () => {
  it('слова те же, порядок другой → wrongOrder (gustar)', () => {
    expect(detectErrorKind(['gusta', 'me', 'el', 'cafe'], ['me', 'gusta', 'el', 'cafe'])).toBe('wrongOrder')
  })

  it('одна замена артикля → wrongArticle', () => {
    expect(detectErrorKind(['la', 'mesa', 'es'], ['una', 'mesa', 'es'])).toBe('wrongArticle')
  })

  it('одна замена формы глагола → wrongVerbForm (ser/estar)', () => {
    // «está» — форма глагола estar в индексе форм
    expect(detectErrorKind(['es', 'cansado'], ['está', 'cansado'])).toBe('wrongVerbForm')
  })

  it('не то слово → wrongWord; совпадение → other (ошибки нет)', () => {
    expect(detectErrorKind(['perro', 'grande'], ['gato', 'grande'])).toBe('wrongWord')
    expect(detectErrorKind(['me', 'gusta'], ['me', 'gusta'])).toBe('other')
    expect(detectErrorKind([], ['hola'])).toBe('other')
  })
})

// ============================================================
// errorRules по ключу фразы (practice → QuizBuild)
// ============================================================

describe('errorRulesForPhrase', () => {
  it('ключ фразы шаблона с правилами → объект правил', () => {
    const rules = errorRulesForPhrase('t-pron-estar-state|0|aff')
    expect(rules).toBeDefined()
    expect(Object.keys(rules!).length).toBeGreaterThan(0)
  })

  it('шаблон без правил и мусорный ключ — undefined', () => {
    expect(errorRulesForPhrase('t-qw-que-hora|0|aff')).toBeUndefined()
    expect(errorRulesForPhrase(undefined)).toBeUndefined()
    expect(errorRulesForPhrase('мусор')).toBeUndefined()
  })
})

// ============================================================
// Консистентность данных схемы: errorRules/naturalness/masteryGate
// ============================================================

const VALID_KINDS: readonly string[] = ['wrongWord', 'wrongVerbForm', 'wrongArticle', 'wrongOrder', 'other']

describe('данные шаблонов: новые поля согласованы', () => {
  const templates = allTemplates()
  const ids = new Set(templates.map((t) => t.id))

  it('у каждого шаблона errorRules — только известные ErrorKind и непустые тексты', () => {
    for (const t of templates) {
      if (!t.errorRules) continue
      for (const [kind, text] of Object.entries(t.errorRules)) {
        expect(VALID_KINDS, `${t.id}: неизвестный ErrorKind «${kind}»`).toContain(kind)
        expect(text.trim().length, `${t.id}: пустой текст правила`).toBeGreaterThan(10)
      }
    }
  })

  it('naturalness в границах 1–5, masteryGate ведёт на существующий шаблон', () => {
    for (const t of templates) {
      if (t.naturalness !== undefined) {
        expect(t.naturalness, `${t.id}: naturalness`).toBeGreaterThanOrEqual(1)
        expect(t.naturalness, `${t.id}: naturalness`).toBeLessThanOrEqual(5)
      }
      if (t.masteryGate) {
        expect(ids.has(t.masteryGate.prevTemplateId), `${t.id}: prevTemplateId существует`).toBe(true)
        expect(t.masteryGate.threshold).toBeGreaterThan(0)
      }
    }
  })

  it('у ключевых контрастных шаблонов есть errorRules (ser/estar, gustar)', () => {
    const withRules = templates.filter((t) => t.errorRules).map((t) => t.id)
    expect(withRules).toContain('t-pron-estar-state')
    expect(withRules).toContain('t-pron-gustar-np')
  })

  it('selfExplain: корректный индекс ответа, непустые тексты; вопросы у пяти ключевых шаблонов', () => {
    // Пять шаблонов с errorRules получили и selfExplain (артикль un/una,
    // ser/estar ×3, порядок gustar) — осмысление там, где разбираются ошибки
    const withSelf = templates.filter((t) => t.selfExplain).map((t) => t.id)
    expect(withSelf).toEqual(
      expect.arrayContaining([
        't-ser-un-np',
        't-pron-ser-adj',
        't-pron-estar-place',
        't-pron-estar-state',
        't-pron-gustar-np',
      ]),
    )
    for (const t of templates) {
      if (!t.selfExplain) continue
      for (const item of t.selfExplain) {
        expect(item.q.trim().length, `${t.id}: пустой вопрос`).toBeGreaterThan(5)
        expect(item.why.trim().length, `${t.id}: пустое объяснение`).toBeGreaterThan(10)
        expect(item.options.length, `${t.id}: хотя бы 2 варианта`).toBeGreaterThanOrEqual(2)
        expect(item.correct, `${t.id}: индекс ответа`).toBeGreaterThanOrEqual(0)
        expect(item.correct, `${t.id}: индекс ответа`).toBeLessThan(item.options.length)
      }
    }
  })
})

// ============================================================
// Self-explanation (Chi): триггер на 1-й/3-й/7-й верной сборке
// ============================================================

describe('selfExplainFor: вопрос на 1-й/3-й/7-й верной сборке', () => {
  const items = [
    { q: 'вопрос 1', options: ['a', 'b'], correct: 0, why: 'потому 1' },
    { q: 'вопрос 2', options: ['a', 'b'], correct: 1, why: 'потому 2' },
  ]

  it('точки триггера — 1, 3, 7 (интервальное повторение объяснения)', () => {
    expect(SELF_EXPLAIN_AT).toEqual([1, 3, 7])
  })

  it('вопрос показывается на 1-й сборке (первый вопрос списка)', () => {
    expect(selfExplainFor(items, 1)).toBe(items[0])
  })

  it('3-я сборка — второй вопрос, 7-я — снова первый (по кругу)', () => {
    expect(selfExplainFor(items, 3)).toBe(items[1])
    expect(selfExplainFor(items, 7)).toBe(items[0])
  })

  it('вне точек (0, 2, 4, 5, 6, 8) — null: вопрос не повторяется подряд', () => {
    for (const n of [0, 2, 4, 5, 6, 8, 100]) {
      expect(selfExplainFor(items, n), `сборок ${n}`).toBeNull()
    }
  })

  it('у шаблона с одним вопросом все триггера дают его', () => {
    const one = [items[0]!]
    expect(selfExplainFor(one, 1)).toBe(one[0])
    expect(selfExplainFor(one, 3)).toBe(one[0])
    expect(selfExplainFor(one, 7)).toBe(one[0])
  })

  it('без вопросов — null (карточка не рисуется)', () => {
    expect(selfExplainFor(undefined, 1)).toBeNull()
    expect(selfExplainFor([], 1)).toBeNull()
  })

  it('templateBuildCount — сумма верных по всем вариантам', () => {
    const agg = templateProgressOf({
      phrases: {
        [key('t-s', 'aff')]: { practiced: 4, correct: 4 },
        [key('t-s', 'neg')]: { practiced: 3, correct: 2 },
        [key('t-s', 'yesno')]: { practiced: 2, correct: 1 },
      },
    })
    expect(templateBuildCount(agg['t-s']!)).toBe(7)
    // 7-я верная сборка — триггер
    expect(selfExplainFor(items, templateBuildCount(agg['t-s']!))).toBe(items[0])
  })
})

describe('selfExplainForPhrase: микровопрос для фразы сборки', () => {
  it('шаблон без selfExplain и мусорный ключ — null', () => {
    const p = emptyProgress()
    expect(selfExplainForPhrase(p, key('t-noun-v-do', 'aff'))).toBeNull()
    expect(selfExplainForPhrase(p, 'мусор')).toBeNull()
  })

  it('1-я верная сборка t-pron-estar-state — вопрос «почему estar, а не ser»', () => {
    const p = emptyProgress()
    p.phrases[key('t-pron-estar-state', 'aff')] = { practiced: 1, correct: 1 }
    const item = selfExplainForPhrase(p, key('t-pron-estar-state', 'aff'))
    expect(item).not.toBeNull()
    expect(item!.q).toContain('estar')
    expect(item!.correct).toBe(2)
    expect(item!.options.length).toBe(3)
  })

  it('2-я верная сборка — null (вопрос не повторяется), 3-я — снова', () => {
    const two = emptyProgress()
    two.phrases[key('t-pron-estar-state', 'aff')] = { practiced: 2, correct: 2 }
    expect(selfExplainForPhrase(two, key('t-pron-estar-state', 'aff'))).toBeNull()
    const three = emptyProgress()
    three.phrases[key('t-pron-estar-state', 'aff')] = { practiced: 3, correct: 3 }
    expect(selfExplainForPhrase(three, key('t-pron-estar-state', 'aff'))).not.toBeNull()
  })
})
