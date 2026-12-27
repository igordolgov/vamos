// ============================================================
// shared/conj.ts — дрилл спряжений «Спряжения» (режим практики).
//
// По мотивам Conjugato («угадай форму»: местоимение + инфинитив →
// напиши форму) и Полиглота (таблицы спряжения как подсказка урока),
// но в механике vamos:
// — только ВСТРЕЧАВШИЕСЯ глаголы (practicePool: слова уроков и
//   сессий) — незнакомых форм не будет, как в практике и экзамене;
// — не парадигма-дамп, а ОДНА форма за раз: yo/preferir → «prefiero»;
// — оси (времена) отпираются гейтами уроков: ось появляется в дрилле
//   только когда её правило пройдено (настоящее — урок 4,
//   impT/impU — 33, indefinido — 40, imperfecto — 49, futuro — 50,
//   perfecto — 74, condicional — 77, запрет (no…) — 78,
//   subjuntivo — 81);
// — набор лиц латиноамериканский — как во всех фразах курса;
// — ответ записывается в статистику САМОГО ГЛАГОЛА (wordIds) —
//   слабый глагол попадает в «Слабые слова» и SRS.
//
// Формы считаются тем же кодом, что генерирует фразы курса
// (es.ts: pastOf/imperfectOf/futureOf/conditionalOf/participleOf/
// subjunctiveOf) — дрилл никогда не противоречит фразам практики.
// ============================================================

import type { VerbPerson, Word } from './types'
import { conjugate, pastOf, imperfectOf, futureOf, conditionalOf, participleOf, reflPronOf, subjunctiveOf } from './phrases/es'
import { RU_IMP_PAST } from './ru-imp-past'
import { RU_PERF_PAST } from './ru-perf-past'
import type { Exercise } from './practice'

/**
 * Способ ответа в дрилле (запрос пользователя): набрать форму
 * («type», как в Conjugato), сказать голосом («say») или выбрать
 * из вариантов («choice»). Выбор — чипами над упражнением,
 * хранится в settings.conjMode.
 */
export type ConjAnswerMode = 'type' | 'say' | 'choice'

/** Оси дрилла: id совпадает с ключом i18n conj.axis.<id> */
export type ConjAxis =
  | 'present'
  | 'impT'
  | 'impU'
  | 'indefinido'
  | 'imperfecto'
  | 'futuro'
  | 'perfecto'
  | 'condicional'
  | 'impNeg'
  | 'subjuntivo'

/** Ось дрилла: id + урок-гейт (правило оси пройдено не позже) */
export interface ConjAxisDef {
  id: ConjAxis
  /** Урок, после которого ось появляется в дрилле */
  gate: number
}

/**
 * Оси дрилла в порядке гейтов. Гейты — по курсу:
 * настоящее (урок 4, базовые глаголы), императив «ты» и «вы» (урок 33,
 * спасательные фразы), indefinido (уроки 40–42), imperfecto (49),
 * futuro (50), perfecto (74), condicional (77), запрет «наоборот» (78),
 * subjuntivo (81, урок «образование»: yo-основа + противоположная гласная).
 */
export const CONJ_AXES: ConjAxisDef[] = [
  { id: 'present', gate: 4 },
  { id: 'impT', gate: 33 },
  { id: 'impU', gate: 33 },
  { id: 'indefinido', gate: 40 },
  { id: 'imperfecto', gate: 49 },
  { id: 'futuro', gate: 50 },
  { id: 'perfecto', gate: 74 },
  { id: 'condicional', gate: 77 },
  { id: 'impNeg', gate: 78 },
  { id: 'subjuntivo', gate: 81 },
]

/** Оси, доступные на границе уроков maxLesson (уровень пользователя) */
export function conjAxesFor(maxLesson: number): ConjAxisDef[] {
  return CONJ_AXES.filter((a) => a.gate <= maxLesson)
}

