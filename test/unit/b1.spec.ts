// ============================================================
// test/unit/b1.spec.ts — уровень B1 (уроки 81–120): subjuntivo,
// условные фразы, косвенная речь, пассив «se», гейтинг уровней.
//
// Проверяет ДВЕ стороны уровня:
// — грамматические формы: es.subjunctiveOf (yo-основа + таблица
//   SUBJ_IRREGULAR) и es.impSubjunctiveOf (Si tuviera…);
// — шаблоны: «Quiero que vengas» → «чтобы ты пришёл»,
//   «Si tuviera dinero, viajaría» → «были деньги … бы путешествовал»,
//   «Se vende casa» → «Продаётся дом», «Dijo que vino» → «сказал, что».
// ============================================================
import { describe, it, expect } from 'vitest'
import { subjunctiveOf, impSubjunctiveOf } from '../../shared/phrases/es'
import { getWord, ALL_WORDS } from '../../shared/data/words'
import { allTemplates } from '../../shared/phrases/templates'
import { countTemplate } from '../../shared/phrases/engine'
import { LESSON_WORDS } from '../../shared/data/curriculum'
import { lessonLevel, lessonsOfLevel, levelMaxLesson, A2_LAST_LESSON, B1_LAST_LESSON } from '../../shared/data/lessons'
import { LESSON_THEORY } from '../../shared/data/lesson-theory'
import { B1_TENER_ONLY_IDS } from '../../shared/data/words/b1'
import type { Fill, Template } from '../../shared/phrases/schema'
import type { VerbPerson, Word } from '../../shared/types'

const T = (id: string): Template => {
  const t = allTemplates().find((x) => x.id === id)
  expect(t, 'шаблон ' + id).toBeTruthy()
  return t!
}
const w = (id: string): Word => getWord(id)
const fillOf = (pairs: [string, string][]): Fill => {
  const fill: Fill = {}
  for (const [role, id] of pairs) fill[role] = w(id)
  return fill
}

describe('B1: структура уровня (уроки 81–120)', () => {
  it('40 уроков B1: границы и непрерывность', () => {
    const b1 = lessonsOfLevel('b1')
    expect(b1.length).toBe(40)
    expect(b1[0]!.number).toBe(A2_LAST_LESSON + 1)
    expect(b1[b1.length - 1]!.number).toBe(B1_LAST_LESSON)
    for (let n = 81; n <= 120; n++) {
      expect(lessonLevel(n), 'урок ' + n).toBe('b1')
    }
  })

  it('у каждого урока B1 есть слова и теория', () => {
    for (let n = 81; n <= 120; n++) {
      const ids = LESSON_WORDS[n - 1] ?? []
      expect(ids.length, 'урок ' + n + ': слов').toBeGreaterThan(0)
      expect(LESSON_THEORY[n], 'урок ' + n + ': теория').toBeTruthy()
    }
  })

  it('B1-слова принадлежат урокам 81–120 и согласованы с curriculum', () => {
    const b1Words = ALL_WORDS.filter((x) => lessonLevel(x.lesson) === 'b1')
    expect(b1Words.length).toBeGreaterThanOrEqual(200)
    for (const x of b1Words) {
      const ids = LESSON_WORDS[x.lesson - 1] ?? []
      expect(ids.includes(x.id), x.id + ' в уроке ' + x.lesson).toBe(true)
    }
  })

  it('B1-гейт: levelMaxLesson(b1) = 120, уроки A2 не сдвинулись', () => {
    expect(levelMaxLesson('b1')).toBe(120)
    expect(levelMaxLesson('a2')).toBe(80)
    expect(A2_LAST_LESSON).toBe(80)
  })
})

