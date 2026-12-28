// ============================================================
// shared/phrases/engine.ts — комбинаторный движок фраз.
//
// Три операции поверх шаблонов (schema.ts):
// 1. count(template, known) — сколько фраз собирается из известных слов
//    (точная комбинаторика, аналитическая — не перебор);
// 2. gains(template, known) — сколько фраз добавит каждое новое слово
//    (дельта по одной оси — база для «выучишь X → будешь знать Y»);
// 3. enumerate / sample — детерминированное перечисление для пагинации
//    и случайный выбор для упражнений.
// ============================================================

import type { GramNumber, Word } from '../types'
import { getWord } from '../data/words'
import { esNounPhrase, needsPersonalA, joinPrepNP, conjugate, gerundOf } from './es'
import { ruNounPhrase, ruAdjForm } from './ru'
import { ruGenitive, ruPlural, ruAccusative, ruNumberWord } from './ru-morph'
import { adjSemCompatible, verbObjAllowedNouns, verbObjCompatible, compNounOk, VERB_PREP_NOUN_DENY, VERB_PREP_PLACE_OK } from './collocations'
import type { Fill, PhraseKind, Template, Unit } from './schema'

// ============================================================
// Вспомогательные выборки слов
// ============================================================

/** Все существительные */
export const ALL_NOUNS: Word[] = []
// заполняются из templates (избегаем циклической зависимости)
/** Прямое дополнение: предметы, еда, напитки, абстрактное, языки */
const DO_CLASSES = ['thing', 'food', 'drink', 'abstract', 'language']

/** Определители для подлежащего: артикли + притяжательные + указательные */
const DET_SUBJECT_IDS = ['d-el', 'd-la', 'd-los', 'd-las', 'd-un', 'd-una', 'd-unos', 'd-unas', 'p-mi', 'p-tu-pos', 'p-su', 'p-nuestro', 'p-este', 'p-ese']
/** Определители для дополнения: всё выше + количество */
const DET_OBJECT_IDS = [...DET_SUBJECT_IDS, 'd-mucho', 'd-poco']

export function detWords(set: 'subject' | 'object'): Word[] {
  let cached = detWordsCache.get(set)
  if (!cached) {
    cached = (set === 'subject' ? DET_SUBJECT_IDS : DET_OBJECT_IDS).map((id) => getWord(id))
    detWordsCache.set(set, cached)
  }
  return cached
}
const detWordsCache = new Map<'subject' | 'object', Word[]>()

/** Указательный определитель? (este/ese — «этот/тот») */
export function isDemoDet(d: Word | null | undefined): boolean {
  return !!d && d.pronoun?.role === 'demonstrative'
}

/** Заблокированы ли указательные определители юнита: на оси
 *  notDemonstrativeAs уже выбран указательный — «Этот кубинец ищет
 *  этого сына», «Этот мужчина покупает этот телефон» — два «этот/тот»
 *  в одном предложении по-русски не говорят (жалоба пользователя).
 *  Ось-источник перечисляется раньше (проверка по уже заполненному det) */
function demoBlocked(unit: { notDemonstrativeAs?: string }, chosen: Fill): boolean {
  if (!unit.notDemonstrativeAs) return false
  const det = chosen[`${unit.notDemonstrativeAs}#det`]
  if (!det || typeof det !== 'object' || !('id' in det)) return false
  return isDemoDet(det)
}

/**
 * Совместимо ли определитель с существительным (род/число/семантика).
 * Притяжательные и указательные (mi, tu, su, nuestro, este, ese) —
 * местоимения-определители БЕЗ поля det: они согласуются формами
 * mi/mis, este/esta/estos/estas (рендер их умеет — detFormsOf),
 * поэтому совместимы с любым существительным в любом числе.
 * Без этого правила фразы «mi casa», «este libro» не генерировались:
 * detCompatible возвращала false для всех слов без det.det.
 */
export function detCompatible(det: Word, noun: Word, number: GramNumber): boolean {
  const d = det.det
  if (!d) {
    const role = det.pronoun?.role
    if (role !== 'possessive' && role !== 'demonstrative') return false
    // «en casa»/«a casa» шаблоны рендерят идиоматично (без артикля, «дома»):
    // определитель mi/este всё равно потерялся бы в испанской фразе —
    // для casa их не генерируем (артикли сохраняют прежнее поведение)
    return noun.id !== 'n-casa'
  }
  if (d.number && d.number !== number) return false
  if (d.gender && d.gender !== (noun.articleGender ?? noun.gender)) return false
  // «много/мало» — только неисчисляемое: много работы, но не «много двери».
  // Чисто неисчисляемые — только в ед.ч.: «много одежды», не «многие одежды»
  if (d.quantity) {
    const cls = noun.nounClass
    if (cls === 'food' || cls === 'drink') return true
    return UNCOUNTABLE_NOUNS.has(noun.id) && number === 'sg'
  }
  // Неисчисляемые не сочетаются с неопределённым артиклем:
  // «Tengo ropa/dinero/tiempo», но не «una ropa», «un dinero»
  if (d.indefinite && NO_INDEFINITE_NOUNS.has(noun.id)) return false
  return true
}

/** Неисчисляемые: допустимо «много/мало» (только ед.ч.) и голая форма,
 *  но не неопределённый артикль */
const UNCOUNTABLE_NOUNS = new Set([
  'n-tiempo', 'n-dinero', 'n-trabajo', 'n-musica', 'n-vida', 'n-amor',
  'n-agua', 'n-ropa',
  'n-leche', 'n-azucar', 'n-sal', 'n-arroz',
  'n-fiebre', // «Tengo fiebre» — жар без артикля (A2, урок 44)
])

/** Существительные, никогда не сочетающиеся с un/una/unos/unas:
 *  «Tengo ropa», «Quiero dinero», «Hay leche» — без артикля.
 *  Молоко/сахар/соль/рис — неисчисляемые: «Te doy leche»,
 *  а «una leche» — неверно (пользовательская жалоба).
 *  Comida = «еда» (массовое): «No hay comida»,
 *  а «No hay una comida» — неверно (пользовательская жалоба).
 *  Agua: «un agua» допустимо по RAE (порция, «Un agua, por favor»),
 *  но в приложении вода — массовое, как молоко: «Hay agua», «Quiero agua»,
 *  а «No hay un agua» противоречит правилу, которое учит приложение */
const NO_INDEFINITE_NOUNS = new Set([
  'n-ropa', 'n-dinero', 'n-tiempo', 'n-musica',
  'n-leche', 'n-azucar', 'n-sal', 'n-arroz', 'n-comida', 'n-agua',
  // мёд/масло/лук — «una miel/un aceite» нет, только голая форма (аудит фраз);
  // правда: «decir verdad», а «una verdad» — «(какую-то) правду» не говорят
  'n-miel', 'n-aceite', 'n-mantequilla', 'n-cebolla', 'n-verdad',
  'n-fiebre', // «Tengo fiebre», не «una fiebre» (A2, урок 44)
])

/** Неисчисляемые без реального мн.ч.: только ед.ч.
 *  («Te doy leche», а не «dos leches» — по-русски «молоки» не бывает);
 *  ropa — то же: «las ropas» — архаизм, по-русски «одежды» нет.
 *  Части тела без разумного мн.ч. в фразах боли (A2, урок 44):
 *  «Me duelen las cabezas» не генерируем — только «me duele la cabeza».
 *  То же для одинарных частей тела урока 58 (жалоба пользователя:
 *  «У него болят рты / болят кожи / У них болят лица» — у одного
 *  человека рот, нос, лицо, шея и сердце одни, кожа одна): */
const SINGULAR_ONLY_NOUNS = new Set([
  'n-leche', 'n-azucar', 'n-sal', 'n-arroz', 'n-ropa',
  // мёд/масло/лук/правда — реального мн.ч. в бытовых фразах нет
  // («мои луки», «мои масла», «говорит правды» — не говорят) (аудит фраз)
  'n-miel', 'n-aceite', 'n-mantequilla', 'n-cebolla', 'n-verdad',
  'n-cabeza', 'n-garganta', 'n-estomago', 'n-espalda',
  // «nuestras ayudas» не говорят (аудит фраз: «Тебе нравятся наши помощи»):
  // помощь — массовое понятие, мн.ч. у gustar/ tener не генерируем
  'n-ayuda',
  // ценовые массы: «¿Cuánto cuestan mis cervezas/nuestros panes?» —
  // «сколько стоят пива/хлебы/вина/соки/сыры» — не спрашивают:
  // цена всегда за стакан/булку («¿Cuánto cuesta el pan?») (аудит цен)
  'n-pan', 'n-cerveza', 'n-jugo', 'n-vino', 'n-queso',
  'n-boca', 'n-nariz', 'n-cara', 'n-cuello', 'n-corazon', 'n-piel',
  // кашель и грипп по-русски неисчислимые («кашели», «гриппы» не говорят)
  'n-tos', 'n-gripe',
])

/** Русская форма мн.ч. совпадает с ед.ч. (несклоняемые): «мои кофе»,
 *  «мои радио» — грамматически допустимо, но звучит странно (жалоба
 *  пользователя: «Сколько стоят мои кофе?»). Грамматическое мн.ч. в осях
 *  не генерируем — остаётся ед.ч. («¿Cuánto cuesta mi café?»). Числительные
 *  не трогаем: «dos cafés» ↔ «два кофе» собирает ruNumPhrase отдельно */
const RU_PLURAL_SAME_NOUNS = new Set(['n-cafe', 'n-radio'])

/** Числа существительного в оси: «any» → ед.+мн.,
 *  но неисчисляемые без мн.ч. остаются в ед.ч. на всех осях,
 *  а несклоняемые по-русски (кофе/радио) — только в оси «any» */
export function unitNumbers(noun: Word, unitNumber: GramNumber | 'any'): GramNumber[] {
  if (SINGULAR_ONLY_NOUNS.has(noun.id)) return unitNumber === 'pl' ? [] : ['sg']
  if (unitNumber === 'any' && RU_PLURAL_SAME_NOUNS.has(noun.id)) return ['sg']
  return unitNumber === 'any' ? ['sg', 'pl'] : [unitNumber]
}

/** Число уже выбранной оси: np кладёт «role#num», свободная ось —
 *  местоимение-подлежащее с impliedNumber (у np и свободной оси роли
 *  разные ключи заполнения) */
function axisNumber(chosen: Fill, role: string): GramNumber | null {
  const num = chosen[`${role}#num`]
  if (num === 'sg' || num === 'pl') return num
  const w = chosen[role]
  if (w && typeof w === 'object' && 'id' in w) {
    const implied = (w as Word).pronoun?.impliedNumber
    if (implied === 'sg' || implied === 'pl') return implied
  }
  return null
}

/** Числа дополнения: для пар согласования (matchNumberRole/matchPairs)
 *  число СЛЕДУЕТ за подлежащим — несколько человек не несут ОДИН
 *  предмет («Его отцы носят (ту) ручку» — нет, «несут (те) ручки» — да);
 *  остальные пары — своё число юнита. Без выбранного подлежащего
 *  (подсчёт юнита вне контекста) — число юнита */
function objNumbers(unit: VerbObjUnit, verb: Word, noun: Word, chosen: Fill): GramNumber[] {
  if (
    unit.matchNumberRole &&
    (!unit.matchPairs || unit.matchPairs.has(`${verb.id}|${noun.id}`))
  ) {
    const subj = axisNumber(chosen, unit.matchNumberRole)
    if (subj) return unitNumbers(noun, subj)
  }
  return unitNumbers(noun, unit.number)
}

/** Совместимо ли прилагательное с существительным: формы (все имеют 4)
 *  + семантический белый список («уставшая кровать» исключена) */
export function adjCompatible(adj: Word, noun: Word): boolean {
  return !!adj.adj && adjSemCompatible(adj, noun)
}

/** Ось-именная группа (для точного подсчёта пар с запретом совпадения) */
type NPUnit = Extract<Unit, { kind: 'np' }>

/** Ось «глагол + дополнение» (пара согласования числа с подлежащим) */
type VerbObjUnit = Extract<Unit, { kind: 'verbObj' }>

/** Существительное оси совпадает с уже выбранным существительным оси notSameNounAs? */
function npNounBlocked(unit: NPUnit, noun: Word, chosen: Fill): boolean {
  if (!unit.notSameNounAs) return false
  const other = chosen[`${unit.notSameNounAs}#noun`]
  return !!other && typeof other === 'object' && 'id' in other && (other as Word).id === noun.id
}

/** Существительное оси несовместимо с прилагательным, уже выбранным на
 *  другой оси (adjMatchAs — ключ заполнения, куда npDep положил зависимое):
 *  второй член сравнения должен уметь то же качество — «машина быстрее
 *  рубашки» не генерируем (рубашка не бывает быстрой, жалоба пользователя) */
function npAdjBlocked(unit: NPUnit, noun: Word, chosen: Fill): boolean {
  if (!unit.adjMatchAs) return false
  const adj = chosen[unit.adjMatchAs]
  if (!adj || typeof adj !== 'object' || !('id' in adj)) return false
  // второй член сравнения должен уметь то же качество И быть из
  // той же категории сравнения: «сок новее рубашки» нет (аудит фраз)
  return !adjSemCompatible(adj as Word, noun) || !compNounOk(adj as Word, noun)
}

/** Разрешена ли «голая» форма (без артикля) для существительного ед.ч.:
 *  неисчисляемые (комо pan, hay dinero) и casa (en casa).
 *  Счётные абстрактные — всегда с артиклем: «hay una idea»,
 *  «tengo un problema», но не «hay idea», «tengo problema» */
const COUNTABLE_ABSTRACT = new Set([
  'n-ano', 'n-cancion', 'n-dia', 'n-historia', 'n-hora', 'n-idea',
  'n-manana', 'n-manera', 'n-mes', 'n-minuto', 'n-momento', 'n-mundo',
  'n-noche', 'n-nombre', 'n-palabra', 'n-parte', 'n-pregunta',
  'n-problema', 'n-razon', 'n-respuesta', 'n-semana', 'n-tarde', 'n-verdad',
])

export function bareAllowed(noun: Word, number: GramNumber): boolean {
  if (number !== 'sg') return false
  const cls = noun.nounClass
  if (cls === 'food' || cls === 'drink' || cls === 'language') return true
  if (cls === 'abstract') return !COUNTABLE_ABSTRACT.has(noun.id)
  // «ropa» — неисчисляемое из класса «вещи»: «Tengo ropa», «Hay ropa»
  return noun.id === 'n-casa' || noun.id === 'n-ropa'
}

/** Определители, совместимые с существительным (без «голой» формы) */
function compatibleDets(dets: Word[], noun: Word, number: GramNumber, known: Set<string>): Word[] {
  return dets.filter((d) => known.has(d.id) && detCompatible(d, noun, number))
}

// ============================================================
// Операции над одним юнитом
// ============================================================

function freeWords(unit: Extract<Unit, { kind: 'free' }>, chosen: Fill): Word[] {
  return typeof unit.words === 'function' ? unit.words(chosen) : unit.words
}

/**
 * Число способов «определитель × прилагательное» для существительного.
 * Определители количества (mucho/poco) не сочетаются с прилагательным
 * (в переводе: «много работы»), остальные — сочетают.
 */
function npWaysPerNoun(
  unit: NPUnit,
  noun: Word,
  number: GramNumber,
  known: Set<string>,
  demoBlocked = false,
): number {
  return npWaysPerNounFor(
    unit.detSet,
    unit.bareAuto,
    noun,
    number,
    known,
    unit.withAdj,
    demoBlocked
      ? (d, n) => (unit.detFilter ? unit.detFilter(d, n) : true) && !isDemoDet(d)
      : unit.detFilter,
  )
}

/** Число определителей, сочетающихся с прилагательным (без quantity) */
function detsCountAdj(
  unit: NPUnit,
  noun: Word,
  number: GramNumber,
  known: Set<string>,
): number {
  if (unit.detSet === 'none') return 1
  let ways = 0
  for (const det of detWords(unit.detSet)) {
    if (known.has(det.id) && detCompatible(det, noun, number) && !det.det?.quantity) {
      if (!unit.detFilter || unit.detFilter(det, noun)) ways++
    }
  }
  if (unit.bareAuto && bareAllowed(noun, number)) ways += 1
  return ways
}

/** Число вариантов прилагательного для np-юнита — только семантически
 *  совместимых с этим существительным (подсчёт согласован с перечислением) */
function npAdjWays(unit: NPUnit, noun: Word, known: Set<string>): number {
  if (!unit.withAdj) return 1
  return countWords(compatibleAdjsOf(noun), known)
}

// кэш прилагательных и существительных (заполняется init-ом из templates)
let allAdjectives: Word[] = []
let allNounsCache: Word[] = []
/** id-множество прилагательных (лениво, для isAdj в tieGains) */
let adjIdCache: Set<string> | null = null

/** Совместимые с существительным прилагательные (список зависит только
 *  от статичных данных слов — кешируется по id): фильтр
 *  allAdjectives.filter(adjCompatible) выполнялся на каждую пару
 *  «существительное × вызов» — миллионы повторов за один пересчёт */