/** Местоимение-подлежащее для промпта (латиноамериканский набор):
 *  функция «вы мн.ч.» — у ustedes, отдельного местоимения для 2p в
 *  курсе нет (в дрилле 2p не спрашивается — см. CONJ_PERSONS) */
export const CONJ_PRONOUNS: Record<VerbPerson, string> = {
  '1s': 'yo',
  '2s': 'tú',
  '3s': 'usted',
  '1p': 'nosotros',
  '2p': 'ustedes',
  '3p': 'ustedes',
}

/** Лица дрилла — латиноамериканский набор, как во всех фразах курса */
export const CONJ_PERSONS: VerbPerson[] = ['1s', '2s', '3s', '1p', '3p']

/** Позиция лица в русских кортежах ruForms/ruFut [я, ты, он/она, мы, вы, они]
 *  для глосса дрилла. Подлежащее дрилла — латиноамериканский набор
 *  (CONJ_PRONOUNS: 3s → usted, 3p → ustedes), поэтому «вы»-форма
 *  (индекс 4), а не «он/они» (2/5): «usted gana» = «Вы выигрываете»,
 *  а не «выигрывает» (запрос пользователя) */
const RU_PERSON_INDEX: Record<VerbPerson, number> = {
  '1s': 0,
  '2s': 1,
  '3s': 4,
  '1p': 3,
  '2p': 4,
  '3p': 4,
}

/** Русское подлежащее глосса дрилла — по местоимению промпта:
 *  yo → «я», tú → «ты», usted/ustedes → «Вы» (вежливое, согласуется
 *  как мн.ч.: «Вы имели»), nosotros → «мы».
 *  Строчные по запросу пользователя: местоимение в глоссе — не начало
 *  предложения (после жирной строки ответа), а пояснение; заглавная
 *  остаётся только у вежливого «Вы» — маркер usted/ustedes против tú */
const RU_DRILL_PRON: Record<VerbPerson, string> = {
  '1s': 'я',
  '2s': 'ты',
  '3s': 'Вы',
  '1p': 'мы',
  '2p': 'Вы',
  '3p': 'Вы',
}

/**
 * Форма «ustedes» вежливого императива: в данных хранится форма
 * «usted» (урок 33: hable, coma), а ось дрилла «Императив: вы»
 * спрашивает МНОЖЕСТВЕННОЕ «вы» — как весь латиноамериканский курс
 * (единственное «вы» мн. числа — ustedes): hable → hablen,
 * coma → coman, lea → lean (запрос пользователя «lean/hablen»).
 * Прибавление «-n» без исключений: обе формы — present subjuntivo
 * (usted = 3s, ustedes = 3p того же субъюнктива), 3p = 3s + n.
 * Проверяется тестом по всем глаголам с impU (conj.spec).
 */
export function impUForm(verb: Word): string {
  const f = verb.verb?.impU
  return f ? `${f}n` : ''
}

/**
 * Форма глагола по оси и лицу — В ПОЛНОМ ВИДЕ (с возвратной частицей:
 * levantarse + yo → «me levanto»). Для императивных осей форма одна:
 * impT/impNeg хранятся в данных урока 33, impU — форма «ustedes»
 * (императив «usted» из данных + «-n», см. impUForm).
 */
