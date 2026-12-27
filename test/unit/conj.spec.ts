// ============================================================
// test/unit/conj.spec.ts — дрилл спряжений «Спряжения» (kind 'conj',
// по мотивам Conjugato + Полиглота): оси и гейты, пулы по осям,
// формы совпадают с фразовыми хелперами курса, упражнение и его
// запись в статистику глагола, похвала-вариации.
// ============================================================

import { describe, expect, it } from 'vitest'
import { emptyProgress, type Progress } from '../../shared/types'
import {
  CONJ_AXES,
  CONJ_PERSONS,
  conjAxesFor,
  conjExercise,
  conjForm,
  conjRuGloss,
  conjVerbSupports,
  conjVerbsForAxis,
  impUForm,
  isIrregularVerb,
} from '../../shared/conj'
import { conditionalOf, pastOf, perfectOf, imperfectOf, futureOf, conjugate, subjunctiveOf } from '../../shared/phrases/es'
import { PRAISES, randomPraise } from '../../shared/progress-core'
import { RU } from '../../shared/i18n/ru'
import { ES } from '../../shared/i18n/es'
import { makeExercise, rebuildConjExercise, sessionLength, lessonPool, SESSION_MIN_LENGTH, recordAnswer, type Exercise } from '../../shared/practice'
import { conjAxisStats, weakConjAxes } from '../../shared/stats'
import { mergeProgress } from '../../app/composables/useProgress'
import { ALL_WORDS, getWord } from '../../shared/data/words'
import { exerciseLesson, examLessonBreakdown } from '../../shared/exam'

const rand = () => 0.42 // детерминированный «жребий» для упражнений

/** Прогресс, где все слова до maxLesson «встречались» */
function touchedUpTo(maxLesson: number): Progress {
  const p = emptyProgress()
  for (const w of ALL_WORDS.filter((w) => w.lesson <= maxLesson)) {
    p.words[w.id] = { correct: 1, wrong: 0 }
  }
  return p
}

describe('оси и гейты дрилла', () => {
  it('каждая ось имеет гейт-урок, оси отсортированы по гейтам', () => {
    for (const a of CONJ_AXES) expect(a.gate).toBeGreaterThan(0)
    const gates = CONJ_AXES.map((a) => a.gate)
    expect([...gates].sort((x, y) => x - y)).toEqual(gates)
  })

  it('A1 (уроки 1–39): только настоящее и императивы урока 33', () => {
    const axes = conjAxesFor(39).map((a) => a.id)
    expect(axes).toContain('present')
    expect(axes).toContain('impT')
    expect(axes).toContain('impU')
    expect(axes).not.toContain('indefinido')
    expect(axes).not.toContain('condicional')
  })

  it('A2 (уроки 1–80): все оси до запрета (78); subjuntivo открывается в B1 (81)', () => {
    const axes = conjAxesFor(80).map((a) => a.id)
    expect(axes).not.toContain('subjuntivo')
    expect(axes).toContain('indefinido')
    expect(axes).toContain('imperfecto')
    expect(axes).toContain('futuro')
    expect(axes).toContain('perfecto')
    expect(axes).toContain('condicional')
    expect(axes).toContain('impNeg')
    // урок 81 «Subjuntivo: образование» открывает ось — список полон
    const b1 = conjAxesFor(81).map((a) => a.id)
    expect(b1).toContain('subjuntivo')
    expect(b1.length).toBe(CONJ_AXES.length)
  })
})

describe('формы совпадают с хелперами курса (es.ts)', () => {
  it('present: conjugate, возвратные — с частицей', () => {
    expect(conjForm(getWord('v-hablar'), 'present', '1s')).toBe(conjugate(getWord('v-hablar'), '1s'))
    expect(conjForm(getWord('v-hablar'), 'present', '1s')).toBe('hablo')
    expect(conjForm(getWord('v-hablar'), 'present', '2s')).toBe('hablas')
  })

  it('indefinido: у неправильных — хранимые формы (tener → tuve)', () => {
    expect(conjForm(getWord('v-tener'), 'indefinido', '1s')).toBe('tuve')
    expect(conjForm(getWord('v-tener'), 'indefinido', '1s')).toBe(pastOf(getWord('v-tener'), '1s'))
  })

  it('imperfecto/futuro/condicional: совпадение с pastOf/futureOf/conditionalOf', () => {
    const v = getWord('v-comer')
    expect(conjForm(v, 'imperfecto', '1s')).toBe(imperfectOf(v, '1s'))
    expect(conjForm(v, 'futuro', '3p')).toBe(futureOf(v, '3p'))
    expect(conjForm(v, 'condicional', '1s')).toBe(conditionalOf(v, '1s'))
    // неправильная футурная основа tendr- → condicional tendría
    expect(conjForm(getWord('v-tener'), 'condicional', '1s')).toBe('tendría')
  })

  it('subjuntivo: yo-правило, SUBJ_IRREGULAR, «сапог», возвратные и безличные (урок 81)', () => {
    // yo-правило курса: hablo → hable, como → coma
    expect(conjForm(getWord('v-hablar'), 'subjuntivo', '2s')).toBe('hables')
    expect(conjForm(getWord('v-comer'), 'subjuntivo', '3s')).toBe('coma')
    // совпадение с хелпером фраз (тот же код, что в сборках)
    expect(conjForm(getWord('v-comer'), 'subjuntivo', '3p')).toBe(subjunctiveOf(getWord('v-comer'), '3p'))
    // yo-основы неправильных сохраняются: tenga, venga, salga, conozca
    expect(conjForm(getWord('v-tener'), 'subjuntivo', '1s')).toBe('tenga')
    expect(conjForm(getWord('v-venir'), 'subjuntivo', '3s')).toBe('venga')
    expect(conjForm(getWord('v-salir'), 'subjuntivo', '3s')).toBe('salga')
    // полностью особые: sea, esté, dé, haya
    expect(conjForm(getWord('v-ser'), 'subjuntivo', '1s')).toBe('sea')
    expect(conjForm(getWord('v-estar'), 'subjuntivo', '2s')).toBe('estés')
    expect(conjForm(getWord('v-dar'), 'subjuntivo', '1s')).toBe('dé')
    // saber — тоже из «стишка» особых: sepa (haber в словаре не как слово,
    // а как вспомогательный глагол перфектных форм — не спрашивается)
    expect(conjForm(getWord('v-saber'), 'subjuntivo', '3s')).toBe('sepa')
    // «сапог» расклеивается в nosotros: queramos, durmamos
    expect(conjForm(getWord('v-querer'), 'subjuntivo', '1p')).toBe('queramos')
    expect(conjForm(getWord('v-dormir'), 'subjuntivo', '1p')).toBe('durmamos')
    // возвратные — частица перед формой, как в остальных осях
    expect(conjForm(getWord('v-levantarse'), 'subjuntivo', '1s')).toBe('me levante')
    expect(conjForm(getWord('v-despertarse'), 'subjuntivo', '3s')).toBe('se despierte')
    // безличные — форма 3s из yo-основы: lluevo → llueva
    expect(conjForm(getWord('v-llover'), 'subjuntivo', '3s')).toBe('llueva')
    // орфография -car/-gar/-zar во всех лицах: busco → busque,
    // llego → llegue (до правила — «busce»/«llege»)
    expect(conjForm(getWord('v-buscar'), 'subjuntivo', '2s')).toBe('busques')
    expect(conjForm(getWord('v-llegar'), 'subjuntivo', '1p')).toBe('lleguemos')
    // recomendar 3p: subjuntivo «recomienden», не present-форма «recomiendan»
    expect(conjForm(getWord('v-recomendar'), 'subjuntivo', '3p')).toBe('recomienden')
  })

  it('perfecto: haber + причастие, у неправильного причастия — увиденное (visto)', () => {
    expect(conjForm(getWord('v-comer'), 'perfecto', '1s')).toBe(perfectOf(getWord('v-comer'), '1s'))
    expect(conjForm(getWord('v-comer'), 'perfecto', '1s')).toBe('he comido')
    expect(conjForm(getWord('v-ver'), 'perfecto', '3p')).toBe('han visto')
  })

  it('возвратные: частица перед формой во всех осях (levantarse)', () => {
    const v = getWord('v-levantarse')
    expect(conjForm(v, 'present', '1s')).toBe('me levanto')
    expect(conjForm(v, 'indefinido', '1s')).toBe('me levanté')
    expect(conjForm(v, 'futuro', '1s')).toBe('me levantaré')
    // perfecto у возвратных не спрашивается (форма с частицей + haber)
    expect(conjVerbSupports(v, 'perfecto')).toBe(false)
    expect(conjVerbSupports(v, 'present')).toBe(true)
  })

  it('императивные оси: impT/impNeg — хранимые формы, impU — форма ustedes (урок 33)', () => {
    const esperar = getWord('v-esperar')
    expect(conjForm(esperar, 'impT')).toBe('espera')
    expect(conjForm(esperar, 'impNeg')).toBe('esperes')
    // «вы» дрилла — ustedes: хранимая форма «usted» + «-n»
    expect(conjForm(esperar, 'impU')).toBe('esperen')
    // у глагола без императива в данных ось не даётся
    const comer = getWord('v-comer')
    if (!comer.verb?.impT) expect(conjVerbSupports(comer, 'impT')).toBe(false)
  })

  it('форма ustedes = impU + n у всех глаголов (запрос «lean/hablen»): явные пары', () => {
    // Пары «usted → ustedes» — present subjuntivo 3s → 3p, правило без
    // исключений (субъюнктив 3p = 3s + n); проверяем явными ожиданиями
    // частых глаголов…
    expect(impUForm(getWord('v-hablar'))).toBe('hablen')
    expect(impUForm(getWord('v-leer'))).toBe('lean')
    expect(impUForm(getWord('v-comer'))).toBe('coman')
    expect(impUForm(getWord('v-hacer'))).toBe('hagan')
    expect(impUForm(getWord('v-venir'))).toBe('vengan')
    expect(impUForm(getWord('v-poner'))).toBe('pongan')
    expect(impUForm(getWord('v-dormir'))).toBe('duerman')
    // …и автоматически по ВСЕМ глаголам с impU: форма вежливого
    // императива всегда кончается на гласную (субъюнктив 3s),
    // прибавление «-n» даёт корректную форму ustedes
    const withImpU = ALL_WORDS.filter((w) => w.pos === 'verb' && w.verb?.impU)
    expect(withImpU.length).toBeGreaterThan(10)
    for (const v of withImpU) {
      expect(v.verb!.impU).toMatch(/[ae]$/)
      expect(impUForm(v)).toBe(`${v.verb!.impU}n`)
    }
  })
})