const ADJ_BY_NOUN_CACHE = new Map<string, Word[]>()
function compatibleAdjsOf(noun: Word): Word[] {
  const hit = ADJ_BY_NOUN_CACHE.get(noun.id)
  if (hit) return hit
  const list = allAdjectives.filter((a) => adjCompatible(a, noun))
  ADJ_BY_NOUN_CACHE.set(noun.id, list)
  return list
}

/** Инициализация кэшей частей речи (вызывается из templates.ts) */
export function initEngine(adjectives: Word[], nouns: Word[]): void {
  allAdjectives = adjectives
  allNounsCache = nouns
  // кеш списков «прилагательное × существительное» зависит от allAdjectives
  ADJ_BY_NOUN_CACHE.clear()
}

/** Глаголы, с которыми дополнение естественно звучит с «много/мало»:
 *  «como mucho arroz», «quiero mucho café», «llevo mucha ropa».
 *  С остальными количество ломает фразу: «hacen poco pollo» — нет.
 *  querer — только «mucho»: желание «мало» не меряют —
 *  «quiero poco tiempo» ↔ «хочу мало времени» так не говорят (жалоба) */
const QUANTITY_OBJ_VERBS = new Set(['v-comer', 'v-beber', 'v-necesitar', 'v-tener', 'v-llevar'])

/** Глаголы, чьё дополнение никогда не бывает «голым»: pagar учится как
 *  «pagar POR + артикль» («paga por el pan»), «paga por pan» не звучит —
 *  голую форму исключаем, всегда un/el/mi/… (жалоба: пропущен предлог por) */
const NO_BARE_OBJ_VERBS = new Set(['v-pagar'])

/** Определители дополнения для глагола: «много/мало» — только с
 *  глаголами потребления/желания/наличия.
 *  tener — детерминированная пара ES/RU (жалоба «La hija no tiene poco
 *  tiempo»): «много/мало» и определённый артикль с ним не сочетаем
 *  (как в t-pron-tener-noun) — иначе русский «нет времени» требует
 *  угадать «poco/el», которых в переводе не видно */
function objDetsForVerbCalc(verb: Word, detSet: 'subject' | 'object' | 'none'): Word[] {
  if (detSet === 'none') return []
  const dets = detWords(detSet)
  // tener — детерминированная пара ES/RU (жалоба «La hija no tiene poco
  // tiempo»): «много/мало», определённый артикль и мой/этот с ним не
  // сочетаем («no tengo mi tiempo» ↔ «нет моего времени» — угадайка)
  if (verb.id === 'v-tener') {
    return dets.filter((d) => !d.det?.quantity && !d.det?.definite && !d.pronoun?.role)
  }
  // querer — «много» можно («quiero mucho café»), «мало» — нет:
  // «quiero poco tiempo» ↔ «хочу мало времени» — бессмыслица (жалоба
  // «Su familia no quiere poco tiempo», «¿Tu niña quiere poco tiempo?»)
  if (verb.id === 'v-querer') {
    return dets.filter((d) => d.id !== 'd-poco')
  }
  if (QUANTITY_OBJ_VERBS.has(verb.id)) return dets
  return dets.filter((d) => !d.det?.quantity)
}

/** Мемоизация пула определителей дополнения: чистая функция статичных
 *  данных глагола, вызывается на каждую пару «глагол × существительное» */
const OBJ_DETS_CACHE = new Map<string, Word[]>()
function objDetsForVerb(verb: Word, detSet: 'subject' | 'object' | 'none'): Word[] {
  const key = `${verb.id}|${detSet}`
  let hit = OBJ_DETS_CACHE.get(key)
  if (!hit) {
    hit = objDetsForVerbCalc(verb, detSet)
    OBJ_DETS_CACHE.set(key, hit)
  }
  return hit
}

function countWords(words: Word[], known: Set<string>): number {
  let n = 0
  for (const w of words) if (known.has(w.id)) n++
  return n
}

/** Число способов заполнения одного юнита известными словами */
export function unitWays(unit: Unit, known: Set<string>, chosen: Fill): number {
  switch (unit.kind) {
    case 'free':
      return countWords(freeWords(unit, chosen), known)
    case 'np': {
      let ways = 0
      const blocked = demoBlocked(unit, chosen)
      for (const noun of unit.nouns) {
        if (unit.nounFilter && !unit.nounFilter(noun)) continue
        if (npNounBlocked(unit, noun, chosen)) continue
        if (npAdjBlocked(unit, noun, chosen)) continue
        if (!known.has(noun.id)) continue
        const numbers: GramNumber[] = unitNumbers(noun, unit.number)
        for (const num of numbers) {
          ways += npWaysPerNoun(unit, noun, num, known, blocked)
        }
      }
      return ways
    }
    case 'anchorDep': {
      let ways = 0
      for (const anchor of unit.anchors) {
        if (!known.has(anchor.id)) continue
        for (const dep of unit.deps) {
          if (known.has(dep.id) && unit.compat(anchor, dep)) ways++
        }
      }
      return ways
    }
    case 'verbPrep': {
      let ways = 0
      for (const verb of unit.verbs) {
        if (!known.has(verb.id) || !verb.verb?.withPrep) continue
        for (const prepId of verb.verb.withPrep) {
          const prep = tryWord(prepId)
          if (!prep || !known.has(prep.id)) continue
          ways += prepNounWays(prep, unit.nouns, known, unit.number, verb.id, unit.detFilter)
        }
      }
      return ways
    }
    case 'npDep': {
      let ways = 0
      for (const noun of unit.nouns) {
        if (!known.has(noun.id)) continue
        const depWays = unit.deps.filter((d) => known.has(d.id) && unit.compat(noun, d)).length
        if (depWays === 0) continue
        const numbers: GramNumber[] = unitNumbers(noun, unit.number)
        for (const num of numbers) {
          ways += npWaysPerNounFor(unit.detSet, unit.bareAuto, noun, num, known, false, unit.detFilter) * depWays
        }
      }
      return ways
    }
    case 'verbObj': {
      let ways = 0
      for (const verb of unit.verbs) {
        if (!known.has(verb.id)) continue
        ways += objNounWays(verb, unit, known, chosen)
      }
      return ways
    }
  }
}

/** Существительные, семантически совместимые с глаголом:
 *  белый список сочетаемости (collocations.ts) поверх грубых objClasses */
function verbCompatibleNouns(verb: Word, nouns: Word[]): Word[] {
  return verbObjAllowedNouns(verb, nouns)
}

/** Способы «определитель × прилагательное» без привязки к np-юниту.
 *  detFilter ограничивает определители (hay: только un/una/mucho/poco). */
function npWaysPerNounFor(
  detSet: 'subject' | 'object' | 'none',
  bareAuto: boolean,
  noun: Word,
  number: GramNumber,
  known: Set<string>,
  withAdj = false,
  detFilter?: (d: Word, noun?: Word) => boolean,
  detPool?: Word[],
  noBare = false,
): number {
  // прилагательные, совместимые с ЭТИМ существительным (белый список)
  const adjWays = withAdj ? countWords(compatibleAdjsOf(noun), known) : 1
  if (detSet === 'none') return adjWays
  let ways = 0
  for (const det of detPool ?? detWords(detSet)) {
    if (!known.has(det.id) || !detCompatible(det, noun, number)) continue
    if (detFilter && !detFilter(det, noun)) continue
    ways += det.det?.quantity ? 1 : adjWays
  }
  if (bareAuto && !noBare && bareAllowed(noun, number)) ways += adjWays
  return ways
}

/** Способы заполнения одной np-оси конкретным существительным (все числа) */
function npNounWays(unit: NPUnit, noun: Word, known: Set<string>, demoBlocked = false): number {
  const numbers: GramNumber[] = unitNumbers(noun, unit.number)
  let ways = 0
  for (const num of numbers) ways += npWaysPerNoun(unit, noun, num, known, demoBlocked)
  return ways
}

/** То же по id слова (для поправок прироста: слово может быть не существительным оси) */
function npNounWaysById(unit: NPUnit, wordId: string, known: Set<string>): number {
  const noun = unit.nouns.find((n) => n.id === wordId)
  if (!noun) return 0
  if (unit.nounFilter && !unit.nounFilter(noun)) return 0
  return npNounWays(unit, noun, known)
}

/** Способы заполнения дополнения ОДНИМ существительным для глагола
 *  (внутренний цикл objNounWays — выделен для точных дельт прироста) */
function objNounWaysForNoun(
  verb: Word,
  unit: VerbObjUnit,
  noun: Word,
  known: Set<string>,
  chosen: Fill = {},
  forceBlocked = false,
): number {
  const blocked = forceBlocked || demoBlocked(unit, chosen)
  let ways = 0
  const numbers: GramNumber[] = objNumbers(unit, verb, noun, chosen)
  for (const num of numbers) {
    ways += npWaysPerNounFor(
      unit.detSet,
      unit.bareAuto,
      noun,
      num,
      known,
      unit.withAdj,
      blocked ? (d: Word) => !isDemoDet(d) : undefined,
      objDetsForVerb(verb, unit.detSet),
      NO_BARE_OBJ_VERBS.has(verb.id),
    )
  }
  return ways
}

/** Способы заполнения дополнения для глагола */
function objNounWays(
  verb: Word,
  unit: VerbObjUnit,
  known: Set<string>,
  chosen: Fill = {},
  forceBlocked = false,
): number {
  let ways = 0
  for (const noun of verbCompatibleNouns(verb, unit.nouns)) {
    if (!known.has(noun.id)) continue
    ways += objNounWaysForNoun(verb, unit, noun, known, chosen, forceBlocked)
  }
  return ways
}

/** Способы заполнения существительного для конкретного предлога.
 *  detFilter ограничивает определители именной группы (родные — без un/una) */
function prepNounWays(
  prep: Word,
  nouns: Word[],
  known: Set<string>,
  number: GramNumber | 'any',
  verbId?: string,
  detFilter?: (d: Word, noun?: Word) => boolean,
): number {
  let ways = 0
  for (const noun of nouns) {
    if (!known.has(noun.id)) continue
    ways += prepNounWaysForNoun(prep, noun, known, number, verbId, detFilter)
  }
  return ways
}

/** Способы ОДНОГО существительного для предлога (определители × числа) —
 *  внутренний цикл prepNounWays, выделен для точных дельт прироста:
 *  раньше дельта нового существительного в verbPrep считалась +1,
 *  а реальные способы — «определители × числа» (приводило к расхождению
 *  аналитики с прямым пересчётом) */
function prepNounWaysForNoun(
  prep: Word,
  noun: Word,
  known: Set<string>,
  number: GramNumber | 'any',
  verbId?: string,
  detFilter?: (d: Word, noun?: Word) => boolean,
): number {
  if (!nounMatchesPrep(prep, noun, verbId)) return 0
  let ways = 0
  const numbers: GramNumber[] = unitNumbers(noun, number)
  for (const num of numbers) {
    // «без» — всегда без артикля («sin azúcar»), остальные — с определителем
    if (prep.id === 'prep-sin') {
      ways += 1
      continue
    }
    let w = compatibleDets(detWords('object'), noun, num, known)
      .filter((d) => !d.det?.quantity && (!detFilter || detFilter(d, noun))).length
    // «sobre + абстрактное» — тема без артикля: «hablar sobre música»;
    // остальные предлоги требуют определитель: «al trabajo», «de la comida»
    if (prep.id === 'prep-sobre' && noun.nounClass === 'abstract' && num === 'sg') w += 1
    ways += w
  }
  return ways
}

/** Подходит ли существительное к предлогу (класс + русская аннотация).
 *  Русский ключ падежа зависит от глагола: pensar en → «думаю о…» (sobre);
 *  проверяется именно тот ключ, по которому будет рендериться перевод.
 *  Плюс семантика: жить/работать — только свои места, точечные запреты. */
export function nounMatchesPrep(prep: Word, noun: Word, verbId?: string): boolean {
  if (!(prep.nounClasses ?? []).includes(noun.nounClass as never)) return false
  const deny = verbId ? VERB_PREP_NOUN_DENY[verbId]?.[prep.id] : undefined
  if (deny?.includes(noun.id)) return false
  // жить/работать — только естественные места («живу в ресторане» — нет)
  const placeOk = verbId ? VERB_PREP_PLACE_OK[verbId] : undefined
  if (placeOk && !placeOk.includes(noun.id)) return false
  // русская падежная аннотация обязательна (перевод без неё не собрать)
  const key = verbId ? verbPrepRuKey(verbId, prep.id) : prep.id.replace('prep-', '')
  return !!noun.ruCases?.[key as 'a']
}

/** Карта русских падежных ключей для связок глагол+предлог */
const VERB_PREP_RU: Record<string, Record<string, string>> = {
  'v-pensar': { 'prep-en': 'sobre' },
  // entrar en = направление ВНУТРЬ: «вхожу в школу», не «вхожу в школе»
  // (аудит предлогов: русское «en» места — предл. падеж, у entrar — вин.)
  'v-entrar': { 'prep-en': 'a' },
}

/** Русский ключ падежной аннотации для связки глагол+предлог */
export function verbPrepRuKey(verbId: string, prepId: string): string {
  return VERB_PREP_RU[verbId]?.[prepId] ?? prepId.replace('prep-', '')
}

function tryWord(id: string): Word | undefined {
  try {
    return getWord(id)
  } catch {
    return undefined
  }
}

// ============================================================
// 1. Подсчёт фраз шаблона
// ============================================================

/** Требования шаблона выполнены (все requires известны)? */
export function templateReady(t: Template, known: Set<string>): boolean {
  return t.requires.every((id) => known.has(id))
}

/** Пара np-осей с запретом одинаковых существительных (notSameNounAs);
 *  источник — np или npDep (сравнения: «Книга лучше фильма») */
function npExclusionPair(
  t: Template,
): { src: NPUnit | Extract<Unit, { kind: 'npDep' }>; dep: NPUnit; srcIdx: number; depIdx: number } | null {
  for (let i = 0; i < t.units.length; i++) {
    const u = t.units[i]!
    if (u.kind !== 'np' || !u.notSameNounAs) continue
    const srcIdx = t.units.findIndex(
      (x) =>
        ((x.kind === 'np' && x.role === u.notSameNounAs && !x.notSameNounAs) ||
          (x.kind === 'npDep' && x.role === u.notSameNounAs)),
    )
    if (srcIdx >= 0 && srcIdx !== i) {
      return {
        src: t.units[srcIdx] as NPUnit | Extract<Unit, { kind: 'npDep' }>,
        dep: u,
        srcIdx,
        depIdx: i,
      }
    }
  }
  return null
}

/** Пара «npDep с прилагательным + np с adjMatchAs» — второй член сравнения
 *  совместим не со всяким прилагательным, точный подсчёт — сумма по паре */
function npAdjPair(
  t: Template,
): { src: Extract<Unit, { kind: 'npDep' }>; dep: NPUnit; srcIdx: number; depIdx: number } | null {
  for (let i = 0; i < t.units.length; i++) {
    const u = t.units[i]!
    if (u.kind !== 'np' || !u.adjMatchAs) continue
    const srcIdx = t.units.findIndex(
      (x) => x.kind === 'npDep' && x.depRole === u.adjMatchAs,
    )
    if (srcIdx >= 0 && srcIdx !== i) {
      return { src: t.units[srcIdx] as Extract<Unit, { kind: 'npDep' }>, dep: u, srcIdx, depIdx: i }
    }
  }
  return null
}

/** Пара «подлежащее ↔ дополнение с согласованием числа» (matchNumberRole):
 *  число переносимого дополнения следует за числом подлежащего —
 *  произведение способов юнитов завышало бы счёт */
function numberTiePair(
  t: Template,
): { srcIdx: number; objIdx: number; obj: VerbObjUnit } | null {
  for (let i = 0; i < t.units.length; i++) {
    const u = t.units[i]!
    if (u.kind !== 'verbObj' || !u.matchNumberRole) continue
    const srcIdx = t.units.findIndex(
      (x) => (x.kind === 'np' || x.kind === 'free') && x.role === u.matchNumberRole,
    )
    if (srcIdx >= 0 && srcIdx !== i) return { srcIdx, objIdx: i, obj: u }
  }
  return null
}

/** Пара «определитель-источник → ось без указательных» (notDemonstrativeAs):
 *  «Этот кубинец ищет этого сына» исключены — точный подсчёт — сумма
 *  по паре с расщеплением определителей источника на указательные/нет.
 *  Оси с notSameNounAs/adjMatchAs считаются в своих обработчиках,
 *  с matchNumberRole — в tie-пути (там тоже расщепление) */
function demoExclusionPair(
  t: Template,
): {
  src: NPUnit | Extract<Unit, { kind: 'npDep' }>
  dep: NPUnit | VerbObjUnit
  srcIdx: number
  depIdx: number
} | null {
  for (let i = 0; i < t.units.length; i++) {
    const u = t.units[i]!
    if (u.kind !== 'np' && u.kind !== 'verbObj') continue
    if (!u.notDemonstrativeAs) continue
    if (u.kind === 'np' && (u.notSameNounAs || u.adjMatchAs)) continue
    if (u.kind === 'verbObj' && u.matchNumberRole) continue
    if (u.detSet === 'none') continue
    const srcIdx = t.units.findIndex(
      (x) => (x.kind === 'np' || x.kind === 'npDep') && x.role === u.notDemonstrativeAs && x.detSet !== 'none',
    )
    if (srcIdx >= 0 && srcIdx !== i) {
      return {
        src: t.units[srcIdx] as NPUnit | Extract<Unit, { kind: 'npDep' }>,
        dep: u as NPUnit | VerbObjUnit,
        srcIdx,
        depIdx: i,
      }
    }
  }
  return null
}

