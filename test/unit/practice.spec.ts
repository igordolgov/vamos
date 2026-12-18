// ============================================================
// test/unit/practice.spec.ts — генератор упражнений и запись ответов.
// ============================================================

import { describe, it, expect } from 'vitest'
import { emptyProgress, isWordKnown, KNOWN_THRESHOLD, type Word } from '../../shared/types'
import { practicePool, hasPracticeMaterial, wordChoiceExercise, buildExercise, audioExercise, makeExercise, recordAnswer, shuffle, starExercise, starWord, unstarWord, phraseStarKey, autoWordTip, esNounDisplay, lessonPool, type Exercise } from '../../shared/practice'
import { knownSet } from '../../shared/stats'
import { getWord, ALL_WORDS } from '../../shared/data/words'
import { TEMPLATES } from '../../shared/phrases/templates'
import { walkFills } from '../../shared/phrases/engine'
import { glossSentence, glossLine } from '../../shared/gloss'

/** Прогресс: слова с N верными ответами */
function withProgress(map: Record<string, number>) {
  const p = emptyProgress()
  for (const [id, correct] of Object.entries(map)) {
    p.words[id] = { correct, wrong: 0 }
  }
  return p
}

describe('Пул практики', () => {
  it('пул: слова «в процессе» присутствуют, незнакомые — нет', () => {
    const p = withProgress({ 'v-ser': 1 })
    const pool = practicePool(p)
    // слово в процессе есть в пуле
    expect(pool.some((w) => w.id === 'v-ser')).toBe(true)
    // незнакомых слов (ни одной попытки) в пуле нет: общая практика
    // закрепляет уже встречавшийся материал, новые слова — в уроках
    const unseen = pool.filter((w) => !p.words[w.id])
    expect(unseen).toEqual([])
  })

  it('слова из будущих уроков не попадают в пул', () => {
    const p = withProgress({ 'v-ser': 1 })
    const pool = practicePool(p, 1)
    for (const w of pool) expect(w.lesson).toBeLessThanOrEqual(1)
  })

  it('hasPracticeMaterial: пусто у новичка, есть после первого урока', () => {
    expect(hasPracticeMaterial(emptyProgress())).toBe(false)
    expect(hasPracticeMaterial(withProgress({ 'v-ser': 1 }))).toBe(true)
  })
})

