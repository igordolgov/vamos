// ============================================================
// test/unit/concept.spec.ts — адаптивные схемы концептов
// (план п.4.3): реестр CONCEPT_SCHEMAS покрывает ВСЕ контрастные
// группы корпуса, резолвер schemaForTemplate; лог ошибок
// (progress.errorLog) пишется в recordAnswer и триггерит схему
// «2 ошибки подряд» (shouldShowConceptSchema); слияние при синке.
// ============================================================

import { describe, it, expect } from 'vitest'
import { CONCEPT_SCHEMAS, schemaForTemplate, schemaById } from '../../shared/phrases/concept'
import { TEMPLATES } from '../../shared/phrases/templates'
import { shouldShowConceptSchema, pushErrorLog, ERROR_LOG_MAX } from '../../shared/phrases/review'
import { recordAnswer } from '../../shared/practice'
import { emptyProgress, type Progress } from '../../shared/types'
import { mergeProgress } from '../../app/composables/useProgress'
import type { Exercise } from '../../shared/practice'

/** Все контрастные группы, реально встречающиеся в шаблонах */
const groupsInTemplates = new Set(
  TEMPLATES.map((t) => t.contrastGroup).filter((g): g is string => !!g),
)

/** Минимальное фразовое упражнение с ключом шаблона */
function phraseEx(templateId: string): Exercise {
  return {
    kind: 'build',
    phraseKey: `${templateId}|0|aff`,
    tiles: ['es', 'alta'],
    answerTiles: ['es', 'alta'],
    wordIds: [],
    options: [],
    answerIndex: -1,
  }
}

describe('CONCEPT_SCHEMAS: покрытие контрастных групп', () => {
  it('у каждой контрастной группы в шаблонах есть схема (без пропусков)', () => {
    const withSchema = new Set(CONCEPT_SCHEMAS.map((s) => s.group))
    const missing = [...groupsInTemplates].filter((g) => !withSchema.has(g))
    expect(missing).toEqual([])
  })

  it('схем достаточно много и id уникальны (образы не переиспользуются)', () => {
    // план требует 6–8 схем на все contrastGroup — у нас 10 групп
    expect(CONCEPT_SCHEMAS.length).toBeGreaterThanOrEqual(6)
    expect(new Set(CONCEPT_SCHEMAS.map((s) => s.id)).size).toBe(CONCEPT_SCHEMAS.length)
  })

  it('подписи двуязычные и непустые (ru/es, заголовок и примечание)', () => {
    for (const s of CONCEPT_SCHEMAS) {
      expect(s.ru.trim()).toBeTruthy()
      expect(s.es.trim()).toBeTruthy()
      expect(s.noteRu.trim()).toBeTruthy()
      expect(s.noteEs.trim()).toBeTruthy()
    }
  })
})

describe('schemaForTemplate: резолвер по группе и явному conceptId', () => {
  it('шаблон ser/estar получает схему «ядро/оболочка»', () => {
    const t = TEMPLATES.find((x) => x.contrastGroup === 'ser-estar')!
    expect(schemaForTemplate(t)?.id).toBe('core-shell')
  })

  it('шаблон двух прошедших — «фон и точка»', () => {
    const t = TEMPLATES.find((x) => x.contrastGroup === 'imperf-indef')!
    expect(schemaForTemplate(t)?.id).toBe('backdrop-point')
  })

  it('явный conceptId перекрывает группу, без группы — null', () => {
    expect(schemaForTemplate({ conceptId: 'core-shell' })?.group).toBe('ser-estar')
    expect(schemaForTemplate({ contrastGroup: 'нет-такой' })).toBeNull()
    expect(schemaForTemplate({})).toBeNull()
    expect(schemaForTemplate(undefined)).toBeNull()
  })

  it('schemaById: неизвестный id — null (компонент молчит)', () => {
    expect(schemaById('нет-такой')).toBeNull()
    expect(schemaById('core-shell')?.ru).toContain('Ядро')
  })
})

