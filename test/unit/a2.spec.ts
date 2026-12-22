// ============================================================
// test/unit/a2.spec.ts — уровень A2: прошедшее время (indefinido),
// сравнения, тело/здоровье, транспорт, большие числа, гейтинг;
// волна 2 — возвратные глаголы, imperfecto, futuro simple.
// ============================================================
import { describe, it, expect } from 'vitest'
import { pastOf, imperfectOf, futureOf, reflForm, conjugate, conditionalOf } from '../../shared/phrases/es'
import { getWord, ALL_WORDS } from '../../shared/data/words'
import { allTemplates, REFL_VERBS, PRONOUN_CONJ_VERBS, PAST_OBJ_VERBS } from '../../shared/phrases/templates'
import { walkFills, countTemplate } from '../../shared/phrases/engine'
import { LESSON_WORDS } from '../../shared/data/curriculum'
import { lessonLevel, lessonsOfLevel, levelMaxLesson, A1_LAST_LESSON } from '../../shared/data/lessons'
import { progressByLessons, knownWordsCount, wordsCountOfLevel } from '../../shared/stats'
import { emptyProgress } from '../../shared/types'
import type { Fill, Template } from '../../shared/phrases/schema'
import type { Word } from '../../shared/types'

const T = (id: string): Template => {
  const t = allTemplates().find((x) => x.id === id)
  expect(t, 'шаблон ' + id).toBeTruthy()
  return t!
}
const w = (id: string): Word => getWord(id)

/** Заполнение np-юнита: существительное × число × определитель × прилагательное */
function npFill(fill: Fill, role: string, nounId: string, detId?: string, num: 'sg' | 'pl' = 'sg', adjId?: string): Fill {
  fill[`${role}#noun`] = w(nounId)
  fill[`${role}#det`] = detId ? w(detId) : null
  fill[`${role}#num`] = num
  fill[`${role}#adj`] = adjId ? w(adjId) : null
  return fill
}

describe('A2: прошедшее время (indefinido) — формы', () => {
  it('правильные -ar: hablar → hablé/habló/hablaron', () => {
    expect(pastOf(w('v-hablar'), '1s')).toBe('hablé')
    expect(pastOf(w('v-hablar'), '2s')).toBe('hablaste')
    expect(pastOf(w('v-hablar'), '3s')).toBe('habló')
    expect(pastOf(w('v-hablar'), '1p')).toBe('hablamos')
    expect(pastOf(w('v-hablar'), '3p')).toBe('hablaron')
  })
  it('правильные -er/-ir: comer → comió, vivir → vivió', () => {
    expect(pastOf(w('v-comer'), '1s')).toBe('comí')
    expect(pastOf(w('v-comer'), '3s')).toBe('comió')
    expect(pastOf(w('v-vivir'), '3s')).toBe('vivió')
    expect(pastOf(w('v-vivir'), '3p')).toBe('vivieron')
  })
  it('неправильные: tuve/hice/pude/quise/dije/vine/fue/estuvo', () => {
    expect(pastOf(w('v-tener'), '1s')).toBe('tuve')
    expect(pastOf(w('v-tener'), '3s')).toBe('tuvo')
    expect(pastOf(w('v-hacer'), '3s')).toBe('hizo')
    expect(pastOf(w('v-poder'), '1s')).toBe('pude')
    expect(pastOf(w('v-querer'), '1s')).toBe('quise')
    expect(pastOf(w('v-decir'), '3s')).toBe('dijo')
    expect(pastOf(w('v-venir'), '1s')).toBe('vine')
    expect(pastOf(w('v-ser'), '1s')).toBe('fui')
    expect(pastOf(w('v-ser'), '3s')).toBe('fue')
    expect(pastOf(w('v-estar'), '1s')).toBe('estuve')
    expect(pastOf(w('v-estar'), '3s')).toBe('estuvo')
  })
  it('орфографические изменения: jugué, busqué, empecé, llegué, pagué', () => {
    expect(pastOf(w('v-jugar'), '1s')).toBe('jugué')
    expect(pastOf(w('v-buscar'), '1s')).toBe('busqué')
    expect(pastOf(w('v-empezar'), '1s')).toBe('empecé')
    expect(pastOf(w('v-llegar'), '1s')).toBe('llegué')
    expect(pastOf(w('v-pagar'), '1s')).toBe('pagué')
  })
  it('стем-изменения 3-го лица: durmió, pidió, leyó, oyó, siguió', () => {
    expect(pastOf(w('v-dormir'), '3s')).toBe('durmió')
    expect(pastOf(w('v-pedir'), '3s')).toBe('pidió')
    expect(pastOf(w('v-leer'), '3s')).toBe('leyó')
    expect(pastOf(w('v-oir'), '3s')).toBe('oyó')
    expect(pastOf(w('v-seguir'), '3s')).toBe('siguió')
  })
})

describe('A2: шаблон t-past-adv-bare («Ayer trabajé»)', () => {
  const fill = (m: string, s: string, v: string): Fill => ({ m: w(m), s: w(s), v: w(v) })
  it('утверждение: «Ayer trabajé» → «Вчера я работал»', () => {
    const t = T('t-past-adv-bare')
    expect(t.render(fill('adv-ayer', 'p-yo', 'v-trabajar'), 'aff')).toBe('Ayer yo trabajé')
    expect(t.ru(fill('adv-ayer', 'p-yo', 'v-trabajar'), 'aff')).toBe('Вчера я работал')
  })
  it('женский род: «Ayer ella trabajó» → «Вчера она работала»', () => {
    const t = T('t-past-adv-bare')
    expect(t.ru(fill('adv-ayer', 'p-ella', 'v-trabajar'), 'aff')).toBe('Вчера она работала')
  })
  it('мн.ч.: «Ayer ellos trabajaron» → «Вчера они (муж.) работали»', () => {
    const t = T('t-past-adv-bare')
    expect(t.ru(fill('adv-ayer', 'p-ellos', 'v-trabajar'), 'aff')).toBe('Вчера они (муж.) работали')
  })
  it('многословный маркер: «La semana pasada descansé» → «На прошлой неделе я отдыхал»', () => {
    const t = T('t-past-adv-bare')
    expect(t.render(fill('adv-semana-pasada', 'p-yo', 'v-descansar'), 'aff')).toBe('La semana pasada yo descansé')
    expect(t.ru(fill('adv-semana-pasada', 'p-yo', 'v-descansar'), 'aff')).toBe('На прошлой неделе я отдыхал')
  })
  it('отрицание: «Ayer no trabajé» → «Вчера я не работал»', () => {
    const t = T('t-past-adv-bare')
    expect(t.render(fill('adv-ayer', 'p-yo', 'v-trabajar'), 'neg')).toBe('Ayer yo no trabajé')
    expect(t.ru(fill('adv-ayer', 'p-yo', 'v-trabajar'), 'neg')).toBe('Вчера я не работал')
  })
  it('общий вопрос: «¿Trabajaste ayer?» → «Ты работал вчера?»', () => {
    const t = T('t-past-adv-bare')
    expect(t.render(fill('adv-ayer', 'p-tu', 'v-trabajar'), 'yesno')).toBe('¿Tú trabajaste ayer?')
    expect(t.ru(fill('adv-ayer', 'p-tu', 'v-trabajar'), 'yesno')).toBe('Ты работал вчера?')
  })
})

describe('A2: t-past-estar-place («Anoche estuve en casa»)', () => {
  it('en casa → «дома»', () => {
    const t = T('t-past-estar-place')
    const f = { m: w('adv-anoche'), s: w('p-yo') } as Fill
    npFill(f, 'o', 'n-casa')
    expect(t.render(f, 'aff')).toBe('Anoche yo estuve en casa')
    expect(t.ru(f, 'aff')).toBe('Вчера ночью я был дома')
  })
  it('en la escuela → «в школе» (без подсказки), женский род: «была»', () => {
    const t = T('t-past-estar-place')
    const f = { m: w('adv-ayer'), s: w('p-ella') } as Fill
    npFill(f, 'o', 'n-escuela', 'd-la')
    expect(t.render(f, 'aff')).toBe('Ayer ella estuvo en la escuela')
    expect(t.ru(f, 'aff')).toBe('Вчера она была в школе')
  })
})

describe('A2: t-past-obj («Comí pan», pagar с por)', () => {
  it('«Comí el pan» → «Я съел хлеб» (артикль без подсказки)', () => {
    const t = T('t-past-obj')
    const f = { s: w('p-yo'), v: w('v-comer') } as Fill
    npFill(f, 'o', 'n-pan', 'd-el')
    expect(t.render(f, 'aff')).toBe('Yo comí el pan')
    expect(t.ru(f, 'aff')).toBe('Я съел хлеб')
  })
  it('«Leí el libro» → «Я прочитал книгу»; ella → «прочитала»', () => {
    const t = T('t-past-obj')
    const f = { s: w('p-yo'), v: w('v-leer') } as Fill
    npFill(f, 'o', 'n-libro', 'd-el')
    expect(t.render(f, 'aff')).toBe('Yo leí el libro')
    expect(t.ru(f, 'aff')).toBe('Я прочитал книгу')
    const f2 = { s: w('p-ella'), v: w('v-leer') } as Fill
    npFill(f2, 'o', 'n-libro', 'd-el')
    expect(t.ru(f2, 'aff')).toBe('Она прочитала книгу')
  })
  it('pagar не теряет предлог: «Pagó por la comida» → «Она заплатила за еду»', () => {
    const t = T('t-past-obj')
    const f = { s: w('p-ella'), v: w('v-pagar') } as Fill
    npFill(f, 'o', 'n-comida', 'd-la')
    expect(t.render(f, 'aff')).toBe('Ella pagó por la comida')
    expect(t.ru(f, 'aff')).toBe('Она заплатила за еду')
  })
  it('«Compré medicina» → «Я купил лекарство»', () => {
    const t = T('t-past-obj')
    const f = { s: w('p-yo'), v: w('v-comprar') } as Fill
    npFill(f, 'o', 'n-medicina', 'd-la')
    expect(t.render(f, 'aff')).toBe('Yo compré la medicina')
    expect(t.ru(f, 'aff')).toBe('Я купил лекарство')
  })
})