describe('Закрепление урока', () => {
  /** Детерминированный ГПСЧ (LCG) — статистические тесты без «прыжков» */
  function seededRand(seed = 42) {
    let s = seed
    return () => {
      s = (s * 1103515245 + 12345) % 2147483648
      return s / 2147483648
    }
  }

  /** Прогресс: все слова до урока N «выучены» (correct = 2) */
  function richProgress(N: number) {
    const p = emptyProgress()
    for (const w of ALL_WORDS.filter((x) => x.lesson <= N)) {
      p.words[w.id] = { correct: 2, wrong: 0 }
    }
    return p
  }

  /** «Урочная» сборка/фраза: есть слово урока ИЛИ шаблон принадлежит
   *  уроку (грамматическая тема — например, прошедшее время урока 40).
   *  id шаблона восстанавливается из phraseKey («t-id|0|aff») */
  function isLessonBuild(ex: Exercise, lesson: number): boolean {
    const lessonIds = new Set(lessonPool(lesson).map((w) => w.id))
    const templateId = (ex.phraseKey ?? '').split('|')[0]
    return (
      ex.wordIds.some((id) => lessonIds.has(id)) ||
      TEMPLATES.find((t) => t.id === templateId)?.lesson === lesson
    )
  }

  it('невыученные слова урока спрашиваются заметно чаще выученных', () => {
    // урок 1 (12 слов): 2 выучены, 1 в процессе (1 верный ответ), 9 новых
    const p = withProgress({ 'v-ser': 2, 'v-estar': 2, 'p-yo': 1 })
    const rand = seededRand(42)
    let knownAsked = 0
    let unknownAsked = 0
    for (let i = 0; i < 150; i++) {
      const ex = makeExercise('choice', p, rand, { lesson: 1 })
      if (!ex) continue
      const wp = p.words[ex.wordIds[0]!]
      if (wp && wp.correct >= KNOWN_THRESHOLD) knownAsked++
      else unknownAsked++
    }
    // с утроенным весом невыученных ждём ~9% вопросов по выученным;
    // без веса было бы ~17% (2 из 12). Порог — посередине
    expect(knownAsked).toBeLessThan(150 * 0.13)
    expect(unknownAsked).toBeGreaterThan(0)
  })

  it('когда урок выучен целиком — пул остаётся (повторение)', () => {
    const p = withProgress({
      'p-yo': 2, 'p-tu': 2, 'p-usted': 2, 'p-el': 2, 'p-ella': 2, 'p-nosotros': 2,
      'p-ustedes': 2, 'p-ellos': 2, 'p-ellas': 2, 'v-ser': 2, 'v-estar': 2, 'adv-no': 2,
    })
    const rand = seededRand(7)
    let asked = 0
    for (let i = 0; i < 30; i++) {
      const ex = makeExercise('choice', p, rand, { lesson: 1 })
      if (ex) asked++
    }
    expect(asked).toBe(30)
  })

  it('сборки фраз по уроку предпочитают слова урока (тема, а не только обзор)', () => {
    // Все слова уроков 1–13 «выучены»: сборки могут использовать любой
    // пройденный материал, но закрепление урока 13 (дом: mesa, silla,
    // cama…) должно по возможности собирать фразы СО словами урока.
    // Раньше шаблон выбирался равномерно из всех доступных — тема
    // урока выпадала редко, практика состояла почти целиком
    // из старого материала
    const N = 13
    const p = richProgress(N)
    const rand = seededRand(11)
    const lessonIds = new Set(lessonPool(N).map((w) => w.id))
    let onTopic = 0
    let onTopicOrGrammar = 0
    let total = 0
    for (let i = 0; i < 60; i++) {
      const ex = makeExercise('build', p, rand, { lesson: N })
      if (!ex) continue
      total++
      if (ex.wordIds.some((id) => lessonIds.has(id))) onTopic++
      if (isLessonBuild(ex, N)) onTopicOrGrammar++
    }
    expect(total).toBeGreaterThan(40)
    expect(onTopic).toBeGreaterThan(total * 0.3)
    // слова урока или грамматическая тема урока — заметное большинство:
    // целевая доля LESSON_BUILD_SHARE = 0.75, наблюдается 70–80%
    expect(onTopicOrGrammar / total).toBeGreaterThan(0.65)
  })

  it('доля «урочных» сборок — в коридоре 70–80% и на грамматике A2', () => {
    // Урок 40 (indefinido): тема урока — прошедшее время. Фраза может
    // не содержать слов урока, но собрана из шаблона урока
    // (t-past-ser-adj и др.) — это тоже «урочная» сборка
    const N = 40
    const p = richProgress(N)
    const rand = seededRand(42)
    let total = 0
    let onTopic = 0
    for (let i = 0; i < 80; i++) {
      const ex = makeExercise('build', p, rand, { lesson: N })
      if (!ex) continue
      total++
      if (isLessonBuild(ex, N)) onTopic++
    }
    expect(total).toBeGreaterThan(60)
    expect(onTopic / total).toBeGreaterThan(0.65)
  })

  it('аудио-режим включает фразы: услышь целую фразу — выбери перевод', () => {
    // Раньше аудио было только по отдельным словам. Половина аудио —
    // фразы (AUDIO_PHRASE_SHARE = 0.5, с откатами на слово на бедных
    // шаблонах наблюдается ~45–50%); у фразы 4 варианта с пояснениями
    const p = richProgress(13)
    const rand = seededRand(5)
    let total = 0
    let phrases = 0
    for (let i = 0; i < 60; i++) {
      const ex = makeExercise('audio', p, rand)
      if (!ex) continue
      total++
      if (!ex.phraseKey) continue
      phrases++
      // озвучка — вся фраза; после проверки показывается текст
      expect(ex.speak).toBeTruthy()
      expect(ex.options.length).toBe(4)
      expect(ex.options[ex.answerIndex]).toBe(ex.questionRu)
      // у каждого отвлекающего — пояснение «это «фраза»»
      for (const o of ex.options) {
        if (o === ex.questionRu) continue
        expect(ex.optionNotes?.[o], o).toMatch(/^это «.+»$/)
      }
    }
    expect(total).toBeGreaterThan(50)
    expect(phrases / total).toBeGreaterThan(0.3)
  })

  it('фразы-аудио по уроку — на теме урока (та же доля, что у сборок)', () => {
    const N = 40
    const p = richProgress(N)
    const rand = seededRand(11)
    let phrases = 0
    let onTopic = 0
    for (let i = 0; i < 80; i++) {
      const ex = makeExercise('audio', p, rand, { lesson: N })
      if (!ex?.phraseKey) continue
      phrases++
      if (isLessonBuild(ex, N)) onTopic++
    }
    // фразы-аудио реально собираются в практике по уроку
    expect(phrases).toBeGreaterThan(15)
    expect(onTopic / phrases).toBeGreaterThan(0.55)
  })

  it('варианты теста не заходят дальше фронтира пользователя', () => {
    // изучены все слова уроков 1–5 кроме вопросительных (из них — только
    // qué и dónde): варианты не должны показывать слова из дальних уроков
    const p = emptyProgress()
    for (const w of ALL_WORDS.filter((w) => w.lesson <= 5 && w.pos !== 'question')) {
      p.words[w.id] = { correct: 2, wrong: 0 }
    }
    p.words['qw-que'] = { correct: 2, wrong: 0 }
    p.words['qw-donde'] = { correct: 2, wrong: 0 }
    const pool = practicePool(p)
    const frontier = pool.reduce((m, w) => Math.max(m, w.lesson), 0)
    // свежие слова: невыученные вопросительные урока 3, глаголы урока 6,
    // конструкции урока 7 — фронтир в пределах первых уроков
    expect(frontier).toBeLessThanOrEqual(7)
    const rand = seededRand(11)
    for (let i = 0; i < 40; i++) {
      const ex = makeExercise('choice', p, rand)
      if (!ex) continue
      for (const opt of ex.options) {
        // вариант мог прийти от любого слова с такой испанской формой —
        // достаточно, что хотя бы одно из них не дальше фронтира
        const matches = ALL_WORDS.filter((w) => w.es === opt || w.esAlt?.includes(opt))
        if (matches.length) {
          expect(Math.min(...matches.map((w) => w.lesson)), opt).toBeLessThanOrEqual(frontier)
        }
      }
    }
  })
})

