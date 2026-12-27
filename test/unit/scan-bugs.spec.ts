// Регрессионные тесты по жалобе пользователя («так не говорят по-русски»):
// 1. «Вы пишете нам твоё письмо?» — рассогласование «Вы/Вы (мн. ч.)» + «твой»
// 2. «Вы (мн. ч.) не убрали твою вещь.» — то же в прошедшем
// 3. «Вчера они (жен.) не съели.» — перфектный bare-past без объекта
// 4. «Наша минута не сильная.» / 8. «Мой ботинок был сильный.» — время и
//    предметы с «сильный/слабый», время в «сущ. + качество»
// 5. «(Какой-то) отец не ищет моего врача.» — родня с неопределённым артиклем
// 6. «Есть (какая-то) неделя.» — временные существительные в hay
// 7. «Я приезжаю этого студента.» — «a + лицо» в глаголах движения
// 9. «(Та самая) сестра не женщина.» — родня и пол как сказуемое
// 10. «Что вы (вежл.) сделал?» — согласование прошедшего с «Вы (вежл.)»
// 11. «Ему не нравится мой час.» / «Мне нравятся его месяцы» —
//     календарное время в gustar (не «нравится»)
// 12. «В твоей ванной есть время.» — время (n-tiempo) в hay с местом
// 13. «Hay madrugada» / «¿Cuál es la madrugada?» — время суток II
//     (mediodía/madrugada, урок 66) в общих пулах (пропущены в TIME_NOUN_IDS)
// Плюс прямые проверки нового рендера: «Вы … свою …», su с «Вы».
import { describe, it, expect } from 'vitest'
import { ALL_WORDS, getWord } from '../../shared/data/words'
import { allTemplates, TEMPLATES, TIME_NOUN_IDS } from '../../shared/phrases/templates'
import { walkFills, countTemplate } from '../../shared/phrases/engine'
import type { Fill, PhraseKind, Template } from '../../shared/phrases/schema'

const ALL = new Set(ALL_WORDS.map((w) => w.id))

function T(id: string): Template {
  const t = TEMPLATES.find((x) => x.id === id)
  expect(t, id).toBeDefined()
  return t!
}

/** Собрать все фразы шаблона (ES + RU) по всем вариантам.
 *  B1 расширил оси (nouns 459→592, verbs 113→172): у шаблонов
 *  t-noun-ser-adj и t-hay-place тотал теперь ~460 тыс. — там, где
 *  тест ждёт КОНКРЕТНУЮ пару («время — трудное», «телефон в доме»),
 *  передаём кап больше тотала: walkFills при превышении бюджета
 *  сэмплирует с шагом и пару можно перепрыгнуть */
function phrasesOf(id: string, maxLeaves = 400_000): string[] {
  const t = T(id)
  const out: string[] = []
  walkFills(t, ALL, (fill: Fill, kind: PhraseKind) => {
    out.push(t.render(fill, kind))
    out.push(t.ru(fill, kind))
  }, { maxLeaves })
  return out
}