/** Есть ли в шаблоне запрет двух указательных (для выбора brute-force
 *  прироста: аналитика осей его не знает) */
function hasDemoRule(t: Template): boolean {
  return t.units.some((u) => {
    if (u.kind !== 'np' && u.kind !== 'verbObj') return false
    if (!u.notDemonstrativeAs) return false
    return t.units.some((x) => (x.kind === 'np' || x.kind === 'npDep') && x.role === u.notDemonstrativeAs)
  })
}

/**
 * Сколько фраз (с учётом вариантов) собирается из известных слов.
 * Аналитическая комбинаторика: произведение способов по юнитам × варианты.
 * Для пар-ограничений (запрет одинаковых существительных, совместимость
 * второго члена сравнения с прилагательным) — точная сумма по паре
 * (произведение завышало бы счёт: «Una maestra ve a la maestra»,
 * «машина быстрее рубашки» исключены).
 *
 * kinds — подмножество вариантов (фильтр «утвердительные/отрицания/
 * вопросы» на странице «Фразы»): считает только выбранные варианты;
 * без параметра — все варианты шаблона.
 */
export function countTemplate(t: Template, known: Set<string>, kinds?: readonly PhraseKind[]): number {
  if (!templateReady(t, known)) return 0
  const nKinds = kinds?.length ?? t.variants.length
  const adjPair = npAdjPair(t)
  if (adjPair) {
    const { src, dep, srcIdx, depIdx } = adjPair
    // свободная ось, зависящая от зависимого источника (degMatchAs —
    // «más/menos» сравнений: «menos» запрещён прилагательным с прямым
    // антонимом): её способы считаются ПО КАЖДОМУ прилагательному ниже
    const degIdx = t.units.findIndex(
      (u) => u.kind === 'free' && u.degMatchAs === dep.adjMatchAs,
    )
    const degUnit = degIdx >= 0
      ? (t.units[degIdx] as Extract<Unit, { kind: 'free' }>)
      : null
    let rest = nKinds
    for (let k = 0; k < t.units.length; k++) {
      if (k !== srcIdx && k !== depIdx && k !== degIdx) rest *= unitWays(t.units[k]!, known, {})
    }
    let sum = 0
    // запрет двух указательных на второй оси: расщепление определителей
    // источника — с указательным второй член только без este/ese (жалоба:
    // «этот автомобиль быстрее этой рубашки» не говорят)
    const demoOn = dep.notDemonstrativeAs === src.role
    for (const s of src.nouns) {
      if (!known.has(s.id)) continue
      // способы «определитель × число» для подлежащего (без зависимого)
      let waysS = 0
      let waysSDemo = 0
      for (const num of unitNumbers(s, src.number)) {
        waysS += npWaysPerNounFor(src.detSet, src.bareAuto, s, num, known, false, src.detFilter)
        if (demoOn) {
          waysSDemo += npWaysPerNounFor(
            src.detSet,
            src.bareAuto,
            s,
            num,
            known,
            false,
            (d) => (src.detFilter ? src.detFilter(d, s) : true) && isDemoDet(d),
          )
        }
      }
      if (waysS === 0) continue
      const adjs = src.deps.filter((d) => known.has(d.id) && src.compat(s, d))
      if (adjs.length === 0) continue
      // сумма ПО КАЖДОМУ прилагательному (не объединение): объект, совместимый
      // с двумя прилагательными, даёт два разных заполнения
      let adjFull = 0
      let adjNoDemo = 0
      for (const a of adjs) {
        // способы зависящей от прилагательного свободной оси («más/menos»):
        // «менее маленький» нет — у «pequeño» остаётся только «más»
        const degWays = degUnit
          ? freeWords(degUnit, { [src.depRole]: a } as Fill).filter((w) => known.has(w.id)).length
          : 1
        if (degWays === 0) continue
        let wDepFull = 0
        let wDepDemo = 0
        for (const o of dep.nouns) {
          if (dep.nounFilter && !dep.nounFilter(o)) continue
          if (dep.notSameNounAs && o.id === s.id) continue
          if (!known.has(o.id)) continue
          // объект должен уметь то же качество, что и подлежащее
          if (!adjSemCompatible(a, o)) continue
          const oFull = npNounWays(dep, o, known)
          wDepFull += oFull
          if (demoOn) wDepDemo += oFull - npNounWays(dep, o, known, true)
        }
        adjFull += degWays * wDepFull
        adjNoDemo += degWays * (wDepFull - wDepDemo)
      }
      if (adjFull === 0) continue
      // способы подлежащего без указательных × все определители дополнения
      // + подлежащее С указательным × дополнение без указательных
      sum += (waysS - waysSDemo) * adjFull + waysSDemo * adjNoDemo
    }
    return rest * sum
  }
  const pair = npExclusionPair(t)
  if (pair) {
    const { src, dep, srcIdx, depIdx } = pair
    let rest = nKinds
    for (let k = 0; k < t.units.length; k++) {
      if (k !== srcIdx && k !== depIdx) rest *= unitWays(t.units[k]!, known, {})
    }
    let sum = 0
    // запрет двух указательных на дополнении (notDemonstrativeAs):
    // расщепление определителей источника — с «этим кубинцем» сын
    // только без «этого» (жалоба пользователя).
    // wsNoDemo — способы источника БЕЗ указательных, wsDemoOnly — С ними
    const demoOn = dep.notDemonstrativeAs === src.role
    for (const s of src.nouns) {
      if (src.kind === 'np' && src.nounFilter && !src.nounFilter(s)) continue
      if (!known.has(s.id)) continue
      // зависимые npDep-источника (сравнения) умножают его способы
      const depWays = src.kind === 'npDep'
        ? src.deps.filter((d) => known.has(d.id) && src.compat(s, d)).length
        : 1
      if (depWays === 0) continue
      let wsFull = 0
      let wsNoDemo = 0
      for (const num of unitNumbers(s, src.number)) {
        wsFull +=
          (src.kind === 'np'
            ? npWaysPerNoun(src, s, num, known)
            : npWaysPerNounFor(src.detSet, src.bareAuto, s, num, known, false, src.detFilter)) * depWays
        if (demoOn) {
          wsNoDemo +=
            (src.kind === 'np'
              ? npWaysPerNoun(src, s, num, known, true)
              : npWaysPerNounFor(
                src.detSet,
                src.bareAuto,
                s,
                num,
                known,
                false,
                (d) => (src.detFilter ? src.detFilter(d, s) : true) && !isDemoDet(d),
              )) * depWays
        }
      }
      if (wsFull === 0) continue
      if (!demoOn) wsNoDemo = wsFull
      const wsDemoOnly = wsFull - wsNoDemo
      let wDepFull = 0
      let wDepDemo = 0
      for (const o of dep.nouns) {
        if (dep.nounFilter && !dep.nounFilter(o)) continue
        if (o.id === s.id) continue
        if (!known.has(o.id)) continue
        const oFull = npNounWays(dep, o, known)
        wDepFull += oFull
        if (demoOn) wDepDemo += oFull - npNounWays(dep, o, known, true)
      }
      sum += wsNoDemo * wDepFull + wsDemoOnly * (wDepFull - wDepDemo)
    }
    return rest * sum
  }
  const demoPair = demoExclusionPair(t)
  if (demoPair) {
    const { src, dep, srcIdx, depIdx } = demoPair
    let rest = nKinds
    for (let k = 0; k < t.units.length; k++) {
      if (k !== srcIdx && k !== depIdx) rest *= unitWays(t.units[k]!, known, {})
    }
    // способы дополнения: со всеми определителями и без указательных
    let depFull = 0
    let depNoDemo = 0
    if (dep.kind === 'np') {
      for (const o of dep.nouns) {
        if (dep.nounFilter && !dep.nounFilter(o)) continue
        if (!known.has(o.id)) continue
        depFull += npNounWays(dep, o, known)
        depNoDemo += npNounWays(dep, o, known, true)
      }
    } else {
      for (const verb of dep.verbs) {
        if (!known.has(verb.id)) continue
        depFull += objNounWays(verb, dep, known)
        depNoDemo += objNounWays(verb, dep, known, {}, true)
      }
    }
    let sum = 0
    if (src.kind === 'np') {
      for (const s of src.nouns) {
        if (src.nounFilter && !src.nounFilter(s)) continue
        if (!known.has(s.id)) continue
        const wsFull = npNounWays(src, s, known)
        if (wsFull === 0) continue
        // npNounWays(..., true) = способы БЕЗ указательных
        const wsNoDemo = npNounWays(src, s, known, true)
        const wsDemoOnly = wsFull - wsNoDemo
        sum += wsNoDemo * depFull + wsDemoOnly * depNoDemo
      }
    } else {
      // npDep-источник (сравнения): существительное × зависимый × определители
      for (const s of src.nouns) {
        if (!known.has(s.id)) continue
        const depWays = src.deps.filter((d) => known.has(d.id) && src.compat(s, d)).length
        if (depWays === 0) continue
        let wsFull = 0
        let wsDemo = 0
        for (const num of unitNumbers(s, src.number)) {
          wsFull += npWaysPerNounFor(src.detSet, src.bareAuto, s, num, known, false, src.detFilter) * depWays
          wsDemo +=
            npWaysPerNounFor(
              src.detSet,
              src.bareAuto,
              s,
              num,
              known,
              false,
              (d) => (src.detFilter ? src.detFilter(d, s) : true) && isDemoDet(d),
            ) * depWays
        }
        sum += (wsFull - wsDemo) * depFull + wsDemo * depNoDemo
      }
    }
    return rest * sum
  }
  const tie = numberTiePair(t)
  if (tie) {
    const { srcIdx, objIdx, obj } = tie
    let rest = nKinds
    for (let k = 0; k < t.units.length; k++) {
      if (k !== srcIdx && k !== objIdx) rest *= unitWays(t.units[k]!, known, {})
    }
    // запрет двух указательных на дополнении: расщепление и подлежащего
    // (с указательным), и дополнения (без указательных) — «Этот мужчина
    // несёт эту ручку» не генерируем (жалоба пользователя)
    const demoTie = !!obj.notDemonstrativeAs
    // Способы дополнения: несогласованные пары — константа (их число не
    // зависит от подлежащего), согласованные — по числу подлежащего
    // (у согласованной пары число юнита может быть и «sg» — она
    // перечисляется в ОБОИХ числах, какие есть у существительного)
    let objRest = 0
    let objRestNoDemo = 0
    const objAt: Record<GramNumber, number> = { sg: 0, pl: 0 }
    const objAtNoDemo: Record<GramNumber, number> = { sg: 0, pl: 0 }
    for (const verb of obj.verbs) {
      if (!known.has(verb.id)) continue
      for (const noun of verbCompatibleNouns(verb, obj.nouns)) {
        if (!known.has(noun.id)) continue
        const detPool = objDetsForVerb(verb, obj.detSet)
        const detPoolNoDemo = demoTie ? detPool.filter((d) => !isDemoDet(d)) : detPool
        const noBare = NO_BARE_OBJ_VERBS.has(verb.id)
        const perNum = (num: GramNumber, pool: Word[]) =>
          npWaysPerNounFor(obj.detSet, obj.bareAuto, noun, num, known, obj.withAdj, undefined, pool, noBare)
        if (obj.matchPairs && !obj.matchPairs.has(`${verb.id}|${noun.id}`)) {
          for (const num of unitNumbers(noun, obj.number)) {
            objRest += perNum(num, detPool)
            if (demoTie) objRestNoDemo += perNum(num, detPoolNoDemo)
          }
        } else {
          for (const num of unitNumbers(noun, 'any')) {
            objAt[num] += perNum(num, detPool)
            if (demoTie) objAtNoDemo[num] += perNum(num, detPoolNoDemo)
          }
        }
      }
    }
    // Способы подлежащего по числам: np — сумма по существительным,
    // свободная ось — местоимения (impliedNumber; без него — во все числа)
    const src = t.units[srcIdx]!
    let sum = 0
    if (src.kind === 'np' || src.kind === 'free') {
      let sNone = 0
      const sAt: Record<GramNumber, number> = { sg: 0, pl: 0 }
      const sAtNoDemo: Record<GramNumber, number> = { sg: 0, pl: 0 }
      if (src.kind === 'free') {
        for (const w of freeWords(src, {})) {
          if (!known.has(w.id)) continue
          const implied = w.pronoun?.impliedNumber
          if (implied === 'sg' || implied === 'pl') sAt[implied]++
          else sNone++
        }
      } else {
        for (const noun of src.nouns) {
          if (src.nounFilter && !src.nounFilter(noun)) continue
          if (!known.has(noun.id)) continue
          for (const num of unitNumbers(noun, src.number)) {
            sAt[num] += npWaysPerNoun(src, noun, num, known)
            if (demoTie) sAtNoDemo[num] += npWaysPerNoun(src, noun, num, known, true)
          }
        }
      }
      if (!demoTie) {
        const objFull = objRest + objAt.sg! + objAt.pl!
        sum = sNone * objFull + sAt.sg! * (objRest + objAt.sg!) + sAt.pl! * (objRest + objAt.pl!)
      } else {
        // подлежащее БЕЗ указательных (sAtNoDemo) → дополнение с любыми
        // определителями; подлежащее С указательным (sAt − sAtNoDemo) →
        // дополнение без указательных (objRestNoDemo/objAtNoDemo)
        const sDemoOnly: Record<GramNumber, number> = {
          sg: sAt.sg! - sAtNoDemo.sg!,
          pl: sAt.pl! - sAtNoDemo.pl!,
        }
        sum =
          sNone * (objRest + objAt.sg! + objAt.pl!) +
          sAtNoDemo.sg! * (objRest + objAt.sg!) +
          sAtNoDemo.pl! * (objRest + objAt.pl!) +
          sDemoOnly.sg! * (objRestNoDemo + objAtNoDemo.sg!) +
          sDemoOnly.pl! * (objRestNoDemo + objAtNoDemo.pl!)
      }
    } else {
      // Подлежащее не np/свободная ось — согласование не определено
      sum = unitWays(src, known, {}) * (objRest + objAt.sg! + objAt.pl!)
    }
    return rest * sum
  }
  let ways = 1
  const chosen: Fill = {}
  for (const unit of t.units) {
    ways *= unitWays(unit, known, chosen)
  }
  return ways * nKinds
}

// ============================================================
// 2. Проекции «выучишь X → +Y»
// ============================================================

/**
 * Пул кандидатов юнита: слова, чьё изучение может изменить число
 * способов юнита (сами слова осей + определители + прилагательные).
 */
function unitCandidateIds(unit: Unit): Set<string> {
  const ids = new Set<string>()
  switch (unit.kind) {
    case 'free':
      for (const w of freeWords(unit, {})) ids.add(w.id)
      break
    case 'np':
      for (const w of unit.nouns) ids.add(w.id)
      if (unit.detSet !== 'none') for (const d of detWords(unit.detSet)) ids.add(d.id)
      if (unit.withAdj) for (const a of allAdjectives) ids.add(a.id)
      break
    case 'npDep':
      for (const w of unit.nouns) ids.add(w.id)
      // зависимые тоже кандидаты: прирост «выучишь a-caro → +N фраз»
      // для сравнений (npDep deps) считался, но слово терялось из пулов
      for (const w of unit.deps) ids.add(w.id)
      if (unit.detSet !== 'none') for (const d of detWords(unit.detSet)) ids.add(d.id)
      break
    case 'verbObj':
      for (const w of unit.verbs) ids.add(w.id)
      for (const w of unit.nouns) ids.add(w.id)
      if (unit.detSet !== 'none') for (const d of detWords(unit.detSet)) ids.add(d.id)
      if (unit.withAdj) for (const a of allAdjectives) ids.add(a.id)
      break
    case 'verbPrep':
      for (const w of unit.verbs) ids.add(w.id)
      for (const w of unit.preps) ids.add(w.id)
      for (const w of unit.nouns) ids.add(w.id)
      break
    case 'anchorDep':
      for (const w of unit.anchors) ids.add(w.id)
      for (const w of unit.deps) ids.add(w.id)
      break
  }
  return ids
}

/** known + одно слово (копия множества — только для редких веток) */
function withExtra(known: Set<string>, id: string): Set<string> {
  const s = new Set<string>(known)
  s.add(id)
  return s
}

/** Способы пары «глагол + существительное» дополнения по числам:
 *  rest — несогласованные пары (сочетаются с любым подлежащим),
 *  sg/pl — пары согласования (число следует за подлежащим).
 *  Точная копия логики tie-ветки countTemplate — на ней держится
 *  и сам подсчёт, и аналитический прирост ниже.
 *  demoPool — «без указательных»-вариант (запрет двух указательных:
 *  подлежащее с «этим» сочетается с дополнением без este/ese) */