describe('B1: presente de subjuntivo (es.subjunctiveOf)', () => {
  it('правильные: hablar → hable, comer → coma, vivir → viva', () => {
    expect(subjunctiveOf(w('v-hablar'), '1s')).toBe('hable')
    expect(subjunctiveOf(w('v-hablar'), '2s')).toBe('hables')
    expect(subjunctiveOf(w('v-hablar'), '3s')).toBe('hable')
    expect(subjunctiveOf(w('v-hablar'), '1p')).toBe('hablemos')
    expect(subjunctiveOf(w('v-hablar'), '3p')).toBe('hablen')
    expect(subjunctiveOf(w('v-comer'), '1s')).toBe('coma')
    expect(subjunctiveOf(w('v-comer'), '1p')).toBe('comamos')
    expect(subjunctiveOf(w('v-vivir'), '3s')).toBe('viva')
    expect(subjunctiveOf(w('v-vivir'), '3p')).toBe('vivan')
  })

  it('yo-основы сохраняются: tenga, haga, venga, conozca, diga', () => {
    expect(subjunctiveOf(w('v-tener'), '1s')).toBe('tenga')
    expect(subjunctiveOf(w('v-tener'), '1p')).toBe('tengamos')
    expect(subjunctiveOf(w('v-hacer'), '3s')).toBe('haga')
    expect(subjunctiveOf(w('v-venir'), '2s')).toBe('vengas')
    expect(subjunctiveOf(w('v-conocer'), '3s')).toBe('conozca')
    expect(subjunctiveOf(w('v-decir'), '1s')).toBe('diga')
    expect(subjunctiveOf(w('v-decir'), '1p')).toBe('digamos')
    expect(subjunctiveOf(w('v-conseguir'), '1s')).toBe('consiga')
    expect(subjunctiveOf(w('v-conseguir'), '1p')).toBe('consigamos')
    expect(subjunctiveOf(w('v-elegir'), '3s')).toBe('elija')
    expect(subjunctiveOf(w('v-traducir'), '3s')).toBe('traduzca')
  })

  it('орфография -car/-gar/-zar: busque, llegue, pague, abrace, niegue', () => {
    // все окончания -ar в subjuntivo начинаются с «e» — замена согласной
    // во ВСЕХ лицах: busc- → busqu-, lleg- → llegu-, abraz- → abrac-;
    // стем-чендж yo-основы сохраняется: niego → niegue
    expect(subjunctiveOf(w('v-buscar'), '1s')).toBe('busque')
    expect(subjunctiveOf(w('v-buscar'), '1p')).toBe('busquemos')
    expect(subjunctiveOf(w('v-llegar'), '2s')).toBe('llegues')
    expect(subjunctiveOf(w('v-llegar'), '3p')).toBe('lleguen')
    expect(subjunctiveOf(w('v-pagar'), '1s')).toBe('pague')
    expect(subjunctiveOf(w('v-abrazar'), '2s')).toBe('abraces')
    expect(subjunctiveOf(w('v-negar'), '3s')).toBe('niegue')
    expect(subjunctiveOf(w('v-explicar'), '1s')).toBe('explique')
    // empezar/almorzar/jugar — хранимые парадигмы, до правила не доходят
    expect(subjunctiveOf(w('v-empezar'), '3s')).toBe('empiece')
    expect(subjunctiveOf(w('v-jugar'), '1p')).toBe('juguemos')
  })

  it('полностью особые (SUBJ_IRREGULAR): sea, esté, vaya, dé, sepa, haya', () => {
    expect(subjunctiveOf(w('v-ser'), '1s')).toBe('sea')
    expect(subjunctiveOf(w('v-ser'), '3s')).toBe('sea')
    expect(subjunctiveOf(w('v-ser'), '1p')).toBe('seamos')
    expect(subjunctiveOf(w('v-estar'), '1s')).toBe('esté')
    expect(subjunctiveOf(w('v-estar'), '3s')).toBe('esté')
    expect(subjunctiveOf(w('v-ir'), '1s')).toBe('vaya')
    expect(subjunctiveOf(w('v-ir'), '1p')).toBe('vayamos')
    expect(subjunctiveOf(w('v-dar'), '1s')).toBe('dé')
    expect(subjunctiveOf(w('v-dar'), '2s')).toBe('des')
    expect(subjunctiveOf(w('v-saber'), '1s')).toBe('sepa')
  })

  it('boot verbs: nosotros «расклеивается» (queramos, prefiramos, durmamos)', () => {
    expect(subjunctiveOf(w('v-querer'), '1s')).toBe('quiera')
    expect(subjunctiveOf(w('v-querer'), '1p')).toBe('queramos')
    expect(subjunctiveOf(w('v-querer'), '3p')).toBe('quieran')
    expect(subjunctiveOf(w('v-poder'), '1s')).toBe('pueda')
    expect(subjunctiveOf(w('v-poder'), '1p')).toBe('podamos')
    expect(subjunctiveOf(w('v-pensar'), '1s')).toBe('piense')
    expect(subjunctiveOf(w('v-pensar'), '1p')).toBe('pensemos')
    expect(subjunctiveOf(w('v-preferir'), '1p')).toBe('prefiramos')
    expect(subjunctiveOf(w('v-dormir'), '1p')).toBe('durmamos')
    expect(subjunctiveOf(w('v-volver'), '1p')).toBe('volvamos')
    expect(subjunctiveOf(w('v-contar'), '1p')).toBe('contemos')
    expect(subjunctiveOf(w('v-cerrar'), '1p')).toBe('cerremos')
    expect(subjunctiveOf(w('v-empezar'), '1p')).toBe('empecemos')
    expect(subjunctiveOf(w('v-recomendar'), '1p')).toBe('recomendemos')
    expect(subjunctiveOf(w('v-resolver'), '1p')).toBe('resolvamos')
    expect(subjunctiveOf(w('v-sugerir'), '1p')).toBe('sugiramos')
    expect(subjunctiveOf(w('v-divertirse'), '1p')).toBe('divirtamos')
  })
})