describe('пулы осей', () => {
  const source = ALL_WORDS.filter((w) => w.lesson <= 80)

  it('только глаголы (pos verb) и поддержка оси', () => {
    const pool = conjVerbsForAxis(source, 'present', false)
    expect(pool.length).toBeGreaterThan(0)
    expect(pool.every((w) => w.pos === 'verb' && w.verb)).toBe(true)
    // perfecto — только невозвратные (своя ось — свой пул)
    const pf = conjVerbsForAxis(source, 'perfecto', false)
    expect(pf.length).toBeGreaterThan(0)
    expect(pf.every((w) => conjVerbSupports(w, 'perfecto'))).toBe(true)
    expect(pf.every((w) => !w.verb?.refl)).toBe(true)
  })

  it('императивная ось — только глаголы с хранимой формой', () => {
    const pool = conjVerbsForAxis(source, 'impNeg', false)
    expect(pool.length).toBeGreaterThan(0)
    expect(pool.every((w) => w.verb?.impNeg)).toBe(true)
  })

  it('subjuntivo — все глаголы, включая возвратные (частицу ставит conjForm)', () => {
    const pool = conjVerbsForAxis(source, 'subjuntivo', false)
    expect(pool.length).toBeGreaterThan(0)
    // у возвратных есть yo-форма в данных — yo-правило работает
    expect(pool.some((w) => !!w.verb?.refl)).toBe(true)
    expect(pool.every((w) => conjForm(w, 'subjuntivo', '1s'))).toBe(true)
  })

  it('фильтр «Только неправильные» (Conjugato): ser/tener внутри, hablar вне', () => {
    const irr = conjVerbsForAxis(source, 'present', true)
    expect(irr.length).toBeGreaterThan(0)
    expect(irr.every(isIrregularVerb)).toBe(true)
    const ids = irr.map((w) => w.id)
    expect(ids).toContain('v-ser')
    expect(ids).toContain('v-tener')
    expect(ids).not.toContain('v-hablar')
    // стем-ченджеры (урок 76) — тоже «неправильные» для дрилла
    expect(ids).toContain('v-preferir')
  })
})