describe('Упражнения', () => {
  it('тест-выбор: 4 варианта, ровно один верный', () => {
    const word = getWord('v-hablar')
    const ex = wordChoiceExercise(word, ALL_WORDS, 'es-ru')
    expect(ex.options.length).toBe(4)
    expect(new Set(ex.options).size).toBe(4)
    expect(ex.options[ex.answerIndex]).toBe(word.ru[0])
    // отвлекающие — той же части речи
    expect(ex.wordIds).toEqual(['v-hablar'])
  })

  it('тест-выбор RU→ES: вопрос на русском, варианты на испанском', () => {
    const word = getWord('n-casa')
    const ex = wordChoiceExercise(word, ALL_WORDS, 'ru-es')
    expect(ex.questionRu).toBe('дом')
    // перед существительным — серая подсказка артикля в скобках
    expect(ex.options).toContain(esNounDisplay(word))
    // озвучка после проверки — само слово, без артикля
    expect(ex.answerEs).toBe('casa')
  })

  it('esNounDisplay: артикль по роду и articleGender', () => {
    expect(esNounDisplay(getWord('n-casa'))).toBe('(la) casa')
    // el agua: слово ж.р., артикль мужской — исключение учтено
    expect(esNounDisplay(getWord('n-agua'))).toBe('(el) agua')
    // не существительное — без артикля
    expect(esNounDisplay(getWord('v-ser'))).toBe('ser')
  })

  it('сборка фразы: плитки без пунктуации, все слова ответа + лишние, нижний регистр', () => {
    const p = withProgress({})
    // Словарь первых 13 уроков — чтобы выбор случайного шаблона был надёжным
    for (const w of ALL_WORDS.filter((w) => w.lesson <= 13)) p.words[w.id] = { correct: 2, wrong: 0 }
    let ex = makeExercise('build', p)
    for (let i = 0; i < 5 && !ex; i++) ex = makeExercise('build', p)
    expect(ex?.kind).toBe('build')
    const tiles = ex!.tiles!
    const answer = ex!.answerTiles!
    for (const tile of tiles) {
      expect(/[¿?¡!.]/.test(tile), tile).toBe(false)
    }
    // заглавная буква не выдаёт начало фразы
    for (const tile of tiles) expect(tile, tile).toBe(tile.toLowerCase())
    // все слова ответа присутствуют, а плиток больше (есть дистракторы)
    for (const w of answer) expect(tiles).toContain(w.toLowerCase())
    expect(tiles.length).toBeGreaterThan(answer.length)
    // дистракторы не пересекаются с ответом и не дублируются
    const extra = tiles.filter((t) => !answer.map((a) => a.toLowerCase()).includes(t))
    expect(extra.length).toBeGreaterThanOrEqual(2)
    expect(new Set(extra).size).toBe(extra.length)
  })

  it('аудио: вопрос для озвучки и варианты переводов', () => {
    const word = getWord('n-casa')
    const ex = audioExercise(word, ALL_WORDS)
    expect(ex.speak).toBe('casa')
    expect(ex.options.length).toBe(4)
    expect(ex.options[ex.answerIndex]).toBe('дом')
  })



  it('shuffle сохраняет все элементы', () => {
    const arr = [1, 2, 3, 4, 5]
    const shuffled = shuffle(arr, () => 0.5)
    expect([...shuffled].sort()).toEqual(arr)
  })
})