describe('A2: t-past-tener-noun («Tuve un problema»)', () => {
  it('«Tuve un problema» → «У меня была проблема» (род по переводу)', () => {
    const t = T('t-past-tener-noun')
    const f = { s: w('p-yo') } as Fill
    npFill(f, 'o', 'n-problema', 'd-un')
    expect(t.render(f, 'aff')).toBe('Yo tuve un problema')
    expect(t.ru(f, 'aff')).toBe('У меня была проблема')
  })
  it('м.р. перевод? нет: «машина» — ж.р.: «Tuve un carro» → «У него была машина»', () => {
    const t = T('t-past-tener-noun')
    const f = { s: w('p-el') } as Fill
    npFill(f, 'o', 'n-carro', 'd-un')
    expect(t.render(f, 'aff')).toBe('Él tuvo un carro')
    expect(t.ru(f, 'aff')).toBe('У него была машина')
  })
  it('отрицание: «No tuve tiempo» → «У меня не было времени»', () => {
    const t = T('t-past-tener-noun')
    const f = { s: w('p-yo') } as Fill
    npFill(f, 'o', 'n-tiempo', 'd-un')
    expect(t.render(f, 'neg')).toBe('Yo no tuve tiempo')
    expect(t.ru(f, 'neg')).toBe('У меня не было времени')
  })
})

describe('A2: t-past-modal-inf («No pude dormir»)', () => {
  it('poder: «No pude dormir» → «Я не смог спать»; ella → «не смогла»', () => {
    const t = T('t-past-modal-inf')
    const f = { s: w('p-yo'), v: w('v-poder'), v2: w('v-dormir') } as Fill
    expect(t.render(f, 'neg')).toBe('Yo no pude dormir')
    expect(t.ru(f, 'neg')).toBe('Я не смог спать')
    const f2 = { s: w('p-ella'), v: w('v-poder'), v2: w('v-dormir') } as Fill
    expect(t.ru(f2, 'neg')).toBe('Она не смогла спать')
  })
  it('querer: «Quise comer» → «Я хотел есть»', () => {
    const t = T('t-past-modal-inf')
    const f = { s: w('p-yo'), v: w('v-querer'), v2: w('v-comer') } as Fill
    expect(t.render(f, 'aff')).toBe('Yo quise comer')
    expect(t.ru(f, 'aff')).toBe('Я хотел есть')
  })
})

describe('A2: t-past-weather и t-past-ser-adj', () => {
  it('«Ayer llovió» → «Вчера шёл дождь»', () => {
    const t = T('t-past-weather')
    const f = { m: w('adv-ayer'), v: w('v-llover') } as Fill
    expect(t.render(f, 'aff')).toBe('Ayer llovió')
    expect(t.ru(f, 'aff')).toBe('Вчера шёл дождь')
  })
  it('«Anoche nevó» → «Вчера ночью шёл снег»', () => {
    const t = T('t-past-weather')
    const f = { m: w('adv-anoche'), v: w('v-nevar') } as Fill
    expect(t.render(f, 'aff')).toBe('Anoche nevó')
    expect(t.ru(f, 'aff')).toBe('Вчера ночью шёл снег')
  })
  it('«La película fue interesante» → «Фильм был интересный»', () => {
    const t = T('t-past-ser-adj')
    const f = {} as Fill
    npFill(f, 's', 'n-pelicula', 'd-la') // npDep: прилагательное — ТОЛЬКО fill.adj
    f.adj = w('a-interesante')
    expect(t.render(f, 'aff')).toBe('La película fue interesante')
    expect(t.ru(f, 'aff')).toBe('Фильм был интересный')
  })
})

describe('A2: вопросы о прошлом', () => {
  it('«¿Dónde estuviste?» → «Где ты был?»; ella → «Где она была?»', () => {
    const t = T('t-qw-donde-estar-past')
    const f = { s: w('p-tu') } as Fill
    expect(t.render(f, 'qw')).toBe('¿Dónde estuviste tú?')
    expect(t.ru(f, 'qw')).toBe('Где ты был?')
    expect(t.ru({ s: w('p-ella') } as Fill, 'qw')).toBe('Где она была?')
  })
  it('«¿Qué hiciste?» → «Что ты сделал?»', () => {
    const t = T('t-qw-que-hiciste')
    const f = { s: w('p-tu') } as Fill
    expect(t.render(f, 'qw')).toBe('¿Qué hiciste tú?')
    expect(t.ru(f, 'qw')).toBe('Что ты сделал?')
  })
})

describe('A2: сравнения (урок 43)', () => {
  it('«El café es más caro que el agua» → «Кофе дороже воды»', () => {
    const t = T('t-compar-adj')
    const f = {} as Fill
    npFill(f, 's', 'n-cafe', 'd-el') // npDep: прилагательное — ТОЛЬКО fill.adj
    f.adj = w('a-caro')
    f.deg = w('adv-mas')
    npFill(f, 'o', 'n-telefono', 'd-el')
    expect(t.render(f, 'aff')).toBe('El café es más caro que el teléfono')
    // второй член сравнения — родительный (жалоба: промпт
    // не отличал «que el teléfono» от «que un teléfono» и терял «mi»;
    // el/la — без подсказки, un/una → «(какого-то)»)
    expect(t.ru(f, 'aff')).toBe('Кофе дороже телефона')
  })
  it('«menos caro» → «менее дорогой, чем вода»', () => {
    const t = T('t-compar-adj')
    const f = {} as Fill
    npFill(f, 's', 'n-cafe', 'd-el')
    f.adj = w('a-caro')
    f.deg = w('adv-menos')
    npFill(f, 'o', 'n-telefono', 'd-el')
    expect(t.render(f, 'aff')).toBe('El café es menos caro que el teléfono')
    expect(t.ru(f, 'aff')).toBe('Кофе менее дорогой, чем телефон')
  })
  it('«El libro es mejor que la película» → «Книга лучше фильма»', () => {
    const t = T('t-compar-mejor')
    const f = {} as Fill
    npFill(f, 's', 'n-libro', 'd-el')
    f.adj = w('a-mejor')
    npFill(f, 'o', 'n-pelicula', 'd-la')
    expect(t.render(f, 'aff')).toBe('El libro es mejor que la película')
    expect(t.ru(f, 'aff')).toBe('Книга лучше фильма')
  })
  it('«peor» → «хуже»', () => {
    const t = T('t-compar-mejor')
    const f = {} as Fill
    npFill(f, 's', 'n-libro', 'd-el')
    f.adj = w('a-peor')
    npFill(f, 'o', 'n-pelicula', 'd-la')
    expect(t.render(f, 'aff')).toBe('El libro es peor que la película')
    expect(t.ru(f, 'aff')).toBe('Книга хуже фильма')
  })
  it('второй член умеет то же качество: «машина не менее быстрая, чем рубашка» не собирается', () => {
    const known = new Set(ALL_WORDS.map((x) => x.id))
    const t = T('t-compar-adj')
    const bad: string[] = []
    walkFills(t, known, (fill, kind) => {
      const ru = t.ru(fill, kind)
      if (/быстр|медленн/.test(ru) && /(рубашк|телефон|компьютер|билет|книг)/.test(ru)) {
        bad.push(`[${kind}] ${ru} ⇄ ${t.render(fill, kind)}`)
      }
    }, { maxLeaves: 150_000 })
    expect(bad, bad.slice(0, 5).join('\n')).toEqual([])
  })
})

describe('A2: равенство tan…como (урок 43)', () => {
  it('«El café es tan caro como el vino» → «Кофе такой же дорогой, как вино»', () => {
    const t = T('t-compar-tan-como')
    const f = {} as Fill
    npFill(f, 's', 'n-cafe', 'd-el')
    f.adj = w('a-caro')
    npFill(f, 'o', 'n-vino', 'd-el')
    expect(t.render(f, 'aff')).toBe('El café es tan caro como el vino')
    expect(t.ru(f, 'aff')).toBe('Кофе такой же дорогой, как вино')
  })
  it('отрицание — «не такой дорогой» (без «же»)', () => {
    const t = T('t-compar-tan-como')
    const f = {} as Fill
    npFill(f, 's', 'n-cafe', 'd-el')
    f.adj = w('a-caro')
    npFill(f, 'o', 'n-vino', 'd-el')
    expect(t.render(f, 'neg')).toBe('El café no es tan caro como el vino')
    expect(t.ru(f, 'neg')).toBe('Кофе не такой дорогой, как вино')
    expect(t.ru(f, 'neg')).not.toContain('такой же')
  })
  it('женский род: «рубашка такая же новая, как платье»', () => {
    const t = T('t-compar-tan-como')
    const f = {} as Fill
    npFill(f, 's', 'n-camisa', 'd-la')
    f.adj = w('a-nuevo')
    npFill(f, 'o', 'n-vestido', 'd-el')
    expect(t.render(f, 'aff')).toBe('La camisa es tan nueva como el vestido')
    expect(t.ru(f, 'aff')).toBe('Рубашка такая же новая, как платье')
    expect(t.render(f, 'yesno')).toBe('¿La camisa es tan nueva como el vestido?')
    expect(t.ru(f, 'yesno')).toBe('Рубашка такая же новая, как платье?')
  })
  it('согласование «такой/такая же» по подлежащему во всех фразах', () => {
    const known = new Set(ALL_WORDS.map((x) => x.id))
    const t = T('t-compar-tan-como')
    const bad: string[] = []
    walkFills(t, known, (fill, kind) => {
      const ru = t.ru(fill, kind)
      // «такой же» + ж.р. прилагательное (…ая) — рассогласование
      if (/такой же \S+ая\b/.test(ru) || /такая же \S+(ый|ой)\b/.test(ru)) bad.push(ru)
      // в отрицании «же» лишнее: «не такой большой», не «не такой же большой»
      if (/не такой же|не такая же|не такое же/.test(ru)) bad.push(ru)
    }, { maxLeaves: 150_000 })
    expect(bad, bad.slice(0, 5).join('\n')).toEqual([])
  })
})

describe('A2: тело и здоровье (урок 44)', () => {
  it('«Me duele la cabeza» → «У меня болит голова»', () => {
    const t = T('t-duele')
    const f = { io: w('p-me') } as Fill
    npFill(f, 'o', 'n-cabeza', 'd-la')
    expect(t.render(f, 'aff')).toBe('Me duele la cabeza')
    expect(t.ru(f, 'aff')).toBe('У меня болит голова')
  })
  it('мн.ч.: «Me duelen los ojos» → «У меня болят глаза»', () => {
    const t = T('t-duele')
    const f = { io: w('p-me') } as Fill
    npFill(f, 'o', 'n-ojo', 'd-los', 'pl')
    expect(t.render(f, 'aff')).toBe('Me duelen los ojos')
    expect(t.ru(f, 'aff')).toBe('У меня болят глаза')
  })
  it('le: «Le duelen los ojos» → «У него болят глаза»', () => {
    const t = T('t-duele')
    const f = { io: w('p-le') } as Fill
    npFill(f, 'o', 'n-ojo', 'd-los', 'pl')
    expect(t.render(f, 'aff')).toBe('Le duelen los ojos')
    expect(t.ru(f, 'aff')).toBe('У него болят глаза')
  })
  it('отрицание: «No me duele la cabeza» → «У меня не болит голова»', () => {
    const t = T('t-duele')
    const f = { io: w('p-me') } as Fill
    npFill(f, 'o', 'n-cabeza', 'd-la')
    expect(t.render(f, 'neg')).toBe('No me duele la cabeza')
    expect(t.ru(f, 'neg')).toBe('У меня не болит голова')
  })
  it('«¿Qué te duele?» → «Что у тебя болит?» (без части тела в вопросе)', () => {
    const t = T('t-qw-que-duele')
    const f = { io: w('p-te') } as Fill
    expect(t.render(f, 'qw')).toBe('¿Qué te duele?')
    expect(t.ru(f, 'qw')).toBe('Что у тебя болит?')
  })
})