describe('упражнение conj и запись ответа', () => {
  it('conjExercise: wordIds = глагол, typeAnswer — форма, ось и лицо проставлены', () => {
    const ex = conjExercise(getWord('v-preferir'), 'present', rand)
    expect(ex).not.toBeNull()
    expect(ex!.kind).toBe('conj')
    expect(ex!.wordIds).toEqual(['v-preferir'])
    expect(ex!.questionEs).toBe('preferir')
    expect(ex!.conjAxis).toBe('present')
    expect(ex!.conjPerson).toBeDefined()
    expect(ex!.typeAnswer).toBe(ex!.answerEs!.toLowerCase())
    // лицо из латиноамериканского набора: 2p не спрашивается
    expect(['1s', '2s', '3s', '1p', '3p']).toContain(ex!.conjPerson)
  })

  it('императивное упражнение — без лица (форма одна)', () => {
    const ex = conjExercise(getWord('v-esperar'), 'impU', rand)
    expect(ex).not.toBeNull()
    expect(ex!.conjPerson).toBeUndefined()
    expect(ex!.answerEs).toBe('esperen')
    // в typeAnswer нет «no» — частицу рисует компонент (запрет)
    const neg = conjExercise(getWord('v-esperar'), 'impNeg', rand)
    expect(neg!.typeAnswer).toBe('esperes')
    expect(neg!.typeAnswer!.startsWith('no ')).toBe(false)
  })

  it('makeExercise conj: пул — только встречавшийся материал уровня', () => {
    const p = touchedUpTo(39)
    const ex = makeExercise('conj', p, Math.random, { maxLesson: 39 })
    expect(ex).not.toBeNull()
    expect(ex!.kind).toBe('conj')
    const verb = getWord(ex!.wordIds[0]!)
    expect(verb.lesson).toBeLessThanOrEqual(39)
    // будущих осей на A1 не будет
    expect(['present', 'impT', 'impU']).toContain(ex!.conjAxis)
  })

  it('makeExercise conj: выбранная ось чипом соблюдается', () => {
    const p = touchedUpTo(80)
    for (let i = 0; i < 5; i++) {
      const ex = makeExercise('conj', p, Math.random, { maxLesson: 80, conjAxis: 'futuro' })
      expect(ex).not.toBeNull()
      expect(ex!.conjAxis).toBe('futuro')
    }
  })

  it('makeExercise conj: фильтр неправильных — глаголы неправильные', () => {
    const p = touchedUpTo(80)
    const ex = makeExercise('conj', p, Math.random, { maxLesson: 80, conjAxis: 'present', conjIrregular: true })
    expect(ex).not.toBeNull()
    expect(isIrregularVerb(getWord(ex!.wordIds[0]!))).toBe(true)
  })

  it('русская глосса формы: presente «ты» из ruForms, indefinido из ruPast', () => {
    const hablar = getWord('v-hablar')
    expect(conjRuGloss(hablar, 'present', '2s')).toBe('говоришь')
    const tener = getWord('v-tener')
    // ruPast = [м.р., ж.р., мн.ч.]: yo → м.р. («имел»), они → мн.ч. («имели»)
    expect(conjRuGloss(tener, 'indefinido', '1s')).toBe('имел')
    expect(conjRuGloss(tener, 'indefinido', '3p')).toBe('имели')
  })

  it('глосс запрета: «No hables» → «не говори», не «говори» (запрос пользователя)', () => {
    // ruImpNeg в данных БЕЗ «не» (шаблоны фраз добавляют «Не …» сами);
    // фолбэк на утвердительный ruImp тоже требует «не»
    expect(conjRuGloss(getWord('v-hablar'), 'impNeg', '2s')).toBe('не говори')
    // лексически другой корень: ven → «иди», запрет — «не приходи»
    expect(conjRuGloss(getWord('v-venir'), 'impNeg', '2s')).toBe('не приходи')
    // упражнение несёт готовый перевод в explanation (строка снизу)
    const ex = conjExercise(getWord('v-hablar'), 'impNeg', () => 0)
    expect(ex!.answerEs).toBe('hables')
    expect(ex!.explanation).toBe('не говори')
  })

  it('глосс по лицу дрилла: usted/ustedes → «вы»-форма, не «он/они» (запрос пользователя)', () => {
    // Подлежащее дрилла 3s/3p — usted/ustedes: «usted gana» = «Вы выигрываете»,
    // а не «выигрывает» (индекс 2 он-формы)
    expect(conjRuGloss(getWord('v-ganar'), 'present', '3s')).toBe('выигрываете')
    expect(conjRuGloss(getWord('v-ganar'), 'present', '3p')).toBe('выигрываете')
    expect(conjRuGloss(getWord('v-hablar'), 'present', '3s')).toBe('говорите')
    // «Вы» согласуется по-русски во мн.ч.: «Вы имели», не «Вы имел»
    expect(conjRuGloss(getWord('v-tener'), 'indefinido', '3s')).toBe('имели')
    // будущее — тоже «вы»-форма: «Вы выиграете»
    expect(conjRuGloss(getWord('v-ganar'), 'futuro', '3s')).toBe('выиграете')
  })

  it('explanation — русский перевод с лицом: «Вы выигрываете», «ты выигрываешь»', () => {
    // conjExercise с лицом 3s (rand = 0.42 → индекс CONJ_PERSONS для 3s:
    // floor(0.42*5)=2 → '3s')
    const ex = conjExercise(getWord('v-ganar'), 'present', () => 0.42)
    expect(ex!.conjPerson).toBe('3s')
    expect(ex!.answerEs).toBe('gana')
    expect(ex!.explanation).toBe('Вы выигрываете')
    // tú → «Ты», yo → «Я», nosotros → «Мы»
    const fixed = (p: string) => conjExercise(getWord('v-ganar'), 'present', () => 0, 'type', CONJ_AXES.map((a) => a.id), [], p as never)
    expect(fixed('1s')!.explanation).toBe('я выигрываю')
    expect(fixed('2s')!.explanation).toBe('ты выигрываешь')
    expect(fixed('1p')!.explanation).toBe('мы выигрываем')
    expect(fixed('3p')!.explanation).toBe('Вы выигрываете')
    // императивы — глосс уже с лицом, без подлежащего
    expect(conjExercise(getWord('v-poner'), 'impT', () => 0)!.explanation).toBe('положи')
  })

  it('глосс imperfecto — несовершенный вид: «шёл», «ел», «читал» (запрос пользователя)', () => {
    // Скриншот пользователя: «ir · Imperfecto · usted» — внизу не было
    // перевода. ruPast ir — совершенный «пошёл», imperfecto — «шёл»
    expect(conjRuGloss(getWord('v-ir'), 'imperfecto', '3s')).toBe('шли')
    expect(conjRuGloss(getWord('v-comer'), 'imperfecto', '2s')).toBe('ел')
    expect(conjRuGloss(getWord('v-leer'), 'imperfecto', '1s')).toBe('читал')
    // У глаголов без записи в RU_IMP_PAST ruPast сам несовершенный
    expect(conjRuGloss(getWord('v-visitar'), 'imperfecto', '2s')).toBe('посещал')
    expect(conjRuGloss(getWord('v-trabajar'), 'imperfecto', '2s')).toBe('работал')
    // объяснение упражнения несёт глосс с лицом
    const ex = conjExercise(getWord('v-ir'), 'imperfecto', () => 0, 'type', CONJ_AXES.map((a) => a.id), [], '3s')
    expect(ex!.explanation).toBe('Вы шли')
  })

  it('глосс condicional — прошедший + «бы»: «посещал бы», «мог бы» (запрос пользователя)', () => {
    // Скриншот пользователя: «visitar · Condicional · tú» — внизу не было
    // перевода. Несовершенный вид для «бы» — как в шаблонах урока 77
    expect(conjRuGloss(getWord('v-visitar'), 'condicional', '2s')).toBe('посещал бы')
    expect(conjRuGloss(getWord('v-poder'), 'condicional', '2s')).toBe('мог бы')
    // «Вы» — мн.ч.: «Вы бы посетили»
    expect(conjRuGloss(getWord('v-visitar'), 'condicional', '3s')).toBe('посещали бы')
    const ex = conjExercise(getWord('v-visitar'), 'condicional', () => 0, 'type', CONJ_AXES.map((a) => a.id), [], '2s')
    expect(ex!.explanation).toBe('ты посещал бы')
  })

  it('глосс subjuntivo — «чтобы + прошедшее», подлежащее внутри глосса (урок 81)', () => {
    // Рамка желания «хочу, чтобы…» читается как единичный результат —
    // совершенный вид первым (замечание пользователя: «чтобы мы
    // оставляли» — процесс/привычка, без контекста неестественно)
    expect(conjRuGloss(getWord('v-dejar'), 'subjuntivo', '1p')).toBe('чтобы мы оставили')
    expect(conjRuGloss(getWord('v-llamar'), 'subjuntivo', '2s')).toBe('чтобы ты позвонил')
    // usted — вежливое «вы» согласуется во мн.ч., как в остальных осях
    expect(conjRuGloss(getWord('v-llamar'), 'subjuntivo', '3s')).toBe('чтобы вы позвонили')
    // ruPast сам совершенный — читается напрямую
    expect(conjRuGloss(getWord('v-venir'), 'subjuntivo', '1p')).toBe('чтобы мы пришли')
    // длительные без совершенной пары остаются несовершенными
    // (теория 81: quiero que trabajes = «хочу, чтобы ты работал»)
    expect(conjRuGloss(getWord('v-trabajar'), 'subjuntivo', '2s')).toBe('чтобы ты работал')
    // объяснение упражнения БЕЗ префикса «Ты»: глосс уже с подлежащим
    // («ты чтобы позвонил» — не по-русски)
    const ex = conjExercise(getWord('v-llamar'), 'subjuntivo', () => 0, 'type', CONJ_AXES.map((a) => a.id), [], '2s')
    expect(ex!.explanation).toBe('чтобы ты позвонил')
    // безличные — фраза целиком (Ojalá llueva — теория урока 81)
    expect(conjRuGloss(getWord('v-llover'), 'subjuntivo', '3s')).toBe('дай бог, дождь пойдёт')
    expect(conjRuGloss(getWord('v-nevar'), 'subjuntivo', '3s')).toBe('дай бог, снег пойдёт')
  })

  it('глосс futuro — ruFut или аналитическое «будешь + инфинитив»', () => {
    // У большинства глаголов ruFut нет: несовершенное будущее всегда
    // грамматично; скобочное уточнение инфинитива не попадает в глосс
    expect(conjRuGloss(getWord('v-hablar'), 'futuro', '2s')).toBe('будешь говорить')
    expect(conjRuGloss(getWord('v-ir'), 'futuro', '3s')).toBe('будете идти')
    expect(conjRuGloss(getWord('v-creer'), 'futuro', '2s')).toBe('будешь считать')
    // ruInf совершенного вида («примерить») — ruFut в данных, не фолбэк
    expect(conjRuGloss(getWord('v-probar'), 'futuro', '2s')).toBe('примеришь')
    // ser/estar: будущее «быть» — «будешь» (данные, не «будешь быть»)
    expect(conjRuGloss(getWord('v-ser'), 'futuro', '2s')).toBe('будешь')
    expect(conjRuGloss(getWord('v-estar'), 'futuro', '3s')).toBe('будете')
    expect(conjRuGloss(getWord('v-deber'), 'futuro', '3s')).toBe('будете должны')
  })

  it('глосс present у estar/gustar без ruForms; у ser связки нет — глосса нет', () => {
    // В данные ruForms добавлять нельзя (CONJUGATED_VERBS соберёт их
    // в пул общих шаблонов) — формы глосса в PRESENT_GLOSS_FALLBACK
    expect(conjRuGloss(getWord('v-estar'), 'present', '2s')).toBe('находишься')
    expect(conjRuGloss(getWord('v-estar'), 'present', '3s')).toBe('находитесь')
    expect(conjRuGloss(getWord('v-gustar'), 'present', '2s')).toBe('нравишься')
    // В русском настоящем связка опускается («eres médico» = «ты врач»)
    expect(conjRuGloss(getWord('v-ser'), 'present', '2s')).toBeUndefined()
  })

  it('глосс indefinido/perfecto у глаголов без ruPast — несовершенный вид', () => {
    // hablar и др. глаголы без ruPast и без записи в RU_PERF_PAST:
    // «habló» → «говорил» (вид неточен, но перевод честен — раньше
    // глосса не было вовсе)
    expect(conjRuGloss(getWord('v-hablar'), 'indefinido', '1s')).toBe('говорил')
    expect(conjRuGloss(getWord('v-gustar'), 'indefinido', '3s')).toBe('нравились')
  })

  it('совершенный вид для завершённого прошлого (RU_PERF_PAST)', () => {
    // Замечание пользователя: «Tú has preguntado» — «Ты спросил»,
    // а не «Ты спрашивал»: ruPast preguntar несовершенный («спрашивал»),
    // завершённое единичное действие читается совершенным видом
    expect(conjRuGloss(getWord('v-preguntar'), 'perfecto', '2s')).toBe('спросил')
    expect(conjRuGloss(getWord('v-preguntar'), 'indefinido', '1s')).toBe('спросил')
    // «Вы» (3s, как usted) и «они» — мн.ч. («Вы спросили»)
    expect(conjRuGloss(getWord('v-preguntar'), 'perfecto', '3s')).toBe('спросили')
    expect(conjRuGloss(getWord('v-preguntar'), 'perfecto', '3p')).toBe('спросили')
    expect(conjRuGloss(getWord('v-responder'), 'perfecto', '2s')).toBe('ответил')
    expect(conjRuGloss(getWord('v-escuchar'), 'perfecto', '2s')).toBe('послушал')
    expect(conjRuGloss(getWord('v-cocinar'), 'perfecto', '2s')).toBe('приготовил')
    expect(conjRuGloss(getWord('v-llamar'), 'indefinido', '1s')).toBe('позвонил')
    expect(conjRuGloss(getWord('v-dejar'), 'perfecto', '2s')).toBe('оставил')
    expect(conjRuGloss(getWord('v-pensar'), 'perfecto', '2s')).toBe('подумал')
  })

  it('несовершенный вид не тронут: imperfecto/condicional и длительные глаголы', () => {
    // imperfecto/condicional читают RU_IMP_PAST/ruPast как раньше
    expect(conjRuGloss(getWord('v-preguntar'), 'imperfecto', '2s')).toBe('спрашивал')
    expect(conjRuGloss(getWord('v-preguntar'), 'condicional', '2s')).toBe('спрашивал бы')
    expect(conjRuGloss(getWord('v-cocinar'), 'imperfecto', '2s')).toBe('готовил')
    // длительные глаголы без записи в RU_PERF_PAST — как раньше
    // («has trabajado» → «работал»: несовершенный вид честен)
    expect(conjRuGloss(getWord('v-trabajar'), 'perfecto', '2s')).toBe('работал')
  })

  it('глосс упражнения: «Tú has preguntado — ты спросил»', () => {
    const ex = conjExercise(getWord('v-preguntar'), 'perfecto', rand, 'type', undefined, undefined, '2s')
    expect(ex!.explanation).toBe('ты спросил')
    expect(ex!.answerEs).toBe('has preguntado')
  })

  it('безличные глаголы — фраза целиком: «шёл дождь», «пойдёт снег»', () => {
    // Подлежащего нет: «usted llovía» не существует, «Вы шли» не подходит
    expect(conjRuGloss(getWord('v-llover'), 'present', '3s')).toBe('идёт дождь')
    expect(conjRuGloss(getWord('v-llover'), 'imperfecto', '3s')).toBe('шёл дождь')
    expect(conjRuGloss(getWord('v-llover'), 'indefinido', '3s')).toBe('пошёл дождь')
    expect(conjRuGloss(getWord('v-llover'), 'futuro', '3s')).toBe('пойдёт дождь')
    expect(conjRuGloss(getWord('v-nevar'), 'imperfecto', '3s')).toBe('шёл снег')
    expect(conjRuGloss(getWord('v-nevar'), 'condicional', '3s')).toBe('пошёл бы снег')
    const ex = conjExercise(getWord('v-llover'), 'imperfecto', () => 0)
    expect(ex!.conjImpersonal).toBe(true)
    expect(ex!.explanation).toBe('шёл дождь')
  })

  it('ПОЛНОТА: у каждой спрашиваемой пары «глагол × ось» есть русский глосс', () => {
    // Жалоба пользователя: перевод показывался не везде (imperfecto и
    // condicional — никогда, у части глаголов — futuro и indefinido).
    // Инвариант: conjVerbSupports-пары × лица дрилла — все с глоссом.
    // Единственное исключение — ser·present: в русском настоящем у
    // связки формы нет («eres médico» = «ты врач»)
    const persons = ['1s', '2s', '3s', '1p', '3p'] as const
    for (const w of ALL_WORDS.filter((x) => x.verb)) {
      for (const a of CONJ_AXES) {
        if (!conjVerbSupports(w, a.id)) continue
        for (const p of persons) {
          const gloss = conjRuGloss(w, a.id, p)
          if (w.id === 'v-ser' && a.id === 'present') {
            expect(gloss).toBeUndefined()
            continue
          }
          expect(gloss, `${w.es} · ${a.id} · ${p}`).toBeTruthy()
          expect(gloss!.trim().length, `${w.es} · ${a.id} · ${p}`).toBeGreaterThan(0)
        }
      }
    }
  })
})