describe('B1: imperfecto de subjuntivo (es.impSubjunctiveOf)', () => {
  it('правильные: hablar → hablara, comer → comiera', () => {
    expect(impSubjunctiveOf(w('v-hablar'), '1s')).toBe('hablara')
    expect(impSubjunctiveOf(w('v-hablar'), '1p')).toBe('habláramos')
    expect(impSubjunctiveOf(w('v-hablar'), '2p')).toBe('hablarais')
    expect(impSubjunctiveOf(w('v-comer'), '1s')).toBe('comiera')
    expect(impSubjunctiveOf(w('v-comer'), '1p')).toBe('comiéramos')
    expect(impSubjunctiveOf(w('v-viajar'), '3s')).toBe('viajara')
  })

  it('сильные основы: fuera, tuviera, hiciera, dijera, viniera, quisiera', () => {
    expect(impSubjunctiveOf(w('v-ser'), '1s')).toBe('fuera')
    expect(impSubjunctiveOf(w('v-ser'), '1p')).toBe('fuéramos')
    expect(impSubjunctiveOf(w('v-ir'), '1s')).toBe('fuera')
    expect(impSubjunctiveOf(w('v-tener'), '1s')).toBe('tuviera')
    expect(impSubjunctiveOf(w('v-tener'), '3s')).toBe('tuviera')
    expect(impSubjunctiveOf(w('v-hacer'), '3s')).toBe('hiciera')
    expect(impSubjunctiveOf(w('v-decir'), '1s')).toBe('dijera')
    expect(impSubjunctiveOf(w('v-venir'), '3s')).toBe('viniera')
    expect(impSubjunctiveOf(w('v-querer'), '1s')).toBe('quisiera')
    expect(impSubjunctiveOf(w('v-poder'), '1s')).toBe('pudiera')
    expect(impSubjunctiveOf(w('v-saber'), '1s')).toBe('supiera')
    expect(impSubjunctiveOf(w('v-dar'), '1s')).toBe('diera')
    expect(impSubjunctiveOf(w('v-estar'), '1s')).toBe('estuviera')
  })
})