export function conjForm(verb: Word, axis: ConjAxis, person: VerbPerson = '2s'): string {
  const v = verb.verb
  if (!v) return ''
  const refl = v.refl
  switch (axis) {
    case 'present':
      return conjugate(verb, person)
    case 'indefinido': {
      const f = pastOf(verb, person)
      return refl ? `${reflPronOf(person)} ${f}` : f
    }
    case 'imperfecto': {
      const f = imperfectOf(verb, person)
      return refl ? `${reflPronOf(person)} ${f}` : f
    }
    case 'futuro': {
      const f = futureOf(verb, person)
      return refl ? `${reflPronOf(person)} ${f}` : f
    }
    case 'condicional': {
      const f = conditionalOf(verb, person)
      return refl ? `${reflPronOf(person)} ${f}` : f
    }
    case 'subjuntivo': {
      // Форма «чтобы» урока 81: yo-основа + противоположная гласная
      // (hablo → hable, tengo → tenga; sea/esté/vaya/dé/sepa/haya —
      // из SUBJ_IRREGULAR, «сапог» расклеивается — queramos, durmamos).
      // Возвратные — частица перед формой, как в остальных осях:
      // levantarse → me levante
      const f = subjunctiveOf(verb, person)
      return refl ? `${reflPronOf(person)} ${f}` : f
    }
    case 'perfecto':
      // perfecto у возвратных — частица ПЕРЕД haber: «me he levantado»
      return refl ? `${reflPronOf(person)} ${perfectForm(verb, person)}` : perfectForm(verb, person)
    case 'impT':
      return v.impT ?? ''
    case 'impNeg':
      return v.impNeg ?? ''
    case 'impU':
      return impUForm(verb)
  }
}

/** haber (наст.) + причастие: «he comido», «has visto» */
function perfectForm(verb: Word, person: VerbPerson): string {
  const haber: Record<VerbPerson, string> = {
    '1s': 'he',
    '2s': 'has',
    '3s': 'ha',
    '1p': 'hemos',
    '2p': 'habéis',
    '3p': 'han',
  }
  return `${haber[person]} ${participleOf(verb)}`
}

/**
 * Русский глосс настоящего для глаголов БЕЗ ruForms в данных.
 * В VerbData.ruForms их добавлять нельзя: CONJUGATED_VERBS — пул
 * общих шаблонов фраз — собирается по наличию ruForms (templates.ts),
 * и estar/gustar в него не годятся (у них свои шаблоны). Формы
 * глосса дрилла хранятся здесь, формы фраз — в их шаблонах.
 * ser — без глосса: в русском настоящем связка опускается («eres
 * médico» = «ты врач»), формы «есть» у связки нет.
 */
const PRESENT_GLOSS_FALLBACK: Record<string, string[]> = {
  'v-estar': ['нахожусь', 'находишься', 'находится', 'находимся', 'находитесь', 'находятся'],
  'v-gustar': ['нравлюсь', 'нравишься', 'нравится', 'нравимся', 'нравитесь', 'нравятся'],
}

/**
 * Русские фразы безличных глаголов по осям (llover/nevar): у безличных
 * нет подлежащего и лиц — кортежи ruForms/ruPast/ruFut не подходят,
 * глосс — фраза целиком («llovía» → «шёл дождь», а не «Вы шли…»).
 * present живёт в данных (ru3s: «идёт дождь»).
 */
const IMPERSONAL_GLOSS: Record<string, Partial<Record<ConjAxis, string>>> = {
  'v-llover': {
    indefinido: 'пошёл дождь',
    imperfecto: 'шёл дождь',
    futuro: 'пойдёт дождь',
    perfecto: 'пошёл дождь',
    condicional: 'пошёл бы дождь',
    subjuntivo: 'дай бог, дождь пойдёт',
  },
  'v-nevar': {
    indefinido: 'пошёл снег',
    imperfecto: 'шёл снег',
    futuro: 'пойдёт снег',
    perfecto: 'пошёл снег',
    condicional: 'пошёл бы снег',
    subjuntivo: 'дай бог, снег пойдёт',
  },
}

/** Вспомогательный глагол русского будущего («будешь работать») —
 *  кортеж в порядке ruForms/ruFut: [я, ты, он/она, мы, вы, они].
 *  Вежливое «Вы» (3s) и ustedes (3p) — «будете» (индекс 4) */
const RU_FUT_AUX = ['буду', 'будешь', 'будет', 'будем', 'будете', 'будут'] as const