describe('разбор экзамена по урокам (Полиглот)', () => {
  it('exerciseLesson: старший урок слов упражнения', () => {
    const word = ALL_WORDS.find((w) => w.pos === 'verb' && w.lesson > 0)!
    expect(exerciseLesson({ kind: 'choice', options: [], answerIndex: -1, wordIds: [word.id] })).toBe(word.lesson)
    const two = ALL_WORDS.filter((w) => w.pos === 'noun').slice(0, 2)
    expect(exerciseLesson({ kind: 'build', options: [], answerIndex: -1, wordIds: two.map((w) => w.id) })).toBe(
      Math.max(two[0]!.lesson, two[1]!.lesson),
    )
    // неизвестный id не ломает
    expect(exerciseLesson({ kind: 'choice', options: [], answerIndex: -1, wordIds: ['no-such-id'] })).toBe(0)
  })

  it('examLessonBreakdown: только темы с ошибками, сортировка по промахам', () => {
    const stats = {
      4: { correct: 2, wrong: 1 },
      40: { correct: 0, wrong: 3 },
      74: { correct: 3, wrong: 0 },
      50: { correct: 1, wrong: 2 },
    }
    const list = examLessonBreakdown(stats)
    expect(list.map((s) => s.lesson)).toEqual([40, 50, 4])
    expect(list.every((s) => s.wrong > 0)).toBe(true)
  })
})

describe('похвала-вариации (Полиглот)', () => {
  it('набор междометий не пуст и жребий возвращает элемент набора', () => {
    expect(PRAISES.length).toBeGreaterThanOrEqual(5)
    expect(PRAISES).toContain('¡Correcto!')
    for (let i = 0; i < 30; i++) {
      expect(PRAISES).toContain(randomPraise())
    }
  })
})