describe('Лог ошибок: запись в recordAnswer и триггер схемы', () => {
  it('неверный ответ на фразу пишет «шаблон × тип × время», верный — нет', () => {
    const p = emptyProgress()
    recordAnswer(p, phraseEx('t-ser-un-np'), false, 1000, 'wrongWord')
    expect(p.errorLog).toEqual([
      { templateId: 't-ser-un-np', errorType: 'wrongWord', ts: 1000 },
    ])
    recordAnswer(p, phraseEx('t-ser-un-np'), true, 2000)
    expect(p.errorLog).toHaveLength(1)
  })

  it('без errorKind тип ошибки — other (общий разбор)', () => {
    const p = emptyProgress()
    recordAnswer(p, phraseEx('t-hay-noun'), false, 500)
    expect(p.errorLog?.[0]?.errorType).toBe('other')
  })

  it('две ошибки подряд в одном шаблоне — схема; чужая ошибка между — нет', () => {
    let log: import('../../shared/phrases/review').ErrorLogEntry[] | undefined = pushErrorLog(
      undefined,
      { templateId: 't-ser-un-np', errorType: 'wrongWord', ts: 1 },
    )
    expect(shouldShowConceptSchema(log, 't-ser-un-np')).toBe(false)
    log = pushErrorLog(log, { templateId: 't-ser-un-np', errorType: 'wrongVerbForm', ts: 2 })
    expect(shouldShowConceptSchema(log, 't-ser-un-np')).toBe(true)
    log = pushErrorLog(log, { templateId: 't-pron-tener-noun', errorType: 'wrongWord', ts: 3 })
    expect(shouldShowConceptSchema(log, 't-ser-un-np')).toBe(false)
    expect(shouldShowConceptSchema(log, 't-pron-tener-noun')).toBe(false)
  })

  it('лог обрезается до ERROR_LOG_MAX последних', () => {
    let log: import('../../shared/phrases/review').ErrorLogEntry[] | undefined
    for (let i = 0; i < ERROR_LOG_MAX + 30; i++) {
      log = pushErrorLog(log, { templateId: 't-ser-un-np', errorType: 'other', ts: i })
    }
    expect(log).toHaveLength(ERROR_LOG_MAX)
    expect(log?.[0]?.ts).toBe(30)
    expect(log?.at(-1)?.ts).toBe(ERROR_LOG_MAX + 29)
  })
})

describe('mergeProgress: лог ошибок переживает синк', () => {
  function withLog(localTs: number[], remoteTs: number[]): { local: Progress; remote: Progress } {
    const local = emptyProgress()
    for (const ts of localTs) {
      local.errorLog = pushErrorLog(local.errorLog, { templateId: 't-ser-un-np', errorType: 'other', ts })
    }
    const remote = emptyProgress()
    for (const ts of remoteTs) {
      remote.errorLog = pushErrorLog(remote.errorLog, { templateId: 't-ser-un-np', errorType: 'other', ts })
    }
    return { local, remote }
  }

  it('объединение по времени без дублей', () => {
    const { local, remote } = withLog([1000, 2000], [2000, 3000])
    const m = mergeProgress(local, remote)
    expect(m.errorLog?.map((e) => e.ts)).toEqual([1000, 2000, 3000])
  })

  it('кэп ERROR_LOG_MAX: остаются новейшие', () => {
    const many = Array.from({ length: ERROR_LOG_MAX + 50 }, (_, i) => i)
    const { local, remote } = withLog(many, [ERROR_LOG_MAX + 100])
    const m = mergeProgress(local, remote)
    expect(m.errorLog).toHaveLength(ERROR_LOG_MAX)
    expect(m.errorLog?.at(-1)?.ts).toBe(ERROR_LOG_MAX + 100)
    expect(m.errorLog?.[0]?.ts).toBe(51)
  })

  it('у обеих сторон пусто — поле не появляется', () => {
    const m = mergeProgress(emptyProgress(), emptyProgress())
    expect(m.errorLog).toBeUndefined()
  })
})