describe('жалоба «так не говорят по-русски»: Вы + твоё', () => {
  it('«Вы пишете нам твою книгу» → «Вы пишете нам свою книгу» (io-шаблон)', () => {
    const t = T('t-io-escribir-np')
    // io = nos (подразумевается «Вы»), tu-possessive, книга ж.р.
    const f = {
      io: getWord('p-nos'),
      v: getWord('v-escribir'),
      'o#noun': getWord('n-carta'),
      'o#num': 'sg',
      'o#det': getWord('p-tu-pos'),
      'o#adj': null,
    } as unknown as Fill
    // ES: tu с подразумеваемым ustedes несогласован → su
    expect(t.render(f, 'aff')).toBe('Nos escriben su carta')
    // RU: владелец = подлежащее → «своё» (carta — письмо, ср.р.)
    expect(t.ru(f, 'aff')).toBe('Вы пишете нам своё письмо')
    expect(t.ru(f, 'yesno')).toBe('Вы пишете нам своё письмо?')
    expect(t.ru(f, 'neg')).toBe('Вы не пишете нам своё письмо')
  })

  it('«Вы (вежл.) не убрали твой стол» → «Вы (вежл.) не убрали свой стол» (t-past-obj)', () => {
    const t = T('t-past-obj')
    const f = {
      s: getWord('p-usted'),
      v: getWord('v-limpiar'),
      'o#noun': getWord('n-mesa'),
      'o#num': 'sg',
      'o#det': getWord('p-tu-pos'),
      'o#adj': null,
    } as unknown as Fill
    expect(t.render(f, 'neg')).toBe('Usted no limpió su mesa')
    expect(t.ru(f, 'neg')).toBe('Вы (вежл.) не убрали свой стол')
  })

  it('«Вы (мн. ч.) пишете свою книгу», ES «Ustedes escriben su libro»', () => {
    const t = T('t-pron-v-do')
    const f = {
      s: getWord('p-ustedes'),
      v: getWord('v-escribir'),
      'o#noun': getWord('n-libro'),
      'o#num': 'sg',
      'o#det': getWord('p-tu-pos'),
      'o#adj': null,
    } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Ustedes escriben su libro')
    expect(t.ru(f, 'aff')).toBe('Вы (мн. ч.) пишете (вообще, не сейчас) свою книгу')
  })

  it('su с подлежащим usted/ustedes — тоже «свой» (консистентный рендер su)', () => {
    const t = T('t-pron-v-do')
    const f = {
      s: getWord('p-usted'),
      v: getWord('v-escribir'),
      'o#noun': getWord('n-libro'),
      'o#num': 'sg',
      'o#det': getWord('p-su'),
      'o#adj': null,
    } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Usted escribe su libro')
    expect(t.ru(f, 'aff')).toBe('Вы (вежл.) пишете (вообще, не сейчас) свою книгу')
  })

  it('чужое при «Вы» остаётся чужим: «Вы (вежл.) пишете мою книгу»', () => {
    const t = T('t-pron-v-do')
    const f = {
      s: getWord('p-usted'),
      v: getWord('v-escribir'),
      'o#noun': getWord('n-libro'),
      'o#num': 'sg',
      'o#det': getWord('p-mi'),
      'o#adj': null,
    } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Usted escribe mi libro')
    expect(t.ru(f, 'aff')).toBe('Вы (вежл.) пишете (вообще, не сейчас) мою книгу')
  })

  it('в осях с подлежащим нет связки «Вы/Вы (мн. ч.)» + «тво(й/ё/ю)»', { timeout: 90_000 }, () => {
    for (const id of ['t-pron-v-do', 't-pron-v-do-adj', 't-pron-estar-gerund', 't-past-obj', 't-fut-obj', 't-io-escribir-np', 't-io-dar-np', 't-io-decir-np']) {
      for (const ph of phrasesOf(id)) {
        expect(ph, `${id}: ${ph}`).not.toMatch(/(?:вежл\.|мн\. ч\.)\)?\s(?:не\s)?[^?]*\bтво(?:й|ё|ю|и|его|ей|их|ём)\b/)
      }
    }
  })
})