/**
 * Русский глосс формы (для пояснения после ответа): «prefieres —
 * ты предпочитаешь». Источники по осям:
 * — present: ruForms; у estar/gustar поля в данных нет (добавлять
 *   нельзя: CONJUGATED_VERBS — пул общих шаблонов фраз — собирается
 *   по наличию ruForms, и эти глаголы в него не годятся) — формы
 *   глосса лежат в PRESENT_GLOSS_FALLBACK ниже; у ser настоящего
 *   русского нет вовсе (связка опускается) — глосса тоже нет;
 * — indefinido/perfecto: совершенный вид — RU_PERF_PAST (у глаголов,
 *   чей ruPast несовершенный: «спрашивал» → «спросил»), иначе ruPast
 *   (сам совершенный: «нашёл», «съел»); у глаголов без ruPast —
 *   несовершенный из RU_IMP_PAST («говорил»);
 * — imperfecto: НЕСОВЕРШЕННЫЙ вид — RU_IMP_PAST, у глаголов без
 *   записи там — ruPast (сам несовершенный: «посещал», «танцевал»);
 * — futuro: ruFut, без него — аналитическое «будешь + инфинитив»
 *   (несовершенное будущее грамматично всегда);
 * — condicional: прошедший + «бы» (несовершенный вид — «мог бы»,
 *   как в шаблонах condicional урока 77);
 * — subjuntivo: «чтобы» + прошедшее, по умолчанию СОВЕРШЕННЫЙ вид —
 *   в рамке желания («хочу, чтобы…») русский читает действие как
 *   единичный результат («чтобы мы оставили», не «оставляли»:
 *   «оставляли» — процесс/привычка, без контекста звучит хуже).
 *   Совершенная пара — RU_PERF_PAST/ruPast; длительные без пары
 *   остаются несовершенными («чтобы ты работал» — это естественно).
 *   Глосс УЖЕ с подлежащим: conjExercise не добавляет RU_DRILL_PRON
 *   на этой оси («ты чтобы позвонил» — не по-русски);
 * — императивы: ruImp/ruImpNeg/ruImpU; безличные (llover/nevar) —
 *   фраза целиком из IMPERSONAL_GLOSS (подлежащего нет).
 */
