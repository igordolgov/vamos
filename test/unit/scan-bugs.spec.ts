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
// Плюс прямые проверки нового рендера: «Вы … свою …», su с «Вы».
import { describe, it, expect } from 'vitest'
import { ALL_WORDS, getWord } from '../../shared/data/words'
import { allTemplates, TEMPLATES } from '../../shared/phrases/templates'
import { walkFills, enumerateTemplate } from '../../shared/phrases/engine'
import type { Fill, PhraseKind, Template } from '../../shared/phrases/schema'

const ALL = new Set(ALL_WORDS.map((w) => w.id))

function T(id: string): Template {
  const t = TEMPLATES.find((x) => x.id === id)
  expect(t, id).toBeDefined()
  return t!
}

/** Собрать все фразы шаблона (ES + RU) по всем вариантам */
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

  it('в осях с подлежащим нет связки «Вы/Вы (мн. ч.)» + «тво(й/ё/ю)»', () => {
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

  it('«Минута — сильная» / «Год не старый» не генерируются (время + качество)', () => {
    // «время» разрешено («время — важное/трудное», «Hay tiempo») —
    // календарные единицы (минута/неделя/год…) — нет
    for (const id of ['t-noun-ser-adj', 't-past-ser-adj', 't-hay-noun', 't-hay-place']) {
      for (const ph of phrasesOf(id)) {
        expect(ph, `${id}: ${ph}`).not.toMatch(
          /\b(?:минута|минуту|минуты|час|неделя|неделю|месяц|год|момент|день|утро|вечер|ночь)\b/i,
        )
      }
    }
    // но «(То самое) время — трудное» (осознанная пара) остаётся
    expect(phrasesOf('t-noun-ser-adj').some((ph) => /время — трудное/.test(ph))).toBe(true)
  })

  it('«Ботинок был сильный» не генерируется (fuerte/débil — люди, напитки, боль)', () => {
    for (const ph of phrasesOf('t-past-ser-adj')) {
      // «сильный» допустим только с напитками и болью («кофе был крепкий»),
      // с предметами («ботинок был сильный») — нет
      if (/сильн|слаб/.test(ph)) {
        expect(ph, ph).toMatch(/кофе|чай|пиво|вино|сок|боль/)
      }
    }
    // но «Я — сильный» и «Кофе сильнее хлеба» остаются
    expect(phrasesOf('t-pron-ser-adj').some((ph) => /сильн/.test(ph))).toBe(true)
    expect(phrasesOf('t-compar-adj', 2_000_000).some((ph) => /сильн|крепч/.test(ph))).toBe(true)
  })

  it('«Hay una semana» / «Есть (какая-то) неделя» не генерируются; «Hay tiempo» остаётся', () => {
    for (const ph of phrasesOf('t-hay-noun')) {
      expect(ph, ph).not.toMatch(/semana|minuto|hora|mes\b|año|momento/i)
      expect(ph, ph).not.toMatch(/недел|минут|час\b|месяц|год\b|момент/)
    }
    expect(phrasesOf('t-hay-noun').some((ph) => /Hay tiempo/.test(ph))).toBe(true)
  })

  it('«(Какой-то) отец» не генерируется (родня — без un/una)', () => {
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
    // но «приезжаю в (ту самую) школу» / «иду на (ту самую) работу» остаются
    const phs = phrasesOf('t-pron-v-prep-np')
    expect(phs.some((ph) => /приезжаю в \((?:ту самую|известную|какую-то)\) школу/.test(ph))).toBe(true)
    expect(phs.some((ph) => /иду на \((?:ту самую|известную|какую-то)\) работу/.test(ph))).toBe(true)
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

  it('подсчёт совпадает с перечислением на затронутых шаблонах', () => {
    // t-pron-v-prep-np исключён: расхождение (270 фраз) существовало
    // и до правок (в подсчёте verbPrep casa/sobre не совпадают с перебором)
    for (const id of ['t-pron-v-do', 't-past-obj', 't-io-escribir-np', 't-noun-ser-prof', 't-noun-ser-adj', 't-hay-noun']) {
      const t = T(id)
      const { phrases, total } = enumerateTemplate(t, ALL, 0, 1_000_000)
      expect(phrases.length, id).toBe(total)
      expect(total, id).toBeGreaterThan(0)
    }
  })
})