function objPairWays(
  obj: VerbObjUnit,
  verb: Word,
  noun: Word,
  known: Set<string>,
  demoPool = false,
): { rest: number; sg: number; pl: number } {
  let detPool = objDetsForVerb(verb, obj.detSet)
  if (demoPool) detPool = detPool.filter((d) => !isDemoDet(d))
  const noBare = NO_BARE_OBJ_VERBS.has(verb.id)
  const perNum = (num: GramNumber) =>
    npWaysPerNounFor(obj.detSet, obj.bareAuto, noun, num, known, obj.withAdj, undefined, detPool, noBare)
  const out = { rest: 0, sg: 0, pl: 0 }
  if (obj.matchPairs && !obj.matchPairs.has(`${verb.id}|${noun.id}`)) {
    for (const num of unitNumbers(noun, obj.number)) out.rest += perNum(num)
  } else {
    for (const num of unitNumbers(noun, 'any')) out[num] += perNum(num)
  }
  return out
}

/**
 * Аналитический прирост для шаблонов с парой согласования числа
 * (matchNumberRole). Подсчёт tie-шаблона билинеен в векторе способов
 * подлежащего (sNone, sAt.sg, sAt.pl) и векторе дополнения
 * (objRest, objAt.sg, objAt.pl): count = rest × F(S, O), где
 * F = sNone·objFull + sAt.sg·(objRest + objAt.sg) + sAt.pl·(objRest + objAt.pl),
 * objFull = objRest + objAt.sg + objAt.pl.
 * При запрете двух указательных (notDemonstrativeAs) форма та же,
 * но компоненты расщеплены: подлежащее «без указательных / только
 * с ними» × дополнение «все определители / без указательных» —
 * 5-компонентная билинейная форма (зеркало tie-ветки countTemplate).
 * Изучение слова w сдвигает вектор одной оси (или обеих — если слово
 * входит в обе), и прирост считается по дельтам без пересчёта
 * count(S∪{w}) на копии множества: brute-force путь стоил ~250 мс
 * на шаблон (пересчёт всего шаблона на каждый из ~800 кандидатов),
 * из-за чего страница «Слова» (60 × opportunityFor) блокировала
 * UI на десятки секунд. Прирост остальных юнитов — по дельте способов
 * самого юнита; перекрёстный член dS·M·dO той же билинейной формы —
 * для слов, входящих в обе оси.
 */
function tieGains(
  t: Template,
  known: Set<string>,
  tie: { srcIdx: number; objIdx: number; obj: VerbObjUnit },
): Map<string, number> {
  const result = new Map<string, number>()
  const add = (id: string, g: number): void => {
    if (g > 0) result.set(id, (result.get(id) ?? 0) + g)
  }
  const { srcIdx, objIdx, obj } = tie
  const srcUnit = t.units[srcIdx]!
  // Запрет двух указательных: расщепление векторов — «подлежащее без
  // указательных → дополнение с любыми определителями; подлежащее
  // с указательным → дополнение без указательных» (tie-ветка countTemplate)
  const demoTie = !!obj.notDemonstrativeAs

  // Способы «остальных» юнитов и их пулы кандидатов
  const others = new Map<number, { ways: number; ids: Set<string> }>()
  let restAll = t.variants.length
  for (let k = 0; k < t.units.length; k++) {
    if (k === srcIdx || k === objIdx) continue
    const u = t.units[k]!
    const ways = unitWays(u, known, {})
    restAll *= ways
    others.set(k, { ways, ids: unitCandidateIds(u) })
  }

  const srcIsFree = srcUnit.kind === 'free'
  const srcIsNp = srcUnit.kind === 'np'

  // Мемоизация на вызов: контекст глагола (пул определителей, запрет
  // «голой» формы, совместимые существительные), способы пары
  // «глагол × существительное», id-множества осей. Без них дельты
  // пересчитывали одни и те же коллокации на каждого кандидата —
  // именно это оставляло tie-шаблоны в сотнях миллисекунд.
  const verbCtxCache = new Map<string, { detPool: Word[]; detPoolIds: Set<string>; noBare: boolean; compat: Word[]; compatIds: Set<string> }>()
  const verbCtx = (verb: Word) => {
    let c = verbCtxCache.get(verb.id)
    if (!c) {
      const detPool = objDetsForVerb(verb, obj.detSet)
      const compat = verbCompatibleNouns(verb, obj.nouns)
      c = {
        detPool,
        detPoolIds: new Set(detPool.map((d) => d.id)),
        noBare: NO_BARE_OBJ_VERBS.has(verb.id),
        compat,
        compatIds: new Set(compat.map((n) => n.id)),
      }
      verbCtxCache.set(verb.id, c)
    }
    return c
  }
  const pairWaysCache = new Map<string, { rest: number; sg: number; pl: number; restND: number; sgND: number; plND: number }>()
  const pairWays = (verb: Word, noun: Word) => {
    const key = `${verb.id}|${noun.id}`
    let w = pairWaysCache.get(key)
    if (!w) {
      const full = objPairWays(obj, verb, noun, known)
      // «без указательных»-вариант — только при demoTie (иначе не нужен)
      const nd = demoTie ? objPairWays(obj, verb, noun, known, true) : { rest: 0, sg: 0, pl: 0 }
      w = { rest: full.rest, sg: full.sg, pl: full.pl, restND: nd.rest, sgND: nd.sg, plND: nd.pl }
      pairWaysCache.set(key, w)
    }
    return w
  }
  const isAdj = (w: Word): boolean => {
    if (!adjIdCache) adjIdCache = new Set(allAdjectives.map((a) => a.id))
    return adjIdCache.has(w.id)
  }
  const objVerbIds = new Set(obj.verbs.map((v) => v.id))
  const objNounIds = new Set(obj.nouns.map((n) => n.id))
  const subjNounIds = srcIsNp ? new Set(srcUnit.nouns.map((n) => n.id)) : new Set<string>()
  const subjDetIds = srcIsNp && srcUnit.detSet !== 'none' ? new Set(detWords(srcUnit.detSet).map((d) => d.id)) : new Set<string>()
  const objDetIds = obj.detSet !== 'none' ? new Set(detWords(obj.detSet).map((d) => d.id)) : new Set<string>()

  // Вектор дополнения — как в countTemplate (tie-ветка);
  // ND-компоненты — «без указательных» (только при demoTie)
  let objRest = 0
  const objAt: Record<GramNumber, number> = { sg: 0, pl: 0 }
  let objRestND = 0
  const objAtND: Record<GramNumber, number> = { sg: 0, pl: 0 }
  for (const verb of obj.verbs) {
    if (!known.has(verb.id)) continue
    const { compat } = verbCtx(verb)
    for (const noun of compat) {
      if (!known.has(noun.id)) continue
      const w = pairWays(verb, noun)
      objRest += w.rest
      objAt.sg! += w.sg
      objAt.pl! += w.pl
      if (demoTie) {
        objRestND += w.restND
        objAtND.sg! += w.sgND
        objAtND.pl! += w.plND
      }
    }
  }

  // Вектор подлежащего
  let sNone = 0
  const sAt: Record<GramNumber, number> = { sg: 0, pl: 0 }
  // «без указательных»-компонента (как sAtNoDemo в countTemplate:
  // заполняется ТОЛЬКО для np-подлежащего — свободная ось не расщепляется,
  // её способы целиком попадают в «демо»-компоненту sDemoOnly = sAt − 0)
  const sAtND: Record<GramNumber, number> = { sg: 0, pl: 0 }
  let subjectTotal = -1 // подлежащее не np/free: плоская сумма способов
  if (srcIsFree) {
    for (const w of freeWords(srcUnit, {})) {
      if (!known.has(w.id)) continue
      const implied = w.pronoun?.impliedNumber
      if (implied === 'sg' || implied === 'pl') sAt[implied]!++
      else sNone++
    }
  } else if (srcIsNp) {
    const nu = srcUnit
    for (const noun of nu.nouns) {
      if (nu.nounFilter && !nu.nounFilter(noun)) continue
      if (!known.has(noun.id)) continue
      for (const num of unitNumbers(noun, nu.number)) {
        sAt[num]! += npWaysPerNoun(nu, noun, num, known)
        if (demoTie) sAtND[num]! += npWaysPerNoun(nu, noun, num, known, true)
      }
    }
  } else {
    subjectTotal = unitWays(srcUnit, known, {})
  }
  const objFull = objRest + objAt.sg! + objAt.pl!
  // «только с указательными»-компонента подлежащего
  const sD: Record<GramNumber, number> = {
    sg: sAt.sg! - sAtND.sg!,
    pl: sAt.pl! - sAtND.pl!,
  }
  const sum0 =
    subjectTotal >= 0
      ? subjectTotal * objFull
      : demoTie
        ? // подлежащее БЕЗ указательных → дополнение с любыми
          // определителями; подлежащее С указательным → дополнение
          // без указательных (строки tie-ветки countTemplate)
          sNone * objFull +
          sAtND.sg! * (objRest + objAt.sg!) +
          sAtND.pl! * (objRest + objAt.pl!) +
          sD.sg * (objRestND + objAtND.sg!) +
          sD.pl * (objRestND + objAtND.pl!)
        : sNone * objFull + sAt.sg! * (objRest + objAt.sg!) + sAt.pl! * (objRest + objAt.pl!)
  const sSum = sNone + sAt.sg! + sAt.pl!

  // Дельта вектора подлежащего от слова w (0 — если w не в оси);
  // sgND/plND — «без указательных», sgD/plD — «только с указательными»
  // (при demoTie=false все способы попадают в ND-компоненты)
  const subjectDelta = (w: Word): { none: number; sgND: number; plND: number; sgD: number; plD: number; total: number } => {
    const d = { none: 0, sgND: 0, plND: 0, sgD: 0, plD: 0, total: 0 }
    if (srcIsFree) {
      const fu = srcUnit
      if (!freeWords(fu, {}).some((x) => x.id === w.id)) return d
      const implied = w.pronoun?.impliedNumber
      // зеркала countTemplate: свободная ось не расщепляется — при demoTie
      // местоимение с числом попадает в «демо»-компоненту (sAtNoDemo не растёт)
      if (implied === 'sg' || implied === 'pl') {
        if (demoTie) d[implied === 'sg' ? 'sgD' : 'plD'] = 1
        else d[implied === 'sg' ? 'sgND' : 'plND'] = 1
      } else d.none = 1
      return d
    }
    if (srcIsNp) {
      const nu = srcUnit
      const noun = subjNounIds.has(w.id) ? nu.nouns.find((n) => n.id === w.id)! : undefined
      if (noun && (!nu.nounFilter || nu.nounFilter(noun))) {
        for (const num of unitNumbers(noun, nu.number)) {
          const full = npWaysPerNoun(nu, noun, num, known)
          if (demoTie) {
            const nd = npWaysPerNoun(nu, noun, num, known, true)
            d[num === 'sg' ? 'sgND' : 'plND'] += nd
            d[num === 'sg' ? 'sgD' : 'plD'] += full - nd
          } else {
            d[num === 'sg' ? 'sgND' : 'plND'] += full
          }
        }
      }
      // определитель подлежащего: Σ по известным существительным оси
      if (subjDetIds.has(w.id)) {
        for (const noun of nu.nouns) {
          if (nu.nounFilter && !nu.nounFilter(noun)) continue
          if (!known.has(noun.id)) continue
          for (const num of unitNumbers(noun, nu.number)) {
            if (!detCompatible(w, noun, num)) continue
            if (nu.detFilter && !nu.detFilter(w, noun)) continue
            const contrib = w.det?.quantity ? 1 : npAdjWays(nu, noun, known)
            // указательный определитель — в «демо»-компоненту: подлежащее
            // с «этим» сочетается только с дополнением без указательных
            if (demoTie && isDemoDet(w)) d[num === 'sg' ? 'sgD' : 'plD'] += contrib
            else d[num === 'sg' ? 'sgND' : 'plND'] += contrib
          }
        }
      }
      // прилагательное подлежащего: Σ по известным существительным оси;
      // слоты — не-quantity определители + «голая» форма, расщеплённые
      // на «без указательных»/«с указательными» (зеркало detsCountAdj +
      // npWaysPerNounFor с demoBlocked)
      if (nu.withAdj && nu.detSet !== 'none' && isAdj(w)) {
        for (const noun of nu.nouns) {
          if (nu.nounFilter && !nu.nounFilter(noun)) continue
          if (!known.has(noun.id) || !adjCompatible(w, noun)) continue
          for (const num of unitNumbers(noun, nu.number)) {
            let ndSlots = 0
            let dSlots = 0
            for (const det of detWords(nu.detSet)) {
              if (!known.has(det.id) || det.det?.quantity) continue
              if (!detCompatible(det, noun, num)) continue
              if (nu.detFilter && !nu.detFilter(det, noun)) continue
              if (demoTie && isDemoDet(det)) dSlots++
              else ndSlots++
            }
            if (nu.bareAuto && bareAllowed(noun, num)) ndSlots++
            d[num === 'sg' ? 'sgND' : 'plND'] += ndSlots
            d[num === 'sg' ? 'sgD' : 'plD'] += dSlots
          }
        }
      }
      return d
    }
    // подлежащее не np/free: дельта плоской суммы способов юнита
    d.total = unitWays(srcUnit, withExtra(known, w.id), {}) - subjectTotal
    return d
  }

  // Дельта вектора дополнения от слова w (0 — если w не в оси);
  // ND-компоненты — «без указательных» (заполняются только при demoTie)
  const objectDelta = (w: Word): { rest: number; sg: number; pl: number; restND: number; sgND: number; plND: number } => {
    const d = { rest: 0, sg: 0, pl: 0, restND: 0, sgND: 0, plND: 0 }
    // глагол дополнения: новые пары со всеми известными существительными
    if (objVerbIds.has(w.id)) {
      const verb = obj.verbs.find((v) => v.id === w.id)!
      const { compat } = verbCtx(verb)
      for (const noun of compat) {
        if (!known.has(noun.id)) continue
        const pw = pairWays(verb, noun)
        d.rest += pw.rest
        d.sg += pw.sg
        d.pl += pw.pl
        if (demoTie) {
          d.restND += pw.restND
          d.sgND += pw.sgND
          d.plND += pw.plND
        }
      }
      return d
    }
    // существительное дополнения: новые пары со всеми известными глаголами
    if (objNounIds.has(w.id)) {
      for (const v of obj.verbs) {
        if (!known.has(v.id)) continue
        if (!verbCtx(v).compatIds.has(w.id)) continue
        const pw = pairWays(v, w)
        d.rest += pw.rest
        d.sg += pw.sg
        d.pl += pw.pl
        if (demoTie) {
          d.restND += pw.restND
          d.sgND += pw.sgND
          d.plND += pw.plND
        }
      }
      return d
    }
    // определитель дополнения: Σ по известным парам «глагол × существительное»
    if (objDetIds.has(w.id)) {
      for (const v of obj.verbs) {
        if (!known.has(v.id)) continue
        const ctx = verbCtx(v)
        if (!ctx.detPoolIds.has(w.id)) continue
        for (const noun of ctx.compat) {
          if (!known.has(noun.id)) continue
          const adjWays = obj.withAdj ? countWords(compatibleAdjsOf(noun), known) : 1
          const unmatched = !!obj.matchPairs && !obj.matchPairs.has(`${v.id}|${noun.id}`)
          const numbers = unmatched ? unitNumbers(noun, obj.number) : unitNumbers(noun, 'any')
          for (const num of numbers) {
            if (!detCompatible(w, noun, num)) continue
            const contrib = w.det?.quantity ? 1 : adjWays
            if (unmatched) d.rest += contrib
            else d[num] += contrib
            // ND-вариант: указательные определители дополнения пулом исключены —
            // прирост только у не-указательных
            if (demoTie && !isDemoDet(w)) {
              if (unmatched) d.restND += contrib
              else d[num === 'sg' ? 'sgND' : 'plND'] += contrib
            }
          }
        }
      }
      return d
    }
    // прилагательное дополнения: прирастает число «слотов», с которыми
    // сочетается прилагательное — не-quantity определители + «голая» форма
    // (npWaysPerNounFor: non-quantity det × adjWays + bare × adjWays —
    // adjWays растёт на 1, значит слот даёт +1 каждый);
    // ND-слоты считаются по пулу без указательных
    if (obj.withAdj && isAdj(w)) {
      for (const v of obj.verbs) {
        if (!known.has(v.id)) continue
        const ctx = verbCtx(v)
        const detPoolND = demoTie ? ctx.detPool.filter((det) => !isDemoDet(det)) : ctx.detPool
        for (const noun of ctx.compat) {
          if (!known.has(noun.id) || !adjCompatible(w, noun)) continue
          const unmatched = !!obj.matchPairs && !obj.matchPairs.has(`${v.id}|${noun.id}`)
          const numbers = unmatched ? unitNumbers(noun, obj.number) : unitNumbers(noun, 'any')
          for (const num of numbers) {
            let slots = 0
            let slotsND = 0
            for (const det of ctx.detPool) {
              if (!known.has(det.id) || det.det?.quantity) continue
              if (detCompatible(det, noun, num)) slots++
            }
            if (demoTie) {
              for (const det of detPoolND) {
                if (!known.has(det.id) || det.det?.quantity) continue
                if (detCompatible(det, noun, num)) slotsND++
              }
            }
            if (obj.bareAuto && !ctx.noBare && bareAllowed(noun, num)) {
              slots++
              if (demoTie) slotsND++ // «голая» форма — не указательная: в ND тоже
            }
            if (unmatched) {
              d.rest += slots
              if (demoTie) d.restND += slotsND
            } else {
              d[num] += slots
              if (demoTie) d[num === 'sg' ? 'sgND' : 'plND'] += slotsND
            }
          }
        }
      }
      return d
    }
    return d
  }

  // Кандидаты: пулы обеих осей + пулы остальных юнитов
  const candidates = new Set<string>()
  for (const [, o] of others) for (const id of o.ids) candidates.add(id)
  if (srcIsFree) {
    for (const w of freeWords(srcUnit, {})) candidates.add(w.id)
  } else if (srcIsNp) {
    const nu = srcUnit
    for (const n of nu.nouns) candidates.add(n.id)
    if (nu.detSet !== 'none') for (const d of detWords(nu.detSet)) candidates.add(d.id)
    if (nu.withAdj) for (const a of allAdjectives) candidates.add(a.id)
  } else {
    for (const id of unitCandidateIds(srcUnit)) candidates.add(id)
  }
  for (const v of obj.verbs) candidates.add(v.id)
  for (const n of obj.nouns) candidates.add(n.id)
  if (obj.detSet !== 'none') for (const d of detWords(obj.detSet)) candidates.add(d.id)
  if (obj.withAdj) for (const a of allAdjectives) candidates.add(a.id)

  for (const id of candidates) {
    if (known.has(id)) continue
    const w = tryWord(id)
    if (!w) continue
    const ds = subjectDelta(w)
    const dobj = objectDelta(w)
    // Дельта суммы F по осям (+ перекрёстный член для слов обеих осей)
    let df: number
    if (subjectTotal >= 0) {
      const dObjFull = dobj.rest + dobj.sg + dobj.pl
      df = ds.total * objFull + subjectTotal * dObjFull + ds.total * dObjFull
    } else if (demoTie) {
      // Производная 5-компонентной билинейной формы sum0:
      // ΔF = ΔS·O + S·ΔO + ΔS·ΔO по расщеплённым компонентам
      const dObjFull = dobj.rest + dobj.sg + dobj.pl
      const dObjFullND = dobj.restND + dobj.sgND + dobj.plND
      df =
        ds.none * objFull +
        ds.sgND * (objRest + objAt.sg!) +
        ds.plND * (objRest + objAt.pl!) +
        ds.sgD * (objRestND + objAtND.sg!) +
        ds.plD * (objRestND + objAtND.pl!) +
        dobj.rest * (sNone + sAtND.sg! + sAtND.pl!) +
        dobj.sg * (sNone + sAtND.sg!) +
        dobj.pl * (sNone + sAtND.pl!) +
        dobj.restND * (sD.sg + sD.pl) +
        dobj.sgND * sD.sg +
        dobj.plND * sD.pl +
        ds.none * dObjFull +
        ds.sgND * (dobj.rest + dobj.sg) +
        ds.plND * (dobj.rest + dobj.pl) +
        ds.sgD * (dobj.restND + dobj.sgND) +
        ds.plD * (dobj.restND + dobj.plND)
    } else {
      df =
        ds.none * objFull +
        ds.sgND * (objRest + objAt.sg!) +
        ds.plND * (objRest + objAt.pl!) +
        dobj.rest * sSum +
        dobj.sg * (sNone + sAt.sg!) +
        dobj.pl * (sNone + sAt.pl!) +
        ds.none * (dobj.rest + dobj.sg + dobj.pl) +
        ds.sgND * (dobj.rest + dobj.sg) +
        ds.plND * (dobj.rest + dobj.pl)
    }
    let gain = restAll * df
    // Остальные юниты: дельта способов самого юнита × произведение прочих
    for (const [k, o] of others) {
      if (!o.ids.has(id)) continue
      const ways1 = unitWays(t.units[k]!, withExtra(known, id), {})
      const dw = ways1 - o.ways
      if (dw === 0) continue
      let factor = t.variants.length
      for (const [k2, o2] of others) if (k2 !== k) factor *= o2.ways
      gain += factor * dw * sum0
    }
    add(id, gain)
  }
  return result
}