describe('B1: subjuntivo-шаблоны (quiero que / espero que / emociones)', () => {
  it('t-subj-want: «Quiero que vengas» → «Я хочу, чтобы ты пришёл»', () => {
    const t = T('t-subj-want')
    const fill = fillOf([['s', 'p-tu'], ['v', 'v-venir']])
    expect(t.render(fill, 'aff')).toBe('Quiero que vengas')
    expect(t.ru(fill, 'aff')).toBe('Я хочу, чтобы ты пришёл')
    expect(t.render(fill, 'yesno')).toBe('¿Quieres que vengas?')
    expect(t.render(fill, 'neg')).toBe('No quiero que vengas')
    expect(t.ru(fill, 'neg')).toBe('Я не хочу, чтобы ты пришёл')
    // лицо согласуется: он → venga
    const he = fillOf([['s', 'p-el'], ['v', 'v-venir']])
    expect(t.render(he, 'aff')).toBe('Quiero que venga')
    expect(t.ru(he, 'aff')).toBe('Я хочу, чтобы он пришёл')
    // она → пришла (род в русском глоссе)
    const she = fillOf([['s', 'p-ella'], ['v', 'v-venir']])
    expect(t.ru(she, 'aff')).toBe('Я хочу, чтобы она пришла')
  })

  it('t-subj-want: irregular subj в фразе — «Quiero que duermas»', () => {
    const t = T('t-subj-want')
    const fill = fillOf([['s', 'p-tu'], ['v', 'v-dormir']])
    expect(t.render(fill, 'aff')).toBe('Quiero que duermas')
    expect(t.ru(fill, 'aff')).toBe('Я хочу, чтобы ты спал')
  })

  it('t-subj-want: вид в рамке желания — совершенный («чтобы ты позвонил»)', () => {
    // Замечание пользователя: без контекста желание читается как
    // единичный результат; ruPast «звонил» (несовершенный) даёт
    // совершенную пару из RU_PERF_PAST — «позвонил», как в теории урока 82
    const t = T('t-subj-want')
    const call = fillOf([['s', 'p-tu'], ['v', 'v-llamar']])
    expect(t.ru(call, 'aff')).toBe('Я хочу, чтобы ты позвонил')
    expect(t.ru(call, 'neg')).toBe('Я не хочу, чтобы ты позвонил')
    expect(t.ru(call, 'yesno')).toBe('Хочешь, чтобы ты позвонил?')
    // готовил → приготовил (RU_PERF_PAST)
    const cook = fillOf([['s', 'p-tu'], ['v', 'v-cocinar']])
    expect(t.ru(cook, 'aff')).toBe('Я хочу, чтобы ты приготовил')
    // длительный без пары — несовершенный остаётся
    const work = fillOf([['s', 'p-tu'], ['v', 'v-trabajar']])
    expect(t.ru(work, 'aff')).toBe('Я хочу, чтобы ты работал')
  })

  it('t-subj-ojala: «Ojalá vengas» → «Хоть бы ты пришёл» (урок 81)', () => {
    const t = T('t-subj-ojala')
    const fill = fillOf([['s', 'p-tu'], ['v', 'v-venir']])
    expect(t.render(fill, 'aff')).toBe('Ojalá vengas')
    expect(t.ru(fill, 'aff')).toBe('Хоть бы ты пришёл')
    // Ojalá не спрашивает — варианта yesno нет
    expect(t.variants.includes('yesno')).toBe(false)
    // отрицание — в придаточном: «Хоть бы ты НЕ пришёл»
    expect(t.render(fill, 'neg')).toBe('Ojalá no vengas')
    expect(t.ru(fill, 'neg')).toBe('Хоть бы ты не пришёл')
    // род в русском глоссе: она → спала
    const she = fillOf([['s', 'p-ella'], ['v', 'v-dormir']])
    expect(t.render(she, 'aff')).toBe('Ojalá duerma')
    expect(t.ru(she, 'aff')).toBe('Хоть бы она спала')
    // yo-основа сохраняется: salgo → salga (образование из урока 81)
    const he = fillOf([['s', 'p-el'], ['v', 'v-salir']])
    expect(t.render(he, 'aff')).toBe('Ojalá salga')
    expect(t.ru(he, 'aff')).toBe('Хоть бы он вышел')
    // орфография -gar во фразе: llege → llegue (не «Ojalá llege»)
    const arrive = fillOf([['s', 'p-tu'], ['v', 'v-llegar']])
    expect(t.render(arrive, 'aff')).toBe('Ojalá llegues')
    expect(t.render(fillOf([['s', 'p-ellos'], ['v', 'v-llegar']]), 'neg')).toBe('Ojalá no lleguen')
  })

  it('t-subj-hope: «Espero que vengas» → «Надеюсь, что ты придёшь» (будущее)', () => {
    const t = T('t-subj-hope')
    const fill = fillOf([['s', 'p-tu'], ['v', 'v-venir']])
    expect(t.render(fill, 'aff')).toBe('Espero que vengas')
    expect(t.ru(fill, 'aff')).toBe('Надеюсь, что ты придёшь')
    // без ruFut — «будешь + инфинитив»: v-dormir ruFut спит? проверяем формат
    const fut = t.ru(fillOf([['s', 'p-tu'], ['v', 'v-trabajar']]), 'aff')
    expect(fut.startsWith('Надеюсь, что ты ')).toBe(true)
    expect(fut.length).toBeGreaterThan('Надеюсь, что ты '.length)
  })

  it('t-subj-alegra/siento: «Me alegra que descanses» → «Меня радует, что ты отдыхаешь» (настоящее, несов. вид)', () => {
    // запрос пользователя: переводилось «отдыхал» — presente de subjuntivo
    // по-русски НАСТОЯЩЕЕ для несовершенного глагола
    const t = T('t-subj-alegra')
    const fill = fillOf([['s', 'p-tu'], ['v', 'v-descansar']])
    expect(t.render(fill, 'aff')).toBe('Me alegra que descanses')
    expect(t.ru(fill, 'aff')).toBe('Меня радует, что ты отдыхаешь')
    const s = T('t-subj-siento')
    expect(s.render(fill, 'aff')).toBe('Siento que descanses')
    expect(s.ru(fill, 'aff')).toBe('Мне жаль, что ты отдыхаешь')
    // раздражение — та же рамка эмоции, настоящее в neg тоже
    const m = T('t-subj-molesta')
    expect(m.ru(fillOf([['s', 'p-tu'], ['v', 'v-trabajar']]), 'aff')).toBe('Меня раздражает, что ты работаешь')
    expect(m.ru(fillOf([['s', 'p-tu'], ['v', 'v-trabajar']]), 'neg')).toBe('Меня раздражает, что ты не работаешь')
  })

  it('t-subj-alegra: «Me alegra que vengas» → «Меня радует, что ты придёшь» (будущее, сов. вид)', () => {
    // совершенный вид (monolexemic ruFut) → будущее, не прошедшее
    const t = T('t-subj-alegra')
    const fill = fillOf([['s', 'p-tu'], ['v', 'v-venir']])
    expect(t.render(fill, 'aff')).toBe('Me alegra que vengas')
    expect(t.ru(fill, 'aff')).toBe('Меня радует, что ты придёшь')
    const s = T('t-subj-siento')
    expect(s.ru(fill, 'aff')).toBe('Мне жаль, что ты придёшь')
    // terminar — сов. вид по ruFut: «que termines» → «закончишь»
    expect(t.ru(fillOf([['s', 'p-el'], ['v', 'v-terminar']]), 'aff')).toBe('Меня радует, что он закончит')
  })

  it('t-subj-dudo/no-creo/es-posible: сомнение — subjuntivo, уверенность — presente', () => {
    const dudo = T('t-subj-dudo')
    const fill = fillOf([['s', 'p-el'], ['v', 'v-venir']])
    expect(dudo.render(fill, 'aff')).toBe('Dudo que venga')
    expect(dudo.ru(fill, 'aff')).toBe('Сомневаюсь, что он придёт')
    const noCreo = T('t-subj-no-creo')
    // «не думаю» — subjuntivo; «думаю» — обычное время (presente)
    expect(noCreo.render(fill, 'aff')).toBe('No creo que venga')
    expect(noCreo.render(fill, 'neg')).toBe('Creo que viene')
    expect(noCreo.ru(fill, 'aff')).toBe('Я не думаю, что он придёт')
    expect(noCreo.ru(fill, 'neg')).toBe('Я думаю, что он придёт')
    const posible = T('t-subj-es-posible')
    expect(posible.render(fill, 'aff')).toBe('Es posible que venga')
    expect(posible.ru(fill, 'aff')).toBe('Возможно, он придёт')
  })

  it('t-subj-en-cuanto: «En cuanto vengas, hablamos» → «Как только ты придёшь, …»', () => {
    const t = T('t-subj-en-cuanto')
    const fill = fillOf([['s', 'p-tu'], ['v', 'v-venir'], ['v2', 'v-hablar']])
    expect(t.render(fill, 'aff')).toBe('En cuanto vengas, hablamos')
    const ru = t.ru(fill, 'aff')
    expect(ru.startsWith('Как только ты придёшь')).toBe(true)
    expect(ru).toContain('мы')
  })

  it('t-subj-relatives: «Busco un vecino que hable ruso» → «…который говорил бы по-русски» (Справочник 86)', () => {
    // subjuntivo о человеке, которого ещё нет: «который бы», не «который говорит»
    const t = T('t-subj-relatives')
    const fill: Fill = {}
    fill['o#noun'] = w('n-vecino')
    fill['o#det'] = w('d-un')
    fill['o#num'] = 'sg'
    fill['o#adj'] = null
    fill.lang = w('n-ruso')
    expect(t.render(fill, 'aff')).toBe('Busco un vecino que hable ruso')
    expect(t.ru(fill, 'aff')).toBe('Ищу соседа, который говорил бы по-русски')
    // род — по РУССКОМУ существительному: «учительница» → «которая говорила бы»
    fill['o#noun'] = w('n-maestra')
    fill['o#det'] = w('d-una')
    expect(t.render(fill, 'aff')).toBe('Busco una maestra que hable ruso')
    expect(t.ru(fill, 'aff')).toBe('Ищу учительницу, которая говорила бы по-русски')
  })

  it('t-subj-si: «Si tuviera dinero, viajaría» → «…были деньги, я бы путешествовал»', () => {
    const t = T('t-subj-si')
    const fill = fillOf([['x', 'n-dinero'], ['v2', 'v-viajar']])
    expect(t.render(fill, 'aff')).toBe('Si tuviera dinero, viajaría')
    expect(t.ru(fill, 'aff')).toBe('Если бы у меня были деньги, я путешествовал бы')
    const t2 = fillOf([['x', 'n-tiempo'], ['v2', 'v-leer']])
    expect(t.ru(t2, 'aff')).toBe('Если бы у меня было время, я читал бы')
    expect(t.render(t2, 'aff')).toBe('Si tuviera tiempo, leería')
  })

  it('subjuntivo-шаблоны полны: каждая заливка даёт непустые es и ru', () => {
    for (const id of [
      't-subj-ojala', 't-subj-want', 't-subj-hope', 't-subj-alegra', 't-subj-siento',
      't-subj-molesta', 't-subj-dudo', 't-subj-no-creo', 't-subj-es-posible',
      't-subj-en-cuanto', 't-subj-relatives', 't-subj-si',
    ]) {
      const t = T(id)
      expect(countTemplate(t, new Set(ALL_WORDS.map((x) => x.id))), id).toBeGreaterThan(0)
    }
  })
})