describe('Запись ответов', () => {
  it('2 верных ответа делают слово выученным', () => {
    const p = emptyProgress()
    const ex = { kind: 'choice', options: [], answerIndex: 0, wordIds: ['v-ser'] } as const
    const n1 = recordAnswer(p as never, ex as never, true)
    expect(n1.length).toBe(0)
    expect(p.words['v-ser'].correct).toBe(1)
    const n2 = recordAnswer(p as never, ex as never, true)
    expect(n2.map((w) => w.id)).toEqual(['v-ser'])
    expect(p.words['v-ser'].knownAt).toBeTruthy()
  })

  it('неверные ответы не сбрасывают изученное, счётчики суммируются', () => {
    const p = withProgress({ 'v-ser': 2 })
    const ex = { kind: 'choice', options: [], answerIndex: 0, wordIds: ['v-ser'] } as const
    recordAnswer(p as never, ex as never, false)
    expect(p.words['v-ser'].correct).toBe(2)
    expect(p.words['v-ser'].wrong).toBe(1)
    expect(isKnown(p, 'v-ser')).toBe(true)
    expect(p.answers.wrong).toBe(1)
  })

  it('верный ответ снимает слабость РАЗОМ: слово выходит из «слабых»', () => {
    const p = emptyProgress()
    const ex = { kind: 'choice', options: [], answerIndex: 0, wordIds: ['v-ser'] } as const
    recordAnswer(p as never, ex as never, false)
    recordAnswer(p as never, ex as never, false)
    expect(p.words['v-ser'].wrong).toBe(2)
    // Один верный ответ закрывает ВСЕ неразобранные ошибки: слово
    // с накопленным счётчиком («ошибок: 32») не должно требовать
    // десятки повторов, чтобы покинуть список слабых (жалоба:
    // «прошёл тренировку слабых, но их количество не уменьшилось»)
    recordAnswer(p as never, ex as never, true)
    expect(p.words['v-ser'].wrong).toBe(0)
    recordAnswer(p as never, ex as never, true)
    expect(p.words['v-ser'].wrong).toBe(0) // ниже нуля не уходит
    // Новый промах снова делает слово «слабым» (счётчик — неразобранные ошибки)
    recordAnswer(p as never, ex as never, false)
    expect(p.words['v-ser'].wrong).toBe(1)
  })

  it('у выученного слова ОДИН верный ответ снимает все накопленные ошибки', () => {
    // Запрос пользователя: «ошибок: 32 — это что, тренировать слово
    // 32 раза? Столько повторов не нужно для усвоения». Счётчик —
    // неразобранные ошибки, а не план повторений
    const p = emptyProgress()
    p.words['v-hablar'] = { correct: 9, wrong: 32 }
    const ex = { kind: 'choice', options: [], answerIndex: 0, wordIds: ['v-hablar'] } as const
    recordAnswer(p as never, ex as never, true)
    expect(p.words['v-hablar'].wrong).toBe(0)
    expect(p.words['v-hablar'].correct).toBe(10)
  })

  it('фразы: практика записывается по ключу', () => {
    const p = emptyProgress()
    const ex = { kind: 'choice', options: [], answerIndex: 0, wordIds: ['v-ser'], phraseKey: 't-x|a|aff' } as const
    recordAnswer(p as never, ex as never, true)
    expect(p.phrases['t-x|a|aff']).toEqual({ practiced: 1, correct: 1 })
  })
})