/**
 * Аналитический прирост для шаблона с парой «np-подлежащее +
 * verbObj-дополнение» и запретом двух указательных (notDemonstrativeAs
 * на дополнении, без согласования числа) — демо-ветка countTemplate:
 * count = rest × Σ_s [wsNoDemo(s) × depFull + wsDemoOnly(s) × depNoDemo],
 * где depFull/depNoDemo — способы дополнения со всеми определителями
 * и без указательных. Форма билинейна в (SND, SD) × (DF, DN) — прирост
 * по дельтам компонент с перекрёстным членом для слов обеих осей.
 * Заменяет брутфорс (~600 пересчётов countTemplate на состав известных
 * слов = секунды блокировки страниц уроков/слов после волны B1).
 */
function demoPairGains(
  t: Template,
  known: Set<string>,
  pair: { src: Extract<Unit, { kind: 'np' }>; dep: VerbObjUnit; srcIdx: number; depIdx: number },
): Map<string, number> {
  const result = new Map<string, number>()
  const add = (id: string, g: number): void => {
    if (g > 0) result.set(id, (result.get(id) ?? 0) + g)
  }
  const { src, dep, srcIdx, depIdx } = pair

  // Способы «остальных» юнитов и их пулы кандидатов
  const others = new Map<number, { ways: number; ids: Set<string> }>()
  let restAll = t.variants.length
  for (let k = 0; k < t.units.length; k++) {
    if (k === srcIdx || k === depIdx) continue
    const u = t.units[k]!
    const ways = unitWays(u, known, {})
    restAll *= ways
    others.set(k, { ways, ids: unitCandidateIds(u) })
  }

  // Способы дополнения: со всеми определителями и без указательных
  let depFull = 0
  let depNoDemo = 0
  for (const verb of dep.verbs) {
    if (!known.has(verb.id)) continue
    depFull += objNounWays(verb, dep, known)
    depNoDemo += objNounWays(verb, dep, known, {}, true)
  }
  // Расщепление способов подлежащего: без указательных / только с ними
  let snd = 0
  let sd = 0
  for (const s of src.nouns) {
    if (src.nounFilter && !src.nounFilter(s)) continue
    if (!known.has(s.id)) continue
    const full = npNounWays(src, s, known)
    if (full === 0) continue
    const noDemo = npNounWays(src, s, known, true)
    snd += noDemo
    sd += full - noDemo
  }
  const sum0 = snd * depFull + sd * depNoDemo

  const isAdj = (w: Word): boolean => {
    if (!adjIdCache) adjIdCache = new Set(allAdjectives.map((a) => a.id))
    return adjIdCache.has(w.id)
  }

  // Мемоизация контекста глагола дополнения — как в tieGains
  const verbCtxCache = new Map<string, { detPool: Word[]; detPoolIds: Set<string>; noBare: boolean; compat: Word[] }>()
  const verbCtx = (verb: Word) => {
    let c = verbCtxCache.get(verb.id)
    if (!c) {
      c = {
        detPool: objDetsForVerb(verb, dep.detSet),
        detPoolIds: new Set(objDetsForVerb(verb, dep.detSet).map((d) => d.id)),
        noBare: NO_BARE_OBJ_VERBS.has(verb.id),
        compat: verbCompatibleNouns(verb, dep.nouns),
      }
      verbCtxCache.set(verb.id, c)
    }
    return c
  }

  const srcNounIds = new Set(src.nouns.map((n) => n.id))
  const srcDetIds = src.detSet !== 'none' ? new Set(detWords(src.detSet).map((d) => d.id)) : new Set<string>()
  const depVerbIds = new Set(dep.verbs.map((v) => v.id))
  const depNounIds = new Set(dep.nouns.map((n) => n.id))
  const depDetIds = dep.detSet !== 'none' ? new Set(detWords(dep.detSet).map((d) => d.id)) : new Set<string>()

  // Дельта (SND, SD) от слова подлежащей оси
  const subjectDelta = (w: Word): { snd: number; sd: number } => {
    let dSnd = 0
    let dSd = 0
    const noun = srcNounIds.has(w.id) ? src.nouns.find((n) => n.id === w.id) : undefined
    if (noun && (!src.nounFilter || src.nounFilter(noun))) {
      const full = npNounWays(src, noun, known)
      const noDemo = npNounWays(src, noun, known, true)
      dSnd += noDemo
      dSd += full - noDemo
    }
    // определитель подлежащего: Σ по известным существительным оси
    if (srcDetIds.has(w.id)) {
      for (const s of src.nouns) {
        if (src.nounFilter && !src.nounFilter(s)) continue
        if (!known.has(s.id)) continue
        for (const num of unitNumbers(s, src.number)) {
          if (!detCompatible(w, s, num)) continue
          if (src.detFilter && !src.detFilter(w, s)) continue
          const contrib = w.det?.quantity ? 1 : npAdjWays(src, s, known)
          // указательный определитель — только в «демо»-компоненту
          if (isDemoDet(w)) dSd += contrib
          else dSnd += contrib
        }
      }
    }
    // прилагательное подлежащего: слоты «не-quantity определители + голая
    // форма», расщеплённые на «без указательных»/«с указательными»
    if (src.withAdj && src.detSet !== 'none' && isAdj(w)) {
      for (const s of src.nouns) {
        if (src.nounFilter && !src.nounFilter(s)) continue
        if (!known.has(s.id) || !adjCompatible(w, s)) continue
        for (const num of unitNumbers(s, src.number)) {
          let ndSlots = 0
          let dSlots = 0
          for (const det of detWords(src.detSet)) {
            if (!known.has(det.id) || det.det?.quantity) continue
            if (!detCompatible(det, s, num)) continue
            if (src.detFilter && !src.detFilter(det, s)) continue
            if (isDemoDet(det)) dSlots++
            else ndSlots++
          }
          if (src.bareAuto && bareAllowed(s, num)) ndSlots++
          dSnd += ndSlots
          dSd += dSlots
        }
      }
    }
    return { snd: dSnd, sd: dSd }
  }

  // Дельта (DF, DN) от слова дополнения
  const depDelta = (w: Word): { dFull: number; dND: number } => {
    let dFull = 0
    let dND = 0
    // глагол: objNounWays не зависит от известности самого глагола
    if (depVerbIds.has(w.id)) {
      const verb = dep.verbs.find((v) => v.id === w.id)!
      return { dFull: objNounWays(verb, dep, known), dND: objNounWays(verb, dep, known, {}, true) }
    }
    // существительное: новые пары со всеми известными глаголами
    if (depNounIds.has(w.id)) {
      for (const v of dep.verbs) {
        if (!known.has(v.id)) continue
        if (!verbCtx(v).compat.some((n) => n.id === w.id)) continue
        dFull += objNounWaysForNoun(v, dep, w, known)
        dND += objNounWaysForNoun(v, dep, w, known, {}, true)
      }
      return { dFull, dND }
    }
    // определитель дополнения: Σ по известным парам «глагол × существительное»;
    // ND-вариант: указательные определители пулом исключены
    if (depDetIds.has(w.id)) {
      for (const v of dep.verbs) {
        if (!known.has(v.id)) continue
        const ctx = verbCtx(v)
        if (!ctx.detPoolIds.has(w.id)) continue
        for (const noun of ctx.compat) {
          if (!known.has(noun.id)) continue
          const adjWays = dep.withAdj ? countWords(compatibleAdjsOf(noun), known) : 1
          for (const num of unitNumbers(noun, dep.number)) {
            if (!detCompatible(w, noun, num)) continue
            const contrib = w.det?.quantity ? 1 : adjWays
            dFull += contrib
            if (!isDemoDet(w)) dND += contrib
          }
        }
      }
      return { dFull, dND }
    }
    // прилагательное дополнения: слоты «не-quantity определители + голая форма»;
    // ND-слоты — по пулу без указательных
    if (dep.withAdj && isAdj(w)) {
      for (const v of dep.verbs) {
        if (!known.has(v.id)) continue
        const ctx = verbCtx(v)
        const detPoolND = ctx.detPool.filter((d) => !isDemoDet(d))
        for (const noun of ctx.compat) {
          if (!known.has(noun.id) || !adjCompatible(w, noun)) continue
          for (const num of unitNumbers(noun, dep.number)) {
            let slots = 0
            let slotsND = 0
            for (const det of ctx.detPool) {
              if (!known.has(det.id) || det.det?.quantity) continue
              if (detCompatible(det, noun, num)) slots++
            }
            for (const det of detPoolND) {
              if (!known.has(det.id) || det.det?.quantity) continue
              if (detCompatible(det, noun, num)) slotsND++
            }
            if (dep.bareAuto && !ctx.noBare && bareAllowed(noun, num)) {
              slots++
              slotsND++
            }
            dFull += slots
            dND += slotsND
          }
        }
      }
      return { dFull, dND }
    }
    return { dFull, dND }
  }

  // Кандидаты: пулы обеих осей + пулы остальных юнитов
  const candidates = new Set<string>()
  for (const [, o] of others) for (const id of o.ids) candidates.add(id)
  for (const n of src.nouns) candidates.add(n.id)
  if (src.detSet !== 'none') for (const d of detWords(src.detSet)) candidates.add(d.id)
  if (src.withAdj) for (const a of allAdjectives) candidates.add(a.id)
  for (const v of dep.verbs) candidates.add(v.id)
  for (const n of dep.nouns) candidates.add(n.id)
  if (dep.detSet !== 'none') for (const d of detWords(dep.detSet)) candidates.add(d.id)
  if (dep.withAdj) for (const a of allAdjectives) candidates.add(a.id)

  for (const id of candidates) {
    if (known.has(id)) continue
    const w = tryWord(id)
    if (!w) continue
    const ds = subjectDelta(w)
    const dobj = depDelta(w)
    // ΔF = ΔS·D + S·ΔD + ΔS·ΔD (билинейная форма двух компонент)
    const df =
      ds.snd * depFull +
      ds.sd * depNoDemo +
      snd * dobj.dFull +
      sd * dobj.dND +
      ds.snd * dobj.dFull +
      ds.sd * dobj.dND
    let gain = restAll * df
    // Остальные юниты: дельта способов самого юнита × произведение прочих
    for (const [k, o] of others) {
      if (!o.ids.has(id)) continue
      const ways1 = unitWays(t.units[k]!, withExtra(known, id), {})
      const dw = ways1 - o.ways
      if (dw === 0) continue
      let factor = t.variants.length
      for (const [k2, o2] of others) if (k2 !== k) factor *= o2.ways
      gain += factor * dw * sum0
    }
    add(id, gain)
  }
  return result
}

/** Точный перебор прироста от countTemplate: дёшево для простых
 *  шаблонов (малые пулы, быстрый подсчёт), ноль риска расхождения */
function bruteGainsFor(t: Template, known: Set<string>): Map<string, number> {
  const candidates = new Set<string>()
  for (const u of t.units) for (const id of unitCandidateIds(u)) candidates.add(id)
  const base = countTemplate(t, known)
  const out = new Map<string, number>()
  for (const id of candidates) {
    if (known.has(id)) continue
    const g = countTemplate(t, withExtra(known, id)) - base
    if (g > 0) out.set(id, g)
  }
  return out
}

/**
 * Прирост фраз по каждому слову: сколько фраз добавит изучение слова.
 * Возвращает Map<wordId, count>. Слова, не входящие в шаблон, дают 0.
 */