describe('регрессия: показанное лицо = ожидаемая форма (скриншот пользователя)', () => {
  it('ser presente: ответ всегда формы показанного лица (ustedes → son, не eres)', () => {
    const ser = getWord('v-ser')
    for (let i = 0; i < 60; i++) {
      const ex = conjExercise(ser, 'present', Math.random)
      expect(ex).not.toBeNull()
      expect(ex!.conjPerson).toBeDefined()
      expect(ex!.answerEs).toBe(conjForm(ser, 'present', ex!.conjPerson!))
    }
    // rand = 0.99 → CONJ_PERSONS[4] = '3p' (ustedes) — раньше ожидалось «eres» (2s)
    expect(conjExercise(ser, 'present', () => 0.99)!.answerEs).toBe('son')
    expect(conjExercise(ser, 'present', () => 0)!.answerEs).toBe('soy')
  })

  it('estudiar indefinido: yo → estudié (не estudiaste — форма tú)', () => {
    const ex = conjExercise(getWord('v-estudiar'), 'indefinido', () => 0)
    expect(ex!.conjPerson).toBe('1s')
    expect(ex!.answerEs).toBe('estudié')
    expect(ex!.answerEs).toBe(pastOf(getWord('v-estudiar'), '1s'))
  })

  it('инвариант по всем осям и случайным лицам: answerEs = conjForm(лицо)', () => {
    const verbs = ['v-ser', 'v-estar', 'v-hablar', 'v-estudiar', 'v-tener', 'v-preferir', 'v-levantarse', 'v-esperar']
    for (const id of verbs) {
      const verb = getWord(id)
      for (const a of CONJ_AXES) {
        if (!conjVerbSupports(verb, a.id)) continue
        for (let i = 0; i < 12; i++) {
          const ex = conjExercise(verb, a.id, Math.random)
          expect(ex).not.toBeNull()
          const person = ex!.conjPerson ?? '2s'
          expect(ex!.answerEs).toBe(conjForm(verb, a.id, person))
          expect(ex!.typeAnswer).toBe(ex!.answerEs!.toLowerCase())
        }
      }
    }
  })
})

describe('режим «выбрать» (choice): дистракторы — формы того же глагола', () => {
  it('4 варианта: верный + 3 других лица той же оси, без дублей, с отметками', () => {
    const ex = conjExercise(getWord('v-hablar'), 'present', () => 0, 'choice')
    expect(ex!.conjMode).toBe('choice')
    expect(ex!.conjPerson).toBe('1s')
    expect(ex!.answerEs).toBe('hablo')
    expect(ex!.options!.length).toBe(4)
    expect(ex!.options).toContain('hablo')
    expect(new Set(ex!.options!.map((o) => o.toLowerCase())).size).toBe(4)
    expect(ex!.answerIndex).toBe(ex!.options!.indexOf('hablo'))
    // дистракторы — другие лица presente (лицо узнаётся, время то же)
    for (const opt of ex!.options!) {
      if (opt === 'hablo') continue
      expect(['hablas', 'habla', 'hablamos', 'hablan']).toContain(opt)
    }
    // у каждого дистрактора — пояснение «что это на самом деле»
    for (const opt of ex!.options!) {
      if (opt === 'hablo') continue
      expect(ex!.optionNotes?.[opt]).toMatch(/^это /)
    }
  })

  it('дистракторы не заходят в оси будущих уроков (axes гейтится)', () => {
    const ex = conjExercise(getWord('v-hablar'), 'present', () => 0, 'choice', ['present'])
    const presentForms = ['hablo', 'hablas', 'habla', 'hablamos', 'hablan']
    expect(ex!.options!.every((o) => presentForms.includes(o))).toBe(true)
  })

  it('то же лицо других осей различает ВРЕМЯ (indefinido vs imperfecto)', () => {
    // axes = только эти две: дистракторы комía/ comería... vs comió...
    const ex = conjExercise(getWord('v-comer'), 'indefinido', () => 0, 'choice', ['indefinido', 'imperfecto'])
    expect(ex!.answerEs).toBe('comí')
    for (const opt of ex!.options!) {
      if (opt === 'comí') continue
      // другой лицо indefinido или imperfecto того же лица
      expect(['comiste', 'comió', 'comimos', 'comieron', 'comía', 'comías', 'comíamos', 'comían']).toContain(opt)
    }
  })

  it('императивная ось: форма одна — добивка формами других глаголов той же оси', () => {
    const ex = conjExercise(getWord('v-esperar'), 'impU', () => 0, 'choice', ['impU'], [
      getWord('v-hablar'),
      getWord('v-comer'),
      getWord('v-estudiar'),
    ])
    expect(ex!.conjPerson).toBeUndefined()
    expect(ex!.options).toContain('esperen')
    expect(new Set(ex!.options!.map((o) => o.toLowerCase())).size).toBe(4)
    for (const opt of ex!.options!) {
      if (opt === 'esperen') continue
      // impU-форма «ustedes» других глаголов той же оси (у каждого одна)
      expect(['hablen', 'coman', 'estudien']).toContain(opt)
    }
  })

  it('мало дистракторов — честный откат на ввод: options пуст, conjMode понижается до type', () => {
    // один глагол, одна ось, никаких otherVerbs и доноров — собирать
    // не из чего; прежний код оставлял conjMode='choice' с пустыми
    // вариантами — заголовок обещал «Elige…» над полем ввода (баг
    // скриншота davai)
    const ex = conjExercise(getWord('v-esperar'), 'impU', () => 0, 'choice', ['impU'])
    expect(ex!.options!.length).toBe(0)
    expect(ex!.conjMode).toBe('type')
    expect(ex!.typeAnswer).toBe('esperen')
  })

  it('императивная ось без других глаголов: доноры-лица presente дают 3 дистрактора (регрессия скриншота davai)', () => {
    // реализм сессии: «мешок без возврата» исчерпал impT-глаголы
    // (otherVerbs пуст), из осей доступен только presente (в lessons 33–39
    // прошлого давай-курса) — раньше получался один дистрактор (форма 2s)
    // и «выбрать» срывалось на ввод с заголовком «Elige…»
    for (let i = 0; i < 20; i++) {
      const ex = conjExercise(getWord('v-esperar'), 'impT', Math.random, 'choice', ['present', 'impT'], [])
      expect(ex!.conjMode).toBe('choice')
      expect(ex!.options!.length).toBe(4)
      expect(ex!.options).toContain('espera')
      expect(ex!.answerIndex).toBe(ex!.options!.indexOf('espera'))
      expect(new Set(ex!.options!.map((o) => o.toLowerCase())).size).toBe(4)
      // дистракторы — формы presente того же глагола; impU-форма «esperen»
      // не входит: оси нет в axes (гейт уроков)
      for (const opt of ex!.options!) {
        if (opt === 'espera') continue
        expect(opt).not.toBe('esperen')
        expect(ex!.optionNotes?.[opt]).toMatch(/^это /)
      }
    }
  })
})

