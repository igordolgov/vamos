// ============================================================
// test/unit/article-hints.spec.ts — подсказки артиклей и правки
// «странных выражений» из жалоб пользователя.
//
// 1. «El maestro quiere un pan pequeño» и «Un maestro quiere el pan pequeño»
//    отвечали одному и тому же промпту — теперь el/la → «(тот самый)»,
//    un/una → «(какой-то)» на месте артикля (форма согласуется с
//    существительным: тот самый/то самое/та самая/те самые).
// 2. «мой/этот/много» сами заменяют артикль — подсказки НЕТ.
// 3. «Я нуждаюсь стол» → «Мне нужна машина» (necesitar + NP).
// 4. «Они не учатся русский язык» → «Они не изучают русский язык» (estudiar).
// 5. «Они платят хлеб» → «Они платят за хлеб» (pagar).
// 6. «Что ты нуждаешься?» → «Что тебе нужно?» (¿Qué necesitas?).
// 7. «Сестра — семья» больше не генерируется (familia — не профессия).
// 8. «Учительници» → «учительницы» (ц → ы в окончаниях).
// 9. «Какая машина?» → «Которая машина?» (¿Cuál es el carro? — выбор).
// 10. «Маленькая соль», «горячее окно» — коллокации.
// ============================================================

import { describe, expect, it } from 'vitest'
import { TEMPLATES } from '../../shared/phrases/templates'
import { enumerateTemplate, walkFills } from '../../shared/phrases/engine'
import { buildExercise } from '../../shared/practice'
import { ruArticleHint, splitRuPrompt } from '../../shared/phrases/ru'
import { getWord, ALL_WORDS } from '../../shared/data/words'
import { ruPlural } from '../../shared/phrases/ru-morph'
import type { Fill } from '../../shared/types'

const ALL = new Set(ALL_WORDS.map((w) => w.id))
const w = (id: string) => getWord(id)
const T = (id: string) => {
  const t = TEMPLATES.find((x) => x.id === id)
  expect(t, `шаблон ${id} существует`).toBeTruthy()
  return t!
}