export function gainsTemplate(t: Template, known: Set<string>): Map<string, number> {
  const result = new Map<string, number>()
  if (!templateReady(t, known)) return result
  // Шаблоны с запретом двух указательных (notDemonstrativeAs): раньше
  // сплошной брутфорс (~600 пересчётов countTemplate) — после волны B1
  // страницы уроков и слов блокировались на 8 секунд. Аналитика:
  // tie-путь знает запрет (demoTie), пара «np-подлежащее + verbObj-дополнение»
  // — demoPairGains; остальные формы — брутфорс (малые пулы)
  if (hasDemoRule(t)) {
    const tie = numberTiePair(t)
    if (tie) return tieGains(t, known, tie)
    const demoPair = demoExclusionPair(t)
    if (
      demoPair &&
      demoPair.src.kind === 'np' &&
      demoPair.dep.kind === 'verbObj' &&
      !npExclusionPair(t) &&
      !npAdjPair(t)
    ) {
      // сужение типов: src — np, dep — verbObj (проверено условиями выше)
      const srcNp = demoPair.src as Extract<Unit, { kind: 'np' }>
      const depVo = demoPair.dep as VerbObjUnit
      return demoPairGains(t, known, { src: srcNp, dep: depVo, srcIdx: demoPair.srcIdx, depIdx: demoPair.depIdx })
    }
    return bruteGainsFor(t, known)
  }
  const tie = numberTiePair(t)
  if (tie) return tieGains(t, known, tie)
  // Шаблоны с запретом одинаковых существительных: аналитика с
  // поправками на «не ту же самую» даёт заметную погрешность
  // (n-madre: 99 против 180) — а подсчёт у них дешёвый, точный
  // перебор и быстрее правок, и безошибочен
  if (npExclusionPair(t)) return bruteGainsFor(t, known)
  // Пара «npDep с прилагательным + np с adjMatchAs» (сравнения):
  // второй член фильтруется по прилагательному — произведение осей
  // завышало прирост (n-cerveza: 72 против 60 при среднем словаре).
  // Точный перебор — по образцу npExclusionPair
  if (npAdjPair(t)) return bruteGainsFor(t, known)
  // Способы каждого юнита (S_i): нужны и для «способов остальных»,
  // и для точной формулы произведения у слов с приростом в нескольких
  // юнитах (см. перекрёстный член ниже)
  const unitWaysList: number[] = t.units.map((u) => unitWays(u, known, {}))
  // Способы заполнения остальных юнитов (× варианты фразы —
  // каждое заполнение даёт t.variants.length фраз)
  const restWays = new Map<number, number>()
  for (let i = 0; i < t.units.length; i++) {
    let p = t.variants.length
    for (let j = 0; j < t.units.length; j++) {
      if (j !== i) p *= unitWaysList[j]!
    }
    restWays.set(i, p)
  }
  const unitGainsMaps = t.units.map((u) => unitGains(u, known))
  // Слово → прирост по каждому юниту (для поиска перекрёстных слов)
  const affected = new Map<string, Array<number | undefined>>()
  for (let i = 0; i < t.units.length; i++) {
    const rest = restWays.get(i) ?? 0
    for (const [wordId, gain] of unitGainsMaps[i]!) {
      result.set(wordId, (result.get(wordId) ?? 0) + gain * rest)
      const arr = affected.get(wordId) ?? new Array<number | undefined>(t.units.length).fill(undefined)
      arr[i] = gain
      affected.set(wordId, arr)
    }
  }
  // Перекрёстный член: слово может давать прирост в НЕСКОЛЬКИХ юнитах
  // (определитель mi — и в подлежащем, и в дополнении: S = S1·S2, а
  // после изучения S' = (S1+d1)·(S2+d2)). Сумма по юнитам теряет
  // произведение d1·d2; для таких слов считаем точную дельту
  // Δcount = variants × Π_{j∉A} S_j × (Π_{i∈A}(S_i+d_i) − Π_{i∈A} S_i)
  if (t.units.length > 1) {
    for (const [wordId, deltas] of affected) {
      const idxs: number[] = []
      for (let i = 0; i < deltas.length; i++) {
        if (deltas[i] && deltas[i]! > 0) idxs.push(i)
      }
      if (idxs.length < 2) continue
      let prodWith = 1
      let prodWithout = 1
      let othersProd = t.variants.length
      for (let j = 0; j < t.units.length; j++) {
        if (idxs.includes(j)) {
          prodWith *= unitWaysList[j]! + deltas[j]!
          prodWithout *= unitWaysList[j]!
        } else {
          othersProd *= unitWaysList[j]!
        }
      }
      const g = othersProd * (prodWith - prodWithout)
      if (g > 0) result.set(wordId, g)
      else result.delete(wordId)
    }
  }
  return result
}

/** Прирост способов заполнения одного юнита при изучении конкретного слова */
function unitGains(unit: Unit, known: Set<string>): Map<string, number> {
  const gains = new Map<string, number>()
  switch (unit.kind) {
    case 'free': {
      const words = typeof unit.words === 'function' ? unit.words({}) : unit.words
      for (const w of words) {
        if (!known.has(w.id)) gains.set(w.id, 1)
      }
      break
    }
    case 'np': {
      for (const noun of unit.nouns) {
        if (unit.nounFilter && !unit.nounFilter(noun)) continue
        if (known.has(noun.id)) continue
        let ways = 0
        const numbers: GramNumber[] = unitNumbers(noun, unit.number)
        for (const num of numbers) {
          ways += npWaysPerNoun(unit, noun, num, known)
        }
        if (ways > 0) gains.set(noun.id, ways)
      }
      // Прилагательное: Σ по известным существительным, совместимым с ним
      if (unit.withAdj) {
        for (const adj of allAdjectives) {
          if (known.has(adj.id)) continue
          let ways = 0
          for (const noun of unit.nouns) {
            if (unit.nounFilter && !unit.nounFilter(noun)) continue
            if (!known.has(noun.id) || !adjCompatible(adj, noun)) continue
            const numbers: GramNumber[] = unitNumbers(noun, unit.number)
            for (const num of numbers) ways += detsCountAdj(unit, noun, num, known)
          }
          if (ways > 0) gains.set(adj.id, ways)
        }
      }
      // Определитель: Σ по известным существительным, с которыми совместим
      if (unit.detSet !== 'none') {
        for (const det of detWords(unit.detSet)) {
          if (known.has(det.id)) continue
          let ways = 0
          for (const noun of unit.nouns) {
            if (unit.nounFilter && !unit.nounFilter(noun)) continue
            if (!known.has(noun.id)) continue
            const numbers: GramNumber[] = unitNumbers(noun, unit.number)
            for (const num of numbers) {
              if (!detCompatible(det, noun, num)) continue
              // фильтр определителя зависит от существительного
              // (родные — без неопределённого артикля)
              if (unit.detFilter && !unit.detFilter(det, noun)) continue
              ways += det.det?.quantity ? 1 : npAdjWays(unit, noun, known)
            }
          }
          if (ways > 0) gains.set(det.id, ways)
        }
      }
      break
    }
    case 'anchorDep': {
      for (const anchor of unit.anchors) {
        if (!known.has(anchor.id)) {
          const deps = unit.deps.filter((d) => known.has(d.id) && unit.compat(anchor, d)).length
          if (deps > 0) gains.set(anchor.id, deps)
        }
      }
      for (const dep of unit.deps) {
        if (known.has(dep.id)) continue
        const anchors = unit.anchors.filter((a) => known.has(a.id) && unit.compat(a, dep)).length
        if (anchors > 0) gains.set(dep.id, anchors)
      }
      break
    }
    case 'verbPrep': {
      for (const verb of unit.verbs) {
        if (known.has(verb.id) || !verb.verb?.withPrep) continue
        let ways = 0
        for (const prepId of verb.verb.withPrep) {
          const prep = tryWord(prepId)
          if (prep && known.has(prep.id)) ways += prepNounWays(prep, unit.nouns, known, unit.number, verb.id, unit.detFilter)
        }
        if (ways > 0) gains.set(verb.id, ways)
      }
      // Предлог: Σ по глаголам, которые с ним сочетаются
      for (const prep of unit.preps) {
        if (known.has(prep.id)) continue
        let ways = 0
        for (const verb of unit.verbs) {
          if (!known.has(verb.id) || !verb.verb?.withPrep?.includes(prep.id)) continue
          ways += prepNounWays(prep, unit.nouns, known, unit.number, verb.id, unit.detFilter)
        }
        if (ways > 0) gains.set(prep.id, ways)
      }
      // Существительное: Σ по глаголам × совместимым предлогам —
      // дельта РЕАЛЬНЫХ способов одного существительного (определители ×
      // числа, как в prepNounWays): раньше считалось +1 на пару,
      // и аналитика расходилась с прямым пересчётом
      for (const noun of unit.nouns) {
        if (known.has(noun.id)) continue
        let ways = 0
        for (const verb of unit.verbs) {
          if (!known.has(verb.id) || !verb.verb?.withPrep) continue
          for (const prepId of verb.verb.withPrep) {
            const prep = tryWord(prepId)
            if (prep && known.has(prep.id)) ways += prepNounWaysForNoun(prep, noun, known, unit.number, verb.id, unit.detFilter)
          }
        }
        if (ways > 0) gains.set(noun.id, ways)
      }
      break
    }
    case 'npDep': {
      for (const noun of unit.nouns) {
        if (known.has(noun.id)) continue
        const depWays = unit.deps.filter((d) => known.has(d.id) && unit.compat(noun, d)).length
        if (depWays === 0) continue
        let ways = 0
        const numbers: GramNumber[] = unitNumbers(noun, unit.number)
        for (const num of numbers) {
          ways += npWaysPerNounFor(unit.detSet, unit.bareAuto, noun, num, known, false, unit.detFilter)
        }
        // Слово может быть и существительным, и зависимым этой же оси
        // (n-nino в t-noun-ser-prof): приросты СКЛАДЫВАЮТСЯ, а не
        // заменяют друг друга — иначе терялась часть прироста и
        // аналитика расходилась с прямым пересчётом
        if (ways > 0) gains.set(noun.id, (gains.get(noun.id) ?? 0) + ways * depWays)
      }
      for (const dep of unit.deps) {
        if (known.has(dep.id)) continue
        let ways = 0
        for (const noun of unit.nouns) {
          if (!known.has(noun.id) || !unit.compat(noun, dep)) continue
          const numbers: GramNumber[] = unitNumbers(noun, unit.number)
          for (const num of numbers) {
            ways += npWaysPerNounFor(unit.detSet, unit.bareAuto, noun, num, known, false, unit.detFilter)
          }
        }
        if (ways > 0) gains.set(dep.id, (gains.get(dep.id) ?? 0) + ways)
      }
      // Определитель: Σ по парам «известное существительное × известное
      // зависимое» — ранее приросты определителей для npDep-осей не
      // считались вовсе («выучи el → +27 фраз» на «Словах» терялись)
      if (unit.detSet !== 'none') {
        for (const det of detWords(unit.detSet)) {
          if (known.has(det.id)) continue
          let ways = 0
          for (const noun of unit.nouns) {
            if (!known.has(noun.id)) continue
            const depWays = unit.deps.filter((d) => known.has(d.id) && unit.compat(noun, d)).length
            if (depWays === 0) continue
            const numbers: GramNumber[] = unitNumbers(noun, unit.number)
            for (const num of numbers) {
              if (!detCompatible(det, noun, num)) continue
              if (unit.detFilter && !unit.detFilter(det, noun)) continue
              ways += depWays
            }
          }
          if (ways > 0) gains.set(det.id, ways)
        }
      }
      break
    }
    case 'verbObj': {
      // Глагол: новые дополнения (неивестный глагол даёт все свои классы)
      for (const verb of unit.verbs) {
        if (known.has(verb.id)) continue
        const ways = objNounWays(verb, unit, known)
        if (ways > 0) gains.set(verb.id, ways)
      }
      // Существительное: Σ по известным глаголам, совместимым с ним
      for (const noun of unit.nouns) {
        if (known.has(noun.id)) continue
        let ways = 0
        for (const verb of unit.verbs) {
          if (!known.has(verb.id)) continue
          if (!verbObjCompatible(verb, noun)) continue
          const numbers: GramNumber[] = unitNumbers(noun, unit.number)
          for (const num of numbers) {
            ways += npWaysPerNounFor(unit.detSet, unit.bareAuto, noun, num, known, unit.withAdj, undefined, objDetsForVerb(verb, unit.detSet), NO_BARE_OBJ_VERBS.has(verb.id))
          }
        }
        if (ways > 0) gains.set(noun.id, ways)
      }
      // Прилагательное: Σ по известным глаголам × совместимым существительным
      if (unit.withAdj) {
        for (const adj of allAdjectives) {
          if (known.has(adj.id)) continue
          let ways = 0
          for (const verb of unit.verbs) {
            if (!known.has(verb.id)) continue
            for (const noun of verbCompatibleNouns(verb, unit.nouns)) {
              if (!known.has(noun.id) || !adjCompatible(adj, noun)) continue
              const numbers: GramNumber[] = unitNumbers(noun, unit.number)
              for (const num of numbers) {
                ways += npWaysPerNounFor(unit.detSet, unit.bareAuto, noun, num, known, false, undefined, objDetsForVerb(verb, unit.detSet), NO_BARE_OBJ_VERBS.has(verb.id))
              }
            }
          }
          if (ways > 0) gains.set(adj.id, ways)
        }
      }
      // Определитель: Σ по глаголам × совместимым существительным
      if (unit.detSet !== 'none') {
        for (const det of detWords(unit.detSet)) {
          if (known.has(det.id)) continue
          let ways = 0
          for (const verb of unit.verbs) {
            if (!known.has(verb.id)) continue
            // тот же пул, что при семплинге: «много/мало» — только с
            // глаголами потребления/желания; у tener — без «много/мало»
            // и без определённого артикля
            if (!objDetsForVerb(verb, unit.detSet).includes(det)) continue
            for (const noun of verbCompatibleNouns(verb, unit.nouns)) {
              if (!known.has(noun.id)) continue
              const numbers: GramNumber[] = unitNumbers(noun, unit.number)
              // число известных прилагательных, совместимых с существительным
              // (adjWays для verbObj-юнита: npAdjWays типизирован np-юнитом)
              const adjWays = unit.withAdj
                ? countWords(allAdjectives.filter((a) => adjCompatible(a, noun)), known)
                : 1
              for (const num of numbers) {
                if (!detCompatible(det, noun, num)) continue
                // вклад ОДНОГО нового определителя: 1 или (при withAdj)
                // число известных прилагательных, совместимых с
                // существительным. Раньше здесь считался весь
                // npWaysPerNounFor (все определители существительного) —
                // прирост определителей завышался в разы
                ways += det.det?.quantity ? 1 : adjWays
              }
            }
          }
          if (ways > 0) gains.set(det.id, ways)
        }
      }
      break
    }
  }
  return gains
}

// ============================================================
// 3. Перечисление (пагинация «страницы фраз»)
// ============================================================

export interface EnumeratedPhrase {
  key: string
  templateId: string
  kind: PhraseKind
  es: string
  ru: string
  /** Все слова фразы (для озвучки и практики) */
  words: Word[]
}

/**
 * Детерминированное перечисление фраз шаблона с пропуском (offset).
 * Порядок стабилен между вызовами — основа пагинации.
 */
export function enumerateTemplate(
  t: Template,
  known: Set<string>,
  offset: number,
  limit: number,
  kinds?: readonly PhraseKind[],
): { phrases: EnumeratedPhrase[]; total: number } {
  const phrases: EnumeratedPhrase[] = []
  // kinds — фильтр «вариант» страницы «Фразы»: перечисляем только выбранные
  // варианты (без параметра — все варианты шаблона); total согласован с count
  const perFillKinds = kinds && kinds.length ? kinds : t.variants
  const collected = { count: 0, total: 0 }
  const chosen: Fill = {}

  // Рекурсивный обход юнитов
  const walk = (unitIdx: number) => {
    if (phrases.length >= limit) return
    if (unitIdx === t.units.length) {
      // Собрано заполнение — раскрываем варианты
      for (const kind of perFillKinds) {
        if (collected.total >= offset) {
          phrases.push(makePhrase(t, chosen, kind, known))
        }
        collected.total++
        if (phrases.length >= limit) return
      }
      return
    }
    const unit = t.units[unitIdx]
    for (const [opt] of unitOptionsWithIndexes(unit, chosen, known)) {
      applyOption(chosen, unit, opt)
      walk(unitIdx + 1)
      undoOption(chosen, unit)
      if (phrases.length >= limit) return
    }
  }

  walk(0)
  return { phrases, total: countTemplate(t, known, kinds) }
}

// хелпер перечисления использует makePhrase без индексов

/** Проредить список вариантов: оставить первый (и последний, если хочется
 *  сохранить разнообразие «el … / este …») — thin-режим индекса поиска */
function thinEnds<T>(list: T[], keepLast = true): void {
  if (list.length > (keepLast ? 2 : 1)) {
    const first = list[0]!
    const last = list[list.length - 1]!
    list.length = 0
    if (keepLast) list.push(first, last)
    else list.push(first)
  }
}

/** Произведение способов заполнения юнитов после i-го (пулы статичны) */
function buildSuffix(t: Template, known: Set<string>): number[] {
  const suffix: number[] = new Array(t.units.length + 1)
  suffix[t.units.length] = 1
  for (let i = t.units.length - 1; i >= 0; i--) {
    suffix[i] = unitWays(t.units[i]!, known, {}) * suffix[i + 1]!
  }
  return suffix
}

/** Варианты юнита с индексами для ключа фразы (детерминированный порядок).
 *  thin — прореживание для индекса поиска: определители и прилагательные
 *  np-юнитов оставляют первый и последний вариант (bare/el + este,
 *  без прилагательных), поэтому при том же бюджете листьев в выборку
 *  попадает заметно больше РАЗНЫХ существительных. */

/**
 * Лимиты перечисления для конструктора фраз (страница «Фразы»):
 * без них юнит с GENERIC_NOUNS даёт >100 000 вариантов (сущ. × числа ×
 * определители × прилагательные) — такие списки нельзя ни строить,
 * ни показывать. Перебор разбивается на две фазы:
 * — фаза выбора слова (perHead, например 1): по одному варианту
 *   на ГЛАВНОЕ слово оси (существительное/глагол/якорь) — все слова
 *   оси достижимы, комбинаторика det×adj не строится;
 * — фаза деталей (onlyHead): варианты ТОЛЬКО выбранного слова;
 *   perHead в этой фазе считается по ВТОРИЧНОМУ слову (определитель
 *   у np/npDep, существительное у verbObj, предлог у verbPrep,
 *   зависимое у anchorDep).
 * maxTotal — абсолютный потолок вариантов. Практика (sampleFill,
 * enumerateTemplate) лимиты не передаёт — поведение без изменений.
 */
export interface UnitLimit {
  /** Не более N вариантов на главное слово (на вторичное в фазе деталей) */
  perHead?: number
  /** Перечислять варианты только этого главного слова (фаза деталей) */
  onlyHead?: string
  /** Абсолютный потолок вариантов шага */
  maxTotal?: number
}

