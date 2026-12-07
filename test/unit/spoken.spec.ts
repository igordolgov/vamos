// ============================================================
// test/unit/spoken.spec.ts — «сказано вслух»: счётчик произнесений
// (микрофон «Сборки» и кнопка «Сказать» на «Моих фразах»),
// слияние при синке, речевые достижения, живые примеры у проекций
// и личная коллекция с индексом переводов.
// ============================================================

import { describe, expect, it } from 'vitest'
import { mergeProgress } from '../../app/composables/useProgress'
import { emptyProgress, type Progress } from '../../shared/types'
import {
  bumpSpokenPhrase,
  spokenTotal,
  likePhrase,
  normalizePhraseKey,
  knownSet,
} from '../../shared/progress-core'
import { makeExercise } from '../../shared/practice'
import {
  knownPhraseIndex,
  myPhrases,
  opportunityExamplesBulk,
  unlockExamples,
  unlockKeys,
} from '../../shared/stats'
import { ACHIEVEMENTS, evaluateAchievements } from '../../shared/achievements'

/** Знакомый набор: yo, buscar, teléfono + артикли — шаблон
 *  t-pron-v-do собирается: «Yo busco un teléfono» */
function knownProgress(): Progress {
  const p = emptyProgress()
  for (const id of ['p-yo', 'v-buscar', 'n-telefono', 'd-un', 'd-el', 'd-la', 'd-una']) {
    p.words[id] = { correct: 3, wrong: 0, knownAt: 1 }
  }
  return p
}

describe('Сказано вслух: счётчик и слияние', () => {
  it('bumpSpokenPhrase считает произнесения по ключу, spokenTotal суммирует', () => {
    const p = emptyProgress()
    expect(spokenTotal(p)).toBe(0)
    bumpSpokenPhrase(p, 'quiero un cafe')
    bumpSpokenPhrase(p, 'quiero un cafe')
    bumpSpokenPhrase(p, 'donde esta')
    expect(p.spokenPhrases?.['quiero un cafe']).toBe(2)
    expect(p.spokenPhrases?.['donde esta']).toBe(1)
    expect(spokenTotal(p)).toBe(3)
  })

  it('mergeProgress: счётчики произнесений — максимум (без двойного счёта)', () => {
    const local = emptyProgress()
    local.spokenPhrases = { 'quiero un cafe': 3, 'hola': 1 }
    const remote = emptyProgress()
    remote.spokenPhrases = { 'quiero un cafe': 5 }
    const m = mergeProgress(local, remote)
    // сервер «видел» больше — берём его счётчик, локальный не теряется
    expect(m.spokenPhrases?.['quiero un cafe']).toBe(5)
    expect(m.spokenPhrases?.['hola']).toBe(1)
    // у клиентов без счётчиков поле просто не появляется
    const m2 = mergeProgress(emptyProgress(), emptyProgress())
    expect(m2.spokenPhrases).toBeUndefined()
  })

  it('достижения: spoken-1 после первого произнесения, spoken-25/100 по мере роста', () => {
    const p = emptyProgress()
    // до произнесений речевых бейджей нет
    expect(evaluateAchievements(p, 1).some((a) => a.id.startsWith('spoken-'))).toBe(false)
    bumpSpokenPhrase(p, 'quiero un cafe')
    const got = evaluateAchievements(p, 2)
    expect(got.map((a) => a.id)).toContain('spoken-1')
    expect(got.map((a) => a.id)).not.toContain('spoken-25')
    // 24 разных фразы сверх первой = 25 произнесений
    for (let i = 0; i < 24; i++) bumpSpokenPhrase(p, `frase numero ${i}`)
    const got25 = evaluateAchievements(p, 3)
    expect(got25.map((a) => a.id)).toContain('spoken-25')
    expect(got25.map((a) => a.id)).not.toContain('spoken-100')
    expect(spokenTotal(p)).toBe(25)
  })

  it('старый бейдж «Сказал 100 фраз» переименован: он про практику, а не про речь', () => {
    // честные названия: «сказал» — только про микрофон (spoken-*),
    // сборка плитками — «собрано» (phrases-practiced-*)
    expect(ACHIEVEMENTS.some((a) => a.id === 'phrases-practiced-100')).toBe(true)
    expect(ACHIEVEMENTS.some((a) => a.id === 'phrases-said-100')).toBe(false)
    expect(ACHIEVEMENTS.filter((a) => a.id.startsWith('spoken-')).length).toBe(3)
  })
})