describe('способ ответа в makeExercise (settings.conjMode)', () => {
  it('conjMode choice: варианты проставлены, верный внутри', () => {
    const p = touchedUpTo(80)
    for (let i = 0; i < 10; i++) {
      const ex = makeExercise('conj', p, Math.random, { maxLesson: 80, conjAxis: 'present', conjMode: 'choice' })
      expect(ex).not.toBeNull()
      expect(ex!.conjMode).toBe('choice')
      expect(ex!.options!.length).toBeGreaterThanOrEqual(3)
      expect(ex!.options).toContain(ex!.answerEs)
      expect(ex!.answerIndex).toBe(ex!.options!.indexOf(ex!.answerEs!))
    }
  })

  it('conjMode say: как type — без вариантов, с typeAnswer для запасного ввода', () => {
    const p = touchedUpTo(80)
    const ex = makeExercise('conj', p, Math.random, { maxLesson: 80, conjAxis: 'present', conjMode: 'say' })
    expect(ex).not.toBeNull()
    expect(ex!.conjMode).toBe('say')
    expect(ex!.options!.length).toBe(0)
    expect(ex!.typeAnswer).toBe(ex!.answerEs!.toLowerCase())
  })

  it('по умолчанию (без conjMode) — «написать»', () => {
    const p = touchedUpTo(80)
    const ex = makeExercise('conj', p, Math.random, { maxLesson: 80, conjAxis: 'present' })
    expect(ex).not.toBeNull()
    expect(ex!.conjMode).toBe('type')
    expect(ex!.options!.length).toBe(0)
  })

  it('регрессия сессии (скриншот davai): «мешок без возврата» исчерпал impT-глаголы — «выбрать» не срывается на ввод', () => {
    // Встречались только три impT-глагола (463 XP), сессия съедает их
    // по одному (usedWordIds): на 4-м вопросе otherVerbs пуст — прежде
    // получалось «Elige la forma del verbo» над полем ввода
    const p = emptyProgress()
    for (const id of ['v-hablar', 'v-comer', 'v-estudiar']) p.words[id] = { correct: 1, wrong: 0 }
    const usedWordIds = new Set<string>()
    let answered = 0
    for (let q = 0; q < 10; q++) {
      const ex = makeExercise('conj', p, Math.random, {
        maxLesson: 39,
        conjAxis: 'impT',
        conjMode: 'choice',
        usedWordIds,
      })
      if (!ex) break
      answered++
      for (const id of ex.wordIds) usedWordIds.add(id)
      expect(ex.kind).toBe('conj')
      // инвариант: choice ⇒ варианты собраны; без вариантов ⇒ честный type
      if (ex.conjMode === 'choice') {
        expect(ex.options!.length).toBeGreaterThanOrEqual(3)
        expect(ex.options).toContain(ex.answerEs)
        expect(ex.answerIndex).toBe(ex.options!.indexOf(ex.answerEs!))
      } else {
        expect(ex.conjMode).toBe('type')
        expect(ex.options!.length).toBe(0)
      }
    }
    expect(answered).toBeGreaterThanOrEqual(3)
  })
})

describe('реактивная перестройка (rebuildConjExercise, запрос пользователя)', () => {
  const p80 = touchedUpTo(80)

  it('смена способа type → choice: тот же глагол/ось/лицо, варианты собраны заново', () => {
    const ex = conjExercise(getWord('v-hablar'), 'present', () => 0, 'type')
    expect(ex!.conjPerson).toBe('1s')
    expect(ex!.answerEs).toBe('hablo')
    const rebuilt = rebuildConjExercise(ex!, 'choice', 'present', p80, Math.random, { maxLesson: 80 })
    expect(rebuilt).not.toBeNull()
    expect(rebuilt!.kind).toBe('conj')
    expect(rebuilt!.wordIds).toEqual(['v-hablar'])
    expect(rebuilt!.conjAxis).toBe('present')
    expect(rebuilt!.conjPerson).toBe('1s')
    expect(rebuilt!.answerEs).toBe(ex!.answerEs)
    expect(rebuilt!.conjMode).toBe('choice')
    expect(rebuilt!.options!.length).toBe(4)
    expect(rebuilt!.options).toContain(ex!.answerEs)
    expect(rebuilt!.answerIndex).toBe(rebuilt!.options!.indexOf(ex!.answerEs!))
  })

  it('смена способа choice → type: варианты пусты, вопрос не подменён', () => {
    const ex = conjExercise(getWord('v-hablar'), 'present', () => 0, 'choice')
    const rebuilt = rebuildConjExercise(ex!, 'type', 'present', p80, Math.random, { maxLesson: 80 })
    expect(rebuilt!.conjMode).toBe('type')
    expect(rebuilt!.options!.length).toBe(0)
    expect(rebuilt!.typeAnswer).toBe(ex!.typeAnswer)
    expect(rebuilt!.conjPerson).toBe(ex!.conjPerson)
    expect(rebuilt!.conjAxis).toBe(ex!.conjAxis)
  })

  it('смена оси: тот же глагол и лицо, новая форма по оси (tendré)', () => {
    const tener = getWord('v-tener')
    const ex = conjExercise(tener, 'present', () => 0)
    expect(ex!.conjPerson).toBe('1s')
    const rebuilt = rebuildConjExercise(ex!, 'type', 'futuro', p80, Math.random, { maxLesson: 80 })
    expect(rebuilt!.conjAxis).toBe('futuro')
    expect(rebuilt!.conjPerson).toBe('1s')
    expect(rebuilt!.answerEs).toBe(conjForm(tener, 'futuro', '1s'))
    expect(rebuilt!.answerEs).toBe('tendré')
  })

  it('смена оси на императивную: лицо не показывается (форма одна), способ из чипа', () => {
    const esperar = getWord('v-esperar')
    const ex = conjExercise(esperar, 'present', () => 0)
    const rebuilt = rebuildConjExercise(ex!, 'say', 'impU', p80, Math.random, { maxLesson: 80 })
    expect(rebuilt!.conjAxis).toBe('impU')
    expect(rebuilt!.conjPerson).toBeUndefined()
    expect(rebuilt!.answerEs).toBe('esperen')
    expect(rebuilt!.conjMode).toBe('say')
    expect(rebuilt!.options!.length).toBe(0)
  })

  it('с императивной на обычную: лицо выбирается заново из латиноамериканского набора', () => {
    const esperar = getWord('v-esperar')
    const ex = conjExercise(esperar, 'impU', () => 0)
    expect(ex!.conjPerson).toBeUndefined()
    const rebuilt = rebuildConjExercise(ex!, 'type', 'present', p80, Math.random, { maxLesson: 80 })
    expect(rebuilt!.conjPerson).toBeDefined()
    expect(CONJ_PERSONS).toContain(rebuilt!.conjPerson!)
    expect(rebuilt!.answerEs).toBe(conjForm(esperar, 'present', rebuilt!.conjPerson!))
  })

  it('глагол не живёт на новой оси → null (страница возьмёт свежее упражнение)', () => {
    const noImpT = ALL_WORDS.find((w) => w.pos === 'verb' && w.verb && w.lesson <= 80 && !w.verb.impT)
    expect(noImpT).toBeDefined()
    const ex = conjExercise(noImpT!, 'present', () => 0)
    const rebuilt = rebuildConjExercise(ex!, 'type', 'impT', p80, Math.random, { maxLesson: 80 })
    expect(rebuilt).toBeNull()
  })

  it('упражнение makeExercise перестраивается без смены вопроса (гейты соблюдаются)', () => {
    const p = touchedUpTo(39)
    const ex = makeExercise('conj', p, Math.random, { maxLesson: 39, conjAxis: 'present', conjMode: 'choice' })
    expect(ex!.conjMode).toBe('choice')
    const rebuilt = rebuildConjExercise(ex!, 'say', ex!.conjAxis!, p, Math.random, { maxLesson: 39 })
    expect(rebuilt!.wordIds).toEqual(ex!.wordIds)
    expect(rebuilt!.conjPerson).toBe(ex!.conjPerson)
    expect(rebuilt!.conjAxis).toBe(ex!.conjAxis)
    expect(rebuilt!.conjMode).toBe('say')
    // оси-дистракторы A1: будущих времён в вариантах не будет
    expect(rebuilt!.conjAxis).not.toBe('futuro')
  })

  it('в «выбрать» на новой оси дистракторы не заходят в запертые оси', () => {
    const p39 = touchedUpTo(39)
    const ex = conjExercise(getWord('v-hablar'), 'present', () => 0, 'type')
    const rebuilt = rebuildConjExercise(ex!, 'choice', 'present', p39, Math.random, { maxLesson: 39 })
    expect(rebuilt!.options!.length).toBe(4)
    // axes = conjAxesFor(39): presente/impT/impU — форм futuro/indefinido нет
    const futureForms = ['hablaré', 'hablarás', 'hablará', 'hablaremos', 'hablarán']
    for (const opt of rebuilt!.options!) {
      expect(futureForms).not.toContain(opt)
    }
  })
})