describe('B1: косвенная речь и пассив (уроки 117–120)', () => {
  it('t-indirect-dijo: «Dijo que vino» → «Он сказал, что пришёл»', () => {
    const t = T('t-indirect-dijo')
    const fill = fillOf([['s', 'p-el'], ['v', 'v-venir']])
    expect(t.render(fill, 'aff')).toBe('Él dijo que vino')
    expect(t.ru(fill, 'aff')).toBe('Он сказал, что пришёл')
    expect(t.render(fill, 'neg')).toBe('Él dijo que no vino')
    expect(t.ru(fill, 'neg')).toBe('Он сказал, что не пришёл')
    const she = fillOf([['s', 'p-ella'], ['v', 'v-venir']])
    expect(t.ru(she, 'aff')).toBe('Она сказала, что пришла')
    // заглавная после местоимения
    expect(t.ru(fill, 'aff').startsWith('Он сказал')).toBe(true)
  })

  it('t-passive-vender/alquilar/buscar: «Se vende casa» → «Продаётся дом»', () => {
    const vender = T('t-passive-vender')
    const fill: Fill = {}
    fill['o#noun'] = w('n-casa')
    fill['o#det'] = null
    fill['o#num'] = 'sg'
    fill['o#adj'] = null
    expect(vender.render(fill, 'aff')).toBe('Se vende casa')
    expect(vender.ru(fill, 'aff')).toBe('Продаётся дом')
    fill['o#noun'] = w('n-carro')
    expect(vender.render(fill, 'aff')).toBe('Se vende carro')
    expect(vender.ru(fill, 'aff')).toBe('Продаётся машина')
    const alquilar = T('t-passive-alquilar')
    fill['o#noun'] = w('n-apartamento')
    expect(alquilar.render(fill, 'aff')).toBe('Se alquila apartamento')
    expect(alquilar.ru(fill, 'aff')).toBe('Сдаётся квартира')
    const buscar = T('t-passive-buscar')
    fill['o#noun'] = w('n-cocinero')
    expect(buscar.render(fill, 'aff')).toBe('Se busca cocinero')
    expect(buscar.ru(fill, 'aff')).toBe('Ищется повар')
  })
})