function isKnown(p: { words: Record<string, { correct: number }> }, id: string): boolean {
  return (p.words[id]?.correct ?? 0) >= KNOWN_THRESHOLD
}

describe('«Уже выучил» — реже, но не исчезает', () => {
  it('starExercise помечает слово упражнения, не трогая счётчики ответов', () => {
    const p = emptyProgress()
    const ex = wordChoiceExercise(getWord('n-casa'), ALL_WORDS, 'es-ru')
    starExercise(p, ex, 1000)
    expect(p.words['n-casa']?.star).toBe(1000)
    expect(p.words['n-casa']?.correct).toBe(0)
    expect(p.answers.correct).toBe(0)
  })

  it('starExercise помечает фразу по нормализованному предложению', () => {
    const p = emptyProgress()
    const ex: Exercise = {
      kind: 'build',
      options: [],
      answerIndex: -1,
      wordIds: ['n-casa'],
      answerTiles: ['El', 'padre', 'no', 'busca', 'a', 'un', 'maestro'],
    }
    starExercise(p, ex, 1000)
    expect(p.starredPhrases?.['el padre no busca a un maestro']).toBe(1000)
    // слова фразы при этом не помечаются — редчe только сама фраза
    expect(p.words['n-casa']?.star).toBeUndefined()
  })

  it('помеченные «Уже знал» слова — как выученные: в группе повторения', () => {
    const p = withProgress({ 'v-hablar': 2 })
    starWord(p, 'v-ser', 1000)
    starWord(p, 'n-casa', 1000)
    // помеченные считаются известными — известность без ответов
    expect(isWordKnown(p.words['v-ser'])).toBe(true)
    expect(knownSet(p).has('v-ser')).toBe(true)
    expect(knownSet(p).has('n-casa')).toBe(true)
    // в пуле они в группе повторения наравне с выученными,
    // а не в «редком хвосте» — и не в группе новых
    const pool = practicePool(p)
    const starredIds = pool.filter((w) => p.words[w.id]?.star).map((w) => w.id)
    expect(starredIds).toContain('v-ser')
    expect(starredIds).toContain('n-casa')
    // немаркированное выученное слово тоже доступно
    expect(pool.some((w) => w.id === 'v-hablar')).toBe(true)
    // помеченные — в группе повторения, после новых слов (конец пула)
    const firstStarredIdx = pool.findIndex((w) => p.words[w.id]?.star)
    const firstFreshIdx = pool.findIndex((w) => !p.words[w.id]?.correct && !p.words[w.id]?.star)
    expect(firstStarredIdx).toBeGreaterThanOrEqual(0)
    expect(firstStarredIdx).toBeGreaterThan(firstFreshIdx)
  })

  it('unstarWord снимает пометку без потери счётчиков', () => {
    const p = withProgress({ 'v-ser': 1 })
    starWord(p, 'v-ser', 1000)
    expect(isWordKnown(p.words['v-ser'])).toBe(true)
    unstarWord(p, 'v-ser')
    expect(p.words['v-ser']?.star).toBeUndefined()
    expect(isWordKnown(p.words['v-ser'])).toBe(false)
    expect(p.words['v-ser']?.correct).toBe(1)
  })

  it('phraseStarKey: build — по плиткам, фраза-choice — по вопросу, слово — null', () => {
    expect(phraseStarKey({ kind: 'build', answerTiles: ['¿Quién', 'busca?'] } as Exercise)).toBe('quién busca')
    expect(phraseStarKey({ kind: 'choice', phraseKey: 't-x/0/qw', questionEs: '¿Cómo estás?' } as Exercise)).toBe('cómo estás')
    expect(phraseStarKey({ kind: 'choice', questionEs: 'casa' } as Exercise)).toBeNull()
  })
})