describe('A2: транспорт (урок 45)', () => {
  it('«Voy en guagua» → «Я еду на автобусе» (еду, не иду)', () => {
    const t = T('t-transport-ir')
    const f = { s: w('p-yo') } as Fill
    npFill(f, 'o', 'n-bus')
    expect(t.render(f, 'aff')).toBe('Yo voy en guagua')
    expect(t.ru(f, 'aff')).toBe('Я еду на автобусе')
  })
  it('«Ella va en tren» → «Она едет на поезде»', () => {
    const t = T('t-transport-ir')
    const f = { s: w('p-ella') } as Fill
    npFill(f, 'o', 'n-tren')
    expect(t.render(f, 'aff')).toBe('Ella va en tren')
    expect(t.ru(f, 'aff')).toBe('Она едет на поезде')
  })
  it('«Ustedes van en carro» → «Вы (мн. ч.) едете в машине» («Вы едут» — не говорят)', () => {
    const t = T('t-transport-ir')
    const f = { s: w('p-ustedes') } as Fill
    npFill(f, 'o', 'n-carro')
    expect(t.render(f, 'aff')).toBe('Ustedes van en carro')
    expect(t.ru(f, 'aff')).toBe('Вы (мн. ч.) едете в машине')
    // и вежливое ед.ч. — тоже «едете»
    const f2 = { s: w('p-usted') } as Fill
    npFill(f2, 'o', 'n-carro')
    expect(t.ru(f2, 'aff')).toContain('едете')
    expect(t.ru(f2, 'aff')).not.toContain('едут')
  })
})

describe('A2: большие числа и цены (урок 47)', () => {
  it('«¿Cuánto costó el boleto?» → «Сколько стоил билет?»', () => {
    const t = T('t-qw-cuanto-costo')
    const f = {} as Fill
    npFill(f, 's', 'n-boleto', 'd-el')
    expect(t.render(f, 'qw')).toBe('¿Cuánto costó el boleto?')
    expect(t.ru(f, 'qw')).toBe('Сколько стоил билет?')
  })
  it('ж.р.: «¿Cuánto costó la camisa?» → «Сколько стоила рубашка?»', () => {
    const t = T('t-qw-cuanto-costo')
    const f = {} as Fill
    npFill(f, 's', 'n-camisa', 'd-la')
    expect(t.ru(f, 'qw')).toBe('Сколько стоила рубашка?')
  })
  it('мн.ч.: «¿Cuánto costaron los boletos?» → «Сколько стоили билеты?»', () => {
    const t = T('t-qw-cuanto-costo')
    const f = {} as Fill
    npFill(f, 's', 'n-boleto', 'd-los', 'pl')
    expect(t.render(f, 'qw')).toBe('¿Cuánto costaron los boletos?')
    // los/las в вопросе цены — «вообще» (пожелание пользователя)
    expect(t.ru(f, 'qw')).toBe('Сколько стоили билеты (вообще)?')
  })
  it('«Costó quinientos pesos» → «Это стоило пятьсот песо»', () => {
    const t = T('t-costo-num')
    const f = { num: w('num-quinientos') } as Fill
    npFill(f, 'o', 'n-peso', undefined, 'pl')
    expect(t.render(f, 'aff')).toBe('Costó quinientos pesos')
    expect(t.ru(f, 'aff')).toBe('Это стоило пятьсот песо')
  })
  it('«Costó mil pesos» → «Это стоило тысяча песо»', () => {
    const t = T('t-costo-num')
    const f = { num: w('num-mil') } as Fill
    npFill(f, 'o', 'n-peso', undefined, 'pl')
    expect(t.render(f, 'aff')).toBe('Costó mil pesos')
    expect(t.ru(f, 'aff')).toBe('Это стоило тысяча песо')
  })
})

describe('A2: уровень и гейтинг', () => {
  it('уроки 1–39 — A1, 40–79 — A2 (волны 2–6 + perfecto + контраст + imperativo III); 80 — волна 7', () => {
    expect(lessonLevel(1)).toBe('a1')
    expect(lessonLevel(39)).toBe('a1')
    expect(lessonLevel(40)).toBe('a2')
    expect(lessonLevel(47)).toBe('a2')
    expect(lessonLevel(48)).toBe('a2')
    expect(lessonLevel(50)).toBe('a2')
    expect(lessonLevel(75)).toBe('a2')
    expect(lessonLevel(80)).toBe('a2')
    expect(A1_LAST_LESSON).toBe(39)
    expect(lessonsOfLevel('a1').length).toBe(39)
    expect(lessonsOfLevel('a2').length).toBe(41)
    expect(levelMaxLesson('a1')).toBe(39)
    expect(levelMaxLesson('a2')).toBe(80)
  })
  it('шаблоны прошедшего не активны на словаре A1 (гейт adv-anoche)', () => {
    // все слова A1 включая «ayer» (урок 19) — шаблон всё равно заперт
    const a1 = new Set(LESSON_WORDS.slice(0, 39).flat())
    expect(a1.has('adv-ayer')).toBe(true)
    expect(countTemplate(T('t-past-adv-bare'), a1)).toBe(0)
    expect(countTemplate(T('t-past-estar-place'), a1)).toBe(0)
    expect(countTemplate(T('t-past-tener-noun'), a1)).toBe(0)
    expect(countTemplate(T('t-compar-adj'), a1)).toBe(0)
    expect(countTemplate(T('t-qw-cuanto-costo'), a1)).toBe(0)
    // с маркером урока 40 — открываются
    const a2 = new Set([...a1, 'adv-anoche'])
    expect(countTemplate(T('t-past-adv-bare'), a2)).toBeGreaterThan(0)
    expect(countTemplate(T('t-past-estar-place'), a2)).toBeGreaterThan(0)
  })
  it('тело и транспорт не протекают в общие оси', () => {
    const all = new Set(ALL_WORDS.map((x) => x.id))
    // «Compré una cabeza» / «Hay fiebre» невозможны: части тела и fiebre/dolor
    // исключены из THING_NOUNS — проверяем через шаблон t-hay-noun
    const hay = T('t-hay-noun')
    const unit = hay.units[0] as { nouns: Word[] }
    const ids = unit.nouns.map((n) => n.id)
    expect(ids).not.toContain('n-cabeza')
    expect(ids).not.toContain('n-fiebre')
    expect(ids).not.toContain('n-dolor')
    expect(ids).not.toContain('n-bus')
    // tener: fiebre есть («Tengo fiebre»),疼痛 нет
    const tener = T('t-pron-tener-noun')
    const tenerUnit = tener.units[1] as { nounFilter?: (n: Word) => boolean }
    expect(tenerUnit.nounFilter!(w('n-fiebre'))).toBe(true)
    expect(tenerUnit.nounFilter!(w('n-dolor'))).toBe(false)
    expect(countTemplate(hay, all)).toBeGreaterThan(0)
  })
  it('прогресс по уровням: слова A2 не считаются в A1', () => {
    const p = emptyProgress()
    p.words['n-cabeza'] = { correct: 5, wrong: 0 } // A2-слово
    p.words['v-ser'] = { correct: 5, wrong: 0 }    // A1-слово
    expect(knownWordsCount(p, 'a1')).toBe(1)
    expect(knownWordsCount(p, 'a2')).toBe(2)
    expect(wordsCountOfLevel('a1')).toBeLessThan(wordsCountOfLevel('a2'))
    const lessons = progressByLessons(p, 'a1')
    expect(lessons.length).toBe(39)
    expect(lessons.find((l) => l.number === 40)).toBeUndefined()
    expect(progressByLessons(p, 'a2').length).toBe(41)
  })
})