export function conjRuGloss(verb: Word, axis: ConjAxis, person: VerbPerson = '2s'): string | undefined {
  const v = verb.verb
  if (!v) return undefined
  // Безличные (llover/nevar): глосс — фраза целиком («шёл дождь»):
  // подлежащего и лиц нет, кортежи «я/ты/вы» не подходят (present —
  // из ru3s, как раньше)
  if (v.impersonal) {
    return IMPERSONAL_GLOSS[verb.id]?.[axis] ?? (axis === 'present' ? (v.ru3s ?? v.ruForms?.[2]) : undefined)
  }
  const i = RU_PERSON_INDEX[person]
  // «Вы» (usted, как и nosotros/ustedes) согласуется по-русски во мн.ч.:
  // «Вы имели», не «Вы имел»; tú/yo — м.р. («имел»)
  const plural = person === '1p' || person === '2p' || person === '3p' || person === '3s'
  switch (axis) {
    case 'present':
      return v.ruForms?.[i] ?? PRESENT_GLOSS_FALLBACK[verb.id]?.[i]
    case 'indefinido': {
      // ruPast = [м.р., ж.р., мн.ч.]: «мы/вы/они» — мн.ч., остальные — м.р.
      // RU_PERF_PAST — для глаголов с несовершенным ruPast (завершённое
      // единичное действие читается совершенным видом: «спросил»)
      const past = RU_PERF_PAST[verb.id] ?? v.ruPast ?? RU_IMP_PAST[verb.id]
      return plural ? past?.pl : past?.m
    }
    case 'futuro': {
      // «будешь работать» — несовершенное будущее: грамматично для
      // любого глагола; скобочное уточнение инфинитива («считать
      // (полагать)») в глосс не попадает
      const inf = (v.ruInf ?? verb.ru[0] ?? verb.es).replace(/\s*\([^)]*\)/g, '').trim()
      return v.ruFut?.[i] ?? `${RU_FUT_AUX[i]} ${inf}`
    }
    case 'perfecto': {
      // «He comido» ≈ прошедшее: «съел» (совершенный вид). ruPast у
      // части глаголов несовершенный («спрашивал») — совершенный берём
      // из RU_PERF_PAST (замечание пользователя: «Tú has preguntado» —
      // «Ты спросил», а не «Ты спрашивал»); фолбэк — несовершенный
      // RU_IMP_PAST («he hablado» → «говорил», вид неточен, но честен)
      const past = RU_PERF_PAST[verb.id] ?? v.ruPast ?? RU_IMP_PAST[verb.id]
      return plural ? past?.pl : past?.m
    }
    case 'imperfecto': {
      // «читал/ел/шёл» — несовершенный вид; у глаголов без записи в
      // RU_IMP_PAST ruPast сам несовершенный («посещал», «был»)
      const past = RU_IMP_PAST[verb.id] ?? v.ruPast
      return plural ? past?.pl : past?.m
    }
    case 'condicional': {
      // Русское условное = прошедшее + «бы»; несовершенный вид читается
      // естественней («мог бы», как PODER_COND_RU в шаблонах урока 77)
      const past = RU_IMP_PAST[verb.id] ?? v.ruPast
      const form = plural ? past?.pl : past?.m
      return form ? `${form} бы` : undefined
    }
    case 'subjuntivo': {
      // «чтобы ты позвонил» — рамка желания («quiero que…») читается
      // по-русски как единичный результат: совершенный вид первым
      // (RU_PERF_PAST, затем ruPast «пришёл»), несовершенный RU_IMP_PAST
      // — только у длительных без совершенной пары («чтобы ты работал»).
      // «чтобы мы оставляли» → «чтобы мы оставили» (замечание пользователя:
      // «оставляли» — процесс/привычка, без контекста неестественно).
      // Глосс уже с подлежащим (см. доку выше)
      const past = RU_PERF_PAST[verb.id] ?? v.ruPast ?? RU_IMP_PAST[verb.id]
      const form = plural ? past?.pl : past?.m
      return form ? `чтобы ${RU_DRILL_PRON[person].toLowerCase()} ${form}` : undefined
    }
    case 'impT':
      return v.ruImp
    case 'impNeg':
      // Ответ «No hables» — перевод «не говори», а не «говори» (запрос
      // пользователя). И ruImpNeg, и фолбэк ruImp хранятся БЕЗ частицы
      // «не» — шаблоны фраз добавляют «Не …» сами (templates.ts), здесь
      // то же правило: «не» + императив. Лексически другой корень
      // (venir: «иди» → «не приходи») уже лежит в ruImpNeg целиком
      return v.ruImpNeg ? `не ${v.ruImpNeg}` : v.ruImp ? `не ${v.ruImp}` : undefined
    case 'impU':
      return v.ruImpU
    default:
      return undefined
  }
}

/** Правильное настоящее по инфинитиву (для детекции неправильности) */
function regularPresent(inf: string, person: VerbPerson): string {
  const stem = inf.slice(0, -2)
  const ending = inf.slice(-2)
  if (ending === 'ar') {
    return {
      '1s': stem + 'o',
      '2s': stem + 'as',
      '3s': stem + 'a',
      '1p': stem + 'amos',
      '2p': stem + 'áis',
      '3p': stem + 'an',
    }[person]
  }
  if (ending === 'er') {
    return {
      '1s': stem + 'o',
      '2s': stem + 'es',
      '3s': stem + 'e',
      '1p': stem + 'emos',
      '2p': stem + 'éis',
      '3p': stem + 'en',
    }[person]
  }
  return {
    '1s': stem + 'o',
    '2s': stem + 'es',
    '3s': stem + 'e',
    '1p': stem + 'imos',
    '2p': stem + 'ís',
    '3p': stem + 'en',
  }[person]
}