describe('статистика по осям (запрос пользователя: «какие времена чаще ошибаются»)', () => {
  it('recordAnswer: ошибка — wrong+1/unresolved+1, верный — correct+1 и unresolved=0', () => {
    const p = emptyProgress()
    const ex = conjExercise(getWord('v-hablar'), 'futuro', rand)
    recordAnswer(p, ex!, false)
    expect(p.conjAxes?.futuro).toEqual({ correct: 0, wrong: 1, unresolved: 1 })
    recordAnswer(p, ex!, false)
    expect(p.conjAxes?.futuro).toEqual({ correct: 0, wrong: 2, unresolved: 2 })
    // верный ответ снимает все неразобранные разом — как у «Слабых слов»
    recordAnswer(p, ex!, true)
    expect(p.conjAxes?.futuro).toEqual({ correct: 1, wrong: 2, unresolved: 0 })
    // другая ось — свои счётчики
    const ex2 = conjExercise(getWord('v-hablar'), 'present', rand)
    recordAnswer(p, ex2!, true)
    expect(p.conjAxes?.present).toEqual({ correct: 1, wrong: 0, unresolved: 0 })
    // не-conj упражнение статистику осей не пишет
    recordAnswer(p, { kind: 'choice', options: [], answerIndex: -1, wordIds: ['v-hablar'] }, true)
    expect(Object.keys(p.conjAxes ?? {}).sort()).toEqual(['futuro', 'present'])
  })

  it('conjAxisStats: рейтинг по ошибкам, оси без попыток скрыты', () => {
    const p = emptyProgress()
    p.conjAxes = {
      futuro: { correct: 3, wrong: 5, unresolved: 2 },
      present: { correct: 40, wrong: 2, unresolved: 0 },
      indefinido: { correct: 10, wrong: 3, unresolved: 1 },
      // нулевая ось — попыток нет, не ошибка: не показывается
      imperfecto: { correct: 0, wrong: 0, unresolved: 0 },
    }
    const stats = conjAxisStats(p)
    expect(stats.map((s) => s.axis)).toEqual(['futuro', 'indefinido', 'present'])
    expect(stats[0]).toMatchObject({ wrong: 5, unresolved: 2, correct: 3 })
    // слабые оси — только неразобранные, тот же порядок
    expect(weakConjAxes(p).map((s) => s.axis)).toEqual(['futuro', 'indefinido'])
  })

  it('subjuntivo в «Ошибках по временам»: рейтинг, подпись i18n и сессия ?pool=conj-weak (урок 81)', () => {
    const p = touchedUpTo(85)
    p.conjAxes = {
      present: { correct: 30, wrong: 1, unresolved: 0 },
      subjuntivo: { correct: 2, wrong: 6, unresolved: 3 },
    }
    // ось видна в рейтинге раздела: больше ошибок выше
    const stats = conjAxisStats(p)
    expect(stats.map((s) => s.axis)).toEqual(['subjuntivo', 'present'])
    expect(stats[0]).toMatchObject({ wrong: 6, unresolved: 3, correct: 2 })
    // подпись строки — i18n-ключ оси есть в обоих языках (review.vue:
    // t('conj.axis.' + s.axis) без фолбэка — отсутствие ключа сломало бы
    // раздел молча)
    expect(RU['conj.axis.subjuntivo']).toBeTruthy()
    expect(ES['conj.axis.subjuntivo']).toBeTruthy()
    // неразобранные — ось в списке «исправить» и в целевой сессии:
    // вся выборка — subjuntivo
    expect(weakConjAxes(p).map((s) => s.axis)).toEqual(['subjuntivo'])
    for (let i = 0; i < 30; i++) {
      const ex = makeExercise('conj', p, Math.random, { maxLesson: 85, conjWeak: true })
      expect(ex).not.toBeNull()
      expect(ex!.conjAxis).toBe('subjuntivo')
    }
  })

  it('conjWeak генератор: упражнения только со слабых осей, вес по unresolved', () => {
    const p = touchedUpTo(80)
    p.conjAxes = {
      futuro: { correct: 1, wrong: 4, unresolved: 4 },
      present: { correct: 30, wrong: 1, unresolved: 0 },
      indefinido: { correct: 5, wrong: 1, unresolved: 1 },
    }
    // мешок [indefinido, futuro×4] (порядок осей по гейтам): при случайном
    // жребии в выборку не попадает разобранная present
    const seen = new Set<string>()
    for (let i = 0; i < 60; i++) {
      const ex = makeExercise('conj', p, Math.random, { maxLesson: 80, conjWeak: true })
      expect(ex).not.toBeNull()
      expect(['futuro', 'indefinido']).toContain(ex!.conjAxis)
      seen.add(ex!.conjAxis!)
    }
    // оба веса реализуются (не вырождается в одну ось)
    expect(seen).toEqual(new Set(['futuro', 'indefinido']))
    // детерминированный жребий: rand=0 → первый элемент мешка (indefinido),
    // rand≈1 → последний (futuro — вес 4)
    expect(makeExercise('conj', p, () => 0, { maxLesson: 80, conjWeak: true })!.conjAxis).toBe('indefinido')
    expect(makeExercise('conj', p, () => 0.99, { maxLesson: 80, conjWeak: true })!.conjAxis).toBe('futuro')
  })

  it('conjWeak: все разобраны — fallback на равномерный выбор (не null)', () => {
    const p = touchedUpTo(39)
    p.conjAxes = { present: { correct: 30, wrong: 2, unresolved: 0 } }
    for (let i = 0; i < 20; i++) {
      const ex = makeExercise('conj', p, Math.random, { maxLesson: 39, conjWeak: true })
      expect(ex).not.toBeNull()
      // A1: только present/impT/impU — мешок пуст, оси уровня целиком
      expect(['present', 'impT', 'impU']).toContain(ex!.conjAxis)
    }
  })

  it('conjWeak: явная ось чипа важнее взвешивания', () => {
    const p = touchedUpTo(80)
    p.conjAxes = {
      futuro: { correct: 1, wrong: 4, unresolved: 4 },
      imperfecto: { correct: 2, wrong: 2, unresolved: 2 },
    }
    for (let i = 0; i < 10; i++) {
      const ex = makeExercise('conj', p, Math.random, { maxLesson: 80, conjWeak: true, conjAxis: 'perfecto' })
      expect(ex!.conjAxis).toBe('perfecto')
    }
  })

  it('mergeProgress: счётчики осей — максимум по всем полям (без двойного счёта)', () => {
    const local = emptyProgress()
    local.conjAxes = {
      futuro: { correct: 5, wrong: 3, unresolved: 2 },
      present: { correct: 10, wrong: 0, unresolved: 0 },
    }
    const remote = emptyProgress()
    remote.conjAxes = {
      futuro: { correct: 7, wrong: 1, unresolved: 0 },
      indefinido: { correct: 4, wrong: 2, unresolved: 1 },
    }
    const m = mergeProgress(local, remote)
    expect(m.conjAxes?.futuro).toEqual({ correct: 7, wrong: 3, unresolved: 2 })
    expect(m.conjAxes?.present).toEqual({ correct: 10, wrong: 0, unresolved: 0 })
    expect(m.conjAxes?.indefinido).toEqual({ correct: 4, wrong: 2, unresolved: 1 })
    // пустые стороны не ломают
    const m2 = mergeProgress(emptyProgress(), m)
    expect(m2.conjAxes?.futuro).toEqual({ correct: 7, wrong: 3, unresolved: 2 })
  })
})