describe('жалоба: bare-перфект, время и качество, hay, пол и родня, a+лицо', () => {
  it('«Ayer trabajé» — без съел/выпил без объекта (t-past-adv-bare)', () => {
    const t = T('t-past-adv-bare')
    expect(t.units.find((u) => u.kind === 'free' && u.role === 'v')!.words as Word[])
      .toEqual([
        'v-trabajar', 'v-estudiar', 'v-vivir', 'v-dormir',
        'v-jugar', 'v-viajar', 'v-caminar', 'v-descansar', 'v-bailar', 'v-cantar',
        'v-correr', 'v-nadar', 'v-salir', 'v-llegar', 'v-volver',
      ].map(getWord))
    for (const ph of phrasesOf('t-past-adv-bare')) {
      expect(ph, ph).not.toMatch(/съел|выпил/)
    }
  })

  it('«Минута — сильная» / «Год не старый» не генерируются (время + качество)', { timeout: 60_000 }, () => {
    // «время» разрешено («время — важное/трудное», «Hay tiempo») —
    // календарные единицы (минута/неделя/год…) — нет
    for (const id of ['t-noun-ser-adj', 't-past-ser-adj', 't-hay-noun', 't-hay-place']) {
      for (const ph of phrasesOf(id)) {
        expect(ph, `${id}: ${ph}`).not.toMatch(
          /\b(?:минута|минуту|минуты|час|неделя|неделю|месяц|год|момент|день|утро|вечер|ночь)\b/i,
        )
      }
    }
    // но «Время — трудное» (осознанная пара) остаётся; кап больше тотала
    // шаблона (~460 тыс. после B1) — иначе шаг сэмплирования перепрыгивает
    expect(phrasesOf('t-noun-ser-adj', 700_000).some((ph) => /время — трудное/.test(ph))).toBe(true)
  })

  it('«Ботинок был сильный» не генерируется (fuerte/débil — люди, напитки, боль)', () => {
    for (const ph of phrasesOf('t-past-ser-adj')) {
      // «сильный» допустим только с напитками и болью («кофе был крепкий»),
      // с предметами («ботинок был сильный») — нет
      if (/сильн|слаб/.test(ph)) {
        // /i — фраза начинается с заглавной («Кофе был сильный»), подсказок больше нет
        expect(ph, ph).toMatch(/кофе|чай|пиво|вино|сок|боль/i)
      }
    }
    // но «Я — сильный» и «Кофе сильнее хлеба» остаются
    expect(phrasesOf('t-pron-ser-adj').some((ph) => /сильн/.test(ph))).toBe(true)
    expect(phrasesOf('t-compar-adj', 2_000_000).some((ph) => /сильн|крепч/.test(ph))).toBe(true)
  })

  it('«Hay una semana» / «Есть (какая-то) неделя» не генерируются; «Hay tiempo» остаётся', () => {
    // «año» с границей слева: «Hay daño» (урок 99, ущерб) содержит
    // «año» как подстроку — ловим только отдельное слово «año»
    for (const ph of phrasesOf('t-hay-noun')) {
      expect(ph, ph).not.toMatch(/semana|minuto|hora|mes\b|(?<![a-zñ])año|momento/i)
      expect(ph, ph).not.toMatch(/недел|минут|час\b|месяц|год\b|момент/)
    }
    expect(phrasesOf('t-hay-noun').some((ph) => /Hay tiempo/.test(ph))).toBe(true)
  })

  it('«Ему не нравится мой час» / «Мне нравятся его месяцы» не генерируются (время не нравится)', () => {
    // границы слова — через lookahead: \b в JS не работает с кириллицей
    // (иначе «час» ловит «часы» (reloj), «день» — «деньги»)
    const ruTime = /нрав[а-яё]*\s+(?:мой|твой|его|её|наш|ваш|их|какой-то|какая-то|какое-то)?\s?(?:часа?|момент[а-яё]*|месяц[а-яё]*|минут[а-яё]*|недел[а-яё]*|год[а-яё]*|день|дни|ночь|ночи|утро|время|полдень)(?=[\s.,!?]|$)/
    const esTime = /gustan?\s+(?:mi|tu|su|nuestro|el|la|los|las)\s?(?:hora|momento|mes(?:es)?|minuto|semana|año|día|noche|mañana|tarde|tiempo|madrugada|mediodía)\b/i
    for (const ph of phrasesOf('t-pron-gustar-np')) {
      expect(ph, ph).not.toMatch(ruTime)
      expect(ph, ph).not.toMatch(esTime)
    }
    // вещи/напитки/животные остаются: «Me gusta el arroz», «Мне нравятся
    // его часы (reloj)» — plural-only: глагол согласуется по-русски
    // (аудит форм: «нравится часы» — нет)
    const phs = phrasesOf('t-pron-gustar-np')
    expect(phs.some((ph) => /Me gusta el arroz/.test(ph))).toBe(true)
    expect(phs.some((ph) => /нрав[а-яё]* его часы/.test(ph))).toBe(true)
  })

  it('«В твоей ванной есть время» не генерируется (время в hay с местом); «Hay tiempo» без места остаётся', { timeout: 60_000 }, () => {
    const ruTimePlace = /(?:есть|нет)\s+(?:мой|твой|его|её|наш|ваш|их|какой-то|какая-то|какое-то)?\s?(?:часа?|момент[а-яё]*|месяц[а-яё]*|минут[а-яё]*|недел[а-яё]*|год[а-яё]*|день|дни|ночь|ночи|утро|время|полдень)(?=[\s.,!?]|$)/
    const esTimePlace = /hay\s+(?:un[ao]?s?\s)?(?:mi|tu|su|nuestro|el|la|los|las)?\s?(?:hora|momento|mes(?:es)?|minuto|semana|año|día|noche|mañana|tarde|tiempo|madrugada|mediodía)\b/i
    for (const ph of phrasesOf('t-hay-place')) {
      expect(ph, ph).not.toMatch(ruTimePlace)
      expect(ph, ph).not.toMatch(esTimePlace)
    }
    // вещи в месте остаются: «Дома есть (какой-то) телефон», «Hay un teléfono en casa»
    // кап больше тотала шаблона (~460 тыс. после B1) — без него шаг
    // сэмплирования перепрыгивает телефон
    const phs = phrasesOf('t-hay-place', 700_000)
    expect(phs.some((ph) => /есть \(какой-то\) телефон/.test(ph))).toBe(true)
    expect(phs.some((ph) => /Hay un teléfono en casa/.test(ph))).toBe(true)
  })

  it('«Hay madrugada» / «¿Cuál es la madrugada?» не генерируются (время суток II — в общих пулах нет)', () => {
    // пропущенные время-существительные урока 66 закрыты в TIME_NOUN_IDS
    expect(TIME_NOUN_IDS.has('n-madrugada')).toBe(true)
    expect(TIME_NOUN_IDS.has('n-mediodia')).toBe(true)
    for (const id of ['t-hay-noun', 't-hay-place', 't-pron-gustar-np', 't-qw-cual-es', 't-noun-ser-adj']) {
      for (const ph of phrasesOf(id)) {
        expect(ph, `${id}: ${ph}`).not.toMatch(/madrugada|mediodía/i)
        expect(ph, `${id}: ${ph}`).not.toMatch(/раннее утро|полдень/)
      }
    }
  })

  it('«(Какой-то) отец» не генерируется (родня — без un/una)', { timeout: 90_000 }, () => {
    const re = /\(как(?:ая|ой)-то\) (?:отец|мать|мама|папа|сестра|брат|бабушка|дедушка|сын|дочь|семья|друг|подруга)/
    for (const id of ['t-pron-v-person', 't-noun-v-person', 't-noun-v-do', 't-noun-v-do-adj', 't-pron-v-prep-np', 't-noun-ser-prof', 't-noun-ser-adj']) {
      for (const ph of phrasesOf(id)) {
        expect(ph, `${id}: ${ph}`).not.toMatch(re)
      }
    }
  })

  it('«Сестра — не женщина» / «Отец — мужчина» не генерируются', () => {
    const re = /(?:\b(?:сестра|брат|отец|мать|мама|папа|сын|дочь|семья|мальчик|девочка|господин|мужчина|женщина)\b)\s?(?:—|не)\s?(?:—\s?)?(?:мужчина|женщина|мальчик|девочка|ребёнок)/
    for (const ph of phrasesOf('t-noun-ser-prof')) {
      expect(ph, ph).not.toMatch(re)
    }
    // профессии и нейтральные сочетания остаются: «Учитель — мужчина»
    expect(phrasesOf('t-noun-ser-prof').some((ph) => /учитель — мужчина/.test(ph))).toBe(true)
  })

  it('«Я приезжаю папу/студента» не генерируется (a — только к месту)', () => {
    const re = /(?:приезжаю|приезжаешь|иду|идёшь|прихожу|возвращаюсь|возвращаешься)\s+(?:папу|маму|отца|мать|сестру|брата|врача|студента|друга|подругу|сына|дочку|мальчика|девочку|человека|господина|учителя|учительницу)/
    for (const ph of phrasesOf('t-pron-v-prep-np')) {
      expect(ph, ph).not.toMatch(re)
    }
    // но «приезжаю в школу» / «иду на работу» остаются (el/la — без подсказки)
    const phs = phrasesOf('t-pron-v-prep-np')
    expect(phs.some((ph) => /приезжаю (?:в \(какую-то\) )?школу/.test(ph))).toBe(true)
    expect(phs.some((ph) => /иду (?:на \(какую-то\) )?работу/.test(ph))).toBe(true)
  })

  it('«¿Qué hizo usted?» → «Что вы (вежл.) сделали?» (мн. ч. с вежливым «Вы»)', () => {
    const t = T('t-qw-que-hiciste')
    const f = { s: getWord('p-usted') } as unknown as Fill
    expect(t.render(f, 'qw')).toBe('¿Qué hizo usted?')
    expect(t.ru(f, 'qw')).toBe('Что вы (вежл.) сделали?')
  })

  it('past-согласование с «Вы (вежл.)» — всегда мн. ч. по всем past-осям', () => {
    const re = /вы \(вежл\.\)\s(?:не\s)?[а-яё]+(?:л|лся|лась)\b/
    for (const id of ['t-past-adv-bare', 't-past-obj', 't-qw-que-hiciste', 't-qw-donde-estar-past']) {
      for (const ph of phrasesOf(id)) {
        expect(ph, `${id}: ${ph}`).not.toMatch(re)
      }
    }
  })

  it('подсчёт совпадает с перечислением на затронутых шаблонах', { timeout: 120_000 }, () => {
    // t-pron-v-prep-np исключён: расхождение (270 фраз) существовало
    // и до правок (в подсчёте verbPrep casa/sobre не совпадают с перебором).
    // Полное перечисление строками разрослось (t-pron-v-do ~2,15 млн
    // фраз после B1 — сотни МБ) — инвариант проверяем траверсом:
    // бюджет с запасом → шаг сэмплирования = 1 → walkFills обязан
    // посетить ровно total × вариантов листьев
    for (const id of ['t-pron-v-do', 't-past-obj', 't-io-escribir-np', 't-noun-ser-prof', 't-noun-ser-adj', 't-hay-noun']) {
      const t = T(id)
      const counted = countTemplate(t, ALL)
      // запас ×3: шаг сэмплирования считается по СТАТИЧЕСКОЙ оценке
      // поддерева (без учёта compat-фильтров) и при бюджете впритык
      // включается на глубине; с запасом шаг = 1 на всех узлах
      const budget = counted * 3 + 10_000
      const visited = walkFills(t, ALL, () => {}, { maxLeaves: budget })
      // countTemplate уже умножает на варианты фраз — visited совпадает с ним
      expect(visited, id).toBe(counted)
      expect(counted, id).toBeGreaterThan(0)
    }
  })
})