/**
 * Неправильный ли глагол: хранит формы какого-то прошедшего/будущего
 * (past/imp/fut) ИЛИ его настоящее отклоняется от правильного
 * спряжения (стем-ченджеры prefiero/encuentro, supплетивы soy/es).
 * Для фильтра «Только неправильные» (фильтр неправильных — ядро
 * Conjugato: именно они требуют дрилла).
 */
export function isIrregularVerb(verb: Word): boolean {
  const v = verb.verb
  if (!v) return false
  if (v.past || v.imp || v.fut) return true
  if (!v.forms) return false
  const inf = v.refl ?? verb.es
  return CONJ_PERSONS.concat('2p').some((p) => v.forms![p] !== regularPresent(inf, p))
}

/** Есть ли у глагола форма для оси (императивные оси — только хранимые) */
export function conjVerbSupports(verb: Word, axis: ConjAxis): boolean {
  const v = verb.verb
  if (!v) return false
  if (axis === 'impT') return Boolean(v.impT)
  if (axis === 'impNeg') return Boolean(v.impNeg)
  if (axis === 'impU') return Boolean(v.impU)
  if (axis === 'perfecto') return !v.refl // «me he levantado» — причастие есть, но ввод двух форм частицы+haber громоздок: возвратные не спрашиваем
  return true
}

/**
 * Пул глаголов оси из заданного источника (встречавшийся материал
 * практики). irrOnly — фильтр «Только неправильные» (Conjugato).
 */
export function conjVerbsForAxis(source: Word[], axis: ConjAxis, irrOnly: boolean): Word[] {
  const base = source.filter((w) => w.pos === 'verb' && w.verb && conjVerbSupports(w, axis))
  if (!irrOnly) return base
  const irr = base.filter(isIrregularVerb)
  // Правильные нужны как балласт оси, если неправильных на оси мало:
  // ось без пула ломает сессию — но фильтр должен быть честным,
  // поэтому пустой пул возвращаем как есть (генератор откатится на ось
  // с пулом или на тест-выбор)
  return irr
}

/**
 * Русские подписи осей — пояснения к дистракторам в режиме
 * «выбрать» («eres — это настоящее время»). Как и глоссы — по-русски,
 * как остальные optionNotes в приложении.
 */
const AXIS_NOTE: Record<ConjAxis, string> = {
  present: 'настоящее время',
  impT: 'повелительное: «ты»',
  impU: 'повелительное: «вы» (ustedes)',
  indefinido: 'indefinido (прошедшее завершённое)',
  imperfecto: 'imperfecto (прошедшее незавершённое)',
  futuro: 'будущее время',
  perfecto: 'perfecto («he…»)',
  condicional: 'condicional («…бы»)',
  impNeg: 'запрет («no…»)',
  subjuntivo: 'subjuntivo (форма «чтобы»)',
}

/** Перемешивание Фишера–Йетса с внешним жребием (детерминизм в тестах) */
function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}

/**
 * Варианты для режима «выбрать»: верная форма + 3 дистрактора ТОГО ЖЕ
 * глагола — другие лица той же оси (знаешь лицо) и то же лицо других
 * осей (знаешь время: comía vs comería). На императивных осях форма
 * у глагола одна — пул добирается формами других глаголов ТОЙ ЖЕ оси
 * (otherVerbs). axes — оси, доступные уровню: дистракторы не заходят
 * в оси, чьи правила ещё не пройдены. Отметки — пояснение «что это
 * на самом деле» после неверного выбора.
 */