describe('Подсказки артиклей в русском промпте', () => {
  it('«El maestro quiere un pan pequeño» → «(Тот самый) учитель хочет (какой-то) маленький хлеб»', () => {
    const t = T('t-noun-v-do-adj')
    const fill = {
      v: w('v-querer'),
      's#noun': w('n-maestro'), 's#num': 'sg', 's#det': w('d-el'), 's#adj': null,
      'o#noun': w('n-pan'), 'o#num': 'sg', 'o#det': w('d-un'), 'o#adj': w('a-pequeno'),
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('El maestro quiere un pan pequeño')
    expect(t.ru(fill, 'aff')).toBe('(Тот самый) учитель хочет (какой-то) маленький хлеб')
  })

  it('«Un maestro quiere el pan pequeño» → «(Какой-то) учитель хочет (тот самый) маленький хлеб»', () => {
    const t = T('t-noun-v-do-adj')
    const fill = {
      v: w('v-querer'),
      's#noun': w('n-maestro'), 's#num': 'sg', 's#det': w('d-un'), 's#adj': null,
      'o#noun': w('n-pan'), 'o#num': 'sg', 'o#det': w('d-el'), 'o#adj': w('a-pequeno'),
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('Un maestro quiere el pan pequeño')
    expect(t.ru(fill, 'aff')).toBe('(Какой-то) учитель хочет (тот самый) маленький хлеб')
  })

  it('падеж подсказки: «Veo a una maestra» → «вижу (какую-то) учительницу»', () => {
    const t = T('t-pron-v-person')
    const fill = {
      s: w('p-yo'), v: w('v-ver'),
      'o#noun': w('n-maestra'), 'o#num': 'sg', 'o#det': w('d-una'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('Yo veo a una maestra')
    expect(t.ru(fill, 'aff')).toBe('Я вижу (какую-то) учительницу')
  })

  it('мн.ч. подсказки: «Unos padres» → «(Какие-то) отцы»', () => {
    const t = T('t-noun-v-do')
    const fill = {
      v: w('v-comer'),
      's#noun': w('n-padre'), 's#num': 'pl', 's#det': w('d-unos'), 's#adj': null,
      'o#noun': w('n-comida'), 'o#num': 'sg', 'o#det': null, 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('Unos padres comen comida')
    expect(t.ru(fill, 'aff')).toBe('(Какие-то) отцы едят еду')
  })

  it('мн.ч. у «las»: «Las madres comen comida» → «(Те самые) матери едят еду»', () => {
    const t = T('t-noun-v-do')
    const fill = {
      v: w('v-comer'),
      's#noun': w('n-madre'), 's#num': 'pl', 's#det': w('d-las'), 's#adj': null,
      'o#noun': w('n-comida'), 'o#num': 'sg', 'o#det': null, 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('Las madres comen comida')
    expect(t.ru(fill, 'aff')).toBe('(Те самые) матери едят еду')
  })

  it('падеж «та самая»: «Veo a la maestra» → «вижу (ту самую) учительницу»', () => {
    const t = T('t-pron-v-person')
    const fill = {
      s: w('p-yo'), v: w('v-ver'),
      'o#noun': w('n-maestra'), 'o#num': 'sg', 'o#det': w('d-la'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('Yo veo a la maestra')
    expect(t.ru(fill, 'aff')).toBe('Я вижу (ту самую) учительницу')
  })

  it('предлог: «Trabajo en una escuela» → «работаю в (какой-то) школе»', () => {
    const t = T('t-pron-v-prep-np')
    const fill = {
      s: w('p-yo'), v: w('v-trabajar'), prep: w('prep-en'),
      'o#noun': w('n-escuela'), 'o#num': 'sg', 'o#det': w('d-una'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('Yo trabajo en una escuela')
    expect(t.ru(fill, 'aff')).toBe('Я работаю в (какой-то) школе')
  })

  it('tener — детерминированная пара БЕЗ подсказки («У меня есть семья»)', () => {
    const t = T('t-pron-tener-noun')
    const { phrases, total } = enumerateTemplate(t, ALL, 0, 20_000)
    expect(phrases.length).toBe(total)
    expect(phrases.some((p) => p.ru.startsWith('У меня есть семья'))).toBe(true)
    for (const p of phrases) {
      expect(p.ru, p.ru).not.toMatch(/\([а-яё ]*(?:сам|известн|как)/)
    }
  })

  it('casa — голая форма без подсказки («Я дома», не «Я дома (том самом)»)', () => {
    const t = T('t-pron-estar-place')
    const fill = {
      s: w('p-yo'),
      'o#noun': w('n-casa'), 'o#num': 'sg', 'o#det': w('d-el'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('Yo estoy en casa')
    expect(t.ru(fill, 'aff')).toBe('Я дома')
  })

  it('gustar: «(вообще, с артиклем)» у el/la остаётся', () => {
    const t = T('t-pron-gustar-np')
    const fill = {
      io: w('p-me'),
      'o#noun': w('n-arroz'), 'o#num': 'sg', 'o#det': w('d-el'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('Me gusta el arroz')
    expect(t.ru(fill, 'aff')).toBe('Мне нравится рис (вообще, с артиклем)')
  })
})

describe('мой/этот сами делают предмет известным — подсказки НЕТ', () => {
  it('ruArticleHint: притяжательные/указательные/количество — пусто', () => {
    // подсказка ставится только на месте настоящего артикля
    expect(ruArticleHint(w('n-telefono'), w('d-el'), 'sg')).toBe(' (тот самый)')
    expect(ruArticleHint(w('n-libro'), w('d-el'), 'sg')).toBe(' (та самая)')
    expect(ruArticleHint(w('n-libro'), w('d-un'), 'sg')).toBe(' (какая-то)')
    expect(ruArticleHint(w('n-telefono'), w('p-mi'), 'sg')).toBe('')
    expect(ruArticleHint(w('n-mujer'), w('p-este'), 'sg')).toBe('')
    expect(ruArticleHint(w('n-pan'), w('d-mucho'), 'sg')).toBe('')
    expect(ruArticleHint(w('n-libro'), null, 'sg')).toBe('')
  })

  it('«Yo busco mi teléfono» → «Я ищу (вообще, не сейчас) мой телефон» — без подсказки артикля', () => {
    const t = T('t-pron-v-do')
    const fill = {
      s: w('p-yo'), v: w('v-buscar'),
      'o#noun': w('n-telefono'), 'o#num': 'sg', 'o#det': w('p-mi'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('Yo busco mi teléfono')
    // «(вообще, не сейчас)» — маркер простого времени (у buscar есть и форма
    // «estar buscando»); ПОДСКАЗКИ артикля нет — «мой» виден в переводе
    expect(t.ru(fill, 'aff')).toBe('Я ищу (вообще, не сейчас) мой телефон')
  })

  it('«Yo conozco a esta mujer» → «Я знаю эту женщину» без «(…)»', () => {
    const t = T('t-pron-v-person')
    const fill = {
      s: w('p-yo'), v: w('v-conocer'),
      'o#noun': w('n-mujer'), 'o#num': 'sg', 'o#det': w('p-este'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('Yo conozco a esta mujer')
    expect(t.ru(fill, 'aff')).toBe('Я знаю эту женщину')
    // у conocer нет герундийной пары — маркера времени нет
    expect(t.ru(fill, 'aff')).not.toMatch(/\(/)
  })

  it('splitRuPrompt: подсказка в скобках — отдельная приглушённая часть', () => {
    expect(splitRuPrompt('Она ждёт (тот самый) автобус')).toEqual([
      { text: 'Она ждёт ', hint: false },
      { text: '(тот самый)', hint: true },
      { text: ' автобус', hint: false },
    ])
    expect(splitRuPrompt('Я вижу (ту самую) учительницу и (какой-то) дом')).toEqual([
      { text: 'Я вижу ', hint: false },
      { text: '(ту самую)', hint: true },
      { text: ' учительницу и ', hint: false },
      { text: '(какой-то)', hint: true },
      { text: ' дом', hint: false },
    ])
    // без подсказок — одна часть
    expect(splitRuPrompt('Мне нужно время')).toEqual([{ text: 'Мне нужно время', hint: false }])
  })
})

describe('necesitar — «Мне нужна машина» (не «Я нуждаюсь машина»)', () => {
  const need = (noun: string, det: string | null) => ({
    s: w('p-yo'), v: w('v-necesitar'),
    'o#noun': w(noun), 'o#num': 'sg', 'o#det': det ? w(det) : null, 'o#adj': null,
  }) as unknown as Fill

  it('род/число «нужен/нужна/нужно» и «нужно много хлеба»', () => {
    const t = T('t-pron-v-do')
    expect(t.ru(need('n-mesa', 'd-un'), 'aff')).toBe('Мне нужен (какой-то) стол')
    expect(t.ru(need('n-cama', 'd-una'), 'aff')).toBe('Мне нужна (какая-то) кровать')
    expect(t.ru(need('n-tiempo', null), 'aff')).toBe('Мне нужно время')
    expect(t.ru(need('n-pan', 'd-mucho'), 'aff')).toBe('Мне нужно много хлеба')
    expect(t.ru(need('n-mesa', 'd-la'), 'neg')).toBe('Мне не нужен (тот самый) стол')
  })

  it('«¿Qué necesitas?» → «Что тебе нужно?»', () => {
    const t = T('t-qw-que')
    const fill = { v: w('v-necesitar') } as unknown as Fill
    expect(t.render(fill, 'qw')).toBe('¿Qué necesitas?')
    expect(t.ru(fill, 'qw')).toBe('Что тебе нужно?')
  })

  it('necesitar без объекта в наречных/вопросных шаблонах не генерируется', () => {
    for (const id of ['t-pron-v-adverb', 't-pron-v-adverb2', 't-qw-cuando', 't-qw-porque', 't-qw-quien']) {
      const t = T(id)
      walkFills(t, ALL, (fill, kind) => {
        expect(t.ru(fill, kind), `${id}`).not.toMatch(/нужда/)
      }, { maxLeaves: 30_000 })
    }
  })

  it('«No necesito nada» → «Мне ничего не нужно»', () => {
    const t = T('t-pron-v-nada')
    const fill = { s: w('p-yo'), v: w('v-necesitar') } as unknown as Fill
    expect(t.render(fill, 'neg')).toBe('Yo no necesito nada')
    expect(t.ru(fill, 'neg')).toBe('Мне ничего не нужно')
  })

  it('ir a / hay que — без «нуждаться»', () => {
    for (const id of ['t-pron-ir-a-inf', 't-hay-que-inf']) {
      const t = T(id)
      walkFills(t, ALL, (fill, kind) => {
        expect(t.ru(fill, kind), `${id}`).not.toMatch(/нуждаться/)
        expect(t.render(fill, kind), `${id}`).not.toMatch(/necesitar/)
      }, { maxLeaves: 20_000 })
    }
  })
})

describe('estudiar — «изучаю» с дополнением, «учусь» без', () => {
  it('«Ellos no estudian ruso» → «Они не изучают русский язык»', () => {
    const t = T('t-pron-v-lang')
    const fill = {
      s: w('p-ellos'), v: w('v-estudiar'),
      'o#noun': w('n-ruso'), 'o#num': 'sg', 'o#det': null, 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'neg')).toBe('Ellos no estudian ruso')
    expect(t.ru(fill, 'neg')).toBe('Они (муж.) не изучают русский язык')
  })

  it('«¿Qué estudias?» → «Что ты изучаешь?»', () => {
    const t = T('t-qw-que')
    const fill = { v: w('v-estudiar') } as unknown as Fill
    expect(t.render(fill, 'qw')).toBe('¿Qué estudias?')
    expect(t.ru(fill, 'qw')).toBe('Что ты изучаешь?')
  })

  it('без дополнения остаётся «учусь» («Yo estudio» → «Я учусь»)', () => {
    const t = T('t-pron-v-bare')
    const fill = { s: w('p-yo'), v: w('v-estudiar') } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('Yo estudio')
    expect(t.ru(fill, 'aff')).toBe('Я учусь')
  })
})

describe('pagar — «платить за …»', () => {
  it('«Ellos pagan pan» → «Они платят за хлеб»', () => {
    const t = T('t-noun-v-do')
    const fill = {
      v: w('v-pagar'),
      's#noun': w('n-hombre'), 's#num': 'pl', 's#det': w('d-los'), 's#adj': null,
      'o#noun': w('n-pan'), 'o#num': 'sg', 'o#det': null, 'o#adj': null,
    } as unknown as Fill
    expect(t.ru(fill, 'aff')).toBe('(Те самые) мужчины платят за хлеб')
  })

  it('«Она платит за еду» → «Ella paga por la comida» — предлог por не теряется', () => {
    // жалоба: программа предлагала «Ella paga la comida» без por
    const t = T('t-pron-v-do')
    const fill = {
      s: w('p-ella'), v: w('v-pagar'),
      'o#noun': w('n-comida'), 'o#num': 'sg', 'o#det': w('d-la'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('Ella paga por la comida')
    // pagar учится в обоих временах — маркер времени в промпте
    expect(t.ru(fill, 'aff')).toBe('Она платит (вообще, не сейчас) за (ту самую) еду')
    // и с герундием: «Está pagando por la comida»
    const t2 = T('t-pron-estar-gerund')
    expect(t2.render(fill, 'aff')).toBe('Ella está pagando por la comida')
  })

  it('pagar por везде, где глагол с дополнением (сквозная проверка)', () => {
    for (const id of ['t-pron-v-do', 't-pron-v-do-adj', 't-noun-v-do', 't-noun-v-do-adj', 't-pron-estar-gerund']) {
      const t = T(id)
      walkFills(t, ALL, (fill, kind) => {
        const es = t.render(fill, kind)
        if ((fill.v as Word).id !== 'v-pagar') return
        expect(es, es).toMatch(/\bpag\w+ por\b/)
        expect(es, es).not.toMatch(/\bpag\w+ (el|la|los|las|un|una|mi|su)\b/)
      }, { maxLeaves: 40_000 })
    }
  })

  it('«¿Qué pagas?» больше не генерируется', () => {
    const t = T('t-qw-que')
    walkFills(t, ALL, (fill, kind) => {
      expect(t.render(fill, kind), t.render(fill, kind)).not.toMatch(/\bpagas?\b/)
    }, { maxLeaves: 30_000 })
  })
})

describe('ser-профессии — собирательные исключены', () => {
  it('«Сестра — семья», «Она — семья» больше не генерируются', () => {
    const nounT = T('t-noun-ser-prof')
    const { phrases } = enumerateTemplate(nounT, ALL, 0, 120_000)
    for (const p of phrases) {
      expect(p.ru, p.ru).not.toMatch(/— семья|не семья/)
    }
    const pronT = T('t-pron-ser-prof')
    for (const p of enumerateTemplate(pronT, ALL, 0, 120_000).phrases) {
      expect(p.ru, p.ru).not.toMatch(/семья/)
    }
    // обычные профессии работают (с подсказкой артикля подлежащего)
    const t = nounT
    const fill = {
      n: w('n-maestra'),
      's#noun': w('n-hermana'), 's#num': 'sg', 's#det': w('d-la'), 's#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('La hermana es maestra')
    expect(t.ru(fill, 'aff')).toBe('(Та самая) сестра — учительница')
  })
})

describe('русские мн.ч. после «ц» — «ы» (не «и»)', () => {
  it('«учительницы», «улицы» (не «учительници», «улици»)', () => {
    expect(ruPlural(w('n-maestra'))).toBe('учительницы')
    expect(ruPlural(w('n-calle'))).toBe('улицы')
    // шипящие и к/г/х по-прежнему «и»
    expect(ruPlural(w('n-nina'))).toBe('девочки')
    expect(ruPlural(w('n-libro'))).toBe('книги')
  })

  it('«Они — учительницы» во фразах', () => {
    const t = T('t-pron-ser-prof')
    const { phrases } = enumerateTemplate(t, ALL, 0, 120_000)
    expect(phrases.some((p) => p.ru === 'Они (жен.) — учительницы')).toBe(true)
  })
})

describe('cuál es — «Которая машина?» для конкретного', () => {
  it('конкретное → «который», абстрактное → «какой»', () => {
    const t = T('t-qw-cual-es')
    const { phrases } = enumerateTemplate(t, ALL, 0, 120_000)
    expect(phrases.some((p) => p.es === '¿Cuál es el carro?' && p.ru === 'Которая машина?')).toBe(true)
    expect(phrases.some((p) => p.es === '¿Cuál es la respuesta?' && p.ru === 'Какой ответ?')).toBe(true)
    for (const p of phrases) {
      expect(p.ru, p.ru).not.toBe('Какая машина?')
    }
  })

  it('«Которая сумка?» — в Сборке засчитывается и короткая «¿Cuál bolsa?» (жалоба пользователя)', () => {
    const t = T('t-qw-cual-es')
    const fill = {
      'o#noun': w('n-bolsa'), 'o#num': 'sg', 'o#det': w('d-la'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'qw')).toBe('¿Cuál es la bolsa?')
    expect(t.ru(fill, 'qw')).toBe('Которая сумка?')
    const ex = buildExercise(fill, 't-qw-cual-es', 'qw', Math.random, 99, ALL)
    // каноничный ответ остаётся (учит ser, строится из тех же плиток)
    expect(ex.answerTiles.map((x) => x.toLowerCase()).join(' ')).toBe('cuál es la bolsa')
    // альтернатива — подмножество тех же плиток
    expect(ex.altAnswers).toContain('cuál bolsa')
    // с mi/este короткой формы нет («¿Cuál mi bolsa?» теряет «моя»)
    const exMi = buildExercise({ ...fill, 'o#det': w('p-mi') } as unknown as Fill, 't-qw-cual-es', 'qw', Math.random, 99, ALL)
    expect(exMi.altAnswers?.some((a) => a.startsWith('cuál ')) ?? false).toBe(false)
  })
})

describe('коллокации — абсурдные пары исключены', () => {
  it('«маленькая соль», «маленькое мясо», «горячее окно» не генерируются', () => {
    expect(w('a-pequeno').adj).toBeTruthy()
    const t = T('t-pron-v-do-adj')
    walkFills(t, ALL, (fill, kind) => {
      const ru = t.ru(fill, kind)
      expect(ru, ru).not.toMatch(/маленьк[а-яё]+ (соль|мясо)/)
      expect(ru, ru).not.toMatch(/(горяч|холодн)[а-яё]+ окно/)
    }, { maxLeaves: 150_000 })
  })
})

describe('Одушевлённые в винительном — подсказка как родительный (жалоба)', () => {
  // «Veo al hermano» → «вижу (тот самый) брата» было неверно:
  // у одушевлённых м.р. винительный = родительный: «вижу (того самого) брата»
  const see = (nounId: string, detId: string) => {
    const t = T('t-pron-v-person')
    const fill = {
      s: w('p-yo'), v: w('v-ver'),
      'o#noun': w(nounId), 'o#num': 'sg', 'o#det': w(detId), 'o#adj': null,
    } as unknown as Fill
    return t.ru(fill, 'aff')
  }

  it('el → «(того самого)»: брат, врач, друг, ребёнок', () => {
    expect(see('n-hermano', 'd-el')).toBe('Я вижу (того самого) брата')
    expect(see('n-medico', 'd-el')).toBe('Я вижу (того самого) врача')
    expect(see('n-amigo', 'd-el')).toBe('Я вижу (того самого) друга')
    expect(see('n-nino', 'd-el')).toBe('Я вижу (того самого) ребёнка')
  })

  it('un → «(какого-то)»: студент, учитель', () => {
    expect(see('n-estudiante', 'd-un')).toBe('Я вижу (какого-то) студента')
    expect(see('n-maestro', 'd-un')).toBe('Я вижу (какого-то) учителя')
  })

  it('неодушевлённые без изменений: «вижу (тот самый) телефон»', () => {
    const t = T('t-pron-v-do')
    const fill = {
      s: w('p-yo'), v: w('v-buscar'),
      'o#noun': w('n-telefono'), 'o#num': 'sg', 'o#det': w('d-el'), 'o#adj': null,
    } as unknown as Fill
    expect(t.ru(fill, 'aff')).toBe('Я ищу (вообще, не сейчас) (тот самый) телефон')
  })

  it('дательный не меняется: «помогаю (тому самому) брату»', () => {
    // у ayudar дополнение-лицо идёт с дат. падежом (PERSON_VERB_RU_CASE)
    const t = T('t-pron-v-person')
    const fill = {
      s: w('p-yo'), v: w('v-ayudar'),
      'o#noun': w('n-hermano'), 'o#num': 'sg', 'o#det': w('d-el'), 'o#adj': null,
    } as unknown as Fill
    expect(t.ru(fill, 'aff')).toBe('Я помогаю (тому самому) брату')
  })
})

describe('Вопрос о возрасте — вежливое «Вы» (жалоба)', () => {
  // «¿Cuántos años tiene usted?» отвечало «Сколько тебе лет?».
  // Вежливое обращение — «Сколько Вам лет?» (Вам с большой буквы),
  // мн.ч. — с пометкой после слова: «Сколько Вам (мн. ч.) лет?»
  const age = (pronId: string) => {
    const t = T('t-qw-cuantos-anos')
    const fill = { s: w(pronId) } as unknown as Fill
    return { es: t.render(fill, 'qw'), ru: t.ru(fill, 'qw') }
  }

  it('tú → «Сколько тебе лет?»', () => {
    expect(age('p-tu')).toEqual({
      es: '¿Cuántos años tienes tú?',
      ru: 'Сколько тебе лет?',
    })
  })

  it('usted → «Сколько Вам лет?» (Вам с большой буквы)', () => {
    expect(age('p-usted')).toEqual({
      es: '¿Cuántos años tiene usted?',
      ru: 'Сколько Вам лет?',
    })
  })

  it('ustedes → «Сколько Вам (мн. ч.) лет?» (пометка после слова)', () => {
    expect(age('p-ustedes')).toEqual({
      es: '¿Cuántos años tienen ustedes?',
      ru: 'Сколько Вам (мн. ч.) лет?',
    })
  })
})

describe('сравнения — второй член в родительном с подсказкой (жалоба)', () => {
  // «El pan es más grande que el café» раньше отвечало промпту
  // «(Тот самый) хлеб больше кофе» — без подсказки у «кофе» и без «mi»:
  // промпт не отличал «que el café» / «que un café» / «que mi café»
  const cmp = (detId: string) => {
    const t = T('t-compar-adj')
    const fill = {
      deg: w('adv-mas'), adj: w('a-caro'),
      's#noun': w('n-pan'), 's#num': 'sg', 's#det': w('d-el'), 's#adj': null,
      'o#noun': w('n-cafe'), 'o#num': 'sg', 'o#det': w(detId), 'o#adj': null,
    } as unknown as Fill
    return t.ru(fill, 'aff')
  }

  it('«que el café» → «дороже (того самого) кофе»', () => {
    expect(cmp('d-el')).toBe('(Тот самый) хлеб дороже (того самого) кофе')
  })

  it('«que un café» → «дороже (какого-то) кофе»', () => {
    expect(cmp('d-un')).toBe('(Тот самый) хлеб дороже (какого-то) кофе')
  })

  it('«que mi café» → «дороже моего кофе» (определитель виден в родительном)', () => {
    expect(cmp('p-mi')).toBe('(Тот самый) хлеб дороже моего кофе')
  })

  it('mejor/peor — так же: «лучше (того самого) кафе»', () => {
    const t = T('t-compar-mejor')
    const fill = {
      adj: w('a-mejor'),
      's#noun': w('n-libro'), 's#num': 'sg', 's#det': w('d-el'), 's#adj': null,
      'o#noun': w('n-pelicula'), 'o#num': 'sg', 'o#det': w('d-la'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('El libro es mejor que la película')
    expect(t.ru(fill, 'aff')).toBe('(Та самая) книга лучше (того самого) фильма')
  })
})

describe('ellas — дательный обязателен (жалоба: «лишнее местоимение»)', () => {
  // p-ellas не имел ruDat: «Ellas no necesitan leer» рендерилось
  // в «Не нужно читать» без подлежащего — промпт был безличным,
  // а в ответе испанское «Ellas» выглядело лишним
  it('«Ellas no necesitan leer» → «Им не нужно читать»', () => {
    const t = T('t-pron-modal-inf')
    const f = { s: w('p-ellas'), v: w('v-necesitar'), v2: w('v-leer') } as unknown as Fill
    expect(t.render(f, 'neg')).toBe('Ellas no necesitan leer')
    expect(t.ru(f, 'neg')).toBe('Им не нужно читать')
  })

  it('«Ellas necesitan esta cama» → «Им нужна эта кровать» (не «Нужна кровать»)', () => {
    const t = T('t-pron-v-do')
    const f = {
      s: w('p-ellas'), v: w('v-necesitar'),
      'o#noun': w('n-cama'), 'o#num': 'sg', 'o#det': w('p-este'), 'o#adj': w('a-azul'),
    } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Ellas necesitan esta cama azul')
    expect(t.ru(f, 'aff')).toBe('Им нужна эта синяя кровать')
  })
})

// ============================================================
// Отрицание и неопределённый артикль (жалоба: «не всегда должен
// использоваться неопределённый артикль»). В генерическом отрицании
// un/una отпадает: «Нет стола» → «No hay mesa», «У меня нет машины»
// → «No tengo coche». В утверждении артикль остаётся.
// ============================================================
describe('Отрицание — без неопределённого артикля', () => {
  it('«Нет стола» → «No hay mesa» (не «No hay una mesa»)', () => {
    const t = T('t-hay-noun')
    const fill = {
      'o#noun': w('n-mesa'), 'o#num': 'sg', 'o#det': w('d-una'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('Hay una mesa')
    expect(t.render(fill, 'neg')).toBe('No hay mesa')
    expect(t.ru(fill, 'neg')).toBe('Нет стола')
  })

  it('«Нет хлеба» → «No hay pan» (un и «много» в отрицании тоже не видны)', () => {
    const t = T('t-hay-noun')
    const withUn = {
      'o#noun': w('n-pan'), 'o#num': 'sg', 'o#det': w('d-un'), 'o#adj': null,
    } as unknown as Fill
    const withMucho = {
      'o#noun': w('n-pan'), 'o#num': 'sg', 'o#det': w('d-mucho'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(withUn, 'neg')).toBe('No hay pan')
    expect(t.render(withMucho, 'aff')).toBe('Hay mucho pan')
    // «много» в отрицательном промпте не показывается — ответ голый
    expect(t.render(withMucho, 'neg')).toBe('No hay pan')
    expect(t.ru(withMucho, 'neg')).toBe('Нет хлеба')
  })

  it('«В комнате нет телефона» → «No hay teléfono en el cuarto» (место — определённое)', () => {
    const t = T('t-hay-place')
    const fill = {
      's#noun': w('n-telefono'), 's#num': 'sg', 's#det': w('d-un'), 's#adj': null,
      'o#noun': w('n-cuarto'), 'o#num': 'sg', 'o#det': w('d-el'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'neg')).toBe('No hay teléfono en el cuarto')
    expect(t.render(fill, 'aff')).toBe('Hay un teléfono en el cuarto')
    // место с артиклем помечается подсказкой «(той самой)» — жалоба:
    // «На (какой-то) кухне нет кровати» звучало как про случайную кухню,
    // а речь про определённую → место больше не бывает с un/una
    expect(t.ru(fill, 'neg')).toBe('В (той самой) комнате нет телефона')
  })

  it('место у hay никогда не с un/una (сквозная)', () => {
    const t = T('t-hay-place')
    walkFills(t, ALL, (fill, kind) => {
      const es = t.render(fill, kind)
      expect(es, es).not.toMatch(/\ben (un|una|unos|unas)\b/)
    }, { maxLeaves: 60_000 })
  })

  it('«У меня нет машины» → «No tengo coche» (не «No tengo un coche»)', () => {
    const t = T('t-pron-tener-noun')
    const fill = {
      s: w('p-yo'),
      'o#noun': w('n-carro'), 'o#num': 'sg', 'o#det': w('d-un'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'aff')).toBe('Yo tengo un carro')
    expect(t.render(fill, 'neg')).toBe('Yo no tengo carro')
    expect(t.ru(fill, 'neg')).toBe('У меня нет машины')
  })

  it('tener в глагольных шаблонах: «El hombre no tiene coche»', () => {
    const t = T('t-noun-v-do')
    const fill = {
      v: w('v-tener'),
      's#noun': w('n-hombre'), 's#num': 'sg', 's#det': w('d-el'), 's#adj': null,
      'o#noun': w('n-carro'), 'o#num': 'sg', 'o#det': w('d-un'), 'o#adj': null,
    } as unknown as Fill
    expect(t.render(fill, 'neg')).toBe('El hombre no tiene carro')
    expect(t.render(fill, 'aff')).toBe('El hombre tiene un carro')
  })

  it('сквозная: отрицание hay/tener никогда не требует un/una для предмета', () => {
    for (const id of ['t-hay-noun', 't-hay-place', 't-pron-tener-noun', 't-pron-v-do', 't-noun-v-do']) {
      const t = T(id)
      walkFills(t, ALL, (fill, kind) => {
        if (kind !== 'neg') return
        const v = fill.v as Word | undefined
        if (id.includes('v-do') && v && v.id !== 'v-tener') return
        const es = t.render(fill, kind)
        // отрицаемый предмет — сразу после hay/tener; место после «en»
        // может быть с любым артиклем («en un cuarto»)
        expect(es, es).not.toMatch(/no hay (un|una|unos|unas)\b/i)
        expect(es, es).not.toMatch(/no (tengo|tienes|tiene|tenemos|tienen) (un|una)\b/i)
      }, { maxLeaves: 60_000 })
    }
  })
})