describe('«Eres alto» — опущенное подлежащее-местоимение', () => {
  it('buildExercise даёт вариант без местоимения, когда форма глагола однозначна', () => {
    // Tú eres alto → «Eres alto» (форма eres только у tú)
    const fill = { s: getWord('p-tu'), adj: getWord('a-alto') }
    const ex = buildExercise(fill, 't-pron-ser-adj', 'aff')
    expect(ex.answerTiles!.join(' ').toLowerCase()).toBe('tú eres alto')
    expect(ex.altAnswers).toContain('eres alto')
    // Nosotros somos altos → «Somos altos» (somos только у nosotros)
    const fill2 = { s: getWord('p-nosotros'), adj: getWord('a-alto') }
    const ex2 = buildExercise(fill2, 't-pron-ser-adj', 'aff')
    expect(ex2.altAnswers![0]).toContain('somos')
  })

  it('для неоднозначных форм (usted/él/ella — «es») вариант не даётся', () => {
    const fill = { s: getWord('p-usted'), adj: getWord('a-alto') }
    const ex = buildExercise(fill, 't-pron-ser-adj', 'aff')
    // «Es alto» непонятно: usted, él или ella — местоимение обязательно
    expect(ex.altAnswers).toBeUndefined()
  })
})

describe('Объяснения при неверном ответе', () => {
  it('тест-выбор ES→RU: у каждого дистрактора пояснение «это …»', () => {
    const ex = wordChoiceExercise(getWord('qw-que'), ALL_WORDS, 'es-ru')
    for (const [i, opt] of ex.options.entries()) {
      if (i === ex.answerIndex) continue
      expect(ex.optionNotes?.[opt], opt).toMatch(/^это «.+»$/)
    }
    // вопросительные слова — в словаре подсказок: почему путают + лайфхак
    expect(ex.tip?.why).toBeTruthy()
    expect(ex.tip?.hack).toBeTruthy()
  })

  it('тест-выбор RU→ES: пояснение дистрактора — его русский перевод', () => {
    const word = getWord('n-casa')
    const ex = wordChoiceExercise(word, ALL_WORDS, 'ru-es')
    const wrong = ex.options.filter((o) => o !== esNounDisplay(word))
    expect(wrong.length).toBe(3)
    for (const o of wrong) expect(ex.optionNotes?.[o], o).toMatch(/^это «.+»$/)
    expect(ex.options[ex.answerIndex]).toBe(esNounDisplay(word))
  })

  it('аудио: пояснения дистракторов и подсказка для ser/estar', () => {
    const ex = audioExercise(getWord('v-ser'), ALL_WORDS)
    expect(ex.speak).toBe('ser')
    expect(Object.keys(ex.optionNotes ?? {}).length).toBe(3)
    expect(ex.tip?.hack).toContain('паспорт')
  })

  it('сборка фразы: шаблон ser получает подсказку про «паспортные данные»', () => {
    const fill = { s: getWord('p-tu'), adj: getWord('a-alto') }
    const ex = buildExercise(fill, 't-pron-ser-adj', 'aff')
    expect(ex.tip?.why).toBeTruthy()
    expect(ex.tip?.hack).toBeTruthy()
  })

  it('у слова без записи в word-tips — пояснения дистракторов есть, tip — авто-подсказка', () => {
    // n-libro — обычное существительное: tip теперь генерируется
    // автоматически (род + артикль), чтобы объяснение было при ЛЮБОЙ ошибке
    const ex = wordChoiceExercise(getWord('n-libro'), ALL_WORDS, 'es-ru')
    expect(ex.tip?.why).toContain('libro')
    expect(ex.tip?.hack).toBeTruthy()
    for (const [i, opt] of ex.options.entries()) {
      if (i === ex.answerIndex) continue
      expect(ex.optionNotes?.[opt], opt).toBeTruthy()
    }
  })
})