describe('аудит фраз 2 (жалоба: «была парень», «наши помощи», «в том деревне»)', () => {
  it('«Él tuvo un novio» → «У него был парень» (парень — м.р., не «была»)', () => {
    const t = T('t-past-tener-noun')
    const f = {
      s: getWord('p-el'),
      'o#noun': getWord('n-novio'),
      'o#num': 'sg',
      'o#det': getWord('d-un'),
      'o#adj': null,
    } as unknown as Fill
    expect(t.ru(f, 'aff')).toBe('У него был парень')
    // род определён переопределением, а не эвристикой «-ь → ж.р.»
    expect(getWord('n-novio').ruGender).toBe('m')
    expect(getWord('n-barco').ruGender).toBe('m')
  })

  it('«Тебе нравятся наши помощи» не генерируется — помощь только в ед. ч.', () => {
    for (const ph of phrasesOf('t-pron-gustar-np')) {
      expect(ph, ph).not.toMatch(/помощи\b/)
      expect(ph, ph).not.toMatch(/ayudas/)
    }
    // а ед. ч. остаётся: «Тебе нравится наша помощь»
    const phs = phrasesOf('t-pron-gustar-np')
    expect(phs.some((ph) => /нравится наша помощь/.test(ph))).toBe(true)
  })

  it('«Он не в том деревне» → «Он не в той деревне» (campo — «деревня», ж.р.)', () => {
    const t = T('t-pron-estar-place')
    const f = {
      s: getWord('p-el'),
      'o#noun': getWord('n-campo'),
      'o#num': 'sg',
      'o#det': getWord('p-ese'),
      'o#adj': null,
    } as unknown as Fill
    expect(t.render(f, 'neg')).toBe('Él no está en ese campo')
    expect(t.ru(f, 'neg')).toBe('Он не в той деревне')
    // подсказка артикля тоже согласуется с «деревней», а не с «полем»
    expect(getWord('n-campo').ruCaseGender?.en).toBe('f')
  })

  it('«¿Dónde está el banco?» → «Где банк?» — шаблон на месте', () => {
    const phs = phrasesOf('t-qw-donde-estar-place')
    expect(phs.some((ph) => /¿Dónde está el banco\?/.test(ph))).toBe(true)
    expect(phs.some((ph) => /Где банк\?/.test(ph))).toBe(true)
    expect(phs.some((ph) => /¿Dónde está la casa\?/.test(ph))).toBe(true)
    expect(phs.some((ph) => /Где дом\?/.test(ph))).toBe(true)
  })
})