function conjChoices(
  verb: Word,
  axis: ConjAxis,
  person: VerbPerson,
  answer: string,
  axes: ConjAxis[],
  otherVerbs: Word[],
  rand: () => number,
): { options: string[]; answerIndex: number; notes: Record<string, string> } {
  const imp = axis === 'impT' || axis === 'impNeg' || axis === 'impU'
  // Безличный глагол (llueve/nieva): форм других лиц НЕ СУЩЕСТВУЕТ —
  // дистракторы «другие лица той же оси» («nievas», «nievo») выдавали
  // несуществующие формы за настоящие (скриншот пользователя:
  // nevar · presente · usted — варианты nievas/nievo). Живые
  // дистракторы — то же лицо других осей («nevó», «ha nevado»)
  const impersonal = verb.verb?.impersonal === true
  const seen = new Set([answer.toLowerCase()])
  const pool: Array<{ form: string; note?: string }> = []
  const add = (form: string, note?: string) => {
    if (!form) return
    const key = form.toLowerCase()
    if (seen.has(key)) return
    seen.add(key)
    pool.push({ form, note })
  }
  // 1) та же ось, другие лица (у императивных осей и безличных
  //    глаголов лицо одно — пропуск)
  if (!imp && !impersonal) {
    for (const p of CONJ_PERSONS) {
      if (p === person) continue
      add(conjForm(verb, axis, p), `это форма для «${CONJ_PRONOUNS[p]}»`)
    }
  }
  // 2) другие доступные оси, то же лицо (у императивных осей лицо не
  //    играет роли). На императивных осях добираем ЕЩЁ ЛИЦАМИ осей-доноров:
  //    у глагола императивная форма одна, а «мешок без возврата» к концу
  //    сессии оставляет мало неиспользованных глаголов оси — добивке (3)
  //    нечем работать, и «выбрать» срывалось на ввод с заголовком
  //    «Elige…» (скриншот пользователя в davai: говорить · Imperativo tú).
  //    Лица доноров уже пройдены — presente открывается раньше любого
  //    императива, так что вариант честен: различает само время
  for (const a of axes) {
    if (a === axis) continue
    if (!conjVerbSupports(verb, a)) continue
    add(conjForm(verb, a, imp ? '2s' : person), `это ${AXIS_NOTE[a]}`)
    if (imp) {
      // ещё три случайных лица той же оси-донора («это форма для «usted»»);
      // три, а не два: impT-ответ нередко совпадает с формой 3s presente
      // («espera», «come») — один слот съедает дедупликация
      const ps = shuffle(CONJ_PERSONS, rand)
        .filter((p) => p !== '2s')
        .slice(0, 3)
      for (const p of ps) add(conjForm(verb, a, p), `это форма для «${CONJ_PRONOUNS[p]}»`)
    }
  }
  // 3) добивка формами других глаголов той же оси (императивы)
  for (const w of shuffle(otherVerbs, rand)) {
    if (pool.length >= 3) break
    const p = CONJ_PERSONS[Math.floor(rand() * CONJ_PERSONS.length)]!
    add(conjForm(w, axis, p))
  }
  const distractors = shuffle(pool, rand).slice(0, 3)
  const options = shuffle([answer, ...distractors.map((d) => d.form)], rand)
  const answerIndex = options.findIndex((o) => o === answer)
  const notes: Record<string, string> = {}
  for (const d of distractors) if (d.note) notes[d.form] = d.note
  return { options, answerIndex, notes }
}

