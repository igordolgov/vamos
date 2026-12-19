// ============================================================
// test/unit/template-lessons.spec.ts — урок шаблона = урок, где
// преподаётся его конструкция. Жалоба пользователя: в Переводчике
// «Нужно» выдавало «Hay que…» с пометкой «Урок 26», но в уроке 26
// («Наречия II») конструкции нет — нумерация уроков перестраивалась
// (dbe4add: вопросительные слова → урок 3, конструкции hay/tener
// que/gustar → урок 7), а поля lesson у шаблонов остались старыми.
// Таблица пинит каждый переклеенный шаблон и якорное слово
// конструкции в строке curriculum — при будущей перенумерации
// тест напомнит обновить шаблоны вместе с учебным планом.
// ============================================================
import { describe, it, expect } from 'vitest'
import { TEMPLATES } from '#shared/phrases/templates'
import { LESSON_WORDS } from '#shared/data/curriculum'
import { buildThoughtIndex, searchThought } from '#shared/thought-search'

/** Номер урока по id слова: строка curriculum, содержащая id */
function lessonOf(id: string): number {
  const i = LESSON_WORDS.findIndex((ids) => ids.includes(id))
  expect(i, `слово ${id} отсутствует в curriculum`).toBeGreaterThanOrEqual(0)
  return i + 1
}

/** Пин урока шаблона + якорное слово конструкции (id, тот же урок) */
const PINS: Array<[string, number, string]> = [
  // Урок 7 «Нравится и конструкции» — hay / hay que / tener que / ir a / gustar / le-les
  ['t-hay-noun', 7, 'cstr-hay'],
  ['t-hay-place', 7, 'cstr-hay'],
  ['t-hay-que-inf', 7, 'cstr-hay-que'],
  ['t-pron-tener-que-inf', 7, 'cstr-tener-que'],
  ['t-pron-ir-a-inf', 7, 'cstr-ir-a'],
  ['t-pron-gustar-np', 7, 'v-gustar'],
  ['t-io-dar-np', 7, 'p-le'],
  ['t-io-escribir-np', 7, 'p-le'],
  ['t-io-decir-np', 7, 'p-le'],
  // Урок 3 «Первые вопросы» — вопросительные слова (были в старом уроке 21)
  ['t-qw-que', 3, 'qw-que'],
  ['t-qw-cuando', 3, 'qw-cuando'],
  ['t-qw-porque', 3, 'qw-por-que'],
  ['t-qw-donde', 3, 'qw-donde'],
  ['t-qw-quien', 3, 'qw-quien'],
  // Урок 6 «Ключевые глаголы» — tener, poder/querer + инфинитив (старый урок 5)
  ['t-pron-tener-noun', 6, 'v-tener'],
  ['t-pron-modal-inf', 6, 'v-poder'],
  // числа 0–10 переехали в урок 5 (P5) — «Tengo dos…» осмыслено с tener (6)
  ['t-pron-tener-num', 6, 'v-tener'],
  // Урок 8 «Семья» — фразы о третьих лицах (старый урок 6 «Семья»)
  ['t-noun-v-do', 8, 'n-padre'],
  // Урок 10 «Люди и профессии» — ser + профессия, личное «а» (теория 10)
  ['t-pron-ser-prof', 10, 'n-maestro'],
  ['t-noun-ser-prof', 10, 'n-maestro'],
  ['t-pron-v-person', 10, 'n-maestro'],
  ['t-noun-v-person', 10, 'n-maestro'],
  // Урок 12 «Сколько и который» — cuál/cuántos/возраст (теория 12)
  ['t-qw-cual-es', 12, 'qw-cual'],
  ['t-qw-cuantos-anos', 12, 'qw-cuanto'],
  // Урок 13 «Дом» — estar + место (теория 13: «estoy en la cocina»)
  ['t-noun-estar-place', 13, 'n-cocina'],
  ['t-qw-donde-estar-place', 13, 'n-cocina'],
  ['t-pron-estar-place', 13, 'n-cocina'],
  // Урок 17 «Прилагательные I» — ser + прилагательное (теория 17)
  ['t-noun-ser-adj', 17, 'a-nuevo'],
  ['t-pron-ser-adj', 17, 'a-nuevo'],
  ['t-noun-v-do-adj', 17, 'a-nuevo'],
  ['t-pron-v-do-adj', 17, 'a-nuevo'],
  // Урок 18 «Состояния (с estar)»
  ['t-pron-estar-state', 18, 'a-cansado'],
  // Урок 23 «Предлоги»
  ['t-pron-v-prep-np', 23, 'prep-con'],
  // Урок 25 «Наречия места и времени» (старый урок 19 «Наречия I»)
  ['t-pron-adv-no-v', 25, 'adv-aqui'],
  ['t-pron-nunca-v', 25, 'adv-nunca'],
  ['t-pron-tampoco-v', 25, 'adv-tampoco'],
  ['t-pron-v-adverb', 25, 'adv-ahora'],
  ['t-pron-v-adverb2', 25, 'adv-ahora'],
  ['t-pron-v-place-adv', 25, 'adv-aqui'],
  // Урок 26 «Наречия II» — despacio/rápido/juntos в строке 26
  ['t-pron-v-manner', 26, 'adv-despacio'],
  // Урок 30 «Дополнения и неопределённые» (старый урок 25)
  ['t-pron-v-nada', 30, 'p-nada'],
  // Урок 32 «Конструкции II» — gerundio, hace + время
  ['t-pron-estar-gerund', 32, 'cstr-estar-gerundio'],
  ['t-hace-tiempo', 32, 'cstr-hace-tiempo'],
  // Урок 75 «Два прошедших: контраст» (волна 4) — фон + эпизод;
  // якоря — слова урока 75, оба в оси своего шаблона
  ['t-contr-imp-past', 75, 'c-mientras'],
  ['t-contr-antes-ahora', 75, 'adv-de-nino'],
  // Урок 76 «Чередование корня» (волна 5) — якоря: новые глаголы,
  // каждый в оси своего шаблона
  ['t-prefiero-np', 76, 'v-preferir'],
  ['t-no-encuentro-np', 76, 'v-encontrar'],
  ['t-almuerzo-hora', 76, 'v-almorzar'],
  // Урок 77 «Condicional» (волна 5) — конструкции-гейты урока
  ['t-pron-podria-inf', 77, 'cstr-podria'],
  ['t-gustaria-inf', 77, 'cstr-me-gustaria'],
  ['t-pron-deberia-inf', 77, 'cstr-deberia'],
  // Урок 78 «Imperativo II» (волна 5, завершение) — якоря: чанк
  // запрета «tan rápido» (ось образа) и конструкция приглашения
  ['t-imp-no-manner', 78, 'adv-tan-rapido'],
  ['t-vamos-a-inf', 78, 'cstr-vamos-a'],
  // Урок 79 «Imperativo III» (волна 6) — якорь: конструкция
  // приглашения с направлением (место вместо инфинитива)
  ['t-vamos-a-place', 79, 'cstr-vamos-place'],
  // Урок 80 «Три прошедших» (волна 7) — якоря: маркер закрытого
  // периода (ось прошедшего) и «ещё не» (ось перфекта-отрицания)
  ['t-contr-perf-indef', 80, 'adv-otro-dia'],
  ['t-perf-todavia-no', 80, 'adv-todavia-no'],
]