describe('безличные глаголы в дрилле (llueve/nieva, запрос пользователя: «как может быть перевод "идти (о снеге)" с usted?»)', () => {
  const nevar = getWord('v-nevar')
  const llover = getWord('v-llover')

  it('единственная форма 3-го лица ед.ч. без подлежащего — при любом жребии', () => {
    for (let i = 0; i < 60; i++) {
      const ex = conjExercise(nevar, 'present', Math.random)
      expect(ex).not.toBeNull()
      expect(ex!.conjImpersonal).toBe(true)
      // «usted nieva» не существует — подлежащее не показывается
      expect(ex!.conjPerson).toBeUndefined()
      expect(ex!.answerEs).toBe('nieva')
      expect(ex!.typeAnswer).toBe('nieva')
    }
    const exL = conjExercise(llover, 'present', Math.random)
    expect(exL!.conjImpersonal).toBe(true)
    expect(exL!.answerEs).toBe('llueve')
  })

  it('fixedPerson игнорируется для безличных (реактивные чипы не возвращают подлежащее)', () => {
    const ex = conjExercise(nevar, 'present', () => 0, 'type', CONJ_AXES.map((a) => a.id), [], '1s')
    expect(ex!.conjImpersonal).toBe(true)
    expect(ex!.conjPerson).toBeUndefined()
    expect(ex!.answerEs).toBe('nieva')
  })

  it('глосс единственной формы: «nieva — идёт снег», а не «идёт» от ruForms', () => {
    const ex = conjExercise(nevar, 'present', () => 0)
    // внизу — русский перевод без подлежащего («usted nieva» не существует);
    // «nieva» — жирная строка ответа карточки (speechText)
    expect(ex!.explanation).toBe('идёт снег')
    expect(conjRuGloss(llover, 'present', '3s')).toBe('идёт дождь')
    // не-безличный глагол глоссит по-старому
    expect(conjRuGloss(getWord('v-hablar'), 'present', '1s')).toBe('говорю')
  })

  it('другие оси — тоже только 3s: nevó / nevaba / nevará / nevaría / ha nevado', () => {
    expect(conjExercise(nevar, 'indefinido', Math.random)!.answerEs).toBe('nevó')
    expect(conjExercise(nevar, 'indefinido', Math.random)!.conjPerson).toBeUndefined()
    expect(conjExercise(nevar, 'imperfecto', Math.random)!.answerEs).toBe('nevaba')
    expect(conjExercise(nevar, 'futuro', Math.random)!.answerEs).toBe('nevará')
    expect(conjExercise(nevar, 'condicional', Math.random)!.answerEs).toBe('nevaría')
    expect(conjExercise(nevar, 'perfecto', Math.random)!.answerEs).toBe('ha nevado')
  })

  it('императивные оси у безличных не живут (формы нет)', () => {
    expect(conjVerbSupports(nevar, 'impT')).toBe(false)
    expect(conjVerbSupports(nevar, 'impU')).toBe(false)
    expect(conjExercise(nevar, 'impT', Math.random)).toBeNull()
  })

  it('«выбрать»: только живые формы — никаких nievas/nievo/nievan (скриншот пользователя)', () => {
    const axes = CONJ_AXES.map((a) => a.id)
    // nieve — живая форма subjuntivo 3s («Ojalá nieve», ось урока 81):
    // дистрактор с честной пометкой «это subjuntivo»
    const alive = new Set(['nieva', 'nevó', 'nevaba', 'nevará', 'nevaría', 'ha nevado', 'nieve'])
    let built = 0
    for (let i = 0; i < 40; i++) {
      const ex = conjExercise(nevar, 'present', Math.random, 'choice', axes)
      if (!ex?.options.length) continue
      built++
      for (const o of ex.options) expect(alive.has(o), 'несуществующая форма: ' + o).toBe(true)
      expect(ex.options).not.toContain('nievo')
      expect(ex.options).not.toContain('nievas')
      expect(ex.options).not.toContain('nievan')
      expect(ex.conjPerson).toBeUndefined()
    }
    // дистракторов хватает из других осей — «выбрать» не вырождается
    expect(built).toBeGreaterThan(30)
  })

  it('rebuildConjExercise сохраняет безличность (чип способа/оси не добавляет подлежащее)', () => {
    const ex = conjExercise(nevar, 'present', () => 0)
    const rebuilt = rebuildConjExercise(ex!, 'say', 'present', touchedUpTo(80), Math.random, { maxLesson: 80 })
    expect(rebuilt).not.toBeNull()
    expect(rebuilt!.conjImpersonal).toBe(true)
    expect(rebuilt!.conjPerson).toBeUndefined()
    expect(rebuilt!.answerEs).toBe('nieva')
  })

  it('isIrregularVerb: безличные со стем-ченджем считаются неправильными (фильтр честен)', () => {
    expect(isIrregularVerb(nevar)).toBe(true)
    expect(isIrregularVerb(llover)).toBe(true)
  })
})

// ============================================================
// Дрилл урока без глаголов (жалоба: в уроке 74 «Прошедшее:
// недавнее (perfecto)» «Спряжения» показывали фразы с маркерами
// «на этой неделе», а не глаголы в изучаемом времени he comido).
// Причина: пул урока 74 — два маркера (adv-esta-semana,
// adv-esta-manana), глаголов нет — генератор возвращал null, и
// практика молча откатывалась на тест-выбор. Теперь дрилл урока
// берёт встречавшиеся глаголы уроков до него (conjDrillPool),
// а страница предвыбирает ось урока (74 → Perfecto)
// ============================================================
describe('дрилл урока без глаголов (perfecto, урок 74)', () => {
  it('пул урока 74 — только маркеры, глаголов нет (условие бага)', () => {
    const pool = lessonPool(74)
    expect(pool.length).toBeGreaterThan(0)
    expect(pool.some((w) => w.pos === 'verb')).toBe(false)
  })

  it('«Спряжения» в уроке 74 работают: встречавшиеся глаголы до урока', () => {
    const p = touchedUpTo(74)
    // Раньше makeExercise возвращал null (пул без глаголов) —
    // страница откатывалась на тест-выбор; теперь — дрилл
    for (let i = 0; i < 8; i++) {
      const ex = makeExercise('conj', p, rand, { lesson: 74, maxLesson: 80 })
      expect(ex?.kind).toBe('conj')
      expect(ex!.conjAxis).toBeDefined()
      for (const id of ex!.wordIds) {
        expect(getWord(id)!.lesson ?? 0).toBeLessThanOrEqual(74)
      }
    }
  })

  it('ось урока (Perfecto): форма — haber + причастие (he comido)', () => {
    const p = touchedUpTo(74)
    for (let i = 0; i < 8; i++) {
      const ex = makeExercise('conj', p, rand, {
        lesson: 74,
        maxLesson: 80,
        conjAxis: 'perfecto',
        conjMode: 'type',
      })
      expect(ex?.kind).toBe('conj')
      expect(ex?.conjAxis).toBe('perfecto')
      expect(/^(he|has|ha|hemos|han) /.test(ex!.answerEs!), ex!.answerEs).toBe(true)
    }
  })

  it('граница «не вперёд»: в уроке 40 глаголы только из уроков ≤ 40', () => {
    const p = touchedUpTo(40)
    for (let i = 0; i < 10; i++) {
      const ex = makeExercise('conj', p, rand, { lesson: 40, maxLesson: 80 })
      expect(ex?.kind).toBe('conj')
      for (const id of ex!.wordIds) {
        expect(getWord(id)!.lesson ?? 0).toBeLessThanOrEqual(40)
      }
    }
  })

  it('непройденные глаголы не попадают в дрилл (встречался = попытка или «Уже знал»)', () => {
    // Встречались только глаголы уроков ≤ 49, остальные слова урока 74
    const p = touchedUpTo(49)
    for (let i = 0; i < 8; i++) {
      const ex = makeExercise('conj', p, rand, { lesson: 74, maxLesson: 80, conjAxis: 'perfecto' })
      expect(ex?.kind).toBe('conj')
      expect(getWord(ex!.wordIds[0]!)!.lesson ?? 0).toBeLessThanOrEqual(49)
    }
  })

  it('rebuild чипа оси в уроке 74 не теряет глаголы (дистракторы «выбрать» на месте)', () => {
    const p = touchedUpTo(74)
    const ex = makeExercise('conj', p, rand, {
      lesson: 74,
      maxLesson: 80,
      conjAxis: 'perfecto',
      conjMode: 'choice',
    })
    expect(ex?.kind).toBe('conj')
    const rebuilt = rebuildConjExercise(ex!, 'choice', 'perfecto', p, rand, { lesson: 74, maxLesson: 80 })
    expect(rebuilt?.kind).toBe('conj')
    expect(rebuilt?.conjAxis).toBe('perfecto')
    // Дистракторы режима «выбрать» собрались (пул подменён на глаголы)
    expect(rebuilt!.options.length).toBeGreaterThanOrEqual(3)
  })

  it('длина сессии «Спряжений» в уроке 74 — по пулу глаголов, не по двум маркерам', () => {
    const p = touchedUpTo(74)
    expect(sessionLength(p, { lesson: 74, conj: true })).toBe(10)
    // Без conj-флага — прежняя семантика (пул урока из двух слов)
    expect(sessionLength(p, { lesson: 74 })).toBe(SESSION_MIN_LENGTH)
  })
})