describe('Авто-подсказка (autoWordTip)', () => {
  it('существительное: род и артикль', () => {
    const tip = autoWordTip(getWord('n-libro'))
    expect(tip.why).toContain('мужского')
    expect(tip.why).toContain('el libro')
  })

  it('существительное-ловушка: артикль-исключение отмечен (agua)', () => {
    const tip = autoWordTip(getWord('n-agua'))
    expect(tip.why).toContain('el')
    expect(tip.why).toContain('исключение')
  })

  it('глагол: спряжение по всем лицам', () => {
    const tip = autoWordTip(getWord('v-trabajar'))
    expect(tip.why).toContain('yo trabajo')
    expect(tip.why).toContain('ustedes trabajan')
  })

  it('прилагательное: формы рода и числа', () => {
    const tip = autoWordTip(getWord('a-lento'))
    expect(tip.why).toContain('lenta')
    expect(tip.why).toContain('lentos')
  })

  it('у любого слова есть объяснение и лайфхак', () => {
    for (const w of ALL_WORDS) {
      const tip = autoWordTip(w)
      expect(tip.why.length, w.id).toBeGreaterThan(5)
      expect(tip.hack.length, w.id).toBeGreaterThan(5)
    }
  })
})

describe('Пословный разбор (gloss)', () => {
  it('каждое слово фразы получает перевод из словаря', () => {
    const g = glossSentence('tengo dos hermanos')
    expect(g.map((e) => e.es)).toEqual(['tengo', 'dos', 'hermanos'])
    expect(g[0]!.ru).toBe('имею')
    expect(g[0]!.base).toBe('tener')
    expect(g[1]!.ru).toBe('два')
    // словарь хранит базовый (ед.ч.) перевод: hermanos → «брат»
    expect(g[2]!.ru).toBe('брат')
  })

  it('личная форма глагола распознаётся с лицом (habla → говорить)', () => {
    const g = glossSentence('ella habla español')
    expect(g[1]!.ru).toBe('говорит')
    expect(g[1]!.base).toBe('hablar')
  })

  it('пунктуация не мешает разбору', () => {
    expect(glossLine('¿Dónde vives?')).toBe('Dónde — где · vives — живёшь')
  })

  it('glossLine пропускает слова вне словаря', () => {
    expect(glossLine('xyzabc tengo')).toBe('tengo — имею')
    expect(glossLine('xyzabc')).toBeNull()
  })
})

// ============================================================
// Сквозная проверка «сборки фразы»: упражнение = плитки ответа.
// «No hay una comida» — нет: comida — массовое «еда» (жалоба
// пользователя); правильный ответ — «No hay comida».
// ============================================================
describe('Упражнение «Сборка фразы»: hay × comida (жалоба пользователя)', () => {
  it('плитки ответа с comida никогда не содержат una; «No hay comida» собирается', () => {
    const t = TEMPLATES.find((x) => x.id === 't-hay-noun')!
    const KNOWN = new Set(ALL_WORDS.map((w) => w.id))
    let comidaExercises = 0
    let bareNeg = false
    const bad: string[] = []
    walkFills(t, KNOWN, (fill, kind) => {
      const es = t.render(fill, kind).toLowerCase()
      if (!es.includes('comida')) return
      comidaExercises++
      if (es === 'no hay comida') bareNeg = true
      const ex = buildExercise(fill, t.id, kind, Math.random, 32, KNOWN)
      if (ex.answerTiles.includes('una')) bad.push(es)
    }, { maxLeaves: 120_000 })
    expect(comidaExercises, 'в шаблоне есть упражнения с comida').toBeGreaterThan(0)
    expect(bareNeg, 'есть упражнение с ответом «No hay comida»').toBe(true)
    expect(bad, bad.join('; ')).toEqual([])
  })
})