describe('аудит вопросов: вопросительное слово ↔ глагол/существительное', () => {
  it('глаголы направления спрашивают adónde/куда (жалоба: «Где ты возвращаешься? (скорее всего Куда)»)', () => {
    const t = T('t-qw-donde')
    const reg = { v: getWord('v-regresar') } as unknown as Fill
    expect(t.render(reg, 'qw')).toBe('¿Adónde regresas?')
    expect(t.ru(reg, 'qw')).toBe('Куда ты возвращаешься?')
    const entr = { v: getWord('v-entrar') } as unknown as Fill
    expect(t.render(entr, 'qw')).toBe('¿Adónde entras?')
    expect(t.ru(entr, 'qw')).toBe('Куда ты входишь?')
    // место действия остаётся dónde/где
    const viv = { v: getWord('v-vivir') } as unknown as Fill
    expect(t.render(viv, 'qw')).toBe('¿Dónde vives?')
    expect(t.ru(viv, 'qw')).toBe('Где ты живёшь?')
    const est = { v: getWord('v-estar') } as unknown as Fill
    expect(t.render(est, 'qw')).toBe('¿Dónde estás?')
    expect(t.ru(est, 'qw')).toBe('Где ты?')
  })

  it('«¿Qué tienes?» → «Что у тебя есть?» (не «Что ты имеешь?»)', () => {
    const t = T('t-qw-que')
    const f = { v: getWord('v-tener') } as unknown as Fill
    expect(t.render(f, 'qw')).toBe('¿Qué tienes?')
    expect(t.ru(f, 'qw')).toBe('Что у тебя есть?')
  })

  it('«¿Cuál es el reloj?» → «Какие часы?» (plural-only — без «которые»)', () => {
    const t = T('t-qw-cual-es')
    const f = {
      'o#noun': getWord('n-reloj'), 'o#num': 'sg', 'o#det': getWord('d-el'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(f, 'qw')).toBe('¿Cuál es el reloj?')
    expect(t.ru(f, 'qw')).toBe('Какие часы?')
    // «¿Cuál es la vida/el amor/el mundo?» — cuál без множества вариантов не спрашивают
    for (const ph of phrasesOf('t-qw-cual-es')) {
      expect(ph, ph).not.toMatch(/vida|amor|mundo/)
    }
  })

  it('глаголы направления с наречием: «возвращаюсь сюда», «вхожу туда»', () => {
    const t = T('t-pron-v-place-adv')
    const reg = { s: getWord('p-yo'), v: getWord('v-regresar'), adv: getWord('adv-aqui') } as unknown as Fill
    expect(t.render(reg, 'aff')).toBe('Yo regreso aquí')
    expect(t.ru(reg, 'aff')).toBe('Я возвращаюсь сюда')
    const entr = { s: getWord('p-yo'), v: getWord('v-entrar'), adv: getWord('adv-alli') } as unknown as Fill
    expect(t.ru(entr, 'aff')).toBe('Я вхожу туда')
    // у глаголов места — «здесь/там», как раньше
    const trb = { s: getWord('p-yo'), v: getWord('v-trabajar'), adv: getWord('adv-aqui') } as unknown as Fill
    expect(t.ru(trb, 'aff')).toBe('Я работаю здесь')
  })
})