/** Конструктор: шаги с ≤ этого числа способов показывают ВСЕ варианты */
export const CONSTRUCTOR_SOFT_WAYS = 150

/**
 * Роль главного слова юнита (конструктор): ключ заполнения, по которому
 * определяется, выбрано ли уже слово тяжёлой оси (фаза деталей).
 */
export function unitHeadRole(unit: Unit): string {
  switch (unit.kind) {
    case 'free':
      return unit.role
    case 'np':
    case 'npDep':
      return `${unit.role}#noun`
    case 'verbObj':
    case 'verbPrep':
      return unit.verbRole
    case 'anchorDep':
      return unit.anchorRole
  }
}

function unitOptionsWithIndexes(
  unit: Unit,
  chosen: Fill,
  known: Set<string>,
  thin: 1 | 2 | false = false,
  limit?: UnitLimit,
): Array<[Record<string, Word | GramNumber | null>, number]> {
  const options: Array<[Record<string, Word | GramNumber | null>, number]> = []
  // счётчик вариантов по «голове» текущей фазы (главное слово —
  // или вторичное в фазе деталей)
  const headCount = new Map<string, number>()
  const saturated = (key: string): boolean =>
    limit?.perHead !== undefined && (headCount.get(key) ?? 0) >= limit.perHead
  const bump = (key: string): void => {
    headCount.set(key, (headCount.get(key) ?? 0) + 1)
  }
  const totalReached = (): boolean => limit?.maxTotal !== undefined && options.length >= limit.maxTotal
  switch (unit.kind) {
    case 'free': {
      let i = 0
      for (const w of freeWords(unit, chosen)) {
        if (limit?.onlyHead && w.id !== limit.onlyHead) { i++; continue }
        if (known.has(w.id)) {
          options.push([{ [unit.role]: w }, i])
          if (totalReached()) return options
        }
        i++
      }
      break
    }
    case 'np': {
      let i = 0
      const demoOff = demoBlocked(unit, chosen)
      for (const noun of unit.nouns) {
        if (unit.nounFilter && !unit.nounFilter(noun)) continue
        if (npNounBlocked(unit, noun, chosen)) continue
        if (npAdjBlocked(unit, noun, chosen)) continue
        if (!known.has(noun.id)) { i++; continue }
        // фаза деталей: перебираем варианты только выбранного сущ.
        if (limit?.onlyHead && limit.onlyHead !== noun.id) { i++; continue }
        const numbers: GramNumber[] = unitNumbers(noun, unit.number)
        for (const num of numbers) {
          // фаза выбора слова: у этого сущ. уже достаточно вариантов
          if (limit && !limit.onlyHead && saturated(noun.id)) break
          // «голая» форма — первый вариант, затем определители
          const dets: Array<Word | null> = []
          if (unit.detSet === 'none') {
            dets.push(null)
          } else {
            if (unit.bareAuto && bareAllowed(noun, num)) dets.push(null)
            for (const d of detWords(unit.detSet)) {
              if (known.has(d.id) && detCompatible(d, noun, num)) {
                if (demoOff && isDemoDet(d)) continue
                if (unit.detFilter && !unit.detFilter(d, noun)) continue
                dets.push(d)
              }
            }
          }
          if (thin) thinEnds(dets, thin === 1)
          for (const det of dets) {
            const key = limit ? (limit.onlyHead ? `det:${det ? det.id : 'bare'}` : noun.id) : ''
            if (limit && saturated(key)) {
              if (limit.onlyHead) continue
              break
            }
            const withAdj = unit.withAdj && !det?.det?.quantity
            const adjs: Array<Word | null> = withAdj
              ? allAdjectives.filter((a) => known.has(a.id) && adjCompatible(a, noun))
              : [null]
            if (thin === 1) thinEnds(adjs)
            else if (thin === 2) { adjs.length = 1; adjs[0] = null }
            for (const adj of adjs) {
              if (limit && saturated(key)) break
              options.push([
                {
                  [`${unit.role}#noun`]: noun,
                  [`${unit.role}#num`]: num,
                  [`${unit.role}#det`]: det,
                  [`${unit.role}#adj`]: adj,
                },
                i,
              ])
              if (limit) bump(key)
              if (totalReached()) return options
            }
          }
          i++
        }
      }
      break
    }
    case 'verbObj': {
      let i = 0
      const demoOff = demoBlocked(unit, chosen)
      for (const verb of unit.verbs) {
        if (!known.has(verb.id)) { i++; continue }
        if (limit?.onlyHead && limit.onlyHead !== verb.id) { i++; continue }
        for (const noun of verbCompatibleNouns(verb, unit.nouns)) {
          if (!known.has(noun.id)) continue
          const key = limit ? (limit.onlyHead ? noun.id : verb.id) : ''
          if (limit && saturated(key)) {
            if (limit.onlyHead) continue
            break
          }
          const numbers: GramNumber[] = objNumbers(unit, verb, noun, chosen)
          for (const num of numbers) {
            if (limit && saturated(key)) {
              if (limit.onlyHead) break
              break
            }
            const dets: Array<Word | null> = []
            if (unit.detSet === 'none') {
              dets.push(null)
            } else {
              // pagar исключает голое дополнение: «paga por el pan», не «paga por pan»
              if (unit.bareAuto && !NO_BARE_OBJ_VERBS.has(verb.id) && bareAllowed(noun, num)) dets.push(null)
              for (const d of objDetsForVerb(verb, unit.detSet)) {
                if (known.has(d.id) && detCompatible(d, noun, num) && !(demoOff && isDemoDet(d))) dets.push(d)
              }
            }
            if (thin) thinEnds(dets, thin === 1)
            for (const det of dets) {
              if (limit && saturated(key)) break
              const withAdj = unit.withAdj && !det?.det?.quantity
              const adjs: Array<Word | null> = withAdj
                ? allAdjectives.filter((a) => known.has(a.id) && adjCompatible(a, noun))
                : [null]
              if (thin === 1) thinEnds(adjs)
              else if (thin === 2) { adjs.length = 1; adjs[0] = null }
              for (const adj of adjs) {
                if (limit && saturated(key)) break
                options.push([
                  {
                    [unit.verbRole]: verb,
                    [`${unit.nounRole}#noun`]: noun,
                    [`${unit.nounRole}#num`]: num,
                    [`${unit.nounRole}#det`]: det,
                    [`${unit.nounRole}#adj`]: adj,
                  },
                  i,
                ])
                if (limit) bump(key)
                if (totalReached()) return options
              }
            }
          }
        }
        i++
      }
      break
    }
    case 'anchorDep': {
      let i = 0
      for (const anchor of unit.anchors) {
        if (!known.has(anchor.id)) { i++; continue }
        if (limit?.onlyHead && limit.onlyHead !== anchor.id) { i++; continue }
        for (const dep of unit.deps) {
          if (known.has(dep.id) && unit.compat(anchor, dep)) {
            const key = limit ? (limit.onlyHead ? dep.id : anchor.id) : ''
            if (limit && saturated(key)) {
              if (limit.onlyHead) continue
              break
            }
            options.push([{ [unit.anchorRole]: anchor, [unit.depRole]: dep }, i])
            if (limit) bump(key)
            if (totalReached()) return options
          }
        }
        i++
      }
      break
    }
    case 'verbPrep': {
      let i = 0
      for (const verb of unit.verbs) {
        if (!known.has(verb.id) || !verb.verb?.withPrep) { i++; continue }
        if (limit?.onlyHead && limit.onlyHead !== verb.id) { i++; continue }
        for (const prepId of verb.verb.withPrep) {
          const prep = tryWord(prepId)
          if (!prep || !known.has(prep.id)) continue
          const key = limit ? (limit.onlyHead ? prep.id : verb.id) : ''
          if (limit && saturated(key)) {
            if (limit.onlyHead) continue
            break
          }
          const nouns = unit.nouns.filter((n) => known.has(n.id) && nounMatchesPrep(prep, n, verb.id))
          for (const noun of nouns) {
            const numbers: GramNumber[] = unitNumbers(noun, unit.number)
            for (const num of numbers) {
              if (limit && saturated(key)) {
                if (limit.onlyHead) break
                break
              }
              // «sin» — всегда без артикля («sin azúcar»); «casa» — идиоматично
              // голая с любым предлогом («en casa», «de casa», «a casa»);
              // «sobre + абстрактное» — тема без артикля («hablar sobre música»);
              // остальные предлоги — с определителем («al trabajo», «de la comida»)
              const dets: Array<Word | null> = []
              if (prep.id === 'prep-sin' || noun.id === 'n-casa') {
                dets.push(null)
              } else {
                if (prep.id === 'prep-sobre' && noun.nounClass === 'abstract' && num === 'sg') dets.push(null)
                for (const d of detWords('object')) {
                  if (known.has(d.id) && detCompatible(d, noun, num) && !d.det?.quantity) {
                    // фильтр определителя зависит от существительного
                    // (родные — без неопределённого артикля)
                    if (unit.detFilter && !unit.detFilter(d, noun)) continue
                    dets.push(d)
                  }
                }
              }
              if (thin) thinEnds(dets, thin === 1)
              for (const det of dets) {
                if (limit && saturated(key)) break
                options.push([
                  {
                    [unit.verbRole]: verb,
                    [unit.prepRole]: prep,
                    [`${unit.nounRole}#noun`]: noun,
                    [`${unit.nounRole}#num`]: num,
                    [`${unit.nounRole}#det`]: det,
                  },
                  i,
                ])
                if (limit) bump(key)
                if (totalReached()) return options
              }
            }
          }
        }
        i++
      }
      break
    }
    case 'npDep': {
      let i = 0
      for (const noun of unit.nouns) {
        if (!known.has(noun.id)) { i++; continue }
        if (limit?.onlyHead && limit.onlyHead !== noun.id) { i++; continue }
        const deps = unit.deps.filter((d) => known.has(d.id) && unit.compat(noun, d))
        if (deps.length === 0) { i++; continue }
        const numbers: GramNumber[] = unitNumbers(noun, unit.number)
        for (const num of numbers) {
          if (limit && !limit.onlyHead && saturated(noun.id)) break
          const dets: Array<Word | null> = []
          if (unit.bareAuto && bareAllowed(noun, num) && unit.detSet !== 'none') dets.push(null)
          for (const d of detWords(unit.detSet === 'none' ? 'subject' : unit.detSet)) {
            if (known.has(d.id) && detCompatible(d, noun, num)) {
              if (unit.detFilter && !unit.detFilter(d, noun)) continue
              dets.push(d)
            }
          }
          for (const det of dets) {
            for (const dep of deps) {
              const key = limit ? (limit.onlyHead ? dep.id : noun.id) : ''
              if (limit && saturated(key)) {
                if (limit.onlyHead) continue
                break
              }
              options.push([
                {
                  [`${unit.role}#noun`]: noun,
                  [`${unit.role}#num`]: num,
                  [`${unit.role}#det`]: det,
                  [`${unit.role}#adj`]: null,
                  [unit.depRole]: dep,
                },
                i,
              ])
              if (limit) bump(key)
              if (totalReached()) return options
            }
          }
        }
        i++
      }
      break
    }
  }
  return options
}

function applyOption(chosen: Fill, unit: Unit, opt: Record<string, Word | GramNumber | null>): void {
  for (const [k, v] of Object.entries(opt)) chosen[k] = v
}
function undoOption(chosen: Fill, unit: Unit): void {
  const roles: string[] = []
  switch (unit.kind) {
    case 'free':
      roles.push(unit.role)
      break
    case 'np':
      roles.push(`${unit.role}#noun`, `${unit.role}#num`, `${unit.role}#det`, `${unit.role}#adj`)
      break
    case 'anchorDep':
      roles.push(unit.anchorRole, unit.depRole)
      break
    case 'verbPrep':
      roles.push(unit.verbRole, unit.prepRole, `${unit.nounRole}#noun`, `${unit.nounRole}#num`)
      break
    case 'npDep':
      roles.push(`${unit.role}#noun`, `${unit.role}#num`, `${unit.role}#det`, `${unit.role}#adj`, unit.depRole)
      break
    case 'verbObj':
      roles.push(unit.verbRole, `${unit.nounRole}#noun`, `${unit.nounRole}#num`, `${unit.nounRole}#det`, `${unit.nounRole}#adj`)
      break
  }
  for (const r of roles) delete chosen[r]
}

/** Сборка EnumeratedPhrase из заполнения */
function makePhrase(
  t: Template,
  fill: Fill,
  kind: PhraseKind,
  known: Set<string>,
): EnumeratedPhrase {
  const words: Word[] = []
  for (const v of Object.values(fill)) {
    if (v && typeof v === 'object' && 'id' in v) {
      const w = v as Word
      if (!words.some((x) => x.id === w.id)) words.push(w)
    }
  }
  for (const id of t.requires) {
    const w = tryWord(id)
    if (w && !words.some((x) => x.id === w.id)) words.push(w)
  }
  return {
    key: phraseKeyWithIndexes(t, fill, kind),
    templateId: t.id,
    kind,
    es: t.render(fill, kind),
    ru: t.ru(fill, kind),
    words,
  }
}

/** Ключ фразы: template + сумма индексов юнитов + вариант */
function phraseKeyWithIndexes(t: Template, fill: Fill, kind: PhraseKind): string {
  // Индексы детерминированы порядком перечисления; для простоты ключ = t.id + все id слов
  const ids = Object.values(fill)
    .filter((v): v is Word => !!v && typeof v === 'object' && 'id' in v)
    .map((w) => w.id)
    .sort()
  return `${t.id}|${ids.join(',')}|${kind}`
}

// ============================================================
// 4. Случайная фраза для упражнений
// ============================================================

/** Случайное заполнение шаблона из известных слов (для упражнений) */
export function sampleFill(t: Template, known: Set<string>, rand: () => number = Math.random): Fill | null {
  if (!templateReady(t, known)) return null
  const fill: Fill = {}
  for (const unit of t.units) {
    const opts = unitOptionsWithIndexes(unit, fill, known)
    if (opts.length === 0) return null
    const picked = opts[Math.floor(rand() * opts.length)]![0]
    for (const [k, v] of Object.entries(picked)) fill[k] = v
  }
  return fill
}

/** Ключи заполнения, которые вносит юнит (для guidedFill) */
function unitFillKeys(unit: Unit): string[] {
  switch (unit.kind) {
    case 'free':
      return [unit.role]
    case 'np':
      return [`${unit.role}#noun`, `${unit.role}#num`, `${unit.role}#det`, `${unit.role}#adj`]
    case 'verbObj':
      return [unit.verbRole, `${unit.nounRole}#noun`, `${unit.nounRole}#num`, `${unit.nounRole}#det`, `${unit.nounRole}#adj`]
    case 'verbPrep':
      return [unit.verbRole, unit.prepRole, `${unit.nounRole}#noun`, `${unit.nounRole}#num`, `${unit.nounRole}#det`, `${unit.nounRole}#adj`]
    case 'npDep':
      return [`${unit.role}#noun`, `${unit.role}#num`, `${unit.role}#det`, `${unit.role}#adj`, unit.depRole]
    case 'anchorDep':
      return [unit.anchorRole, unit.depRole]
  }
}

/**
 * Заполнение по разобранному примеру (worked example, Sweller/Renkl —
 * fading guidance): для каждого юнита пытаемся взять вариант, где ключи
 * guidedDefaults заполнены указанными словами (t.guidedDefaults:
 * «yo», «casa», «libro»); ось без примера — случайная, но из ИЗВЕСТНЫХ
 * слов и со всеми ограничениями совместимости (те же options движка).
 * Пример слова не выучен / не входит в ось → ось собирается случайно —
 * пример никогда не ломает сборку.
 */
export function guidedFill(t: Template, guided: Record<string, string>, known: Set<string>, rand: () => number = Math.random): Fill | null {
  if (!templateReady(t, known)) return null
  const fill: Fill = {}
  for (const unit of t.units) {
    const opts = unitOptionsWithIndexes(unit, fill, known)
    if (opts.length === 0) return null
    const wanted = unitFillKeys(unit).filter((k) => !!guided[k])
    let picked: Record<string, Word | GramNumber | null> | undefined
    if (wanted.length > 0) {
      picked = opts.find(([opt]) =>
        wanted.every((k) => {
          const v = opt[k]
          return v !== null && typeof v === 'object' && 'id' in v && (v as Word).id === guided[k]
        }),
      )?.[0]
    }
    if (!picked) picked = opts[Math.floor(rand() * opts.length)]![0]
    for (const [k, v] of Object.entries(picked)) fill[k] = v
  }
  return fill
}

// ============================================================
// 4a. Конструктор фраз: пошаговый выбор слов пользователем
//
// Страница «Фразы» → вкладка «Конструктор»: приложение показывает
// варианты (категории) каждого слова шаблона — местоимения, глаголы,
// предметы — а пользователь выбирает значение (или находит поиском).
// Варианты считаются тем же движком (unitOptionsWithIndexes), поэтому
// все ограничения совместимости действуют и здесь.
// ============================================================

/** Один вариант выбора на шаге конструктора */
export interface ConstructorOption {
  /** Значения ролей, вносимые в заполнение (формат unitOptionsWithIndexes) */
  values: Record<string, Word | GramNumber | null>
  /** Индекс варианта в порядке перечисления движка */
  index: number
  /** Испанская подпись варианта — кусок будущей фразы */
  es: string
  /** Русская подпись варианта (подсказка-перевод) */
  ru: string
}

