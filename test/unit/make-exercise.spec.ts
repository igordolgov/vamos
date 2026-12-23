// ============================================================
// test/unit/make-exercise.spec.ts — makeExercise на богатом
// прогрессе (изолированный файл: движок чувствителен к порядку
// инициализации модулей в одном spec-файле).
// ============================================================

import { describe, it, expect } from 'vitest'
import { emptyProgress } from '../../shared/types'
import { ALL_WORDS, getWord } from '../../shared/data/words'
import { makeExercise, hasPracticeMaterial, normalizePhraseKey, lessonPool, wordChoiceExercise, activeExercise, type Exercise } from '../../shared/practice'

/** Прогресс со словами первых 13 уроков (correct = 2 — «выучено») */
function richProgress() {
  const p = emptyProgress()
  for (const w of ALL_WORDS.filter((w) => w.lesson <= 13)) {
    p.words[w.id] = { correct: 2, wrong: 0 }
  }
  return p
}

describe('makeExercise', () => {
  it('choice — 4 варианта и верный ответ', () => {
    const ex = makeExercise('choice', richProgress())
    expect(ex).not.toBeNull()
    expect(ex!.kind).toBe('choice')
    expect(ex!.options.length).toBe(4)
    expect(ex!.options[ex!.answerIndex]).toBeTruthy()
  })

  it('build — плитки содержат ответ и лишние слова', () => {
    let ex = makeExercise('build', richProgress())
    for (let i = 0; i < 20 && !ex; i++) ex = makeExercise('build', richProgress())
    expect(ex).not.toBeNull()
    expect(ex!.kind).toBe('build')
    const answer = ex!.answerTiles!
    for (const w of answer) expect(ex!.tiles).toContain(w.toLowerCase())
    expect(ex!.tiles!.length).toBeGreaterThan(answer.length)
    expect(ex!.hint.length).toBeGreaterThan(0)
  })

  it('audio — озвучка и варианты переводов', () => {
    const ex = makeExercise('audio', richProgress())
    expect(ex).not.toBeNull()
    expect(ex!.kind).toBe('audio')
    expect(ex!.speak).toBeTruthy()
    expect(ex!.options.length).toBe(4)
  })

  it('гость без прогресса: упражнений нет — практика подскажет пройти урок', () => {
    // Общая практика закрепляет уже встречавшийся материал. У новичка его
    // нет: makeExercise возвращает null, а меню практики вместо плиток
    // показывает подсказку «пройдите урок» (hasPracticeMaterial)
    expect(makeExercise('choice', emptyProgress())).toBeNull()
    expect(makeExercise('build', emptyProgress())).toBeNull()
    expect(hasPracticeMaterial(emptyProgress())).toBe(false)
  })

  it('прошёл урок один раз: в общей практике только его слова', () => {
    // Урок 1 пройден единожды (correct = 1, ещё не «выучено»): практика
    // спрашивает именно эти слова, а не материал будущих уроков
    const p = emptyProgress()
    for (const w of ALL_WORDS.filter((w) => w.lesson <= 1)) {
      p.words[w.id] = { correct: 1, wrong: 0 }
    }
    expect(hasPracticeMaterial(p)).toBe(true)
    const ex = makeExercise('choice', p)
    expect(ex).not.toBeNull()
    for (const id of ex!.wordIds) expect(getWord(id).lesson).toBe(1)
  })

  it('прошёл уроки один раз: фразы собираются только из встречавшихся слов', () => {
    // Раньше общая практика «расширяла уровень» вверх по урокам, и во
    // фразы просачивались незнакомые слова. Теперь — только встречавшийся
    // материал (seen: хоть одна попытка) и изученное (knownSet)
    const p = emptyProgress()
    for (const w of ALL_WORDS.filter((w) => w.lesson <= 4)) {
      p.words[w.id] = { correct: 1, wrong: 0 }
    }
    let ex: Exercise | null = makeExercise('build', p)
    for (let i = 0; i < 30 && !ex; i++) ex = makeExercise('build', p)
    expect(ex).not.toBeNull()
    const seenIds = new Set(Object.keys(p.words))
    for (const id of ex!.wordIds) expect(seenIds.has(id), id).toBe(true)
  })

  it('практика по уроку — слова только этого урока', () => {
    for (let i = 0; i < 10; i++) {
      const ex = makeExercise('choice', richProgress(), Math.random, { lesson: 2 })
      expect(ex).not.toBeNull()
      for (const id of ex!.wordIds) {
        expect(getWord(id).lesson).toBe(2)
      }
    }
  })

  it('практика по уроку: даже без выученных слов сборка берёт слова урока', () => {
    // Слова урока 1 (приветствия/вежливость — конструкции) участвуют в
    // сборке, даже если пользователь ещё не отвечал на них: новичок,
    // открывший урок, сразу закрепляет его материал. Сборка доступна и
    // без выученных слов — practice.vue уже не откатывает на тест-выбор
    const lesson1 = new Set(lessonPool(1).map((w) => w.id))
    let ex: Exercise | null = makeExercise('build', emptyProgress(), Math.random, { lesson: 1 })
    for (let i = 0; i < 20 && !ex; i++) {
      ex = makeExercise('build', emptyProgress(), Math.random, { lesson: 1 })
    }
    expect(ex).not.toBeNull()
    for (const id of ex!.wordIds) expect(lesson1.has(id), id).toBe(true)
    // урок 2 (артикли одни не собирают фраз) — сборки нет: practice.vue
    // откатывается на тест-выбор по словам урока
    let ex2: Exercise | null = makeExercise('build', emptyProgress(), Math.random, { lesson: 2 })
    for (let i = 0; i < 20 && !ex2; i++) {
      ex2 = makeExercise('build', emptyProgress(), Math.random, { lesson: 2 })
    }
    expect(ex2).toBeNull()
  })

  it('практика по уроку: во фразах только изученные слова', () => {
    const p = emptyProgress()
    // Выучены все слова уроков <= 12
    for (const w of ALL_WORDS.filter((w) => w.lesson <= 12)) {
      p.words[w.id] = { correct: 2, wrong: 0 }
    }
    const known = new Set(Object.keys(p.words))
    for (let i = 0; i < 10; i++) {
      const ex = makeExercise('build', p, Math.random, { lesson: 1 })
      expect(ex).not.toBeNull()
      // каждое слово фразы — изученное, а не «материал до уровня»
      for (const id of ex!.wordIds) expect(known.has(id), id).toBe(true)
    }
  })

  it('практика по уроку 21: слова урока попадают во фразы, даже если ещё не выучены', () => {
    // Жалоба: «в Практике по уроку только Тест-выбор использует слова и
    // тему из урока». Раньше заливка шаблонов сэмплировалась только из
    // выученных слов (knownSet), и урок 21 «Еда и напитки I» собирал
    // фразы без единого слова урока («¿Qué haces?», «¿Cuál es la cama?»).
    // Теперь слова урока участвуют в заливке: «урочная» доля сборок
    // (LESSON_BUILD_SHARE ~90%) — фразы СО СЛОВАМИ урока, остальные —
    // обзор изученного. Слова будущих уроков по-прежнему не просачиваются
    const p = emptyProgress()
    // Выучены уроки 1–20; слова урока 21 (Еда и напитки I) — НОВЫЕ
    for (const w of ALL_WORDS.filter((w) => w.lesson <= 20)) {
      p.words[w.id] = { correct: 2, wrong: 0 }
    }
    const lesson21 = new Set(lessonPool(21).map((w) => w.id))
    let withLessonWord = 0
    for (let i = 0; i < 60; i++) {
      const ex = makeExercise('build', p, Math.random, { lesson: 21 })
      expect(ex).not.toBeNull()
      // каждое слово фразы — изученное ИЛИ слово урока 21; ничего из уроков дальше 21
      for (const id of ex!.wordIds) {
        expect(!!p.words[id] || lesson21.has(id), id).toBe(true)
        expect(getWord(id).lesson).toBeLessThanOrEqual(21)
      }
      if (ex!.wordIds.some((id) => lesson21.has(id))) withLessonWord++
    }
    // «урочность» в коридоре LESSON_BUILD_SHARE: большинство сборок —
    // со словами урока (раньше было 0 из 60; при доле 0.9 ждём ~54 из 60)
    expect(withLessonWord).toBeGreaterThanOrEqual(45)
  })

  it('практика по уроку 21: аудио-фразы тоже используют слова урока', () => {
    // Аудио-фразы собираются той же pickLessonFill — слова урока и там
    const p = emptyProgress()
    for (const w of ALL_WORDS.filter((w) => w.lesson <= 20)) {
      p.words[w.id] = { correct: 2, wrong: 0 }
    }
    const lesson21 = new Set(lessonPool(21).map((w) => w.id))
    let phraseWithLesson = 0
    let phraseTotal = 0
    for (let i = 0; i < 80; i++) {
      const ex = makeExercise('audio', p, Math.random, { lesson: 21 })
      expect(ex).not.toBeNull()
      for (const id of ex!.wordIds) expect(getWord(id).lesson).toBeLessThanOrEqual(21)
      // фраза (не слово): в speak есть пробел
      if (ex!.speak && ex!.speak.includes(' ')) {
        phraseTotal++
        if (ex!.wordIds.some((id) => lesson21.has(id))) phraseWithLesson++
      }
    }
    // среди аудио-фраз есть «урочные» со словами урока (раньше — ни одной)
    expect(phraseTotal).toBeGreaterThan(0)
    expect(phraseWithLesson).toBeGreaterThan(0)
  })

  it('вопросительные слова не появляются раньше, чем изучены', () => {
    // Выучены слова первых 2 уроков: вопросительные (урок 3) — нет.
    // Раньше «¿Cómo estás?» собирался без изученного «cómo».
    const p = emptyProgress()
    for (const w of ALL_WORDS.filter((w) => w.lesson <= 2)) {
      p.words[w.id] = { correct: 2, wrong: 0 }
    }
    const qwTokens = ['quién', 'quiénes', 'cómo', 'cuándo', 'cuánto', 'cuántos', 'cuánta', 'cuántas', 'dónde', 'qué', 'cuál', 'cuáles', 'por qué']
    for (let i = 0; i < 30; i++) {
      const ex = makeExercise('build', p)
      if (!ex) continue
      const s = (ex.answerTiles ?? []).join(' ').toLowerCase()
      const hit = qwTokens.find((t) => s.includes(t))
      expect(hit, `фраза «${s}» содержит неизученное «${hit}»`).toBeUndefined()
    }
    // В тесте-выборе вопросительные слова как НОВЫЕ слова следующего
    // урока допустимы (механика знакомства со словами) — проверяем
    // только сборку фраз: там неизученных qw быть не должно
  })

  it('помеченная «уже выучил» фраза не возвращается генератором, пока есть другие', () => {
    const p = richProgress()
    // Помечаем все фразы одного шаблона через конкретное предложение.
    // Ключ — НОРМАЛИЗОВАННЫЙ (как его хранит приложение: phraseStarKey →
    // normalizePhraseKey убирает знаки: «hola, qué tal» → «hola qué tal»);
    // раньше тест помечал сырым ключом с запятой — пометка не находилась
    // и фраза-приветствие возвращалась (флейк ~4% прогонов)
    let seen: string[] = []
    for (let i = 0; i < 40; i++) {
      const ex = makeExercise('build', p)
      if (ex) seen.push(normalizePhraseKey((ex.answerTiles ?? []).join(' ')))
    }
    expect(seen.length).toBeGreaterThan(0)
    const target = seen[0]!
    p.starredPhrases = { [target]: 1000 }
    // 30 генераций: помеченная фраза может появиться только если
    // всё остальное тоже помечено — здесь этого нет
    for (let i = 0; i < 30; i++) {
      const ex = makeExercise('build', p)
      if (!ex) continue
      const s = normalizePhraseKey((ex.answerTiles ?? []).join(' '))
      expect(s, `${s} — помеченная фраза вернулась`).not.toBe(target)
    }
  })

  it('say — «Скажи то же самое»: промпт на русском, эталон на испанском, есть ввод', () => {
    let ex: Exercise | null = null
    for (let i = 0; i < 20 && !ex; i++) ex = makeExercise('say', richProgress())
    expect(ex).not.toBeNull()
    expect(ex!.kind).toBe('say')
    // промпт — русская фраза (что сказать), эталон — испанская
    expect(ex!.questionRu).toBeTruthy()
    expect(ex!.answerEs).toBeTruthy()
    expect(ex!.answerEs).not.toBe(ex!.questionRu)
    // запасной путь (Firefox) — набрать ответ: typeAnswer без пунктуации
    // в нижнем регистре, совпадает с эталоном после нормализации
    expect(normalizePhraseKey(ex!.typeAnswer ?? '')).toBe(normalizePhraseKey(ex!.answerEs))
    expect(ex!.hint).toBeTruthy()
  })

  it('say — тот же отбор материала, что у build: без встречавшихся слов фразы нет', () => {
    expect(makeExercise('say', emptyProgress())).toBeNull()
  })

  it('say — практикуется по уроку, как build', () => {
    // Жребий LESSON_BUILD_SHARE (0.9) отправляет ~10% вызовов в «обзор» —
    // один вызов с Math.random флейкал; проверяем статистически, как у build
    const p = richProgress()
    const lesson13 = new Set(lessonPool(13).map((w) => w.id))
    let withLessonWord = 0
    for (let i = 0; i < 60; i++) {
      const ex = makeExercise('say', p, Math.random, { lesson: 13 })
      expect(ex).not.toBeNull()
      expect(ex!.kind).toBe('say')
      if (ex!.wordIds.some((id) => lesson13.has(id))) withLessonWord++
    }
    // «урочность» в коридоре LESSON_BUILD_SHARE: большинство фраз — со
    // словами урока (при доле 0.9 ждём ~54 из 60)
    expect(withLessonWord).toBeGreaterThanOrEqual(45)
  })
})