describe('A2 волна 2: возвратные глаголы (урок 48)', () => {
  const ALL = new Set(ALL_WORDS.map((x) => x.id))
  it(' reflForm: «me levanto», «se acuesta», «me despierto» (e→ie)', () => {
    expect(reflForm(w('v-levantarse'), '1s')).toBe('me levanto')
    expect(reflForm(w('v-acostarse'), '3s')).toBe('se acuesta')
    expect(reflForm(w('v-despertarse'), '1s')).toBe('me despierto')
    expect(reflForm(w('v-acostarse'), '1p')).toBe('nos acostamos')
  })

  it('урок 48 в curriculum — 6 возвратных + 2 с частью тела + 3 части дня', () => {
    const lesson = LESSON_WORDS[47]!
    expect(lesson.filter((id) => id.startsWith('v-'))).toEqual([
      'v-levantarse', 'v-despertarse', 'v-ducharse', 'v-afeitarse',
      'v-maquillarse', 'v-acostarse',
      // часть тела с артиклем: me cepillo los dientes (t-refl-body,
      // отдельный пул REFL_BODY_VERBS — в REFL_VERBS не входят)
      'v-cepillarse', 'v-lavarse',
    ])
    expect(REFL_VERBS.map((x) => x.id)).toEqual(lesson.filter((id) => id.startsWith('v-')).slice(0, 6))
  })

  it('«Yo me levanto a las siete» → «Я встаю в семь»', () => {
    const t = T('t-refl-hora')
    const f = { s: w('p-yo'), num: w('num-siete'), v: w('v-levantarse') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Yo me levanto a las siete')
    expect(t.ru(f, 'aff')).toBe('Я встаю в семь часов')
  })

  it('«в час»: «Se acuesta a la una» → «Он ложится в час»', () => {
    const t = T('t-refl-hora')
    const f = { s: w('p-el'), num: w('num-uno'), v: w('v-acostarse') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Él se acuesta a la una')
    expect(t.ru(f, 'aff')).toBe('Он ложится в час')
  })

  it('отрицание: «Yo no me levanto a las ocho» → «Я не встаю в восемь»', () => {
    const t = T('t-refl-hora')
    const f = { s: w('p-yo'), num: w('num-ocho'), v: w('v-levantarse') } as unknown as Fill
    expect(t.render(f, 'neg')).toBe('Yo no me levanto a las ocho')
    expect(t.ru(f, 'neg')).toBe('Я не встаю в восемь часов')
  })

  it('части дня: «Por la mañana me ducho» → «Утром я моюсь»', () => {
    const t = T('t-refl-daytime')
    const f = { m: w('adv-por-manana'), s: w('p-yo'), v: w('v-ducharse') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Por la mañana yo me ducho')
    expect(t.ru(f, 'aff')).toBe('Утром я моюсь')
  })

  it('семантика дня: «Утром ложусь» не генерируется (walkFills)', () => {
    const t = T('t-refl-daytime')
    walkFills(t, ALL, (fill, kind) => {
      const ru = t.ru(fill, kind)
      // вставать/просыпаться — утром; ложиться — вечером/ночью
      expect(ru, ru).not.toMatch(/(Утром|Днём) .* лож/)
      expect(ru, ru).not.toMatch(/(Вечером|Днём) .* (вста|просыпа)/)
    }, { maxLeaves: 30_000 })
  })

  it('«¿A qué hora te levantas?» → «Во сколько ты встаёшь?»', () => {
    const t = T('t-qw-a-que-hora')
    const f = { s: w('p-tu') } as unknown as Fill
    expect(t.render(f, 'qw')).toBe('¿A qué hora te levantas tú?')
    expect(t.ru(f, 'qw')).toBe('Во сколько ты встаёшь?')
  })

  it('возвратные не протекают в общие оси (CONJUGATED_VERBS)', () => {
    const t = T('t-pron-v-bare')
    walkFills(t, ALL, (fill, kind) => {
      expect(t.render(fill, kind), t.render(fill, kind)).not.toMatch(/me levanto|se acuesta|me ducho/)
    }, { maxLeaves: 20_000 })
    expect(PRONOUN_CONJ_VERBS.some((v) => v.id === 'v-levantarse')).toBe(false)
  })

  it('«Me cepillo los dientes» → «Я чищу зубы» (артикль вместо «мои»)', () => {
    const t = T('t-refl-body')
    const f = { s: w('p-yo'), v: w('v-cepillarse'), o: w('n-diente') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Yo me cepillo los dientes')
    expect(t.ru(f, 'aff')).toBe('Я чищу зубы')
    expect(t.render(f, 'neg')).toBe('Yo no me cepillo los dientes')
    expect(t.ru(f, 'neg')).toBe('Я не чищу зубы')
  })

  it('«Ella se lava las manos» → «Она моет руки»; «la cara» — ед.ч.', () => {
    const t = T('t-refl-body')
    const f = { s: w('p-ella'), v: w('v-lavarse'), o: w('n-mano') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Ella se lava las manos')
    expect(t.ru(f, 'aff')).toBe('Она моет руки')
    const f2 = { s: w('p-tu'), v: w('v-lavarse'), o: w('n-cara') } as unknown as Fill
    expect(t.render(f2, 'aff')).toBe('Tú te lavas la cara')
    expect(t.ru(f2, 'aff')).toBe('Ты моешь лицо')
  })

  it('часть тела — только с артиклем: «mis dientes» и рассогласования не собираются', () => {
    const t = T('t-refl-body')
    const bad: string[] = []
    walkFills(t, ALL, (fill, kind) => {
      const es = t.render(fill, kind)
      const ru = t.ru(fill, kind)
      // притяжательное вместо артикля
      if (/mis |tus |sus /.test(es)) bad.push(`[${kind}] ${es}`)
      // артикль не согласован с частью тела (diente m, mano/cara f)
      if (/el cara|el mano|la diente|la mano\b|los diente\b|las diente|las cara/.test(es)) bad.push(`[${kind}] ${es}`)
      // по-русски «-ся» не повторяется и «свои» лишние
      if (/себе|свои|своих|чищусь|моюсь/.test(ru)) bad.push(`[${kind}] ${ru}`)
    }, { maxLeaves: 30_000 })
    expect(bad, bad.slice(0, 5).join('\n')).toEqual([])
  })
})

describe('A2 волна 2: imperfecto (урок 49)', () => {
  it('imperfectOf: правильные (trabajaba, comía, vivía) и неправильные (era, iba)', () => {
    expect(imperfectOf(w('v-trabajar'), '1s')).toBe('trabajaba')
    expect(imperfectOf(w('v-comer'), '3s')).toBe('comía')
    expect(imperfectOf(w('v-vivir'), '1p')).toBe('vivíamos')
    expect(imperfectOf(w('v-ser'), '1s')).toBe('era')
    expect(imperfectOf(w('v-ir'), '3s')).toBe('iba')
  })

  it('«Antes yo trabajaba» → «Раньше я работал» (несовершенный вид)', () => {
    const t = T('t-imp-adv-bare')
    const f = { m: w('adv-antes'), s: w('p-yo'), v: w('v-trabajar') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Antes yo trabajaba')
    expect(t.ru(f, 'aff')).toBe('Раньше я работал')
  })

  it('«Normalmente yo leía libros» → «Обычно я читал книги» (не «прочитал»)', () => {
    const t = T('t-imp-obj')
    const f = { m: w('adv-normalmente'), s: w('p-yo'), v: w('v-leer') } as unknown as Fill
    npFill(f, 'o', 'n-libro', 'd-el')
    expect(t.render(f, 'aff')).toBe('Normalmente yo leía el libro')
    expect(t.ru(f, 'aff')).toBe('Обычно я читал книгу')
  })

  it('женский род: «Antes ella vivía en casa» → «Раньше она жила дома»', () => {
    const t = T('t-imp-adv-bare')
    const f = { m: w('adv-antes'), s: w('p-ella'), v: w('v-vivir') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Antes ella vivía')
    expect(t.ru(f, 'aff')).toBe('Раньше она жила')
  })
})

describe('A2 волна 2: futuro simple (урок 50)', () => {
  it('futureOf: правильные (comeré, trabajará) и неправильные (tendré, haré, saldré)', () => {
    expect(futureOf(w('v-comer'), '1s')).toBe('comeré')
    expect(futureOf(w('v-trabajar'), '3s')).toBe('trabajará')
    expect(futureOf(w('v-tener'), '1s')).toBe('tendré')
    expect(futureOf(w('v-hacer'), '1s')).toBe('haré')
    expect(futureOf(w('v-salir'), '1p')).toBe('saldremos')
    expect(futureOf(w('v-decir'), '3p')).toBe('dirán')
  })

  it('«Mañana yo trabajaré» → «Завтра я буду работать»', () => {
    const t = T('t-fut-adv-bare')
    const f = { m: w('adv-manana'), s: w('p-yo'), v: w('v-trabajar') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Mañana yo trabajaré')
    expect(t.ru(f, 'aff')).toBe('Завтра я буду работать')
  })

  it('«Esta noche yo compraré pan» → «Сегодня вечером я куплю хлеб» (сов. вид)', () => {
    const t = T('t-fut-obj')
    const f = { m: w('adv-esta-noche'), s: w('p-yo'), v: w('v-comprar') } as unknown as Fill
    npFill(f, 'o', 'n-pan', null)
    expect(t.render(f, 'aff')).toBe('Esta noche yo compraré pan')
    expect(t.ru(f, 'aff')).toBe('Сегодня вечером я куплю хлеб')
  })

  it('«Esta noche yo comeré pan» → «буду есть» (без пары вида)', () => {
    const t = T('t-fut-obj')
    const f = { m: w('adv-esta-noche'), s: w('p-yo'), v: w('v-comer') } as unknown as Fill
    npFill(f, 'o', 'n-pan', null)
    expect(t.ru(f, 'aff')).toBe('Сегодня вечером я буду есть хлеб')
  })

  it('«Mañana yo estaré en casa» → «Завтра я буду дома»', () => {
    const t = T('t-fut-estar-place')
    const f = { m: w('adv-manana'), s: w('p-yo') } as unknown as Fill
    npFill(f, 'o', 'n-casa', 'd-el')
    expect(t.render(f, 'aff')).toBe('Mañana yo estaré en casa')
    expect(t.ru(f, 'aff')).toBe('Завтра я буду дома')
  })

  it('«Mañana yo tendré tiempo» → «Завтра у меня будет время»', () => {
    const t = T('t-fut-tener-noun')
    const f = { m: w('adv-manana'), s: w('p-yo') } as unknown as Fill
    npFill(f, 'o', 'n-tiempo', null)
    expect(t.render(f, 'aff')).toBe('Mañana yo tendré tiempo')
    expect(t.ru(f, 'aff')).toBe('Завтра у меня будет время')
  })

  it('отрицание: «No tendré tiempo» → «У меня не будет времени»', () => {
    const t = T('t-fut-tener-noun')
    const f = { m: w('adv-manana'), s: w('p-yo') } as unknown as Fill
    npFill(f, 'o', 'n-tiempo', null)
    expect(t.render(f, 'neg')).toBe('Mañana yo no tendré tiempo')
    expect(t.ru(f, 'neg')).toBe('Завтра у меня не будет времени')
  })

  it('«Mañana yo podré descansar» → «Завтра я смогу отдохнуть»', () => {
    const t = T('t-fut-poder-inf')
    const f = { m: w('adv-manana'), s: w('p-yo'), v2: w('v-descansar') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Mañana yo podré descansar')
    expect(t.ru(f, 'aff')).toBe('Завтра я смогу отдыхать')
  })

  it('«¿Qué harás mañana?» → «Что ты сделаешь завтра?»', () => {
    const t = T('t-qw-que-haras')
    const f = { m: w('adv-manana'), s: w('p-tu') } as unknown as Fill
    expect(t.render(f, 'qw')).toBe('¿Qué harás tú mañana?')
    expect(t.ru(f, 'qw')).toBe('Что ты сделаешь завтра?')
  })
})

// ============================================================
// Регрессия: вежливое «Вы (вежл.)» (usted) — по-русски всегда
// мн.ч. («Вы работали», «Вы съели»), хотя impliedNumber у usted —
// 'sg' (по испанской грамматике). И: comer/beber в indefinido —
// только с дополнением: «Вы съел в прошлом году?» — так не говорят.
// ============================================================
describe('A2: вежливое «Вы (вежл.)» — согласование мн.ч.', () => {
  const fU = (extra: Record<string, unknown>): Fill => ({ s: w('p-usted'), ...extra } as unknown as Fill)

  it('t-past-adv-bare: «¿Trabajó usted ayer?» → «Вы (вежл.) работали вчера?»', () => {
    const t = T('t-past-adv-bare')
    const f = { m: w('adv-ayer'), s: w('p-usted'), v: w('v-trabajar') } as unknown as Fill
    expect(t.render(f, 'yesno')).toBe('¿Usted trabajó ayer?')
    expect(t.ru(f, 'yesno')).toBe('Вы (вежл.) работали вчера?')
  })

  it('t-past-estar-place: «Anoche usted estuvo en casa» → «Вы (вежл.) были дома»', () => {
    const t = T('t-past-estar-place')
    const f = { m: w('adv-anoche'), s: w('p-usted') } as unknown as Fill
    npFill(f, 'o', 'n-casa')
    expect(t.ru(f, 'aff')).toBe('Вчера ночью Вы (вежл.) были дома')
  })

  it('t-past-obj: «¿Comió usted el pan?» → «Вы (вежл.) съели хлеб?»', () => {
    const t = T('t-past-obj')
    const f = fU({ v: w('v-comer') })
    npFill(f, 'o', 'n-pan', 'd-el')
    expect(t.render(f, 'yesno')).toBe('¿Usted comió el pan?')
    expect(t.ru(f, 'yesno')).toBe('Вы (вежл.) съели хлеб?')
  })

  it('t-past-modal-inf: «¿Pudo usted dormir?» → «Вы (вежл.) смогли спать?»', () => {
    const t = T('t-past-modal-inf')
    const f = fU({ v: w('v-poder'), v2: w('v-dormir') })
    expect(t.render(f, 'yesno')).toBe('¿Usted pudo dormir?')
    expect(t.ru(f, 'yesno')).toBe('Вы (вежл.) смогли спать?')
  })

  it('t-qw-donde-estar-past: «¿Dónde estuvo usted?» → «Где вы (вежл.) были?»', () => {
    const t = T('t-qw-donde-estar-past')
    expect(t.render(fU({}), 'qw')).toBe('¿Dónde estuvo usted?')
    expect(t.ru(fU({}), 'qw')).toBe('Где вы (вежл.) были?')
  })

  it('t-imp-adv-bare: «¿Trabajaba usted antes?» → «Вы (вежл.) работали раньше?»', () => {
    const t = T('t-imp-adv-bare')
    const f = { m: w('adv-antes'), s: w('p-usted'), v: w('v-trabajar') } as unknown as Fill
    expect(t.render(f, 'yesno')).toBe('¿Usted trabajaba antes?')
    expect(t.ru(f, 'yesno')).toBe('Вы (вежл.) работали раньше?')
  })

  it('t-pron-ser-adj: «Usted es viejo» → «Вы (вежл.) — старые» (испанская сторона — ед.ч.)', () => {
    const t = T('t-pron-ser-adj')
    const f = fU({ adj: w('a-viejo') })
    expect(t.render(f, 'aff')).toBe('Usted es viejo')
    expect(t.ru(f, 'aff')).toBe('Вы (вежл.) — старые')
  })

  it('comer/beber — не в bare-пуле прошедшего (нет объекта — нет фразы)', () => {
    const t = T('t-past-adv-bare')
    const unit = t.units.find((u) => u.role === 'v') as unknown as { words: Word[] }
    expect(unit.words.map((x) => x.id)).not.toContain('v-comer')
    expect(unit.words.map((x) => x.id)).not.toContain('v-beber')
  })

  it('imperfecto/futuro сохраняют comer/beber: «Antes comía» → «Раньше я ел»', () => {
    const t = T('t-imp-adv-bare')
    const f = { m: w('adv-antes'), s: w('p-yo'), v: w('v-comer') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Antes yo comía')
    expect(t.ru(f, 'aff')).toBe('Раньше я ел')
  })

  it('скан прошедших шаблонов: после «Вы (вежл.)» глагол всегда -ли/-лись', () => {
    const known = new Set(ALL_WORDS.map((x) => x.id))
    const ids = [
      't-past-adv-bare', 't-past-estar-place', 't-past-obj',
      't-past-modal-inf', 't-imp-adv-bare', 't-imp-obj',
      't-contr-imp-past', 't-contr-antes-ahora',
    ]
    for (const id of ids) {
      const t = T(id)
      walkFills(t, known, (fill, kind) => {
        if ((fill.s as Word).id !== 'p-usted') return
        const ru = t.ru(fill, kind)
        const m = ru.match(/Вы \(вежл\.\)\s+(не\s+)?([^\s,.!?]+)/)
        expect(m, id + ' → ' + ru).toBeTruthy()
        expect(m![2], id + ' → ' + ru).toMatch(/ли(?:сь)?$/)
      }, { maxLeaves: 20000 })
    }
  })
})

// ============================================================
// A2 волна 4 (урок 75): контраст двух прошедших — фон (imperfecto)
// + эпизод (indefinido) в одной фразе. Новых глаголов нет: только
// маркеры de niño и mientras; эпизоды — v-llegar/salir/volver/venir
// с совершенным русским видом ruPast.
// ============================================================
describe('A2 волна 4: контраст двух прошедших (урок 75)', () => {
  it('curriculum 75: только маркеры adv-de-nino и c-mientras', () => {
    const ids = LESSON_WORDS[74]!
    expect(ids).toContain('adv-de-nino')
    expect(ids).toContain('c-mientras')
    expect(ids.length).toBe(2)
  })

  it('гейты: без слов урока 75 контраст заперт, с ними — открыт', () => {
    const before = new Set(LESSON_WORDS.slice(0, 74).flat())
    expect(countTemplate(T('t-contr-imp-past'), before)).toBe(0)
    expect(countTemplate(T('t-contr-antes-ahora'), before)).toBe(0)
    const full = new Set(ALL_WORDS.map((x) => x.id))
    expect(countTemplate(T('t-contr-imp-past'), full)).toBeGreaterThan(0)
    expect(countTemplate(T('t-contr-antes-ahora'), full)).toBeGreaterThan(0)
  })

  it('t-contr-imp-past: «Mientras yo trabajaba, ella llegó» → «Пока я работал, она приехала»', () => {
    const t = T('t-contr-imp-past')
    const f = { m: w('c-mientras'), s: w('p-yo'), v1: w('v-trabajar'), s2: w('p-ella'), v2: w('v-llegar') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Mientras yo trabajaba, ella llegó')
    expect(t.ru(f, 'aff')).toBe('Пока я работал, она приехала')
  })

  it('t-contr-imp-past: cuando + отрицание эпизода: «...ella no llegó» → «...она не приехала»', () => {
    const t = T('t-contr-imp-past')
    const f = { m: w('c-cuando'), s: w('p-yo'), v1: w('v-trabajar'), s2: w('p-ella'), v2: w('v-llegar') } as unknown as Fill
    expect(t.render(f, 'neg')).toBe('Cuando yo trabajaba, ella no llegó')
    expect(t.ru(f, 'neg')).toBe('Когда я работал, она не приехала')
  })

  it('t-contr-imp-past: эпизоды venir/salir с совершенным видом, вежливое «Вы»', () => {
    const t = T('t-contr-imp-past')
    const f1 = { m: w('c-mientras'), s: w('p-yo'), v1: w('v-comer'), s2: w('p-el'), v2: w('v-venir') } as unknown as Fill
    expect(t.render(f1, 'aff')).toBe('Mientras yo comía, él vino')
    expect(t.ru(f1, 'aff')).toBe('Пока я ел, он пришёл')
    const f2 = { m: w('c-cuando'), s: w('p-ella'), v1: w('v-vivir'), s2: w('p-yo'), v2: w('v-salir') } as unknown as Fill
    expect(t.render(f2, 'aff')).toBe('Cuando ella vivía, yo salí')
    expect(t.ru(f2, 'aff')).toBe('Когда она жила, я вышел')
    const f3 = { m: w('c-mientras'), s: w('p-yo'), v1: w('v-trabajar'), s2: w('p-usted'), v2: w('v-volver') } as unknown as Fill
    expect(t.ru(f3, 'aff')).toBe('Пока я работал, Вы (вежл.) вернулись')
  })

  it('t-contr-imp-past: субъекты и глаголы не совпадают; в фразе оба вычисленных глагола (скан walkFills)', () => {
    const known = new Set(ALL_WORDS.map((x) => x.id))
    const t = T('t-contr-imp-past')
    const personOf = (p: Word) => p.pronoun?.person ?? '3s'
    walkFills(t, known, (fill) => {
      const s = fill.s as Word
      const s2 = fill.s2 as Word
      const v1 = fill.v1 as Word
      const v2 = fill.v2 as Word
      expect(s.id, 's ≠ s2').not.toBe(s2.id)
      expect(v1.id, 'v1 ≠ v2').not.toBe(v2.id)
      const es = t.render(fill, 'aff')
      // фон — ровно форма imperfecto первого глагола, эпизод — indefinido второго
      expect(es, es).toContain(imperfectOf(v1, personOf(s)))
      expect(es, es).toContain(pastOf(v2, personOf(s2)))
    }, { maxLeaves: 30000 })
  })

  it('t-contr-antes-ahora: «Antes yo trabajaba, ahora yo trabajo» → «Раньше я работал, теперь я работаю»', () => {
    const t = T('t-contr-antes-ahora')
    const f = { m: w('adv-antes'), s: w('p-yo'), v: w('v-trabajar') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Antes yo trabajaba, ahora yo trabajo')
    expect(t.ru(f, 'aff')).toBe('Раньше я работал, теперь я работаю')
  })

  it('t-contr-antes-ahora: отрицание и минимальная пара с de niño', () => {
    const t = T('t-contr-antes-ahora')
    const f1 = { m: w('adv-antes'), s: w('p-yo'), v: w('v-trabajar') } as unknown as Fill
    expect(t.render(f1, 'neg')).toBe('Antes yo trabajaba, ahora yo no trabajo')
    expect(t.ru(f1, 'neg')).toBe('Раньше я работал, теперь я не работаю')
    const f2 = { m: w('adv-de-nino'), s: w('p-yo'), v: w('v-jugar') } as unknown as Fill
    expect(t.render(f2, 'aff')).toBe('De niño yo jugaba, ahora yo juego')
    expect(t.ru(f2, 'aff')).toBe('В детстве я играл, теперь я играю')
  })

  it('de niño в оси imperfecto: «De niño yo jugaba» → «В детстве я играл»', () => {
    const t = T('t-imp-adv-bare')
    const f = { m: w('adv-de-nino'), s: w('p-yo'), v: w('v-jugar') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('De niño yo jugaba')
    expect(t.ru(f, 'aff')).toBe('В детстве я играл')
  })
})

// ============================================================
// A2 волна 5 (урок 76): чередование корня — «правило сапога».
// e→ie / o→ue / e→i меняются ТОЛЬКО под ударением; nosotros
// сохраняет основу. Новые глаголы: prefiero (e→ie),
// encuentro, cuento, almuerzo (o→ue).
// ============================================================
describe('A2 волна 5: чередование корня (урок 76)', () => {
  it('curriculum 76: ровно четыре глагола-стем-ченджера', () => {
    const ids = LESSON_WORDS[75]!
    expect(ids).toEqual(['v-preferir', 'v-encontrar', 'v-contar', 'v-almorzar'])
  })

  it('сапог: сильные лица меняются, nosotros сохраняет основу', () => {
    expect(conjugate(w('v-preferir'), '1s')).toBe('prefiero')
    expect(conjugate(w('v-preferir'), '3s')).toBe('prefiere')
    expect(conjugate(w('v-preferir'), '1p')).toBe('preferimos')
    expect(conjugate(w('v-preferir'), '3p')).toBe('prefieren')
    expect(conjugate(w('v-encontrar'), '1s')).toBe('encuentro')
    expect(conjugate(w('v-encontrar'), '1p')).toBe('encontramos')
    expect(conjugate(w('v-contar'), '1s')).toBe('cuento')
    expect(conjugate(w('v-contar'), '1p')).toBe('contamos')
    expect(conjugate(w('v-almorzar'), '3s')).toBe('almuerza')
    expect(conjugate(w('v-almorzar'), '1p')).toBe('almorzamos')
  })

  it('indefinido: prefirió (e→i как pedir), encontró/contó — правильные, almorcé (z→c)', () => {
    expect(pastOf(w('v-preferir'), '3s')).toBe('prefirió')
    expect(pastOf(w('v-preferir'), '3p')).toBe('prefirieron')
    expect(pastOf(w('v-preferir'), '1s')).toBe('preferí')
    expect(pastOf(w('v-encontrar'), '1s')).toBe('encontré')
    expect(pastOf(w('v-encontrar'), '3s')).toBe('encontró')
    expect(pastOf(w('v-contar'), '3p')).toBe('contaron')
    expect(pastOf(w('v-almorzar'), '1s')).toBe('almorcé')
    expect(pastOf(w('v-almorzar'), '3s')).toBe('almorzó')
  })

  it('новые переходные в пуле прошедшего; almorzar — вне общих пулов', () => {
    const ids = PAST_OBJ_VERBS.map((v) => v.id)
    expect(ids).toContain('v-preferir')
    expect(ids).toContain('v-encontrar')
    expect(ids).toContain('v-contar')
    expect(ids).not.toContain('v-almorzar')
  })

  it('гейты: без слов урока 76 шаблоны заперты, с ними — открыты', () => {
    const before = new Set(LESSON_WORDS.slice(0, 75).flat())
    expect(countTemplate(T('t-prefiero-np'), before)).toBe(0)
    expect(countTemplate(T('t-no-encuentro-np'), before)).toBe(0)
    expect(countTemplate(T('t-almuerzo-hora'), before)).toBe(0)
    const full = new Set(ALL_WORDS.map((x) => x.id))
    expect(countTemplate(T('t-prefiero-np'), full)).toBeGreaterThan(0)
    expect(countTemplate(T('t-no-encuentro-np'), full)).toBeGreaterThan(0)
    expect(countTemplate(T('t-almuerzo-hora'), full)).toBeGreaterThan(0)
  })

  it('t-prefiero-np: «Yo prefiero el café» → «Я предпочитаю кофе» (родовая генерика с артиклем)', () => {
    const t = T('t-prefiero-np')
    const f = npFill({ s: w('p-yo') }, 'o', 'n-cafe', 'd-el')
    expect(t.render(f, 'aff')).toBe('Yo prefiero el café')
    expect(t.ru(f, 'aff')).toBe('Я предпочитаю кофе')
  })

  it('t-prefiero-np: отрицание и вопрос: «Yo no prefiero el té», «¿Tú prefieres el café?»', () => {
    const t = T('t-prefiero-np')
    const fn = npFill({ s: w('p-yo') }, 'o', 'n-te', 'd-el')
    expect(t.render(fn, 'neg')).toBe('Yo no prefiero el té')
    expect(t.ru(fn, 'neg')).toBe('Я не предпочитаю чай')
    const fq = npFill({ s: w('p-tu') }, 'o', 'n-cafe', 'd-el')
    expect(t.render(fq, 'yesno')).toBe('¿Tú prefieres el café?')
    expect(t.ru(fq, 'yesno')).toBe('Ты предпочитаешь кофе?')
  })

  it('t-prefiero-np: согласование по лицам и винительный объекта (жалоба: «Мы предпочитаю вода», «Ты предпочитаешь креветка?»)', () => {
    const t = T('t-prefiero-np')
    // все лица, кроме yo/tú (они выше) — форма по ruForms
    const faces = [
      ['p-usted', 'Usted prefiere el café', 'Вы (вежл.) предпочитаете кофе'],
      ['p-el', 'Él prefiere el café', 'Он предпочитает кофе'],
      ['p-ella', 'Ella prefiere el café', 'Она предпочитает кофе'],
      ['p-nosotros', 'Nosotros preferimos el agua', 'Мы предпочитаем воду'],
      // «Вы (мн. ч.)» — в русском тоже «вы»: форма 2-го лица мн.ч. (RU_INDEX 4)
      ['p-ustedes', 'Ustedes prefieren el café', 'Вы (мн. ч.) предпочитаете кофе'],
      ['p-ellos', 'Ellos prefieren el café', 'Они (муж.) предпочитают кофе'],
      ['p-ellas', 'Ellas prefieren el agua', 'Они (жен.) предпочитают воду'],
    ] as const
    for (const [pid, es, ru] of faces) {
      const noun = ru.includes('воду') ? 'n-agua' : 'n-cafe'
      const f = npFill({ s: w(pid) }, 'o', noun, 'd-el')
      expect(t.render(f, 'aff'), pid).toBe(es)
      expect(t.ru(f, 'aff'), pid).toBe(ru)
    }
    // прямой объект — винительный: креветку (одушевл. ж.р.), не «креветка»
    const fc = npFill({ s: w('p-tu') }, 'o', 'n-camaron', 'd-el')
    expect(t.render(fc, 'yesno')).toBe('¿Tú prefieres el camarón?')
    expect(t.ru(fc, 'yesno')).toBe('Ты предпочитаешь креветку?')
  })

  it('t-no-encuentro-np: «Yo no encuentro mi teléfono» → «Я не нахожу мой телефон»', () => {
    const t = T('t-no-encuentro-np')
    const f = npFill({ s: w('p-yo') }, 'o', 'n-telefono', 'p-mi')
    expect(t.render(f, 'neg')).toBe('Yo no encuentro mi teléfono')
    expect(t.ru(f, 'neg')).toBe('Я не нахожу мой телефон')
    const fa = npFill({ s: w('p-yo') }, 'o', 'n-llave', 'p-mi')
    expect(t.render(fa, 'aff')).toBe('Yo encuentro mi llave')
    expect(t.ru(fa, 'aff')).toBe('Я нахожу мой ключ')
  })

  it('t-no-encuentro-np: место и вопрос: «¿Encuentras el hotel?» → «Ты находишь отель?»', () => {
    const t = T('t-no-encuentro-np')
    const f = npFill({ s: w('p-tu') }, 'o', 'n-hotel', 'd-el')
    expect(t.render(f, 'yesno')).toBe('¿Tú encuentras el hotel?')
    expect(t.ru(f, 'yesno')).toBe('Ты находишь отель?')
    // согласование по лицам: «Мы находим», не «Мы нахожу» (жалоба пользователя)
    const fm = npFill({ s: w('p-nosotros') }, 'o', 'n-telefono', 'p-mi')
    expect(t.render(fm, 'neg')).toBe('Nosotros no encontramos mi teléfono')
    expect(t.ru(fm, 'neg')).toBe('Мы не находим мой телефон')
    const fu = npFill({ s: w('p-usted') }, 'o', 'n-llave', 'p-mi')
    expect(t.render(fu, 'aff')).toBe('Usted encuentra mi llave')
    expect(t.ru(fu, 'aff')).toBe('Вы (вежл.) находите мой ключ')
  })

  it('t-almuerzo-hora: «Yo almuerzo a las dos» → «Я обедаю в два часа»; «a la una» → «в час»', () => {
    const t = T('t-almuerzo-hora')
    const f = { s: w('p-yo'), num: w('num-dos') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Yo almuerzo a las dos')
    expect(t.ru(f, 'aff')).toBe('Я обедаю в два часа')
    const f1 = { s: w('p-yo'), num: w('num-uno') } as unknown as Fill
    expect(t.render(f1, 'aff')).toBe('Yo almuerzo a la una')
    expect(t.ru(f1, 'aff')).toBe('Я обедаю в час')
    const fq = { s: w('p-tu'), num: w('num-cinco') } as unknown as Fill
    expect(t.render(fq, 'yesno')).toBe('¿Tú almuerzas a las cinco?')
    expect(t.ru(fq, 'yesno')).toBe('Ты обедаешь в пять часов?')
    // согласование по лицам: «Мы обедаем», не «Мы обедаю» (скриншот пользователя)
    const fm = { s: w('p-nosotros'), num: w('num-uno') } as unknown as Fill
    expect(t.render(fm, 'neg')).toBe('Nosotros no almorzamos a la una')
    expect(t.ru(fm, 'neg')).toBe('Мы не обедаем в час')
    const fu = { s: w('p-ustedes'), num: w('num-dos') } as unknown as Fill
    expect(t.render(fu, 'aff')).toBe('Ustedes almuerzan a las dos')
    expect(t.ru(fu, 'aff')).toBe('Вы (мн. ч.) обедаете в два часа')
    const fo = { s: w('p-ellos'), num: w('num-cinco') } as unknown as Fill
    expect(t.render(fo, 'yesno')).toBe('¿Ellos almuerzan a las cinco?')
    expect(t.ru(fo, 'yesno')).toBe('Они (муж.) обедают в пять часов?')
  })

  it('скан walkFills: новые оси не ломаются и не слипаются на полном словаре', () => {
    const known = new Set(ALL_WORDS.map((x) => x.id))
    for (const id of [
      't-prefiero-np', 't-no-encuentro-np', 't-almuerzo-hora',
      't-pron-podria-inf', 't-gustaria-inf', 't-pron-deberia-inf',
    ]) {
      const t = T(id)
      walkFills(t, known, (fill, kind) => {
        const es = t.render(fill, kind)
        const ru = t.ru(fill, kind)
        expect(es, es).not.toMatch(/\s{2,}/)
        expect(ru, ru).not.toMatch(/\s{2,}|undefined|NaN/)
      }, { maxLeaves: 20000 })
    }
  })
})

// ============================================================
// A2 волна 5 (урок 77): condicional — «мягкая» модальность «бы»:
// ¿Podrías ayudarme? / Me gustaría viajar / Deberías descansar.
// Формы — инфинитив + -ía; неправильные основы = футурные.
// ============================================================
describe('A2 волна 5: condicional (урок 77)', () => {
  it('curriculum 77: три конструкции-гейта', () => {
    const ids = LESSON_WORDS[76]!
    expect(ids).toEqual(['cstr-podria', 'cstr-me-gustaria', 'cstr-deberia'])
  })

  it('conditionalOf: правильные (hablaría/comería/viviría) и неправильные через футурную основу (podría/tendría/haría)', () => {
    expect(conditionalOf(w('v-hablar'), '1s')).toBe('hablaría')
    expect(conditionalOf(w('v-comer'), '1s')).toBe('comería')
    expect(conditionalOf(w('v-vivir'), '1s')).toBe('viviría')
    expect(conditionalOf(w('v-poder'), '1s')).toBe('podría')
    expect(conditionalOf(w('v-poder'), '2s')).toBe('podrías')
    expect(conditionalOf(w('v-poder'), '1p')).toBe('podríamos')
    expect(conditionalOf(w('v-tener'), '1s')).toBe('tendría')
    expect(conditionalOf(w('v-hacer'), '1s')).toBe('haría')
    expect(conditionalOf(w('v-salir'), '1s')).toBe('saldría')
    expect(conditionalOf(w('v-decir'), '1s')).toBe('diría')
    expect(conditionalOf(w('v-deber'), '1s')).toBe('debería')
    expect(conditionalOf(w('v-deber'), '2s')).toBe('deberías')
  })

  it('гейты: без слов урока 77 шаблоны заперты, с ними — открыты', () => {
    const before = new Set(LESSON_WORDS.slice(0, 76).flat())
    expect(countTemplate(T('t-pron-podria-inf'), before)).toBe(0)
    expect(countTemplate(T('t-gustaria-inf'), before)).toBe(0)
    expect(countTemplate(T('t-pron-deberia-inf'), before)).toBe(0)
    const full = new Set(ALL_WORDS.map((x) => x.id))
    expect(countTemplate(T('t-pron-podria-inf'), full)).toBeGreaterThan(0)
    expect(countTemplate(T('t-gustaria-inf'), full)).toBeGreaterThan(0)
    expect(countTemplate(T('t-pron-deberia-inf'), full)).toBeGreaterThan(0)
  })

  it('t-pron-podria-inf: «Yo podría viajar» → «Я мог бы путешествовать»; ella — «могла бы»', () => {
    const t = T('t-pron-podria-inf')
    const f = { s: w('p-yo'), v2: w('v-viajar') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Yo podría viajar')
    expect(t.ru(f, 'aff')).toBe('Я мог бы путешествовать')
    const ff = { s: w('p-ella'), v2: w('v-dormir') } as unknown as Fill
    expect(t.render(ff, 'aff')).toBe('Ella podría dormir')
    expect(t.ru(ff, 'aff')).toBe('Она могла бы спать')
    const fn = { s: w('p-yo'), v2: w('v-trabajar') } as unknown as Fill
    expect(t.render(fn, 'neg')).toBe('Yo no podría trabajar')
    expect(t.ru(fn, 'neg')).toBe('Я не мог бы работать')
    const fq = { s: w('p-tu'), v2: w('v-venir') } as unknown as Fill
    expect(t.render(fq, 'yesno')).toBe('¿Tú podrías venir?')
    expect(t.ru(fq, 'yesno')).toBe('Ты мог бы приходить?')
  })

  it('t-gustaria-inf: «Me gustaría viajar» → «Мне хотелось бы путешествовать»; вопрос «¿Te gustaría…?»', () => {
    const t = T('t-gustaria-inf')
    const f = { v2: w('v-viajar') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Me gustaría viajar')
    expect(t.ru(f, 'aff')).toBe('Мне хотелось бы путешествовать')
    const fn = { v2: w('v-trabajar') } as unknown as Fill
    expect(t.render(fn, 'neg')).toBe('No me gustaría trabajar')
    expect(t.ru(fn, 'neg')).toBe('Мне не хотелось бы работать')
    const fq = { v2: w('v-vivir') } as unknown as Fill
    expect(t.render(fq, 'yesno')).toBe('¿Te gustaría vivir?')
    expect(t.ru(fq, 'yesno')).toBe('Тебе хотелось бы жить?')
  })

  it('t-pron-deberia-inf: «Tú deberías descansar» → «Тебе следовало бы отдыхать»; usted — «Вам»', () => {
    const t = T('t-pron-deberia-inf')
    const f = { s: w('p-tu'), v2: w('v-descansar') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Tú deberías descansar')
    expect(t.ru(f, 'aff')).toBe('Тебе следовало бы отдыхать')
    const fu = { s: w('p-usted'), v2: w('v-trabajar') } as unknown as Fill
    expect(t.render(fu, 'aff')).toBe('Usted debería trabajar')
    expect(t.ru(fu, 'aff')).toBe('Вам следовало бы работать')
    const fn = { s: w('p-yo'), v2: w('v-comer') } as unknown as Fill
    expect(t.render(fn, 'neg')).toBe('Yo no debería comer')
    expect(t.ru(fn, 'neg')).toBe('Мне не следовало бы есть')
  })
})

// ============================================================
// A2 волна 5 (урок 78): imperativo II — запреты («наоборот»:
// -ar → -es, -er/-ir → -as) и приглашение «vamos a» («Давай…»).
// Формы запретов impNeg уже хранятся у глаголов урока 33 —
// урок собирает их в правило; новых глаголов нет.
// ============================================================
describe('A2 волна 5: imperativo II (урок 78)', () => {
  it('curriculum 78: два чанка запрета и конструкция приглашения', () => {
    const ids = LESSON_WORDS[77]!
    expect(ids).toEqual(['adv-tan-rapido', 'adv-asi', 'cstr-vamos-a'])
  })

  it('формы запрета уже в данных глаголов (hables, comas, vengas, duermas, hagas) — урок 33', () => {
    expect(w('v-hablar').verb!.impNeg).toBe('hables')
    expect(w('v-comer').verb!.impNeg).toBe('comas')
    expect(w('v-venir').verb!.impNeg).toBe('vengas')
    expect(w('v-dormir').verb!.impNeg).toBe('duermas')
    expect(w('v-hacer').verb!.impNeg).toBe('hagas')
    expect(w('v-cerrar').verb!.impNeg).toBe('cierres')
  })

  it('гейты: без слов урока 78 запрет и приглашение заперты, с ними — открыты', () => {
    const before = new Set(LESSON_WORDS.slice(0, 77).flat())
    expect(countTemplate(T('t-imp-no-manner'), before)).toBe(0)
    expect(countTemplate(T('t-vamos-a-inf'), before)).toBe(0)
    const full = new Set(ALL_WORDS.map((x) => x.id))
    expect(countTemplate(T('t-imp-no-manner'), full)).toBeGreaterThan(0)
    expect(countTemplate(T('t-vamos-a-inf'), full)).toBeGreaterThan(0)
  })

  it('t-imp-no-manner: «No hables tan rápido» → «Не говори так быстро»; «No comas así» → «Не ешь так»', () => {
    const t = T('t-imp-no-manner')
    const f = { v: w('v-hablar'), a: w('adv-tan-rapido') } as unknown as Fill
    expect(t.render(f, 'neg')).toBe('No hables tan rápido')
    expect(t.ru(f, 'neg')).toBe('Не говори так быстро')
    const f2 = { v: w('v-comer'), a: w('adv-asi') } as unknown as Fill
    expect(t.render(f2, 'neg')).toBe('No comas así')
    expect(t.ru(f2, 'neg')).toBe('Не ешь так')
    // ruImpNeg придет на помощь там, где запрет ≠ утверждение (venir)
    const f3 = { v: w('v-venir'), a: w('adv-asi') } as unknown as Fill
    expect(t.ru(f3, 'neg')).toBe('Не приходи так')
  })

  it('t-vamos-a-inf: «Vamos a comer» → «Давай есть»; вопрос «¿Vamos a bailar?» → «Давай танцевать?»', () => {
    const t = T('t-vamos-a-inf')
    const f = { v2: w('v-comer') } as unknown as Fill
    expect(t.render(f, 'aff')).toBe('Vamos a comer')
    expect(t.ru(f, 'aff')).toBe('Давай есть')
    const fq = { v2: w('v-bailar') } as unknown as Fill
    expect(t.render(fq, 'yesno')).toBe('¿Vamos a bailar?')
    expect(t.ru(fq, 'yesno')).toBe('Давай танцевать?')
    const fd = { v2: w('v-dormir') } as unknown as Fill
    expect(t.render(fd, 'aff')).toBe('Vamos a dormir')
    expect(t.ru(fd, 'aff')).toBe('Давай спать')
  })

  it('пул приглашения — только «предлагаемые» действия: без модальных и entender', () => {
    const ids = ['v-poder', 'v-querer', 'v-deber', 'v-entender', 'v-saber', 'v-conocer']
    const t = T('t-vamos-a-inf')
    // ось v2 не содержит ни одного «не приглашаемого» глагола:
    // перечисляем все заполнения и проверяем отсутствие
    const known = new Set(ALL_WORDS.map((x) => x.id))
    const seen = new Set<string>()
    walkFills(t, known, (fill) => {
      seen.add((fill.v2 as Word).id)
    }, { maxLeaves: 20000 })
    for (const id of ids) expect(seen.has(id), id).toBe(false)
    expect(seen.size).toBeGreaterThan(5)
  })

  it('скан walkFills: оси урока 78 не ломаются на полном словаре', () => {
    const known = new Set(ALL_WORDS.map((x) => x.id))
    for (const id of ['t-imp-no-manner', 't-vamos-a-inf']) {
      const t = T(id)
      walkFills(t, known, (fill, kind) => {
        const es = t.render(fill, kind)
        const ru = t.ru(fill, kind)
        expect(es, es).not.toMatch(/\s{2,}/)
        expect(ru, ru).not.toMatch(/\s{2,}|undefined|NaN/)
      }, { maxLeaves: 20000 })
    }
  })
})

// ============================================================
// A2 волна 6 (урок 79): imperativo III — приглашение с
// направлением («vamos a» + место: Vamos al cine) и вежливый
// запрет (usted-формы Imperativo I в задаче запрета урока 78).
// impU/ruImpU у глаголов уже хранятся (урок 33) — новых форм нет;
// русское направление — ruCases.a у уже известных мест.
// ============================================================
describe('A2 волна 6: imperativo III (урок 79)', () => {
  it('curriculum 79: конструкция-гейт и место «центр»', () => {
    const ids = LESSON_WORDS[78]!
    expect(ids).toEqual(['cstr-vamos-place', 'n-centro'])
  })

  it('usted-формы уже в данных глаголов (урок 33); русское направление — в ruCases.a мест', () => {
    expect(w('v-hablar').verb!.impU).toBe('hable')
    expect(w('v-comer').verb!.impU).toBe('coma')
    expect(w('v-hablar').verb!.ruImpNegU).toBe('говорите')
    expect(w('n-cine').ruCases?.a).toBe('в кино')
    expect(w('n-playa').ruCases?.a).toBe('на пляж')
    expect(w('n-casa').ruCases?.a).toBe('домой')
    expect(w('n-centro').ruCases?.a).toBe('в центр')
    expect(lessonLevel(79)).toBe('a2')
  })

  it('гейты: без слов урока 79 приглашение с местом заперто, с ними — открыто', () => {
    const before = new Set(LESSON_WORDS.slice(0, 78).flat())
    expect(countTemplate(T('t-vamos-a-place'), before)).toBe(0)
    const full = new Set(ALL_WORDS.map((x) => x.id))
    expect(countTemplate(T('t-vamos-a-place'), full)).toBeGreaterThan(0)
    // вежливый запрет живёт на чанке урока 78 (tan rápido) —
    // до урока 78 его тоже нет
    const before78 = new Set(LESSON_WORDS.slice(0, 77).flat())
    expect(countTemplate(T('t-impU-no-manner'), before78)).toBe(0)
    expect(countTemplate(T('t-impU-no-manner'), full)).toBeGreaterThan(0)
  })

  it('t-vamos-a-place: «Vamos al cine» → «Давай в кино»; «¿Vamos a la playa?»; «Vamos a casa» → «Давай домой»', () => {
    const t = T('t-vamos-a-place')
    const f = (noun: string, det?: string): Fill =>
      npFill({} as Fill, 'pl', noun, det)
    // a + el = al; a + la не сливается; дом — без артикля
    expect(t.render(f('n-cine', 'd-el'), 'aff')).toBe('Vamos al cine')
    expect(t.ru(f('n-cine', 'd-el'), 'aff')).toBe('Давай в кино')
    expect(t.render(f('n-playa', 'd-la'), 'yesno')).toBe('¿Vamos a la playa?')
    expect(t.ru(f('n-playa', 'd-la'), 'yesno')).toBe('Давай на пляж?')
    expect(t.render(f('n-casa', 'd-la'), 'aff')).toBe('Vamos a casa')
    expect(t.ru(f('n-casa', 'd-la'), 'aff')).toBe('Давай домой')
    expect(t.render(f('n-centro', 'd-el'), 'aff')).toBe('Vamos al centro')
    expect(t.ru(f('n-centro', 'd-el'), 'aff')).toBe('Давай в центр')
    // fiesta/concierto — «на вечеринку/на концерт» из карты fallback
    expect(t.ru(f('n-fiesta', 'd-la'), 'aff')).toBe('Давай на вечеринку')
  })

  it('t-impU-no-manner: «No hable tan rápido, por favor» → «Не говорите так быстро, пожалуйста»', () => {
    const t = T('t-impU-no-manner')
    const f = { v: w('v-hablar'), a: w('adv-tan-rapido') } as unknown as Fill
    expect(t.render(f, 'neg')).toBe('No hable tan rápido, por favor')
    expect(t.ru(f, 'neg')).toBe('Не говорите так быстро, пожалуйста')
    const f2 = { v: w('v-comer'), a: w('adv-asi') } as unknown as Fill
    expect(t.render(f2, 'neg')).toBe('No coma así, por favor')
    expect(t.ru(f2, 'neg')).toBe('Не ешьте так, пожалуйста')
  })

  it('пул приглашения — места, куда зовут: без больницы/банка/школы; «casa» — особый случай', () => {
    const t = T('t-vamos-a-place')
    const known = new Set(ALL_WORDS.map((x) => x.id))
    const seen = new Set<string>()
    walkFills(t, known, (fill) => {
      seen.add((fill['pl#noun'] as Word).id)
    }, { maxLeaves: 20000 })
    for (const id of ['n-hospital', 'n-banco', 'n-escuela', 'n-farmacia']) {
      expect(seen.has(id), id).toBe(false)
    }
    expect(seen.has('n-casa')).toBe(true)
    expect(seen.size).toBeGreaterThan(10)
  })

  it('скан walkFills: оси урока 79 не ломаются на полном словаре', () => {
    const known = new Set(ALL_WORDS.map((x) => x.id))
    for (const id of ['t-vamos-a-place', 't-impU-no-manner']) {
      const t = T(id)
      walkFills(t, known, (fill, kind) => {
        const es = t.render(fill, kind)
        const ru = t.ru(fill, kind)
        expect(es, es).not.toMatch(/\s{2,}/)
        expect(ru, ru).not.toMatch(/\s{2,}|undefined|NaN/)
      }, { maxLeaves: 20000 })
    }
  })
})

describe('A2 волна 7: три прошедших (урок 80)', () => {
  it('curriculum 80: маркеры el otro día и todavía no', () => {
    const ids = LESSON_WORDS[79]!
    expect(ids).toEqual(['adv-otro-dia', 'adv-todavia-no'])
  })

  it('маркеры в данных: el otro día — закрытый период, todavía no — «ещё не»', () => {
    expect(w('adv-otro-dia').es).toBe('el otro día')
    expect(w('adv-otro-dia').ru[0]).toBe('на днях')
    expect(w('adv-todavia-no').es).toBe('todavía no')
    expect(w('adv-todavia-no').ru[0]).toBe('ещё не')
    expect(lessonLevel(80)).toBe('a2')
  })

  it('гейты: без слов урока 80 пара прошедших и «todavía no» заперты, с ними — открыты', () => {
    const before = new Set(LESSON_WORDS.slice(0, 79).flat())
    expect(countTemplate(T('t-contr-perf-indef'), before)).toBe(0)
    expect(countTemplate(T('t-perf-todavia-no'), before)).toBe(0)
    // маркер урока 80 не просачивается в старые шаблоны до урока 80:
    // «El otro día trabajé» появляется только с уроком 80
    const full = new Set(ALL_WORDS.map((x) => x.id))
    expect(countTemplate(T('t-contr-perf-indef'), full)).toBeGreaterThan(0)
    expect(countTemplate(T('t-perf-todavia-no'), full)).toBeGreaterThan(0)
    const seenPastMarkers = new Set<string>()
    walkFills(T('t-past-adv-bare'), before, (fill) => {
      seenPastMarkers.add((fill.m as Word).id)
    }, { maxLeaves: 20000 })
    expect(seenPastMarkers.has('adv-otro-dia')).toBe(false)
    expect(seenPastMarkers.has('adv-ayer')).toBe(true)
    walkFills(T('t-past-adv-bare'), full, (fill) => {
      seenPastMarkers.add((fill.m as Word).id)
    }, { maxLeaves: 20000 })
    expect(seenPastMarkers.has('adv-otro-dia')).toBe(true)
  })

  it('t-contr-perf-indef: «Esta semana he descansado, ayer trabajé» → «На этой неделе я отдыхал, вчера работал»', () => {
    const t = T('t-contr-perf-indef')
    const f = (m: string, v1: string, m2: string, v2: string): Fill =>
      ({ m: w(m), s: w('p-yo'), v1: w(v1), m2: w(m2), v2: w(v2) } as unknown as Fill)
    // учебниковая пара: esta semana (не закрыт) против la semana pasada (закрыт)
    expect(t.render(f('adv-esta-semana', 'v-descansar', 'adv-semana-pasada', 'v-trabajar'), 'aff'))
      .toBe('Esta semana yo he descansado, la semana pasada yo trabajé')
    expect(t.ru(f('adv-esta-semana', 'v-descansar', 'adv-semana-pasada', 'v-trabajar'), 'aff'))
      .toBe('На этой неделе я отдыхал, на прошлой неделе я работал')
    // hoy против ayer; el otro día в оси прошедшего
    expect(t.render(f('adv-hoy', 'v-caminar', 'adv-ayer', 'v-dormir'), 'aff'))
      .toBe('Hoy yo he caminado, ayer yo dormí')
    expect(t.render(f('adv-esta-manana', 'v-viajar', 'adv-otro-dia', 'v-trabajar'), 'aff'))
      .toBe('Esta mañana yo he viajado, el otro día yo trabajé')
    expect(t.ru(f('adv-esta-manana', 'v-viajar', 'adv-otro-dia', 'v-trabajar'), 'aff'))
      .toBe('Сегодня утром я путешествовал, на днях я работал')
    // отрицание — в закрытой части (как эпизод урока 75)
    expect(t.render(f('adv-esta-semana', 'v-descansar', 'adv-ayer', 'v-trabajar'), 'neg'))
      .toBe('Esta semana yo he descansado, ayer yo no trabajé')
    expect(t.ru(f('adv-esta-semana', 'v-descansar', 'adv-ayer', 'v-trabajar'), 'neg'))
      .toBe('На этой неделе я отдыхал, вчера я не работал')
  })

  it('t-perf-todavia-no: «Todavía no he comido» → «Я ещё не ел» (несов. вид)', () => {
    const t = T('t-perf-todavia-no')
    const f = (v: string): Fill => ({ v: w(v) } as unknown as Fill)
    expect(t.render(f('v-comer'), 'neg')).toBe('Todavía no he comido')
    expect(t.ru(f('v-comer'), 'neg')).toBe('Я ещё не ел')
    expect(t.render(f('v-dormir'), 'neg')).toBe('Todavía no he dormido')
    expect(t.ru(f('v-dormir'), 'neg')).toBe('Я ещё не спал')
    expect(t.render(f('v-escribir'), 'neg')).toBe('Todavía no he escrito')
    expect(t.ru(f('v-leer'), 'neg')).toBe('Я ещё не читал')
    expect(t.render(f('v-viajar'), 'neg')).toBe('Todavía no he viajado')
    expect(t.ru(f('v-viajar'), 'neg')).toBe('Я ещё не путешествовал')
  })

  it('пул пары: глаголы без дополнения в обеих осях, v1 ≠ v2; «todavía no» — свои действия', () => {
    const t = T('t-contr-perf-indef')
    const known = new Set(ALL_WORDS.map((x) => x.id))
    const pairs = new Set<string>()
    walkFills(t, known, (fill) => {
      const v1 = (fill.v1 as Word).id
      const v2 = (fill.v2 as Word).id
      expect(v1, `${v1} vs ${v2}`).not.toBe(v2)
      pairs.add(`${v1}+${v2}`)
      // маркер пары: «ya» и «todavía no» в пару не входят
      expect((fill.m as Word).id).not.toBe('adv-ya')
      expect((fill.m as Word).id).not.toBe('adv-todavia-no')
    }, { maxLeaves: 20000 })
    // 5 глаголов × 4 разных вторых = 20 пар действий
    expect(pairs.size).toBeGreaterThan(15)
  })

  it('скан walkFills: оси урока 80 не ломаются на полном словаре', () => {
    const known = new Set(ALL_WORDS.map((x) => x.id))
    for (const id of ['t-contr-perf-indef', 't-perf-todavia-no']) {
      const t = T(id)
      walkFills(t, known, (fill, kind) => {
        const es = t.render(fill, kind)
        const ru = t.ru(fill, kind)
        expect(es, es).not.toMatch(/\s{2,}/)
        expect(ru, ru).not.toMatch(/\s{2,}|undefined|NaN/)
      }, { maxLeaves: 20000 })
    }
  })
})