describe('Мои фразы: коллекция и индекс переводов', () => {
  it('лайкнутая фраза находится в индексе: es/ru/урок, счётчик произнесений', () => {
    const p = knownProgress()
    const ex = makeExercise('build', p, () => 0.42)
    expect(ex).toBeTruthy()
    expect(ex!.kind).toBe('build')
    const key = likePhrase(p, ex!, 1000)
    expect(key).toBeTruthy()
    const index = knownPhraseIndex(p)
    const hit = index.get(key!)
    // фраза, собранная из известных слов, обязана найтись перечислением
    expect(hit).toBeTruthy()
    expect(normalizePhraseKey(hit!.es)).toBe(key)
    expect(hit!.ru.length).toBeGreaterThan(0)
    expect(hit!.lesson).toBeGreaterThan(0)
    // коллекция: свежие сверху, счётчик произнесений из прогресса
    const mine = myPhrases(p)
    expect(mine[0]!.key).toBe(key)
    expect(mine[0]!.es).toBe(hit!.es)
    expect(mine[0]!.ru).toBe(hit!.ru)
    expect(mine[0]!.spoken).toBe(0)
    bumpSpokenPhrase(p, key!)
    expect(myPhrases(p)[0]!.spoken).toBe(1)
  })

  it('ключ без перевода (legacy/чужой ключ): каптизованный es, перевод пуст', () => {
    const p = knownProgress()
    p.likedPhrases = { 'mi frase desconocida': 500 }
    const mine = myPhrases(p)
    expect(mine[0]!.key).toBe('mi frase desconocida')
    expect(mine[0]!.es).toBe('Mi frase desconocida')
    expect(mine[0]!.ru).toBeNull()
    expect(mine[0]!.lesson).toBeNull()
  })

  it('пустая коллекция — пустой список', () => {
    expect(myPhrases(knownProgress())).toEqual([])
  })
})

describe('Живые примеры у проекций', () => {
  it('opportunityExamplesBulk: примеры содержат слово-кандидат, без повторов, ≤3', () => {
    const p = knownProgress()
    const candidates = ['v-querer', 'v-tener']
    const bulk = opportunityExamplesBulk(knownSet(p), candidates)
    for (const id of candidates) {
      const list = bulk.get(id)!
      expect(list.length).toBeGreaterThan(0)
      expect(list.length).toBeLessThanOrEqual(3)
      const texts = new Set<string>()
      for (const ex of list) {
        // фраза обязана содержать слово, за которое получила кредит
        expect(ex.words.some((w) => w.id === id)).toBe(true)
        expect(ex.ru.length).toBeGreaterThan(0)
        texts.add(normalizePhraseKey(ex.es))
      }
      // дедупликация сработала
      expect(texts.size).toBe(list.length)
    }
  })

  it('известное слово не получает примеров (новых фраз оно не открывает)', () => {
    const p = knownProgress()
    const bulk = opportunityExamplesBulk(knownSet(p), ['p-yo'])
    expect(bulk.get('p-yo')).toEqual([])
  })

  it('unlockExamples: примеры из открывающихся ключом шаблонов', () => {
    const p = knownProgress()
    // шаблонам «El teléfono es grande» нужна прилагательное:
    // без него ключ v-ser открывает шаблоны, но фраз из текущего
    // словаря не соберётся — и примеров честно нет
    p.words['a-grande'] = { correct: 3, wrong: 0, knownAt: 1 }
    const keys = unlockKeys(p, 4)
    expect(keys.length).toBeGreaterThan(0)
    const ex = unlockExamples(knownSet(p), keys[0]!.words.map((w) => w.id))
    expect(ex.length).toBeGreaterThan(0)
    for (const e of ex) {
      expect(e.es).toBeTruthy()
      expect(e.ru).toBeTruthy()
    }
  })

  it('ключ, не дающий фраз из текущего словаря, — примеров нет (блок опускается)', () => {
    const p = knownProgress()
    const keys = unlockKeys(p, 4)
    const ex = unlockExamples(knownSet(p), keys[0]!.words.map((w) => w.id))
    expect(ex.length).toBe(0)
  })
})