// ============================================================
// Вопрос определителя количества (жалоба пользователя: «много
// (mucha gente, muchos libros)» — странное уточнение в скобках,
// появляется и в экзамене, подсказывает и сбивает: видя «mucha»,
// вводишь её, а верным считался только базовый род «mucho»).
// Вопрос теперь БЕЗ скобочных примеров — и в практике, и в экзамене
// (общий determinerQuestionRu); примеры согласования остались на
// карточке слова. Род/число «много»/«мало» не задаёт — любая
// согласованная форма засчитывается как верный ответ
// ============================================================
describe('d-mucho: вопрос упражнений RU→ES', () => {
  it('вопрос choice RU→ES и active — «много» без примеров-подсказок', () => {
    const w = getWord('d-mucho')
    const ex = wordChoiceExercise(w, ALL_WORDS, 'ru-es', Math.random)
    expect(ex.kind).toBe('choice')
    expect(ex.questionRu).toBe('много')
    expect(ex.questionRu).not.toMatch(/\bmucho|much[aos]\b/) // форма-ответ не светится в вопросе
    const act = activeExercise(w)
    expect(act.questionRu).toBe('много')
  })

  it('вопрос артикля — ruHint без скобок, не тронут', () => {
    const ex = wordChoiceExercise(getWord('d-el'), ALL_WORDS, 'ru-es', Math.random)
    expect(ex.questionRu).toBe('определённый артикль мужского рода')
    const act = activeExercise(getWord('d-el'))
    expect(act.questionRu).toBe('определённый артикль мужского рода')
  })

  it('active: «много» засчитывает согласованные формы (mucha/muchos/muchas)', () => {
    const act = activeExercise(getWord('d-mucho'))
    expect(act.typeAnswer).toBe('mucho')
    expect(act.altTypeAnswers).toEqual(expect.arrayContaining(['mucha', 'muchos', 'muchas']))
  })

  it('active: «мало» тоже принимает формы (poca/pocos/pocas)', () => {
    const act = activeExercise(getWord('d-poco'))
    expect(act.questionRu).toBe('мало')
    expect(act.altTypeAnswers).toEqual(expect.arrayContaining(['poca', 'pocos', 'pocas']))
  })
})