describe('B1: гейтинг шаблонов и конструкции', () => {
  it('subjuntivo-шаблоны гейтятся словами уроков 81–86', () => {
    const gates: Record<string, number> = {
      't-subj-ojala': 81, 't-subj-want': 82, 't-subj-hope': 82, 't-subj-alegra': 83, 't-subj-siento': 83,
      't-subj-molesta': 83, 't-subj-dudo': 84, 't-subj-no-creo': 84,
      't-subj-es-posible': 84, 't-subj-en-cuanto': 85, 't-subj-relatives': 86,
      't-subj-si': 88, 't-indirect-dijo': 117,
      't-passive-vender': 120, 't-passive-alquilar': 120, 't-passive-buscar': 120,
    }
    for (const [id, lesson] of Object.entries(gates)) {
      const t = T(id)
      expect(t.lesson, id).toBe(lesson)
      // requires — слова нужного урока: шаблон активен только после него
      const reqLessons = t.requires.map((rid) => w(rid).lesson)
      expect(reqLessons.every((l) => l <= lesson), id + ' requires ≤ lesson').toBe(true)
      expect(reqLessons.some((l) => l === lesson || lesson - l <= 2), id + ' гейт близко к уроку').toBe(true)
    }
  })

  it('конструкции B1 (cstr-*) — фиксированные фразы с переводом', () => {
    const cstrs = [
      'cstr-quiere-que', 'cstr-espero-que', 'cstr-necesito-que', 'cstr-me-alegra-que',
      'cstr-siento-que', 'cstr-me-molesta-que', 'cstr-dudo-que', 'cstr-no-creo-que',
      'cstr-es-posible-que', 'cstr-antes-de-que', 'cstr-como-si', 'cstr-a-pesar-de',
      'cstr-para-que', 'cstr-gracias-por', 'cstr-de-acuerdo', 'cstr-dijo-que',
      'cstr-pregunto-si', 'cstr-se-vende', 'cstr-se-alquila', 'cstr-se-busca',
    ]
    for (const id of cstrs) {
      const x = w(id)
      expect(x.construction, id).toBeTruthy()
      expect(x.construction?.fixedEs ?? x.construction?.ru, id).toBeTruthy()
    }
  })

  it('B1-абстракции состояний не попадают в пулы предметов («Veo la suerte» нет)', () => {
    // косвенная проверка: у n-miedo класс abstract, но B1_TENER_ONLY_IDS
    // исключает его из THING_NOUNS — проверяем через сам экспорт
    expect(B1_TENER_ONLY_IDS.has('n-miedo')).toBe(true)
    expect(B1_TENER_ONLY_IDS.has('n-suerte')).toBe(true)
    expect(B1_TENER_ONLY_IDS.has('n-celos')).toBe(true)
  })
})