/**
 * Упражнение-дрилл: «preferir — предпочитать · tú · Futuro» →
 * введи/скажи/выбери «preferirás». Императивные оси — форма без лица
 * (она одна); для запрета компонент рисует «No …».
 *
 * ЛИЦО ВЫБИРАЕТСЯ ДО ФОРМЫ: раньше форма считалась с дефолтным лицом
 * '2s', а местоимение для показа выбиралось потом случайно — дрилл
 * требовал «eres» на вопрос про «ustedes» (скриншот пользователя).
 *
 * mode='choice' — варианты из conjChoices; если дистракторов меньше
 * двух (экзотика) — честный откат на ввод формы: options пуст, а
 * conjMode понижается до 'type' — заголовок обещает «Escribe…», а не
 * «Elige…» над полем ввода (упавшая сборка вариантов не должна лгать).
 *
 * fixedPerson — перестройка БЕЗ смены вопроса (реактивные чипы,
 * запрос пользователя): смена способа ответа/оси не должна подменять
 * и лицо — та же карточка «tú · preferir», другое время/способ. Для
 * императивных осей лицо не показывается (форма одна) — параметр
 * игнорируется. БЕЗЛИЧНЫЕ глаголы (impersonal: llueve, nieva) всегда
 * спрашиваются в единственной форме 3-го лица ед.ч. БЕЗ подлежащего:
 * «usted nieva» не существует, как и «yo nievo» — глосс подсказывает
 * «идёт снег», а не «вы идёте».
 */
export function conjExercise(
  verb: Word,
  axis: ConjAxis,
  rand: () => number = Math.random,
  mode: ConjAnswerMode = 'type',
  axes: ConjAxis[] = CONJ_AXES.map((a) => a.id),
  otherVerbs: Word[] = [],
  fixedPerson?: VerbPerson,
): Exercise | null {
  const imp = axis === 'impT' || axis === 'impNeg' || axis === 'impU'
  const impersonal = verb.verb?.impersonal === true
  const person: VerbPerson = impersonal
    ? '3s'
    : (fixedPerson ?? (imp ? '2s' : CONJ_PERSONS[Math.floor(rand() * CONJ_PERSONS.length)]!))
  const form = conjForm(verb, axis, person)
  if (!form) return null
  const gloss = conjRuGloss(verb, axis, person)
  const ru = verb.verb?.ruInf ?? verb.ru[0] ?? verb.es
  // Русская глосса с лицом: «Вы выигрываете», «Ты выигрываешь» (запрос
  // пользователя: внизу — «usted gana — Вы выигрываете», а не «gana —
  // выигрывает»: подлежащее дрилла usted, а не «он»). Полная испанская
  // фраза («usted gana») — жирная строка ответа карточки; императивы и
  // безличные — глосс без подлежащего («положите», «идёт снег»).
  // subjuntivo — глосс уже с подлежащим («чтобы ты позвонил»):
  // префикс дал бы «ты чтобы позвонил» — не по-русски
  const ruGloss = gloss && !imp && !impersonal && axis !== 'subjuntivo'
    ? `${RU_DRILL_PRON[person]} ${gloss}`
    : gloss
  const choices =
    mode === 'choice'
      ? conjChoices(verb, axis, person, form, axes, otherVerbs, rand)
      : null
  const asChoice = choices && choices.options.length >= 3 ? choices : null
  return {
    kind: 'conj',
    questionEs: verb.es,
    questionRu: ru,
    ...(asChoice
      ? { options: asChoice.options, answerIndex: asChoice.answerIndex }
      : { options: [], answerIndex: -1 }),
    answerEs: form,
    typeAnswer: form.toLowerCase(),
    wordIds: [verb.id],
    conjAxis: axis,
    // choice, которому не хватило вариантов, честно понижается до ввода:
    // «Elige…» над полем «escribe…» — рассинхрон заголовка и тела (баг
    // скриншота davai); say без вариантов валиден (микрофон + запасной ввод)
    conjMode: asChoice ? 'choice' : mode === 'choice' ? 'type' : mode,
    ...(impersonal ? { conjImpersonal: true } : {}),
    ...(imp || impersonal ? {} : { conjPerson: person }),
    ...(asChoice && Object.keys(asChoice.notes).length ? { optionNotes: asChoice.notes } : {}),
    // Без глосс (imperfecto/condicional старых глаголов) — без строки
    // перевода: форма с подлежащим уже показана жирной строкой
    explanation: ruGloss ?? '',
  }
}