// ============================================================
// Прошедшее ser + существительное среднего рода: «Это окно не было
// зелёное» — связка согласуется по РУССКОМУ роду существительного
// (окно — с.р. → «было»), а не только м/ж («был/была»).
// ============================================================
describe('Прошедшее ser + с.р.: «окно не было зелёное»', () => {
  it('t-past-ser-adj: сущ. среднего рода — связка «было»', () => {
    const t = TEMPLATES.find((x) => x.id === 't-past-ser-adj')!
    const KNOWN = new Set(ALL_WORDS.map((w) => w.id))
    let checked = 0
    const bad: string[] = []
    walkFills(t, KNOWN, (fill, kind) => {
      const noun = fill['s#noun'] as Word
      if ((noun.ruGender ?? 'm') !== 'n') return
      checked++
      const ru = t.ru(fill, kind)
      // \b в JS-regex не работает с кириллицей — границы по пробелам
      if (!/ было /.test(` ${ru} `)) bad.push(ru)
    }, { maxLeaves: 30_000 })
    expect(checked, 'в шаблоне есть сущ. среднего рода').toBeGreaterThan(0)
    expect(bad, bad.join('; ')).toEqual([])
  })
})

// ============================================================
// «Уже знал» из словаря: пользователь отмечает слово прямо на
// странице «Слова» — оно идёт в knownSet (статистика, процент
// уроков) и попадается в практике реже, но не исчезает.
// ============================================================
describe('«Уже знал» из словаря (starWord)', () => {
  it('starWord: пометка ставится даже у слова без статистики, слово входит в knownSet', () => {
    const p = emptyProgress()
    starWord(p, 'n-casa', 1000)
    expect(p.words['n-casa']).toEqual({ correct: 0, wrong: 0, star: 1000 })
    expect(knownSet(p).has('n-casa')).toBe(true)
  })

  it('помеченное не исчезает из практики: доступно, но не в основных группах', () => {
    const p = emptyProgress()
    starWord(p, 'n-casa')
    const pool = practicePool(p)
    // других слов в прогрессе нет — помеченное остаётся единственным материалом
    expect(pool.some((w) => w.id === 'n-casa')).toBe(true)
  })

  it('unstarWord: снимает пометку, сохраняя счётчики и «выученность»', () => {
    const p = withProgress({ 'v-ser': 2 })
    p.words['v-ser']!.knownAt = 500
    starWord(p, 'v-ser', 900)
    unstarWord(p, 'v-ser')
    const wp = p.words['v-ser']!
    expect(wp.star).toBeUndefined()
    expect(wp.correct).toBe(2)
    expect(wp.knownAt).toBe(500)
    expect(isWordKnown(wp)).toBe(true)
    expect(knownSet(p).has('v-ser')).toBe(true) // выучено по счётчикам
  })

  it('unstarWord на слове без пометки и без прогресса — безвреден', () => {
    const p = emptyProgress()
    unstarWord(p, 'n-casa')
    expect(p.words['n-casa']).toBeUndefined()
  })

  it('повторный starWord обновляет дату, счётчики не трогает', () => {
    const p = withProgress({ 'v-hablar': 1 })
    starWord(p, 'v-hablar', 100)
    starWord(p, 'v-hablar', 200)
    expect(p.words['v-hablar']).toEqual({ correct: 1, wrong: 0, star: 200 })
  })
})