describe('B1: лексика — ключевые слова на месте', () => {
  it('пороговые слова B1 присутствуют с правильными уроками', () => {
    const checks: [string, number][] = [
      ['adv-ojala', 81], ['cstr-quiere-que', 82], ['n-miedo', 83],
      ['a-seguro', 84], ['adv-en-cuanto', 85], ['n-secretario', 86],
      ['cstr-como-si', 87], ['n-sueno', 88], ['adv-sin-embargo', 89],
      ['cstr-para-que', 90], ['n-pasado', 91], ['v-parecer', 92],
      ['n-entrevista', 93], ['n-vecino', 94], ['v-ahorrar', 95],
      ['n-taller', 96], ['n-salud', 97], ['n-reserva', 98],
      ['n-tormenta', 99], ['n-gasolina', 100], ['n-celos', 101],
      ['n-boda', 102], ['a-responsable', 103], ['v-extranar', 104],
      ['n-exito', 105], ['n-ley', 106], ['n-noticia', 107], ['n-gobierno', 108],
      ['v-conseguir', 109], ['v-prometer', 110], ['v-traducir', 111],
      ['a-util', 112], ['n-decision', 113], ['n-entrada', 114],
      ['n-mayoria', 115], ['n-trafico', 116], ['cstr-dijo-que', 117],
      ['cstr-pregunto-si', 118], ['n-meta', 119], ['cstr-se-vende', 120],
    ]
    for (const [id, lesson] of checks) {
      expect(w(id).lesson, id).toBe(lesson)
    }
  })

  it('новые глаголы B1 полностью спрягаются (presente + русская парадигма)', () => {
    const verbs = [
      'v-conseguir', 'v-elegir', 'v-resolver', 'v-proponer', 'v-recomendar',
      'v-traducir', 'v-prohibir', 'v-exigir', 'v-sugerir', 'v-divertirse',
      'v-mudarse', 'v-quejarse', 'v-ahorrar', 'v-invertir', 'v-cruzar',
    ]
    for (const id of verbs) {
      const x = w(id)
      expect(Object.keys(x.verb!.forms).length, id).toBe(6)
      expect(x.verb!.ruForms?.length, id).toBe(6)
      expect(x.verb!.ruInf, id).toBeTruthy()
    }
    // сильное прошедшее и футурные основы
    expect(w('v-conseguir').verb?.past?.['3s']).toBe('consiguió')
    expect(w('v-proponer').verb?.fut?.['1s']).toBe('propondré')
    expect(w('v-traducir').verb?.past?.['3s']).toBe('tradujo')
    expect(w('v-resolver').verb?.forms?.['1s']).toBe('resuelvo')
  })

  it('слово-ловушка éxito не «выход», licencia — мн.ч. по-русски', () => {
    expect(w('n-exito').ruHint).toContain('выход')
    expect(w('n-licencia').ruPluralOnly).toBe(true)
    expect(w('n-propina').ruPluralOnly).toBe(true)
    // места B1 дают русские падежи: «на таможню», «на остановке»
    expect(w('n-aduana').ruCases?.a).toBe('на таможню')
    expect(w('n-parada').ruCases?.en).toBe('на остановке')
  })
})