/** Первое русское значение слова (подписи конструктора) */
function ruFirst(w: Word): string {
  return w.ru[0] ?? w.es
}

/**
 * Варианты выбора на шаге unitIdx при уже выбранных предыдущих осях.
 * Порядок — как в перечислении движка; подписи — испанский кусок фразы
 * и русский перевод (для np/verb-юнитов — составленная именная группа
 * с теми же правилами, что в готовых фразах).
 *
 * limit — для «тяжёлых» осей (см. UnitLimit): фаза выбора слова
 * (perHead=1 — один вариант на слово оси) или фаза деталей выбранного
 * слова (onlyHead). Без лимита юнит с GENERIC_NOUNS строит >100 000
 * вариантов — ни список, ни память такого не выдержат.
 */
export function constructorOptions(
  t: Template,
  unitIdx: number,
  chosen: Fill,
  known: Set<string>,
  limit?: UnitLimit,
): ConstructorOption[] {
  const unit = t.units[unitIdx]
  if (!unit) return []
  const out: ConstructorOption[] = []
  for (const [opt, index] of unitOptionsWithIndexes(unit, chosen, known, false, limit)) {
    const scratch: Fill = { ...chosen }
    applyOption(scratch, unit, opt)
    let es = ''
    let ru = ''
    switch (unit.kind) {
      case 'free': {
        const w = opt[unit.role] as Word
        es = w.es
        ru = ruFirst(w)
        break
      }
      case 'np':
        es = npEs(scratch, unit.role)
        ru = npRu(scratch, unit.role, { possCtx: 'none' })
        break
      case 'verbObj': {
        const v = opt[unit.verbRole] as Word
        es = `${v.es} ${npEs(scratch, unit.nounRole)}`
        ru = `${ruFirst(v)} ${npRu(scratch, unit.nounRole, { possCtx: 'none' })}`
        break
      }
      case 'verbPrep': {
        const v = opt[unit.verbRole] as Word
        const prep = opt[unit.prepRole] as Word
        es = `${v.es} ${joinPrepNP(prep.es, npEs(scratch, unit.nounRole))}`
        // Русский: глагол + падежная форма существительного по предлогу
        // («идти в школу»), как это делают render-функции шаблонов
        const ruKey = verbPrepRuKey(v.id, prep.id)
        const noun = scratch[`${unit.nounRole}#noun`] as Word
        const ruNoun = noun.ruCases?.[ruKey as import('../types').RuCaseKey] ?? npRu(scratch, unit.nounRole, { possCtx: 'none' })
        ru = `${ruFirst(v)} ${ruNoun}`
        break
      }
      case 'anchorDep': {
        const a = opt[unit.anchorRole] as Word
        const d = opt[unit.depRole] as Word
        es = `${a.es} ${d.es}`
        ru = `${ruFirst(a)} — ${ruFirst(d)}`
        break
      }
      case 'npDep': {
        const dep = opt[unit.depRole] as Word
        es = `${npEs(scratch, unit.role)} ${dep.es}`.trim()
        ru = `${npRu(scratch, unit.role, { possCtx: 'none' })} ${ruFirst(dep)}`.trim()
        break
      }
    }
    out.push({ values: opt, index, es, ru })
  }
  return out
}

/**
 * Первое заполнение шаблона по первым вариантам осей (без перечисления
 * всех комбинаций) — дёшево: пример фразы для подписи шаблона в списке
 * конструктора. enumerateTemplate(t, known, 0, 1) для тяжёлых шаблонов
 * строит полные списки вариантов промежуточных осей (сотни МБ) — здесь
 * перечисление обрезается maxTotal: 1 на каждом шаге.
 * null — шаблон не готов (не хватает слов).
 */
export function firstFill(t: Template, known: Set<string>): Fill | null {
  if (!templateReady(t, known)) return null
  const fill: Fill = {}
  for (const unit of t.units) {
    let opt: Record<string, Word | GramNumber | null>
    const ways = unitWays(unit, known, fill)
    if (ways > CONSTRUCTOR_SOFT_WAYS && unit.kind !== 'free') {
      const heads = unitOptionsWithIndexes(unit, fill, known, false, { perHead: 1, maxTotal: 1 })
      if (heads.length === 0) return null
      applyOption(fill, unit, heads[0]![0])
      const headId = (fill[unitHeadRole(unit)] as Word).id
      const details = unitOptionsWithIndexes(unit, fill, known, false, { onlyHead: headId, perHead: 1, maxTotal: 1 })
      if (details.length === 0) return null
      opt = details[0]![0]
    } else {
      const opts = unitOptionsWithIndexes(unit, fill, known, false, { maxTotal: 1 })
      if (opts.length === 0) return null
      opt = opts[0]![0]
    }
    applyOption(fill, unit, opt)
  }
  return fill
}

/**
 * Случайная сборка ПО ШАГАМ (кнопка «Случайная сборка» конструктора):
 * по одному итоговому варианту на юнит (1:1 с осями шаблона — шаги
 * можно откатывать по одному). Для «тяжёлых» осей — те же две фазы,
 * что у пошагового выбора: сначала случайно главное слово, затем
 * случайно детали именно этого слова. null — шаблон не готов.
 */
export function sampleFillSteps(
  t: Template,
  known: Set<string>,
  rand: () => number = Math.random,
): Array<Record<string, Word | GramNumber | null>> | null {
  if (!templateReady(t, known)) return null
  const fill: Fill = {}
  const steps: Array<Record<string, Word | GramNumber | null>> = []
  for (const unit of t.units) {
    let picked: Record<string, Word | GramNumber | null>
    const ways = unitWays(unit, known, fill)
    if (ways > CONSTRUCTOR_SOFT_WAYS && unit.kind !== 'free') {
      // фаза 1: случайное главное слово (по одному варианту на слово)
      const heads = unitOptionsWithIndexes(unit, fill, known, false, { perHead: 1, maxTotal: 1500 })
      if (heads.length === 0) return null
      const headOpt = heads[Math.floor(rand() * heads.length)]![0]
      applyOption(fill, unit, headOpt)
      // фаза 2: случайные детали именно этого слова
      const headId = (fill[unitHeadRole(unit)] as Word).id
      const details = unitOptionsWithIndexes(unit, fill, known, false, { onlyHead: headId, perHead: 4, maxTotal: 400 })
      if (details.length === 0) return null
      picked = details[Math.floor(rand() * details.length)]![0]
      for (const [k, v] of Object.entries(picked)) fill[k] = v
    } else {
      const opts = unitOptionsWithIndexes(unit, fill, known)
      if (opts.length === 0) return null
      picked = opts[Math.floor(rand() * opts.length)]![0]
      applyOption(fill, unit, picked)
    }
    steps.push(picked)
  }
  return steps
}

// ============================================================
// 5. Обход заполнений с ограничением (для скана качества переводов)
// ============================================================

/**
 * Систематический обход заполнений шаблона, вызывающий visit(fill, kind)
 * не более maxLeaves раз. Если пространство комбинаторики больше бюджета,
 * на каждом уровне перебираются варианты с шагом (stride) — выборка
 * остаётся детерминированной и покрывает всё пространство понемногу.
 * offset смещает старт перебора на каждом уровне (r % числа опций):
 * несколько проходов с разными offset покрывают разные слова на осях,
 * где stride больше числа опций (местоимения, глаголы) — иначе один
 * проход всегда берёт только первую опцию (жалоба: индекс переводчика
 * мыслей слишком узкий).
 * Возвращает число вызовов visit.
 */
export function walkFills(
  t: Template,
  known: Set<string>,
  visit: (fill: Fill, kind: PhraseKind) => void,
  opts: {
    maxLeaves?: number
    offset?: number
    /** Кэш suffix-массива между проходами (сборка индекса: unitWays дорогой) */
    suffixCache?: Map<string, number[]>
    /** Проредить det/adj в np-юнитах: 1 — первый+последний вариант,
     *  2 — только первый определитель, без прилагательных (максимум
     *  разных СУЩЕСТВИТЕЛЬНЫХ при том же бюджете листьев) */
    thin?: 1 | 2
  } = {},
): number {
  if (!templateReady(t, known)) return 0
  const maxLeaves = opts.maxLeaves ?? 100_000
  const offset = opts.offset ?? 0

  // Произведение способов заполнения юнитов после i-го (пулы статичны);
  // кэш keyed по id шаблона — между проходами по одному шаблону
  const cached = opts.suffixCache?.get(t.id)
  const suffix = cached ?? buildSuffix(t, known)
  if (!cached) opts.suffixCache?.set(t.id, suffix)

  let budget = maxLeaves
  let visited = 0
  const fill: Fill = {}

  const walk = (unitIdx: number): void => {
    if (budget <= 0) return
    if (unitIdx === t.units.length) {
      for (const kind of t.variants) {
        visit(fill, kind)
        visited++
      }
      budget -= t.variants.length
      return
    }
    const unit = t.units[unitIdx]!
    const options = unitOptionsWithIndexes(unit, fill, known, opts.thin)
    if (options.length === 0) return
    // Листьев под этим узлом: варианты × остаток пути × варианты фразы
    const subtreeLeaves = options.length * suffix[unitIdx + 1]! * t.variants.length
    const stride = Math.max(1, Math.ceil(subtreeLeaves / Math.max(1, budget)))
    // старт с offset: (offset*7) % числа опций — множитель раскидывает
    // смещения по осям с разной длиной (местоимения 6, глаголы 30…)
    const start = (offset * 7) % options.length
    for (let k = 0; k < options.length; k += stride) {
      applyOption(fill, unit, options[(start + k) % options.length]![0])
      walk(unitIdx + 1)
      undoOption(fill, unit)
      if (budget <= 0) return
    }
  }

  walk(0)
  return visited
}

// ============================================================
// Хелперы для render-функций шаблонов
// ============================================================

// ============================================================
// Притяжательные и подлежащее: «свой» и согласование «Вы ↔ su»
//
// Русское «свой» обязательно, когда владелец = подлежащее:
// «Вы пишете СВОЮ книгу», «Отец убирает СВОЙ стол» —
// «Вы пишете твою книгу», «Отец убирает его стол» — так не говорят
// (жалоба пользователя). В испанском пара «usted + tu» несогласована:
// «Usted escribe tu libro» не говорят — с подлежащим usted/ustedes
// притяжательное tu подменяется на su.
// ============================================================

/** Контекст притяжательного: чей предмет относительно подлежащего.
 *  'auto' — вывести из заполнения (fill.s); 'none' — не заменять. */
export type PossCtx = 'auto' | 'none' | 'tu' | 'adressee' | '3s' | '3p' | '1p' | 'noun'

type PossCtxResolved = Exclude<PossCtx, 'auto'>

/** Слово «свой» — только для рендера: в пулы определителей не входит
 *  (движок его не выбирает, подмена происходит в npRu/npRuAcc/npEs) */
export const SVY_POSS: Word = {
  id: 'p-svoy',
  pos: 'pronoun',
  es: '(se)',
  ru: ['свой'],
  lesson: 24,
  pronoun: { role: 'possessive', forms: { m: '(se)', f: '(se)', mp: '(ses)', fp: '(ses)' } },
  ruDet: { m: 'свой', n: 'своё', f: 'свой', pl: 'свои', accF: 'свою' },
  ruDetCases: {
    gen: { m: 'своего', f: 'своей', pl: 'своих' },
    dat: { m: 'своему', f: 'своей', pl: 'своим' },
    instr: { m: 'своим', f: 'своей', pl: 'своими' },
    prep: { m: 'своём', f: 'своей', pl: 'своих' },
  },
}

/** Контекст по заполнению: подлежащее-местоимение или подлежащее-лицо.
 *  Роль 's' (определитель при самом подлежащем) — контекст не применяется:
 *  «Su padre trabaja» → «Его отец работает» (владелец — не отец) */
function possCtxOf(fill: Fill, ctx: PossCtx, role: string): PossCtxResolved {
  if (ctx !== 'auto') return ctx
  if (role === 's') return 'none'
  const s = fill.s as Word | undefined
  if (s?.pronoun?.role === 'subject') {
    if (s.id === 'p-usted' || s.id === 'p-ustedes') return 'adressee'
    if (s.id === 'p-tu') return 'tu'
    if (s.id === 'p-el' || s.id === 'p-ella') return '3s'
    if (s.id === 'p-ellos' || s.id === 'p-ellas') return '3p'
    if (s.id === 'p-nosotros') return '1p'
    return 'none' // yo: «Я пишу мой/свой» — остаётся «мой» (конвенция приложения)
  }
  // подлежащее — лицо (Отец убирает свой/его стол)
  const sNoun = fill['s#noun'] as Word | undefined
  if (sNoun && (sNoun.nounClass === 'person' || sNoun.nounClass === 'family')) return 'noun'
  return 'none'
}

/** Притяжательное согласовано с подлежащим? (владелец = подлежащее) */
function possMatchesSubject(det: Word | null | undefined, ctx: PossCtxResolved): boolean {
  if (!det || det.pronoun?.role !== 'possessive') return false
  switch (det.id) {
    case 'p-tu-pos': return ctx === 'tu' || ctx === 'adressee'
    case 'p-su': return ctx === 'adressee' || ctx === '3s' || ctx === '3p' || ctx === 'noun'
    case 'p-nuestro': return ctx === '1p'
    default: return false // p-mi — остаётся «мой»
  }
}

/**
 * Русский определитель с учётом подлежащего: притяжательное,
 * совпадающее с подлежащим по лицу, рендерится как «свой»
 * («Вы пишете свою книгу», «Они читают свою книгу»).
 */
export function ruPossSwap(fill: Fill, role: string, det: Word | null, ctx: PossCtx = 'auto'): Word | null {
  const resolved = possCtxOf(fill, ctx, role)
  return possMatchesSubject(det, resolved) ? SVY_POSS : det
}

/**
 * Испанский определитель с учётом подлежащего: tu при подлежащем
 * usted/ustedes (в том числе подразумеваемом io-шаблонами) несогласован —
 * подменяется на su («Usted escribe su libro»).
 */
export function esPossSwap(fill: Fill, role: string, det: Word | null, ctx: PossCtx = 'auto'): Word | null {
  const resolved = possCtxOf(fill, ctx, role)
  if (det?.id === 'p-tu-pos' && resolved === 'adressee') return getWord('p-su')
  return det
}

/** Испанская именная группа по заполнению np-юнита */
export function npEs(fill: Fill, role: string, possCtx: PossCtx = 'auto'): string {
  const noun = fill[`${role}#noun`] as Word
  const det = esPossSwap(fill, role, fill[`${role}#det`] as Word | null, possCtx)
  const adj = fill[`${role}#adj`] as Word | null
  const num = (fill[`${role}#num`] as GramNumber) ?? 'sg'
  // Артикль ставится только для настоящих артиклей;
  // притяжательные/указательные/количество заменяют его собой
  const isArticle = !!det?.det?.definite || !!det?.det?.indefinite
  return esNounPhrase(noun, {
    number: num,
    definite: det ? (isArticle ? !!det.det?.definite : null) : null,
    det: det && !isArticle ? det : undefined,
    adj: adj ?? undefined,
  })
}

/** Русская именная группа по заполнению np-юнита.
 *  opts.articleHint — подсказка артикля в промпте: «(какой-то) маленький хлеб»
 *  (un/una → «какой-то», el/la → без подсказки — голое существительное:
 *  промпт отличает «El maestro quiere un pan pequeño» от «… el pan pequeño») */
export function npRu(fill: Fill, role: string, opts: { articleHint?: boolean; possCtx?: PossCtx } = {}): string {
  const noun = fill[`${role}#noun`] as Word
  const det = ruPossSwap(fill, role, fill[`${role}#det`] as Word | null, opts.possCtx ?? 'auto')
  const adj = fill[`${role}#adj`] as Word | null
  const num = (fill[`${role}#num`] as GramNumber) ?? 'sg'
  return ruNounPhrase(noun, { number: num, det: det ?? undefined, adj: adj ?? undefined, hint: opts.articleHint })
}

/** Число np-юнита из заполнения */
export function npNumber(fill: Fill, role: string): GramNumber {
  return (fill[`${role}#num`] as GramNumber) ?? 'sg'
}

/**
 * Испанская именная группа БЕЗ артикля и определителя — для генерического
 * отрицания: «Нет стола» → «No hay mesa», «У меня нет машины» →
 * «No tengo coche». В испанском отрицании неопределённый артикль
 * отпадает (como «any» в английском «I don't have any car»), а «много/
 * мало» в отрицательном hay-промпте всё равно не видно. Прилагательное
 * сохраняется: «нет маленькой машины» → «No tiene coche pequeño»
 */
export function npEsBare(fill: Fill, role: string): string {
  const noun = fill[`${role}#noun`] as Word
  const adj = fill[`${role}#adj`] as Word | null
  const num = (fill[`${role}#num`] as GramNumber) ?? 'sg'
  return esNounPhrase(noun, { number: num, definite: null, adj: adj ?? undefined })
}

export { esNounPhrase, needsPersonalA, joinPrepNP, conjugate, gerundOf, ruNounPhrase, ruAdjForm, ruGenitive, ruPlural, ruAccusative, ruNumberWord }