describe('уроки шаблонов соответствуют учебному плану', () => {
  it('каждый переклеенный шаблон указывает урок конструкции', () => {
    for (const [id, lesson] of PINS) {
      const t = TEMPLATES.find((x) => x.id === id)
      expect(t, `шаблон ${id} не найден`).toBeDefined()
      expect(t!.lesson, `шаблон ${id}`).toBe(lesson)
    }
  })

  it('якорные слова конструкций лежат в тех же уроках curriculum', () => {
    for (const [, lesson, anchor] of PINS) {
      expect(lessonOf(anchor), `якорь ${anchor}`).toBe(lesson)
    }
  })

  it('у всех шаблонов урок в диапазоне curriculum', () => {
    for (const t of TEMPLATES) {
      expect(t.lesson, `шаблон ${t.id}`).toBeGreaterThanOrEqual(1)
      expect(t.lesson, `шаблон ${t.id}`).toBeLessThanOrEqual(LESSON_WORDS.length)
    }
  })

  it('жалоба пользователя: «нужно» → «Hay que…» из урока 7 (не 26)', () => {
    const index = buildThoughtIndex({ maxLeaves: 48, passes: 3 })
    const hits = searchThought(index, 'нужно', 24)
    expect(hits.length).toBeGreaterThan(0)
    const hay = hits.find((h) => /^hay que/i.test(h.es))
    expect(hay, 'в выдаче «нужно» нет конструкции hay que').toBeDefined()
    expect(hay!.lesson).toBe(7)
  })
})
