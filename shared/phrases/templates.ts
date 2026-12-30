// ============================================================
// shared/phrases/templates.ts — комбинаторные шаблоны фраз.
//
// Настоящее время, латиноамериканский испанский: утверждения,
// отрицания (no перед глаголом) и вопросы (¿…?), включая
// вопросительные слова. Русские переводы собираются с учётом
// падежей и согласования (см. ru-morph.ts и данные слов).
// ============================================================

import type { GramNumber, VerbPerson, Word } from '../types'
import { getWord } from '../data/words'
import { ALL_WORDS, wordsByPos } from '../data/words'
import { capitalize, conjugate, conditionalOf, futureOf, gerundOf, imperfectOf, impSubjunctiveOf, joinPrepNP, nounForm, pastOf, participleOf, perfectOf, reflForm, subjunctiveOf, condPerfectOf, futPerfectOf, impSubjPerfectOf } from './es'
import { ruAdjForNoun, ruAdjForm, ruArticleHint, ruDetCaseForm, ruDetForm, ruGustarForm, ruNounCaseWithDet, ruNounForm, ruNounPhrase } from './ru'
import { ruAccusative, ruAdjGenitive, ruDetGenitive, ruDative, ruGenitive, ruGenitivePlural, ruNominative, ruPlural, ruQuantityGen } from './ru-morph'
import { initEngine, npEs, npEsBare, npNumber, npRu, ruPossSwap, esPossSwap, verbPrepRuKey, adjCompatible } from './engine'
import type { PossCtx } from './engine'
import { LLEVAR_CARRY_NOUNS, NEG_BEFORE_ADVERB_RU, TENER_NOUN_IDS, TENER_PLURAL_IDS, adjPersonCompatible, adjSemCompatible, compNounOk, verbObjAllowedNouns } from './collocations'
import { B1_TENER_ONLY_IDS } from '../data/words/b1'
import { RU_IMP_PAST as IMP_RU_PAST } from '../ru-imp-past'
import { RU_PERF_PAST } from '../ru-perf-past'
import type { Fill, PhraseKind, Template } from './schema'

// ============================================================
// Пулы слов для шаблонов
// ============================================================

/** Местоимения-подлежащие */
export const SUBJECT_PRONOUNS: Word[] = ALL_WORDS.filter((w) => w.pronoun?.role === 'subject')

/** Местоимения косвенного дополнения (для gustar) */
export const IO_PRONOUNS: Word[] = ALL_WORDS.filter((w) => w.pronoun?.role === 'object' && w.pronoun?.io)

/** Переходные глаголы с семантикой дополнения (говорить стол — исключено) */
export const TRANSITIVE_VERBS: Word[] = wordsByPos('verb').filter((v) => v.verb?.transitive && (v.verb?.objClasses?.length ?? 0) > 0)

/** Глаголы, звучащие естественно и без дополнения: «Я работаю», «Они не пишут»,
 *  «¿Tú vives?». Именно с них начинаются фразы — достаточно уроков 1 и 4 */
export const BARE_VERBS: Word[] = [
  'v-hablar', 'v-comer', 'v-vivir', 'v-trabajar', 'v-estudiar', 'v-leer', 'v-escribir', 'v-beber',
].map(getWord)

/** Глаголы с прямым дополнением — лицом (личное «a») */
export const PERSON_VERBS: Word[] = ['v-ver', 'v-ayudar', 'v-llamar', 'v-conocer', 'v-esperar', 'v-buscar'].map(getWord)

/** Ключ русской падежной формы для глаголов с личным «a» */
const PERSON_VERB_RU_CASE: Record<string, 'a' | 'dat'> = {
  'v-ver': 'a',
  'v-conocer': 'a',
  'v-esperar': 'a',
  'v-buscar': 'a',
  'v-ayudar': 'dat',
  'v-llamar': 'dat',
}

/** Глаголы, работающие с языками без предлога (hablo español) */
export const LANGUAGE_VERBS: Word[] = ['v-hablar', 'v-aprender', 'v-estudiar', 'v-saber'].map(getWord)

/** Модальные глаголы (сочетаются с инфинитивом) */
export const MODAL_VERBS: Word[] = wordsByPos('verb').filter((v) => v.verb?.modal)

/** Глаголы-места (сочетающиеся с aquí/allí) */
export const PLACE_ADV_VERBS: Word[] = wordsByPos('verb').filter((v) => v.verb?.placeAdv)

/** Все глаголы с русскими формами (ser/estar обрабатываются отдельно) */
export const CONJUGATED_VERBS: Word[] = wordsByPos('verb').filter((v) => !!v.verb?.ruForms && !v.verb?.refl)

/** Глаголы с предлогами (estar исключён — есть отдельный шаблон) */
export const PREP_VERBS: Word[] = wordsByPos('verb').filter((v) => !!v.verb?.withPrep && v.id !== 'v-estar')

/** Существительные по классам */
/** Дни недели, месяцы, день рождения: календарные слова — ТОЛЬКО
 *  в своих шаблонах (t-dia-el/los, t-hoy-es-dia, t-cumpleanos-mes):
 *  «Hay miércoles», «Tengo el lunes», «¿Cuál es el enero?» — не генерируем */
export const CALENDAR_NOUN_IDS: ReadonlySet<string> = new Set([
  'n-lunes', 'n-martes', 'n-miercoles', 'n-jueves', 'n-viernes', 'n-sabado', 'n-domingo',
  'n-enero', 'n-febrero', 'n-marzo', 'n-abril', 'n-mayo', 'n-junio',
  'n-julio', 'n-agosto', 'n-septiembre', 'n-octubre', 'n-noviembre', 'n-diciembre',
  'n-cumpleanos',
])

/** Временны́е существительные (урок 30): «Hay una semana»,
 *  «Есть (какая-то) неделя», «Минута — сильная», «Год не старый» —
 *  так не говорят (жалоба пользователя). В оси hay и в «существит. + качество»
 *  время-календарь не участвует. n-tiempo («время») остаётся: «Hay tiempo»,
 *  «есть время», «время — важное/трудное» — естественные фразы, опасные
 *  пары («время — новое/интересное») закрыты deny-списками прилагательных */
export const TIME_NOUN_IDS: ReadonlySet<string> = new Set([
  'n-minuto', 'n-hora', 'n-momento', 'n-manana', 'n-tarde', 'n-noche',
  'n-dia', 'n-semana', 'n-mes', 'n-ano',
  // время суток II (урок 66) — тот же класс, что manana/tarde/noche,
  // изначально пропущены: «Hay madrugada en casa», «нравится полдень» —
  // не говорят (жалоба пользователя, обход аудита)
  'n-mediodia', 'n-madrugada',
])

function notTimeNoun(w: Word): boolean {
  return !TIME_NOUN_IDS.has(w.id)
}

/** Погода (урок 38): слова ТОЛЬКО в своих шаблонах (t-hace-clima,
 *  t-tiempo-bueno, t-esta-nublado, t-llueve-nieva, t-hace-grados):
 *  «Tengo sol», «Hay nieve», «Quiero lluvia», «¿Cuál es el clima?» —
 *  не генерируем (солнце не «имеют», а «жарко» — не предмет) */
export const WEATHER_NOUN_IDS: ReadonlySet<string> = new Set([
  'n-clima', 'n-calor', 'n-frio', 'n-sol', 'n-viento', 'n-fresco',
  'n-lluvia', 'n-nieve', 'n-nube', 'n-grado',
])

/** Сценарные слова (урок 39 «В кафе и магазине») ТОЛЬКО в своих шаблонах:
 *  «Busco la cuenta», «Hay menú», «Tengo cuenta» — не генерируем;
 *  cuenta живёт в фиксированной фразе «La cuenta, por favor»,
 *  menú — в заказе «Quiero un menú», «¿Tiene menú?» */
export const SCENARIO_NOUN_IDS: ReadonlySet<string> = new Set(['n-cuenta', 'n-menu'])

/** Страны (урок 67): в общие пулы не попадают («Hay una México» — нет);
 *  живут в шаблоне «Soy de México» / «Voy a México» */
export const COUNTRY_NOUN_IDS: ReadonlySet<string> = new Set([
  'n-mexico', 'n-espana', 'n-estados-unidos', 'n-colombia', 'n-argentina',
  'n-cuba', 'n-peru', 'n-chile', 'n-rusia',
])

/** Массовые/несчётные: «Hay un fútbol», «Veo un internet» — не говорят;
 *  живут в слове-карточке и в шаблоне «Me gusta el fútbol» */
export const MASS_NOUN_IDS: ReadonlySet<string> = new Set(['n-futbol', 'n-deporte', 'n-internet'])

/** Страны для шаблонов «Soy de México» / «Voy a España» (урок 67) */
export const COUNTRIES: Word[] = [...COUNTRY_NOUN_IDS].map(getWord)

/** Спорт и досуг для «Me gusta el fútbol» (урок 61) — существительные,
 *  естественные с gustar; fútbol/deporte живут ТОЛЬКО здесь */
export const SPORT_HOBBY_NOUNS: Word[] = [
  'n-futbol', 'n-deporte', 'n-partido', 'n-concierto', 'n-fiesta', 'n-baile',
  'n-paseo', 'n-musica', 'n-pelicula', 'n-cine', 'n-teatro', 'n-libro',
].map(getWord)

/** Исключить слова погоды и сценарных уроков из общего пула (как календарные) */
function notSpecialNoun(w: Word): boolean {
  return !CALENDAR_NOUN_IDS.has(w.id) && !WEATHER_NOUN_IDS.has(w.id) && !SCENARIO_NOUN_IDS.has(w.id)
    && !COUNTRY_NOUN_IDS.has(w.id) && !MASS_NOUN_IDS.has(w.id)
}

/** Абстрактные состояния здоровья (A2, урок 44): «Hay fiebre»,
 *  «Necesito dolor», «Veo la fiebre» — не генерируем; живут только
 *  в «Tengo fiebre» (GENERIC + TENER_NOUN_IDS) и слове-карточке */
const HEALTH_ABSTRACT_IDS: ReadonlySet<string> = new Set(['n-fiebre', 'n-dolor', 'n-resfriado', 'n-tos', 'n-gripe'])

/** Общие существительные (без календарных, погодных и сценарных): для шаблонов предметов и дополнений.
 *  B1-абстракции состояний (miedo/suerte/celos...) — только в «Tengo miedo»
 *  (аналог HEALTH_ABSTRACT_IDS): «Veo la suerte», «Necesito celos» не говорят */
export const GENERIC_NOUNS: Word[] = ALL_WORDS.filter((w) => w.pos === 'noun' && notSpecialNoun(w) && !B1_TENER_ONLY_IDS.has(w.id))

export const PERSON_NOUNS: Word[] = ALL_WORDS.filter((w) => w.nounClass === 'person' || w.nounClass === 'family')

/** Родные и близкие (включая друзей): с неопределённым артиклем не сочетаются —
 *  «(какая-то) сестра», «(какой-то) друг», «вижу (какого-то) папу» — не говорят
 *  (жалобы пользователя: «друг не может быть неизвестным»): свой человек —
 *  либо mi/mis, либо el/la в понятном контексте. Исключение — tener:
 *  «У меня есть сестра» ↔ «Tengo una hermana» — пара детерминирована
 *  (подсказки артикля в промпте нет), поэтому un/una в tener остаётся */
export const RELATIVE_NOUN_IDS: ReadonlySet<string> = new Set([
  'n-padre', 'n-madre', 'n-hijo', 'n-hija', 'n-hermano', 'n-hermana', 'n-familia',
  'n-amigo', 'n-amiga',
  // семья II (урок 51): родные — «(какой-то) дедушка» — не говорят
  'n-abuelo', 'n-abuela', 'n-tio', 'n-tia', 'n-primo', 'n-prima', 'n-esposo', 'n-esposa',
  // парные (novio/novia) — тоже родня: «Наша сестра — девушка»
  // (es novia — «чья-то девушка», без обладателя не говорят — жалоба
  // пользователя), «(какая-то) девушка» — una novia — тоже
  'n-marido', 'n-novio', 'n-novia', 'n-nieto', 'n-nieta', 'n-sobrino', 'n-bebe',
])

/** Партнёрские (чья-то девушка/жена/муж): без притяжательного предикатом
 *  не бывают — «Она — жена», «Наша сестра — девушка» не говорят (жалоба:
 *  по-русски «она — девушка» значит и просто «молодая» — неоднозначно;
 *  «novia» без обладателя по-испански тоже не говорят — «tiene novio») */
export const PARTNER_NOUN_IDS: ReadonlySet<string> = new Set([
  'n-novio', 'n-novia', 'n-esposo', 'n-esposa', 'n-marido',
])

/** Фильтр определителей для юнитов с людьми: у родных нет un/una/unos/unas.
 *  Второй аргумент — существительное оси (детFilter получает его из движка) */
export function detNoIndefForRelatives(d: Word, noun?: Word): boolean {
  return !noun || !RELATIVE_NOUN_IDS.has(noun.id) || !d.det?.indefinite
}

/** Родные в ДОПОЛНЕНИИ без указательных: «ищет этого сына» — не говорят —
 *  либо просто «сына», либо «своего/моего/твоего сына» (жалоба
 *  пользователя). Включает запрет un/una (детNoIndefForRelatives).
 *  Для подлежащих не применяется: «Этот кубинец» — нормально */
export function detNoDemoForRelatives(d: Word, noun?: Word): boolean {
  if (noun && RELATIVE_NOUN_IDS.has(noun.id) && d.pronoun?.role === 'demonstrative') return false
  return detNoIndefForRelatives(d, noun)
}

/** persona без притяжательных: «hablar con mi persona» — роботический
 *  испанский; «с этим человеком» — можно (аудит фраз) */
export function detNoPossForPersona(d: Word, noun?: Word): boolean {
  if (noun?.id === 'n-persona' && d.pronoun?.role === 'possessive') return false
  return detNoIndefForRelatives(d, noun)
}

/** То же + родные без указательных в дополнении: «с этой мамой» —
 *  не говорят — либо «с мамой», либо «со своей/моей мамой» (жалоба
 *  пользователя; детNoDemoForRelatives) */
export function detNoPossNoDemoForPersona(d: Word, noun?: Word): boolean {
  if (noun?.id === 'n-persona' && d.pronoun?.role === 'possessive') return false
  return detNoDemoForRelatives(d, noun)
}

/** Лица с лексически заданным полом/статусом: «Сестра — не женщина»,
 *  «Отец — мужчина», «Мальчик — женщина» — тавтология или бессмыслица
 *  (жалоба пользователя). Профессии (учитель/врач/студент) — можно */
export const GENDERED_PERSON_IDS: ReadonlySet<string> = new Set([
  'n-padre', 'n-madre', 'n-hijo', 'n-hija', 'n-hermano', 'n-hermana', 'n-familia',
  'n-amigo', 'n-amiga', 'n-nino', 'n-nina', 'n-hombre', 'n-mujer', 'n-senor',
  // семья II и национальности: «Муж — женщина» — тавтология/бессмыслица
  'n-abuelo', 'n-abuela', 'n-tio', 'n-tia', 'n-primo', 'n-prima', 'n-esposo', 'n-esposa',
  'n-marido', 'n-novio', 'n-novia', 'n-nieto', 'n-nieta', 'n-sobrino', 'n-bebe',
  'n-mexicano', 'n-colombiano', 'n-argentino', 'n-cubano', 'n-peruano', 'n-americano',
])
/** Люди для сер-профессий: без собирательных — «Она — семья», «Сестра — семья»
 *  не генерируем (familia — не профессия и не качество, жалоба пользователя) */
export const PROF_NOUNS: Word[] = PERSON_NOUNS.filter((w) => w.id !== 'n-familia')
export const THING_NOUNS: Word[] = ALL_WORDS.filter(
  (w) =>
    notSpecialNoun(w) &&
    !HEALTH_ABSTRACT_IDS.has(w.id) &&
    !B1_TENER_ONLY_IDS.has(w.id) &&
    (w.nounClass === 'thing' || w.nounClass === 'food' || w.nounClass === 'drink' || w.nounClass === 'abstract' || w.nounClass === 'language' || w.nounClass === 'animal'),
)
/** Выживательные потребности вне THING_NOUNS: лица (врач, стоматолог,
 *  полицейский) и транспорт (такси, автобус). Для них necesitar не
 *  сочетался ни с чем — «Necesito un médico / un taxi» не существовали
 *  вовсе, хотя это первые фразы выживания. Отдельный шаблон с
 *  неопределённым артиклем: с неопределённым лицом личное «a» не нужно
 *  («Busco un médico», не «Busco a un médico») */
export const NEED_NOUNS: Word[] = [
  'n-medico', 'n-dentista', 'n-policia', 'n-taxi', 'n-bus',
].map(getWord)
export const PLACE_NOUNS: Word[] = ALL_WORDS.filter((w) => w.nounClass === 'place')
// Страны в «Hay … en …» не участвуют: «Hay poca ensalada en el México»,
// «…en su Chile» — не говорят (аудит фраз); артикль у стран тоже не нужен
const COUNTRY_PLACE_IDS = new Set(['n-mexico', 'n-espana', 'n-argentina', 'n-cuba', 'n-peru', 'n-chile', 'n-colombia', 'n-estados-unidos', 'n-rusia'])
export const HUMAN_PLACE_NOUNS: Word[] = PLACE_NOUNS.filter((w) => !!w.ruCases?.en && !COUNTRY_PLACE_IDS.has(w.id))

// «Существующее» в hay: не количество и не граница/национальность —
// «Есть конец», «нет национальности», «килограмм в ванной» — не говорят.
// n-manera: «На моей работе нет способа» — способ без дополнения
// («нет способа сделать») не существует (жалоба пользователя)
const HAY_SUBJECT_DENY = new Set(['n-fin', 'n-nacionalidad', 'n-kilo', 'n-docena', 'n-mitad', 'n-precio', 'n-principio', 'n-fin-de-semana', 'n-manera',
  // «Hay derecho/ascenso/aumento», «на реке есть десятилетие» —
  // права/росты и временные линии не «находятся» (аудит hay-фраз, naturalness)
  'n-derecho', 'n-aumento', 'n-ascenso', 'n-decada',
  'n-pasado', 'n-presente', 'n-futuro', 'n-campeonato', 'n-residencia'])

/** Приёмы пищи: с hay — только «есть/нет обеда», но не «мало/много ужина»
 *  (ужин — событие, не масса: «Hay poca cena» не говорят) (аудит hay-фраз) */
const MEAL_IDS = new Set(['n-cena', 'n-almuerzo', 'n-desayuno'])
export const SURFACE_NOUNS: Word[] = ALL_WORDS.filter((w) => !!w.ruCases?.en && (w.nounClass === 'thing' || w.nounClass === 'food' || w.nounClass === 'drink' || w.nounClass === 'person' || w.nounClass === 'family'))

/** Числа 2–4 (для «dos hermanos», «hace dos años») */
export const NUMBERS_2_4: Word[] = ['num-dos', 'num-tres', 'num-cuatro'].map(getWord)

/** Числа 2–100 (без cero/uno): для «Tengo veinte libros», «Cuesta treinta pesos».
 *  Числовое значение на оси фраз ограничивает только русский согласование —
 *  оно считается по NUM_VALUE ниже */
export const NUMBERS_ALL: Word[] = [
  'num-dos', 'num-tres', 'num-cuatro', 'num-cinco', 'num-seis', 'num-siete', 'num-ocho',
  'num-nueve', 'num-diez', 'num-once', 'num-doce', 'num-trece', 'num-catorce', 'num-quince',
  'num-dieciseis', 'num-diecisiete', 'num-dieciocho', 'num-diecinueve', 'num-veinte',
  'num-veintiuno', 'num-veintidos', 'num-veintitres', 'num-veinticuatro', 'num-veinticinco',
  'num-veintiseis', 'num-veintisiete', 'num-veintiocho', 'num-veintinueve',
  'num-treinta', 'num-cuarenta', 'num-cincuenta', 'num-sesenta', 'num-setenta',
  'num-ochenta', 'num-noventa', 'num-cien',
  // A2 (урок 47): сотни и тысяча
  'num-doscientos', 'num-trescientos', 'num-cuatrocientos', 'num-quinientos',
  'num-seiscientos', 'num-setecientos', 'num-ochocientos', 'num-novecientos', 'num-mil', 'num-millon',
].map(getWord)

/** Естественные сроки для «hace N минут/часов/дней» и «desde hace N»:
 *  2–12, 20, 30 — большие числа с единицами времени неестественны
 *  («двести минут назад», «сорок часов назад») (аудит hace-фраз) */
const NUMBERS_TIME_OK: Word[] = [
  'num-dos', 'num-tres', 'num-cuatro', 'num-cinco', 'num-seis', 'num-siete',
  'num-ocho', 'num-nueve', 'num-diez', 'num-once', 'num-doce',
  'num-veinte', 'num-treinta',
].map(getWord)

/** Числовое значение числительного (для русского согласования: 2–4/5+) */
const NUM_VALUE: Record<string, number> = {
  'num-cero': 0, 'num-uno': 1, 'num-dos': 2, 'num-tres': 3, 'num-cuatro': 4,
  'num-cinco': 5, 'num-seis': 6, 'num-siete': 7, 'num-ocho': 8, 'num-nueve': 9, 'num-diez': 10,
  'num-once': 11, 'num-doce': 12, 'num-trece': 13, 'num-catorce': 14, 'num-quince': 15,
  'num-dieciseis': 16, 'num-diecisiete': 17, 'num-dieciocho': 18, 'num-diecinueve': 19,
  'num-veinte': 20, 'num-veintiuno': 21, 'num-veintidos': 22, 'num-veintitres': 23,
  'num-veinticuatro': 24, 'num-veinticinco': 25, 'num-veintiseis': 26, 'num-veintisiete': 27,
  'num-veintiocho': 28, 'num-veintinueve': 29, 'num-treinta': 30, 'num-cuarenta': 40,
  'num-cincuenta': 50, 'num-sesenta': 60, 'num-setenta': 70, 'num-ochenta': 80,
  'num-noventa': 90, 'num-cien': 100,
  // A2 (урок 47): сотни и тысяча
  'num-doscientos': 200, 'num-trescientos': 300, 'num-cuatrocientos': 400,
  'num-quinientos': 500, 'num-seiscientos': 600, 'num-setecientos': 700,
  'num-ochocientos': 800, 'num-novecientos': 900, 'num-mil': 1000, 'num-millon': 1000000,
}

/** Часы 1–12 (для «Son las tres»): часы по-русски и по-испански — только до двенадцати */
const HOURS_1_12: Word[] = [
  'num-uno', 'num-dos', 'num-tres', 'num-cuatro', 'num-cinco', 'num-seis',
  'num-siete', 'num-ocho', 'num-nueve', 'num-diez', 'num-once', 'num-doce',
].map(getWord)

/** Дни недели (урок 35) */
const DAYS: Word[] = [
  'n-lunes', 'n-martes', 'n-miercoles', 'n-jueves', 'n-viernes', 'n-sabado', 'n-domingo',
].map(getWord)

/** Русские формы дня: вин.п. («в понедельник») и дат.мн. («по понедельникам») */
const DAY_RU: Record<string, { acc: string; datPl: string }> = {
  'n-lunes': { acc: 'понедельник', datPl: 'понедельникам' },
  'n-martes': { acc: 'вторник', datPl: 'вторникам' },
  'n-miercoles': { acc: 'среду', datPl: 'средам' },
  'n-jueves': { acc: 'четверг', datPl: 'четвергам' },
  'n-viernes': { acc: 'пятницу', datPl: 'пятницам' },
  'n-sabado': { acc: 'субботу', datPl: 'субботам' },
  'n-domingo': { acc: 'воскресенье', datPl: 'воскресеньям' },
}

/** Глаголы для «El lunes trabajo» — действие без дополнения.
 *  Без vivir («В четверг я живу» — не говорят) и hablar
 *  (говорить — только с дополнением) (аудит дней) */
const DAY_VERBS: Word[] = [
  'v-trabajar', 'v-estudiar', 'v-leer', 'v-escribir', 'v-comer',
].map(getWord)

/** Месяцы (урок 36) */
const MONTHS: Word[] = [
  'n-enero', 'n-febrero', 'n-marzo', 'n-abril', 'n-mayo', 'n-junio',
  'n-julio', 'n-agosto', 'n-septiembre', 'n-octubre', 'n-noviembre', 'n-diciembre',
].map(getWord)

/** Русская форма месяца (предл.п.): en mayo → «в мае» */
const MONTH_RU_PREP: Record<string, string> = {
  'n-enero': 'январе', 'n-febrero': 'феврале', 'n-marzo': 'марте', 'n-abril': 'апреле',
  'n-mayo': 'мае', 'n-junio': 'июне', 'n-julio': 'июле', 'n-agosto': 'августе',
  'n-septiembre': 'сентябре', 'n-octubre': 'октябре', 'n-noviembre': 'ноябре', 'n-diciembre': 'декабре',
}

/** Товары с ценой («¿Cuánto cuesta?»): еда, вещи, не абстракция и не вода
 *  (проверка «una leche / un agua» запрещена QA-маской BAD_ES) */
const PRICE_NOUNS: Word[] = [
  'n-pan', 'n-cafe', 'n-cerveza', 'n-jugo', 'n-vino', 'n-queso', 'n-manzana',
  'n-libro', 'n-camisa', 'n-carro', 'n-casa', 'n-telefono', 'n-computadora',
].map(getWord)

/** Товары с ценой в ПРОШЕДШЕМ (урок 47): всё из PRICE_NOUNS + билет
 *  и одежда A2 («¿Cuánto costó el boleto?» — после поездки) */
const PAST_PRICE_NOUNS: Word[] = [
  ...PRICE_NOUNS,
  ...['n-boleto', 'n-camiseta', 'n-chaqueta', 'n-abrigo', 'n-sombrero', 'n-vestido'].map(getWord),
]

/** Деньги (урок 37): «Cuesta veinte pesos» */
const MONEY_NOUNS: Word[] = ['n-peso', 'n-dolar'].map(getWord)

/** Существительные времени (hace dos años) */
export const TIME_NOUNS: Word[] = ['n-ano', 'n-mes', 'n-dia', 'n-semana', 'n-hora', 'n-minuto'].map(getWord)

/** Глаголы-состояния для «desde hace» (продолжительность до сих пор):
 *  «Vivo aquí desde hace dos años» — жить/работать/учиться (без объекта) */
const DURATIVE_VERBS: Word[] = ['v-vivir', 'v-trabajar', 'v-estudiar'].map(getWord)

/** Русская форма «уже + время» в ед.ч. («desde hace una semana»):
 *  неделя/минута — винительный падеж («уже неделю», не «уже неделя») */
const DESDE_HACE_RU_SG: Record<string, string> = {
  'n-ano': 'год', 'n-mes': 'месяц', 'n-dia': 'день',
  'n-semana': 'неделю', 'n-hora': 'час', 'n-minuto': 'минуту',
}

// ============================================================
// ПОГОДА (урок 38)
// ============================================================

/** Состояния «hace + …»: жарко/холодно/ветрено/солнечно/прохладно */
const WEATHER_HACE: Word[] = ['n-calor', 'n-frio', 'n-viento', 'n-sol', 'n-fresco'].map(getWord)

/** Русские безличные состояния: hace calor → «Жарко» */
const WEATHER_HACE_RU: Record<string, string> = {
  'n-calor': 'жарко',
  'n-frio': 'холодно',
  'n-viento': 'ветрено',
  'n-sol': 'солнечно',
  'n-fresco': 'прохладно',
}

/** Небо: облачно/ясно (estar + прилагательное, безлично) */
const WEATHER_SKY: Word[] = ['a-nublado', 'a-despejado'].map(getWord)

/** Русские состояния неба: está nublado → «Облачно».
 *  «Ясно» отдельно — двусмысленно («Ясно?» = «понятно?»), даём
 *  «Небо ясное» (аудит фраз: ответ на «¿Está despejado?» должен
 *  однозначно про небо) */
const WEATHER_SKY_RU: Record<string, string> = {
  'a-nublado': 'Облачно',
  'a-despejado': 'Небо ясное',
}

/** Осадки: llueve / nieva */
const WEATHER_PRECIP: Word[] = ['v-llover', 'v-nevar'].map(getWord)

/** Русские осадки: llueve → «Идёт дождь» */
const WEATHER_PRECIP_RU: Record<string, { aff: string; neg: string }> = {
  'v-llover': { aff: 'идёт дождь', neg: 'дождя нет' },
  'v-nevar': { aff: 'идёт снег', neg: 'снега нет' },
}

/** Температуры (0–40): «Hace veinte grados» — реальная погода;
 *  десятки 50+, сотни и mil для температуры не нужны (фильтр по значению —
 *  новые сотни A2 автоматически не попадают) */
const WEATHER_TEMPS: Word[] = [
  getWord('num-cero'),
  getWord('num-uno'),
  ...NUMBERS_ALL.filter((n) => (NUM_VALUE[n.id] ?? 999) <= 40),
]

// ============================================================
// КАФЕ И МАГАЗИН (урок 39)
// ============================================================

/** Еда и напитки — заказ: «Quiero un café», «¿Tiene agua?».
 *  Плюс menú из урока 39 («Quiero un menú» — комплексный обед).
 *  Слова из НЕПРОЙДЕННЫХ уроков движок сам не берёт: перечисление
 *  идёт только по выученному словарю */
export const CAFE_ORDER_NOUNS: Word[] = [
  ...ALL_WORDS.filter((w) => w.nounClass === 'food' || w.nounClass === 'drink'),
  getWord('n-menu'),
]

/** Наречия перед глаголом, допускающие «no + наречие»: только siempre
 *  («No siempre trabajo» = «не всегда работаю») — см. collocations.ts */
export const PREVERB_ADVERBS_NEG_OK: Word[] = ['adv-siempre'].map(getWord)
/** Наречия перед глаголом БЕЗ корректного «no + наречие»:
 *  отрицание строится иначе (también → tampoco, ya/todavía → «ya no») */
export const PREVERB_ADVERBS_NO_NEG: Word[] = [
  'adv-tambien', 'adv-ya', 'adv-todavia', 'adv-casi', 'adv-apenas', 'adv-ahora',
].map(getWord)
/** Стативы/умения для casi/apenas: «casi entiendo», «apenas hablo» —
 *  скажешь; «casi vienes/apenas vas» — не говорят (аудит наречий) */
const CASI_APRENS_VERBS: Word[] = ['v-entender', 'v-hablar'].map(getWord)
/** Наречия с особым отрицанием «наречие + no» («Ya no trabajo») */
export const NEG_ADV_ADVERBS: Word[] = ['adv-ya', 'adv-todavia'].map(getWord)

/** Наречия места и образа действия */
export const PLACE_ADVERBS: Word[] = ['adv-aqui', 'adv-alli', 'adv-arriba', 'adv-abajo'].map(getWord)
export const MANNER_ADVERBS: Word[] = ['adv-despacio', 'adv-rapido', 'adv-bien', 'adv-mal', 'adv-juntos'].map(getWord)

/** Несочетаемые пары «глагол × наречие образа действия» (жалобы:
 *  «No entienden juntos» ↔ «Они не понимают вместе» — понимать
 *  «вместе» не говорят; «duerme despacio/rápido» — спать с разной
 *  скоростью нельзя; «entiende despacio» — не идиоматично, говорят
 *  «escucha despacio» / «entiende rápido»).
 *  Ключ: `${verbId}|${advId}` */
const MANNER_BANNED = new Set([
  'v-entender|adv-juntos',
  'v-entender|adv-despacio',
  'v-dormir|adv-despacio',
  'v-dormir|adv-rapido',
])

/** Наречия образа действия, совместимые с выбранным глаголом.
 *  Без выбранного глагола (подсчёт способов) — весь пул */
function mannerAdverbsFor(v: Word | undefined): Word[] {
  if (!v) return MANNER_ADVERBS
  return MANNER_ADVERBS.filter((a) => !MANNER_BANNED.has(`${v.id}|${a.id}`))
}

// ============================================================
// ИМПЕРАТИВ (уроки 33+): формы impT/impNeg/ruImp — в данных глаголов.
// Пулы собраны только из глаголов с заполненными императивами
// ============================================================

/** Императив, звучащий просьбой и без обстоятельства: «Espera», «Ven», «Lee» */
export const IMP_BARE_VERBS: Word[] = ['v-esperar', 'v-venir', 'v-leer', 'v-abrir', 'v-llamar'].map(getWord)

/** Императив с обстоятельством места: «Espera aquí», «Ven aquí» */
export const IMP_PLACE_VERBS: Word[] = ['v-esperar', 'v-venir'].map(getWord)

/** Русское «место» зависит от глагола: жди ЗДЕСЬ, но иди СЮДА */
const IMP_PLACE_RU: Record<string, Record<string, string>> = {
  'v-esperar': { 'adv-aqui': 'здесь', 'adv-alli': 'там' },
  'v-venir': { 'adv-aqui': 'сюда', 'adv-alli': 'туда' },
}

/** Русское наречие при глаголах направления (dirAdv): движение —
 *  СЮДА/ТУДА/НАВЕРХ/ВНИЗ, а не место «здесь/там» («Я возвращаюсь
 *  сюда», «Я вхожу туда» — не «возвращаюсь здесь») */
const DIR_ADV_RU: Record<string, string> = {
  'adv-aqui': 'сюда',
  'adv-alli': 'туда',
  'adv-arriba': 'наверх',
  'adv-abajo': 'вниз',
}

/** Императив с образом действия: «Habla despacio», «Come despacio» */
export const IMP_MANNER_VERBS: Word[] = ['v-hablar', 'v-comer'].map(getWord)

/** Русское наречие при императиве (кроме «говори — медленнее») */
const IMP_MANNER_RU: Record<string, string> = {
  'v-comer': 'медленно',
}

/** Прямое дополнение — местоимение: lo, la, los, las (урок 25/30) */
export const DO_CLITICS: Word[] = ['p-lo', 'p-la', 'p-los', 'p-las'].map(getWord)

/** Русское местоимение-дополнение по id (без глосс-пометок «(вин. п)») */
const DO_CLITIC_RU: Record<string, string> = {
  'p-lo': 'его',
  'p-la': 'её',
  'p-los': 'их',
  'p-las': 'их',
}

/** Глаголы, естественно звучащие с местоимением-дополнением: «Lo veo» */
export const DO_VERBS: Word[] = ['v-ver', 'v-conocer', 'v-esperar', 'v-buscar'].map(getWord)

/** «Dime la verdad» — речь, которую просят: абстрактные с определённым артиклем */
export const DIME_NOUNS: Word[] = ['n-verdad', 'n-nombre', 'n-respuesta', 'n-palabra', 'n-pregunta'].map(getWord)

// ============================================================
// ВЕЖЛИВЫЙ ИМПЕРАТИВ (урок 33): формы impU/ruImpU/ruImpNegU —
// в данных глаголов. Пулы параллельны «ты»-пулам выше
// ============================================================

/** Вежливый императив с обстоятельством места: «Espere aquí», «Venga aquí» */
export const IMPU_PLACE_VERBS: Word[] = ['v-esperar', 'v-venir'].map(getWord)

/** Вежливый императив с образом действия: «Hable despacio, por favor» */
export const IMPU_MANNER_VERBS: Word[] = ['v-hablar', 'v-comer'].map(getWord)

/** Открой/закрой: двери и окна — «Abre la puerta», «Cierra la ventana» */
export const IMP_DOOR_VERBS: Word[] = ['v-abrir', 'v-cerrar'].map(getWord)
export const IMP_DOOR_NOUNS: Word[] = ['n-puerta', 'n-ventana'].map(getWord)

/** Включи/выключи: свет, экраны и приборы — «Prende la luz», «Apaga la tele» */
export const IMP_POWER_VERBS: Word[] = ['v-prender', 'v-apagar'].map(getWord)
export const IMP_POWER_NOUNS: Word[] = ['n-luz', 'n-computadora', 'n-television'].map(getWord)

/** Положить ЧТО и КУДА: переносимые вещи и поверхности («Pon el libro en la mesa») */
export const PON_OBJ_NOUNS: Word[] = ['n-libro', 'n-ropa', 'n-llave', 'n-telefono', 'n-dinero'].map(getWord)
export const PON_PLACE_NOUNS: Word[] = ['n-mesa', 'n-silla', 'n-cama'].map(getWord)

/** Русский «куда» для поверхностей: положи НА стол (направление),
 *  а не «на столе» (место, как в ruCases) */
const PON_PLACE_RU: Record<string, string> = {
  'n-mesa': 'на стол',
  'n-silla': 'на стул',
  'n-cama': 'на кровать',
}

/** Прилагательные состояния: для людей (с краткой формой) и для предметов */
export const STATE_ADJ_PEOPLE: Word[] = ALL_WORDS.filter((w) => w.adjState && !!w.ruShort)
export const STATE_ADJ_THINGS: Word[] = ALL_WORDS.filter((w) => w.adjState && !w.ruShort)

/** Прилагательные качества (не состояния) */
/** Порядковые: предикатом вещей не бывают («телефон не третий» — нет);
 *  у людей остаются («Мы вторые») (аудит фраз) */
export const ORDINAL_ADJ_IDS: ReadonlySet<string> = new Set([
  'a-primero', 'a-segundo', 'a-tercero', 'a-ultimo',
])

export const QUALITY_ADJECTIVES: Word[] = ALL_WORDS.filter((w) => w.pos === 'adjective' && !w.adjState)

/** Все прилагательные */
export const ALL_ADJECTIVES: Word[] = wordsByPos('adjective')

/** Качественные прилагательные, естественно описывающие людей:
 *  «Я — молодой/богатый», но не «Я — дешёвый», «Молоко — трудное» */
export const PERSON_QUALITY_ADJECTIVES: Word[] = QUALITY_ADJECTIVES.filter(adjPersonCompatible)

/** Глаголы, естественно звучащие в «estar + герундий»:
 *  «Estoy comiendo» — да, «Estoy teniendo/queriendo» — нет */
export const ESTAR_GERUND_VERBS: Word[] = [
  'v-comer', 'v-estudiar', 'v-leer', 'v-escribir', 'v-ver', 'v-hacer', 'v-abrir', 'v-cerrar',
  'v-buscar', 'v-esperar', 'v-pagar', 'v-pedir', 'v-poner', 'v-decir', 'v-llevar', 'v-usar',
  'v-dejar', 'v-terminar', 'v-empezar', 'v-recordar',
].map(getWord)

/**
 * Глаголы с ОБОИМИ формами (простой + estar+герундий): в русской фразе
 * после глагола ставим маркер времени, какую форму собрать:
 * простое время → «(вообще, не сейчас)», estar + герундий → «(сейчас)».
 * «(вообще, не сейчас)» вместо короткого «(вообще)» (жалоба пользователя:
 * «что значит „вообще“?») — формулировка сама объясняет себя: собираем
 * простую форму (Vemos), а не «происходит прямо сейчас» (Estamos viendo).
 * У глаголов без герундия маркеров нет — путаться не с чем.
 * Стативные (ver, recordar) без маркера «(вообще, не сейчас)»: состояние
 * не бывает «вообще, не сейчас» (жалоба пользователя: «Я помню (вообще,
 * не сейчас) его фотографию» — помнить нельзя «в общем», пометка вводит
 * в заблуждение; в отличие от «носить» — действие, оно бывает и «вообще»).
 * Подсказки в скобках интерфейс показывает серым (splitRuPrompt).
 */
export const BOTH_FORM_VERB_IDS: Set<string> = new Set(
  ESTAR_GERUND_VERBS
    .filter((v) => TRANSITIVE_VERBS.some((t) => t.id === v.id))
    .map((v) => v.id),
)

/**
 * Стативные глаголы среди BOTH_FORM_VERB_IDS: обозначают состояние, а не
 * действие — простая форма не значит «вообще, не сейчас».
 * ver — восприятие: «Veo su cama» обычно «вижу прямо сейчас», а не «вообще»;
 * recordar — состояние памяти («Recuerdo su foto» — просто «помню»).
 * Остальные 18 — действия («искать», «платить», «носить»…), у них пара
 * «вообще / сейчас» осмысленна. Маркер «(сейчас)» в estar+герундии у
 * стативных остаётся: он разводит пары промптов («Я вижу его кровать» →
 * Veo…, «Я вижу (сейчас)…» → Estamos viendo…).
 */
export const STATIVE_VERB_IDS: ReadonlySet<string> = new Set(['v-ver', 'v-recordar'])

function timeHint(v: Word, now = false): string {
  if (!BOTH_FORM_VERB_IDS.has(v.id)) return ''
  if (now) return ' (сейчас)'
  // Стативные: состояние не бывает «вообще, не сейчас» — «Я помню
  // его фотографию» и так состояние, пометка только путает
  return STATIVE_VERB_IDS.has(v.id) ? '' : ' (вообще, не сейчас)'
}

/** Немонодальные глаголы с русскими формами: инфинитив после модального —
 *  только действие: «puedo comer», но не «puedo poder», «quiero necesitar» */
export const NON_MODAL_CONJ_VERBS: Word[] = CONJUGATED_VERBS.filter((v) => !v.verb?.modal)

/**
 * Глаголы, полные и без дополнения в нейтральном контексте: «Я работаю»,
 * «Ya entiendo», «Nunca llegas», «Hay que comer», «¿Quién habla?».
 *
 * Переходные глаголы (tener, hacer, dar, ver, decir, saber, querer,
 * conocer, buscar, esperar, poner, llevar, dejar, pagar, pedir…)
 * без объекта «повисают в воздухе»: «Tú no conoces bien» — кого/что?
 * (жалоба пользователя). Они допускаются только в осях с дополнением
 * (verbObj, лицо с личным «a», язык, «no … nada») и в вопросе
 * «¿Qué haces?», где вопросительное слово и есть дополнение.
 *
 * Модальные (poder/querer/necesitar — «Siempre puedo», «Voy a poder»)
 * и pensar (требует «en …», иначе меняется смысл) тоже не звучат
 * без дополнения — в «голых» осях их нет.
 */
const BARE_OK_IDS = new Set([
  'v-hablar', 'v-comer', 'v-beber', 'v-vivir', 'v-trabajar', 'v-estudiar',
  'v-leer', 'v-escribir', 'v-dormir', 'v-entender',
  'v-ir', 'v-venir', 'v-llegar', 'v-salir', 'v-volver',
])

/** Слова пула «полных без дополнения» глаголов (для шаблонов и тестов) */
export const BARE_OK_VERBS: Word[] = [...BARE_OK_IDS].map(getWord)

/**
 * Глаголы «голых» осей с местоимением-подлежащим (наречия siempre/ya/
 * también, отрицания ya no/tampoco/nunca, вопросы ¿Cuándo/¿Por qué/
 * ¿Quién?): pasar исключён — «Они всегда происхожу» / «¿Quién pasas?»;
 * necesitar — «нуждаюсь» без дополнения не звучит; остальные переходные
 * тоже («Siempre conoces», «¿Quién tiene?» — неполны). Остаются только
 * глаголы, полные без дополнения
 */
export const PRONOUN_CONJ_VERBS: Word[] = CONJUGATED_VERBS.filter((v) => BARE_OK_IDS.has(v.id))

/**
 * Глаголы, не звучащие в осях «всегда / когда / почему» без обстоятельств:
 * — ir/venir — направленные: «Siempre voy», «¿Cuándo vienes?» требуют
 *   куда/откуда («всегда иду» — и вид: habitual — «хожу»);
 * — entender — «Почему ты понимаешь?», «Когда ты понимаешь?»,
 *   «Всегда понимаешь» — бессмыслица: спрашивают «почему НЕ понимаешь»
 *   (жалоба «¿Por qué entiendes?»);
 * — vivir — стативный: «¿Cuándo vives?», «¿Siempre vives?» без места не говорят.
 * В остальных «голых» осях (ya/también, «Ya entiendo») эти глаголы остаются.
 */
const SIEMPRE_QW_BANNED = new Set(['v-ir', 'v-venir', 'v-entender', 'v-vivir'])

/** Глаголы осей «всегда / когда / почему»: полный без дополнения
 *  И осмысленный без обстоятельства */
export const SIEMPRE_QW_VERBS: Word[] = PRONOUN_CONJ_VERBS.filter((v) => !SIEMPRE_QW_BANNED.has(v.id))

/** Существительные без множества вариантов — cuál к ним не задаётся:
 *  «¿Cuál es la vida/el amor/el mundo?» не спрашивают (аудит вопросов) */
const CUAL_NO_SET = new Set(['n-vida', 'n-amor', 'n-mundo'])

/** Глаголы обстоятельств образа действия: «работаю быстро», «сплю плохо».
 *  Только полные без дополнения: conocer/ver/decir/hacer/recordar
 *  переходные и требуют объекта — «Tú no conoces bien» не генерируем */
export const MANNER_VERBS: Word[] = [
  'v-hablar', 'v-comer', 'v-vivir', 'v-trabajar', 'v-estudiar', 'v-leer',
  'v-escribir', 'v-beber', 'v-ir', 'v-dormir', 'v-entender',
].map(getWord)

/** Определители, корректные с hay: неопределённые и количество.
 *  «Hay comida / mucha comida», «Hay una idea» — да;
 *  «No hay una comida» — нет (comida — массовое, см. NO_INDEFINITE_NOUNS);
 *  «No hay la comida», «Hay mi comida» — нет */
const HAY_DET_OK = (d: Word): boolean => !!d.det?.indefinite || !!d.det?.quantity

// Регистрируем прилагательные и существительные в движке
initEngine(ALL_ADJECTIVES, ALL_WORDS.filter((w) => w.pos === 'noun'))

// ============================================================
// Хелперы рендеринга
// ============================================================

/**
 * Русское местоимение-подлежащее С УТОЧНЕНИЕМ в скобках:
 * «вы (вежл.)», «вы (мн. ч.)», «они (муж.)», «они (жен.)».
 * Скобочная часть — подсказка, отличающая омоничные формы
 * (usted/ustedes → «Вы», ellos/ellas → «Они»); интерфейс показывает
 * скобки серым (splitRuPrompt) — как подсказки артиклей.
 */
function ruPron(pron: Word): string {
  return pron.ru[0] ?? pron.es
}

/** Индекс русской формы [я, ты, он, мы, вы, они] для местоимения-подлежащего */
const RU_INDEX: Record<string, number> = {
  'p-yo': 0, 'p-tu': 1, 'p-usted': 4, 'p-el': 2, 'p-ella': 2,
  'p-nosotros': 3, 'p-ustedes': 4, 'p-ellos': 5, 'p-ellas': 5,
}
function ruIndexFor(pron: Word): number {
  return RU_INDEX[pron.id] ?? 2
}

/** Русский субъект во мн.ч. или вежливый «вы» (для должны/будут) */
function ruPluralSubject(pron: Word): boolean {
  return pron.id === 'p-usted' || pron.id === 'p-ustedes' ||
    pron.pronoun?.impliedNumber === 'pl'
}

/** Форма русского глагола для местоимения-подлежащего */
function ruVerbP(verb: Word, pron: Word): string {
  return verb.verb?.ruForms?.[ruIndexFor(pron)] ?? (verb.verb?.ruInf ?? verb.ru[0] ?? verb.es)
}

/** Форма русского глагола по индексу */
function ruVerbI(verb: Word, idx: number): string {
  return verb.verb?.ruForms?.[idx] ?? (verb.verb?.ruInf ?? verb.ru[0] ?? verb.es)
}

/** Русские формы «глагол + прямое дополнение»: estudiar с объектом —
 *  «изучаю», без объекта — «учусь» (жалоба: «Они не учатся русский язык») */
const RU_OBJ_FORMS: Record<string, string[]> = {
  'v-estudiar': ['изучаю', 'изучаешь', 'изучает', 'изучаем', 'изучаете', 'изучают'],
}

/** Форма русского глагола с прямым дополнением по индексу */
function ruVerbObjI(verb: Word, idx: number): string {
  return RU_OBJ_FORMS[verb.id]?.[idx] ?? ruVerbI(verb, idx)
}

/** Форма русского глагола с прямым дополнением для местоимения */
function ruVerbObjP(verb: Word, pron: Word): string {
  return ruVerbObjI(verb, ruIndexFor(pron))
}

/** «нести» — форма llevar с переносимым предметом: «Он несёт (сейчас)
 *  деньги» («¿Está llevando dinero?»). Привычное «носить (сейчас)»
 *  противоречиво — «сейчас» несут, а не носят */
const RU_CARRY_FORMS: Record<string, string[]> = {
  'v-llevar': ['несу', 'несёшь', 'несёт', 'несём', 'несёте', 'несут'],
}

/** «вспоминаю» — форма recordar в герундии: «Estoy recordando su nombre» —
 *  «Я вспоминаю (сейчас) его имя». «Помню (сейчас)» противоречиво, как и
 *  «помню (вообще, не сейчас)»: помнить — состояние, состояния не бывают
 *  «сейчас» (жалоба пользователя); у recordar есть второй перевод
 *  «вспоминать» — процесс, ему «(сейчас)» подходит */
const RU_PROG_FORMS: Record<string, string[]> = {
  'v-recordar': ['вспоминаю', 'вспоминаешь', 'вспоминает', 'вспоминаем', 'вспоминаете', 'вспоминают'],
}

/** Переносимое ли дополнение у llevar (телефон, деньги, ключ…)? */
function llevarCarriesNoun(verb: Word, noun: Word | null | undefined): boolean {
  return verb.id === 'v-llevar' && !!noun && LLEVAR_CARRY_NOUNS.has(noun.id)
}

/**
 * Пары «глагол|существительное», где число дополнения СЛЕДУЕТ за числом
 * подлежащего (matchPairs в verbObj-юнитах): несколько человек не несут
 * ОДИН предмет — «Его отцы носят (ту) ручку», «Наши друзья не носят
 * телефон» не генерируем, только «несут ручки/телефоны»
 * (жалоба: «Всё носят одну ручку?»). Исключения:
 * — dinero — масса: «несут (все вместе) деньги» естественно и в ед.ч.
 *   испанского (el dinero), по-русски «деньги» plural-only сам даёт мн.ч.;
 * — одежда/аксессуары (camisa, bolsa, reloj…) — «носят», форма на всех:
 *   «носят (одну и ту же) рубашку» — нормальная фраза про форму;
 * — reloj и по-русски plural-only («часы»).
 */
const LLEVAR_TIE_PAIRS: ReadonlySet<string> = new Set(
  ['n-llave', 'n-telefono', 'n-libro', 'n-pluma', 'n-lapiz', 'n-computadora', 'n-carta'].map(
    (id) => `v-llevar|${id}`,
  ),
)

/** Форма русского глагола с дополнением, зависящая от ДОПОЛНЕНИЯ:
 *  llevar + переносимое — «нести» («Он несёт (сейчас) телефон»),
 *  одежда/аксессуары — «носить»; recordar в герундии — «вспоминаю» */
function ruVerbObjForNoun(verb: Word, pron: Word, noun: Word | null | undefined): string {
  if (llevarCarriesNoun(verb, noun)) {
    return RU_CARRY_FORMS[verb.id]?.[ruIndexFor(pron)] ?? ruVerbObjP(verb, pron)
  }
  return RU_PROG_FORMS[verb.id]?.[ruIndexFor(pron)] ?? ruVerbObjP(verb, pron)
}

/** «с собой» после «носить» при переносимом дополнении: «носит телефон»
 *  без «с собой» звучит неполно (жалоба пользователя) */
function ruLlevarSoboy(verb: Word, noun: Word | null | undefined): string {
  return llevarCarriesNoun(verb, noun) ? ' с собой' : ''
}

/** Русский предлог при прямом дополнении: «платить ЗА хлеб» —
 *  по-русски pagar требует «за» */
const RU_OBJ_PREP: Record<string, string> = { 'v-pagar': 'за', 'v-responder': 'на' }

/** Дополнение с глагольным предлогом: «за хлеб» для pagar */
function ruObjNP(verb: Word, np: string): string {
  const prep = RU_OBJ_PREP[verb.id]
  return prep ? `${prep} ${np}` : np
}

/** Испанский предлог при прямом дополнении: «платить за еду» —
 *  «pagar POR la comida» (жалоба: «Ella paga la comida» без por);
 *  por не сливается с артиклем: «por el pan», «por la comida» */
const ES_OBJ_PREP: Record<string, string> = { 'v-pagar': 'por' }

/** Дополнение с испанским глагольным предлогом: «por la comida» */
function esObjNP(verb: Word, np: string): string {
  const prep = ES_OBJ_PREP[verb.id]
  return prep ? joinPrepNP(prep, np) : np
}

/** «нужен/нужна/нужно/нужны» по роду/числу существительного
 *  (necesitar + NP: «Necesito una cama» → «Мне нужна кровать»);
 *  с количеством всегда «нужно»: «нужно много хлеба» */
function ruNecesoForm(noun: Word, num: 'sg' | 'pl', quantity: boolean): string {
  if (quantity) return 'нужно'
  if (num === 'pl' || noun.ruPluralOnly) return 'нужны'
  const g = noun.ruGender ?? 'm'
  return g === 'f' ? 'нужна' : g === 'n' ? 'нужно' : 'нужен'
}

/** Лицо местоимения-подлежащего */
function pronPerson(pron: Word): VerbPerson {
  return pron.pronoun?.person ?? '3s'
}

/** Род/число местоимения для согласования */
function pronGender(pron: Word): 'm' | 'f' {
  return pron.pronoun?.impliedGender ?? 'm'
}
function pronNumber(pron: Word): 'sg' | 'pl' {
  return pron.pronoun?.impliedNumber ?? 'sg'
}

/** «по-испански»: испанский → по-испански (без слова «язык») */
function ruLanguageAdverb(lang: Word): string {
  const w = (lang.ru[0] ?? lang.es).split(' ')[0] ?? lang.es
  return 'по-' + w.replace(/(ый|ий)$/, '') + 'и'
}

/** Краткая форма состояния (устал / устала / устали) для местоимения */
function ruShortFor(adj: Word, pron: Word): string {
  const s = adj.ruShort
  if (!s) return adj.ru[0] ?? adj.adj!.m
  if (ruPluralSubject(pron)) return s.pl
  return pronGender(pron) === 'f' ? s.f : s.m
}

/** Русское прилагательное для местоимения-подлежащего: с вежливым «Вы» —
 *  мн.ч. («Вы старые», как и «Вы работали») */
function ruAdjForPron(adj: Word, pron: Word): string {
  return ruAdjForm(adj.ru[0] ?? adj.adj!.m, pronGender(pron), ruPluralSubject(pron) ? 'pl' : 'sg')
}

/** Русская именная группа в винительном падеже (вижу курицу).
 *  Прилагательное и определитель согласуются и в падеже: дешёвую музыку,
 *  мою машину; м.р./с.р./мн.ч. неодушевлённых совпадают с именительным.
 *  possCtx — контекст притяжательных («свой», подмена tu→su при «Вы»):
 *  по умолчанию выводится из подлежащего fill.s; io-шаблоны передают
 *  контекст явно (подлежащее там подразумевается получателем). */
export function npRuAcc(fill: Fill, role: string, articleHint = false, possCtx: PossCtx = 'auto'): string {
  const noun = fill[role + '#noun'] as Word
  const det = ruPossSwap(fill, role, fill[role + '#det'] as Word | null, possCtx)
  const adj = fill[role + '#adj'] as Word | null
  const numRaw = (fill[role + '#num'] as 'sg' | 'pl') ?? 'sg'
  const isQuantity = !!det?.det?.quantity
  const isArticle = !!det?.det?.definite || !!det?.det?.indefinite
  // русские plural-only существительные (часы, деньги) согласуются во мн.ч.
  const num = noun.ruPluralOnly ? 'pl' : numRaw
  const g = noun.ruGender ?? 'm'
  const parts: string[] = []
  // подсказка артикля на месте артикля: «вижу (какую-то) учительницу»;
  // hint с ведущим пробелом — обрезаем (join(' ') сам ставит пробелы)
  if (articleHint) {
    const hint = ruArticleHint(noun, det, numRaw, 'acc')
    if (hint) parts.push(hint.trim())
  }
  // одушевлённое м.р. в вин.: определитель и прилагательное —
  // форма родительного («вижу твоего пса/того кролика», не «твой пса»)
  const animate = noun.animate ?? (noun.nounClass === 'person' || noun.nounClass === 'family' || noun.nounClass === 'animal')
  if (det && !isArticle && !isQuantity) {
    const genDet = animate && g === 'm' ? ruDetGenitive(det, noun) : null
    parts.push(genDet ?? ruDetForm(det, g, num, 'acc'))
  }
  if (adj && !isQuantity) {
    const masc = adj.ruByClass?.[noun.nounClass ?? 'thing'] ?? (adj.ru[0] ?? adj.adj!.m)
    parts.push(animate && g === 'm' ? ruAdjGenitive(adj, noun) : ruAdjForm(masc, g, num, 'acc'))
  }
  if (isQuantity) {
    // «много/мало» + родительный: много работы; счётные продукты — мн.ч.: много яиц
    parts.push(det!.ru[0] ?? '', ruQuantityGen(noun))
    return parts.join(' ')
  }
  // винительный: ж.р. -а→-у/-я→-ю, остальное = именительный;
  // мн.ч. неодушевлённых = им. мн.ч. («несут ручки»,
  // а не «несут ручку» — согласование переносимого с подлежащим);
  // одушевлённые м.р. — род. мн.ч. (лица идут через ruNounCaseWithDet)
  parts.push(num === 'pl' ? (animate && g === 'm' ? ruGenitivePlural(noun) : ruPlural(noun)) : ruAccusative(noun))
  return parts.join(' ')
}

/**
 * Русская именная группа в РОДИТЕЛЬНОМ падеже с подсказкой артикля —
 * для сравнений: «дороже (какого-то) кофе», «лучше моего стола».
 * Раньше второй член сравнения терял определитель и подсказку целиком
 * («El pan es más grande que un café» → «хлеб больше кофе» — промпт
 * не отличал «que un café» от «que el café» и терял «mi»; el/la теперь
 * без подсказки — голое существительное).
 * Прилагательного в этих юнитах нет (withAdj: false).
 */
export function npRuGen(fill: Fill, role: string): string {
  const noun = fill[role + '#noun'] as Word
  const det = fill[role + '#det'] as Word | null
  const numRaw = (fill[role + '#num'] as 'sg' | 'pl') ?? 'sg'
  const num = noun.ruPluralOnly ? 'pl' : numRaw
  const g = noun.ruGender ?? 'm'
  const isArticle = !!det?.det?.definite || !!det?.det?.indefinite
  const parts: string[] = []
  const hint = ruArticleHint(noun, det, numRaw, 'gen')
  if (hint) parts.push(hint.trim())
  if (det && !isArticle && !det.det?.quantity) {
    // мой/этот — форма родительного («моего»); количества в subject-наборе нет
    const form = ruDetCaseForm(det, noun, 'de', num)
    parts.push(form || ruDetForm(det, g, num))
  }
  parts.push(ruGenitive(noun))
  return parts.join(' ')
}

/**
 * Испанская форма числа ПЕРЕД существительным: uno → un (м.р.)/una (ж.р.),
 * veintiuno → veintiún (м.р.)/veintiuna (ж.р.) — апокопа (исп. apócope).
 * Остальные числа перед существительным не меняются.
 */
function numEs(num: Word, noun: Word): string {
  // uno/veintiuno → apócope перед м.р. ед.ч.: «un grado», «veintiún grados»
  if (num.id === 'num-uno') return noun.gender === 'f' ? 'una' : 'un'
  if (num.id === 'num-veintiuno') return noun.gender === 'f' ? 'veintiuna' : 'veintiún'
  // сотни согласуются по роду исп. существительного: doscientas libras/
  // horas/semanas, не «doscientos libras» (аудит фраз, RAE)
  if (/^num-(dos|tres|cuatro)cientos$|^num-quinientos$|^num-(seis|sete|ocho|nove)cientos$/.test(num.id)) {
    return noun.gender === 'f' ? num.es.replace(/os$/, 'as') : num.es
  }
  // «un millón de libros» — с millón испанский требует «de»
  if (num.id === 'num-millon') return `${num.es} de`
  return num.es
}

/**
 * Русская форма числительного по роду существительного:
 * два/две, двадцать один/двадцать одна; для существительных,
 * существующих только во мн.ч. (часы) — собирательные (двое/трое)
 * или «двадцать одни».
 */
function ruNumForm(num: Word, noun: Word): string {
  const ru = noun.ruGender ?? 'm'
  const fem = ru === 'f'
  const neut = ru === 'n'
  if (noun.ruPluralOnly) {
    const coll: Record<string, string> = { 'num-dos': 'двое', 'num-tres': 'трое', 'num-cuatro': 'четверо' }
    if (num.id === 'num-veintiuno') return 'двадцать одни'
    return coll[num.id] ?? (num.ru[0] ?? num.es)
  }
  if (num.id === 'num-dos') return fem ? 'две' : 'два'
  if (num.id === 'num-veintiuno') {
    if (fem) return 'двадцать одна'
    if (neut) return 'двадцать одно'
    return 'двадцать один'
  }
  if (num.id === 'num-veintidos') return fem ? 'двадцать две' : 'двадцать два'
  return num.ru[0] ?? num.es
}

/**
 * Существительное при числительном по-русски:
 * 1, 21, 31… — им.п. ед.ч. («двадцать один стол», НО 11 → «одиннадцать столов»);
 * 2–4, 22–24… — род.п. ед.ч. («два стола», «двадцать две книги»);
 * 5+ (и 11–19) — род.п. мн.ч. («пять столов», «двадцать книг», «сто книг»).
 * Существительные только во мн.ч.: при 1/21 — им.п. мн.ч. («двадцать одни часы»),
 * при собирательных и 5+ — род.п. («двое часов», «пять часов»).
 */
function ruNounWithNum(num: Word, noun: Word): string {
  if (noun.ruPluralOnly) {
    const n = NUM_VALUE[num.id] ?? 5
    if (n % 10 === 1 && n !== 11 && n !== 100) return ruPlural(noun)
    return ruGenitive(noun)
  }
  const n = NUM_VALUE[num.id] ?? 5
  const unit = n % 10
  if (unit === 1 && n !== 11 && n !== 100) return ruNominative(noun)
  if (unit >= 2 && unit <= 4 && (n < 11 || n > 14)) return ruGenitive(noun)
  return ruGenitivePlural(noun)
}

/** Числительное + существительное: «два стола», «двадцать один стол», «пять столов» */
function ruNumPhrase(num: Word, noun: Word): string {
  return `${ruNumForm(num, noun)} ${ruNounWithNum(num, noun)}`
}

// ============================================================
// A2: ПРОШЕДШЕЕ ВРЕМЯ (уроки 40–42) — Pretérito indefinido
// ============================================================

/** Маркеры прошедшего времени (уроки 40 + 80): многословные «la semana
 *  pasada» — одна плитка. Только в шаблонах прошедшего времени.
 *  el otro día (урок 80) — «на днях»: закрытый период, как ayer,
 *  но недавний — в сессиях урока 80+ подхватывается автоматически */
export const PAST_MARKERS: Word[] = [
  'adv-ayer', 'adv-anoche', 'adv-semana-pasada', 'adv-mes-pasado', 'adv-ano-pasado',
  'adv-otro-dia',
].map(getWord)

/** Русские формы маркеров (в начале фразы — с заглавной): «На прошлой неделе…» */
const PAST_MARKER_RU: Record<string, string> = {
  'adv-ayer': 'Вчера',
  'adv-anoche': 'Вчера ночью',
  'adv-semana-pasada': 'На прошлой неделе',
  'adv-mes-pasado': 'В прошлом месяце',
  'adv-ano-pasado': 'В прошлом году',
  'adv-otro-dia': 'На днях',
}

/** Глаголы, полные без дополнения, в прошедшем: «Ayer trabajé»,
 *  «Anoche jugué», «La semana pasada descansé». comer/beber — ТОЛЬКО
 *  с дополнением (t-past-obj): у них ruPast — совершенный вид
 *  («съел», «выпил»), который без объекта не звучит —
 *  «Вы (вежл.) съел в прошлом году?» — так не говорят */
export const PAST_BARE_VERBS: Word[] = [
  'v-trabajar', 'v-estudiar', 'v-vivir', 'v-dormir',
  'v-jugar', 'v-viajar', 'v-caminar', 'v-descansar', 'v-bailar', 'v-cantar',
  'v-correr', 'v-nadar', 'v-salir', 'v-llegar', 'v-volver',
].map(getWord)

/** Переходные глаголы в прошедшем: «Comí pan», «Leí el libro»,
 *  «Pagó por la comida» (prepositional pagar — через esObjNP).
 *  Стем-ченджеры урока 76: prefirió (e→i, как pedir), encontró и
 *  contó — правильный indefinido (чередование только в настоящем) */
export const PAST_OBJ_VERBS: Word[] = [
  'v-comer', 'v-beber', 'v-leer', 'v-escribir', 'v-ver', 'v-pagar', 'v-buscar',
  'v-terminar', 'v-abrir', 'v-cerrar', 'v-empezar', 'v-comprar', 'v-perder',
  'v-traer', 'v-hacer', 'v-decir', 'v-pedir', 'v-oir', 'v-ganar', 'v-limpiar',
  'v-cocinar', 'v-dar',
  'v-encontrar', 'v-preferir', 'v-contar',
].map(getWord)

/** Русские формы прошедшего С дополнением (как RU_OBJ_FORMS):
 *  estudiar с объектом — «изучал испанский», без объекта — «занимался» */
const RU_PAST_OBJ_FORMS: Record<string, { m: string; f: string; pl: string }> = {
  'v-estudiar': { m: 'изучал', f: 'изучала', pl: 'изучали' },
}

/**
 * Русская форма прошедшего времени по роду и числу субъекта:
 * «я работал» / «она работала» / «они работали» (ср.р. = м.р.).
 * Вежливое «Вы» (usted) — по-русски всегда мн.ч.: «Вы работали»
 * (impliedNumber у usted — sg, по испанской грамматике).
 */
function ruPastForPron(verb: Word, pron: Word): string {
  const rp = verb.verb?.ruPast
  if (!rp) return verb.verb?.ruInf ?? verb.ru[0] ?? verb.es
  if (ruPluralSubject(pron)) return rp.pl
  return pronGender(pron) === 'f' ? rp.f : rp.m
}

/**
 * Русский прошедший в рамке ЖЕЛАНИЯ («хочу, чтобы ты…», «хоть бы ты…»):
 * совершенный вид по умолчанию — без контекста желание читается как
 * единичный результат («чтобы мы оставили», не «оставляли»; «чтобы ты
 * позвонил», не «звонил» — замечание пользователя). Совершенная пара
 * берётся из RU_PERF_PAST (посетил, приготовил, позвонил) или ruPast
 * (пришёл, купил); у длительных без пары остаётся несовершенный ruPast
 * («чтобы ты работал», «хоть бы она спала») — там он и естественен.
 * Род/число субъекта — как в ruPastForPron (вежливое «Вы» — мн.ч.).
 */
function ruWishPastFor(verb: Word, pron: Word): string {
  const rp = RU_PERF_PAST[verb.id] ?? verb.verb?.ruPast
  if (!rp) return ruPastForPron(verb, pron)
  if (ruPluralSubject(pron)) return rp.pl
  return pronGender(pron) === 'f' ? rp.f : rp.m
}

// ============================================================
// A2: ТЕЛО И ЗДОРОВЬЕ (урок 44)
// ============================================================

/** Части тела: ТОЛЬКО в шаблоне «Me duele…» (класс body исключает
 *  их из общих пулов — «Compré una cabeza» не генерируем) */
export const BODY_PARTS: Word[] = ALL_WORDS.filter((w) => w.nounClass === 'body')

/** Части тела в шаблоне боли: без pelo. Волосы не болят (жалоба
 *  пользователя: «волосы не могут болеть»), а испанское el pelo —
 *  ед.ч. при русской глоссе мн.ч. «волосы» (ruPluralOnly) давало
 *  в любом числе либо «болит волосы» (рассогласование), либо
 *  «me duelen los pelos» (по-испански не говорят). «Мыть/чесать
 *  волосы» остаётся в коллокациях lavar/cepillar — там всё легально */
export const DUELE_PARTS: Word[] = BODY_PARTS.filter((w) => w.id !== 'n-pelo')

/** Русская глосса части тела без пояснений в скобках: словарные
 *  уточнения «ухо (снаружи)», «рука (от плеча)» нужны в словаре и
 *  упражнениях на слово, но в фразе боли «У меня болят уши
 *  (снаружи)» — мусор (аудит странных фраз) */
function ruBodyGloss(noun: Word, num: GramNumber): string {
  return ruNounForm(noun, noun.ruPluralOnly ? 'pl' : num).replace(/\s*\([^)]*\)/g, '')
}

/** Русские родительные местоимений-дополнений для «У … болит»: me → меня,
 *  le → него (le — «ему/ей», по умолчанию м.р.), les → них */
const DUELE_GEN: Record<string, string> = {
  'p-me': 'меня', 'p-te': 'тебя', 'p-le': 'него', 'p-les': 'них', 'p-nos': 'нас',
}

// ============================================================
// A2: ТРАНСПОРТ (урок 45)
// ============================================================

/** Транспорт: «Voy en guagua» — только в своём шаблоне (класс transport),
 *  плюс carro из урока 15 («Voy en carro» — как «en guagua») */
export const TRANSPORT_NOUNS: Word[] = [
  ...ALL_WORDS.filter((w) => w.nounClass === 'transport'),
  getWord('n-carro'),
]

/** Русские формы «ехать» (ir + транспорт — «Я еду», не «я иду»):
 *  «Вы» (и вежл. ед.ч., и мн.ч.) — всегда «едете», как ruForms[4]
 *  («Вы едут» — так не говорят, жалоба пользователя) */
const RU_GO_FORMS: Record<string, string> = {
  'p-yo': 'еду', 'p-tu': 'едешь', 'p-usted': 'едете', 'p-el': 'едет', 'p-ella': 'едет',
  'p-nosotros': 'едем', 'p-ustedes': 'едете', 'p-ellos': 'едут', 'p-ellas': 'едут',
}

/** Русские формы «плыть» для корабля: «плыву на корабле» — «еду на
 *  корабле» звучит менее естественно (предпочтение пользователя).
 *  В испанском остаётся ir: «Voy en barco» — норма */
const RU_SWIM_FORMS: Record<string, string> = {
  'p-yo': 'плыву', 'p-tu': 'плывёшь', 'p-usted': 'плывёте', 'p-el': 'плывёт', 'p-ella': 'плывёт',
  'p-nosotros': 'плывём', 'p-ustedes': 'плывёте', 'p-ellos': 'плывут', 'p-ellas': 'плывут',
}

// ============================================================
// A2: ПОГОДА В ПРОШЕДШЕМ (урок 40)
// ============================================================

/** Осадки в прошлом: llovió → «шёл дождь» */
const WEATHER_PAST_RU: Record<string, { aff: string; neg: string }> = {
  'v-llover': { aff: 'шёл дождь', neg: 'не шёл дождь' },
  'v-nevar': { aff: 'шёл снег', neg: 'не шёл снег' },
}

// ============================================================
// A2 ВОЛНА 2: ВОЗВРАТНЫЕ (урок 48), IMPERFECTO (49), FUTURO (50)
// ============================================================

/** Возвратные глаголы (урок 48): ТОЛЬКО в своих шаблонах. В общие оси
 *  не попадают — CONJUGATED_VERBS отфильтровывает verb.refl */
export const REFL_VERBS: Word[] = [
  'v-levantarse', 'v-despertarse', 'v-ducharse', 'v-afeitarse',
  'v-maquillarse', 'v-acostarse',
].map(getWord)

/** Возвратные с ЧАСТЬЮ ТЕЛА (урок 48): me cepillo los dientes, me lavo
 *  las manos. В REFL_VERBS не входят — без части тела «me cepillo»
 *  не генерируем (голый «я чищу» по-русски неполон) */
export const REFL_BODY_VERBS: Word[] = ['v-cepillarse', 'v-lavarse'].map(getWord)

/** Части тела по глаголу: cepillarse — зубы, lavarse — руки/лицо.
 *  «Me lavo los dientes» не говорят — это cepillarse */
const REFL_BODY_NOUNS: Record<string, string[]> = {
  'v-cepillarse': ['n-diente'],
  'v-lavarse': ['n-mano', 'n-cara'],
}

/** Все части тела пула (fallback для подсчёта до выбора глагола) */
const REFL_BODY_NOUN_LIST: Word[] = [...new Set(Object.values(REFL_BODY_NOUNS).flat())].map(getWord)

/** Число испанского артикля у части тела: los dientes, las manos,
 *  но la cara (ед.). По-русски все во мн.ч., кроме «лицо» */
const REFL_BODY_NUMBER: Record<string, 'sg' | 'pl'> = {
  'n-diente': 'pl', 'n-mano': 'pl', 'n-cara': 'sg',
}

/** Слитые местоимения с con (урок 23): conmigo/contigo — единственные
 *  слитые формы con + местоимение в испанском */
export const CON_PRONOUNS: Word[] = ['p-conmigo', 'p-contigo'].map(getWord)

/** Части дня (урок 48): многословные плитки «por la mañana» — одна плитка */
export const DAYTIME_MARKERS: Word[] = [
  'adv-por-manana', 'adv-por-tarde', 'adv-por-noche',
].map(getWord)

/** Русские части дня (в начале фразы — с заглавной) */
const DAYTIME_RU: Record<string, string> = {
  'adv-por-manana': 'Утром',
  'adv-por-tarde': 'Днём',
  'adv-por-noche': 'Вечером',
}

/** Семантика части дня: «Утром ложусь» не генерируем —
 *  вставать/просыпаться утром, ложиться вечером/ночью */
const DAYTIME_REFLEXIVE_VERBS: Record<string, string[]> = {
  'adv-por-manana': ['v-despertarse', 'v-levantarse', 'v-ducharse', 'v-afeitarse', 'v-maquillarse'],
  'adv-por-tarde': ['v-ducharse', 'v-afeitarse', 'v-maquillarse'],
  'adv-por-noche': ['v-ducharse', 'v-afeitarse', 'v-maquillarse', 'v-acostarse'],
}

/** «a las + час»: a la una (ед.ч.), a las dos… — как в t-es-la-hora */
function aLasHour(num: Word): string {
  const h = NUM_VALUE[num.id] ?? 2
  return h === 1 ? 'a la una' : `a las ${num.es}`
}

/** «в час / в два часа / в пять часов» */
function hourRu(num: Word): string {
  const h = NUM_VALUE[num.id] ?? 2
  if (h === 1) return 'в час'
  const word = h <= 4 ? 'часа' : 'часов'
  return `в ${num.ru[0] ?? num.es} ${word}`
}

/** Маркеры Pretérito imperfecto (урок 49 + de niño урока 75): привычное,
 *  повторявшееся. Противопоставление: «вчера» → trabajé (indefinido),
 *  «раньше» → trabajaba */
export const IMP_MARKERS: Word[] = [
  'adv-antes', 'adv-normalmente', 'adv-todos-los-dias', 'adv-de-nino',
].map(getWord)

const IMP_MARKER_RU: Record<string, string> = {
  'adv-antes': 'Раньше',
  'adv-normalmente': 'Обычно',
  'adv-todos-los-dias': 'Каждый день',
  'adv-de-nino': 'В детстве',
}

/** Маркеры Futuro simple (урок 50): планы. «Завтра» — слово A1 (урок 19),
 *  в оси будущего оно уместно: гейт шаблона — esta noche (урок 50) */
export const FUT_MARKERS: Word[] = [
  'adv-esta-noche', 'adv-pronto', 'adv-manana',
].map(getWord)

const FUT_MARKER_RU: Record<string, string> = {
  'adv-esta-noche': 'Сегодня вечером',
  'adv-pronto': 'Скоро',
  'adv-manana': 'Завтра',
}

/** Маркеры perfecto compuesto (урок 74): недавнее прошлое */
export const PERFECT_MARKERS: Word[] = [
  'adv-hoy', 'adv-ya', 'adv-esta-semana', 'adv-esta-manana',
].map(getWord)

const PERFECT_MARKER_RU: Record<string, string> = {
  'adv-hoy': 'Сегодня',
  'adv-esta-semana': 'На этой неделе',
  'adv-esta-manana': 'Сегодня утром',
  // adv-ya — особое место в русской фразе: «Я УЖЕ поел» (см. шаблоны)
}

/** Действия, звучащие просьбой результата и без дополнения:
 *  «He trabajado», «He comido», «He leído» (объект — в t-perf-obj) */
export const PERFECT_BARE_VERBS: Word[] = [
  'v-trabajar', 'v-vivir', 'v-comer', 'v-beber', 'v-dormir',
  'v-viajar', 'v-caminar', 'v-descansar', 'v-leer', 'v-escribir',
].map(getWord)

/** Подмножество PAST_OBJ_VERBS для перфекта: все причастия правильные
 *  или есть в карте PARTICIPLE_IRREGULAR (ver → visto, hacer → hecho) */
export const PERFECT_OBJ_VERBS: Word[] = [
  'v-comer', 'v-beber', 'v-leer', 'v-escribir', 'v-ver',
  'v-hacer', 'v-comprar', 'v-terminar', 'v-abrir',
].map(getWord)

// ============================================================
// A2 ВОЛНА 4 (урок 75): КОНТРАСТ ДВУХ ПРОШЕДШИХ — фон (imperfecto)
// + эпизод (indefinido) в одной фразе. Новых глаголов нет: контраст
// тренируется на уже известных действиях.
// ============================================================

/** Союзы фона (урок 75 + когда урока 22): открывают длительный фон
 *  в imperfecto — «Mientras yo trabajaba…», «Cuando yo vivía…» */
export const CONTR_MARKERS: Word[] = ['c-cuando', 'c-mientras'].map(getWord)

const CONTR_MARKER_RU: Record<string, string> = {
  'c-cuando': 'Когда',
  'c-mientras': 'Пока',
}

/** Глаголы-эпизоды: врываются в фон. Русский ruPast — совершенный вид
 *  («приехал», «вышел», «вернулся», «пришёл»): эпизод в русском —
 *  всегда завершённый, в отличие от фона («работал») */
export const INTERRUPT_VERBS: Word[] = [
  'v-llegar', 'v-salir', 'v-volver', 'v-venir',
].map(getWord)

/** Маркеры длительной части в паре «до/теперь» (урок 75): Antes…,
 *  ahora…; De niño…, ahora…; Normalmente…, ahora… */
export const CONTR_IMP_MARKERS: Word[] = [
  'adv-antes', 'adv-de-nino', 'adv-normalmente',
].map(getWord)

// ============================================================
// A2 ВОЛНА 7 (урок 80): ТРИ ПРОШЕДШИХ — выбор времени по маркеру.
// Perfecto (отрезок не закрыт) против indefinido (отрезок закрыт);
// русский вид не решает — время выбирает маркер.
// ============================================================

/** Периоды, ещё НЕ закрытые к моменту речи (perfecto). ya —
 *  маркер результата, а не периода: в паре с закрытым периодом
 *  («Ya he descansado, ayer trabajé») звучит о другом — в пару
 *  не входит */
export const PERFECT_PERIOD_MARKERS: Word[] = [
  'adv-hoy', 'adv-esta-semana', 'adv-esta-manana',
].map(getWord)

/** Глаголы минимальной пары: работают БЕЗ дополнения в обеих
 *  осях (как PAST_BARE_VERBS), причастия правильные -ado/-ido.
 *  vivir не входит: «he vivido» без места не звучит — для этого
 *  есть t-past-estar-place (Anoche estuve en casa) */
export const CONTR_PERF_PAST_VERBS: Word[] = [
  'v-trabajar', 'v-dormir', 'v-viajar', 'v-caminar', 'v-descansar',
].map(getWord)

/** Действия «ещё не сделанные»: результат отсутствует к моменту
 *  речи — ответ на приглашение «Vamos a comer» (урок 78) и вопрос
 *  «¿Ya has comido?». Причастия регулярны (leído — орфография,
 *  escrito — в карте PARTICIPLE_IRREGULAR) */
export const TODAVIA_NO_VERBS: Word[] = [
  'v-comer', 'v-beber', 'v-dormir', 'v-descansar', 'v-trabajar',
  'v-viajar', 'v-leer', 'v-escribir',
].map(getWord)

/** Русские формы «ещё не …»: вид несовершенный — до сих пор НЕ
 *  занимался («Я ещё не ел», не «не съел»): «todavía no» описывает
 *  отсутствие опыта к моменту речи, а не свершившийся факт */
const TODAVIA_NO_RU: Record<string, string> = {
  'v-comer': 'ел', 'v-beber': 'пил', 'v-dormir': 'спал',
  'v-descansar': 'отдыхал', 'v-trabajar': 'работал',
  'v-viajar': 'путешествовал', 'v-leer': 'читал', 'v-escribir': 'писал',
}

const CONTR_IMP_MARKER_RU: Record<string, string> = {
  'adv-antes': 'Раньше',
  'adv-de-nino': 'В детстве',
  'adv-normalmente': 'Обычно',
}

/** Действия без дополнения — общая ось для imperfecto и будущего:
 *  шире, чем PAST_BARE_VERBS — «Antes comía» → «Раньше я ел»,
 *  «Mañana comeré» → «Завтра я буду есть»: несовершенный вид и
 *  «буду + инфинитив» не требуют дополнения (в отличие от «съел») */
const HABIT_BARE_VERBS: Word[] = [
  ...PAST_BARE_VERBS.slice(0, 4),
  getWord('v-comer'), getWord('v-beber'),
  ...PAST_BARE_VERBS.slice(4),
]

/**
 * Несовершенный вид русского прошедшего для imperfecto («читал»,
 *  не «прочитал»: ruPast данных описывает indefinido — «Antes leía
 *  libros» → «Раньше я читал книги», а не «прочитал»). Карта живёт в
 *  общем модуле shared/ru-imp-past.ts (импорт в шапке файла) — глосс
 *  дрилла «Спряжений» (оси imperfecto/condicional) читает ту же таблицу.
 */

/** Русский прошедший несовершенный по роду/числу субъекта
 *  (вежливое «Вы» — мн.ч., как в ruPastForPron) */
function ruImpPastFor(verb: Word, pron: Word): string {
  const rp = IMP_RU_PAST[verb.id]
  if (!rp) return ruPastForPron(verb, pron)
  if (ruPluralSubject(pron)) return rp.pl
  return pronGender(pron) === 'f' ? rp.f : rp.m
}

/** В шаблоне с дополнением estudiar — «изучал испанский» (как RU_PAST_OBJ_FORMS
 *  у indefinido), без дополнения остаётся «занимался» из IMP_RU_PAST */
const IMP_RU_OBJ_FORMS: Record<string, { m: string; f: string; pl: string }> = {
  'v-estudiar': { m: 'изучал', f: 'изучала', pl: 'изучали' },
}

/** Форма imperfecto-русского в шаблоне С дополнением */
function ruImpPastObjFor(verb: Word, pron: Word): string {
  const rp = IMP_RU_OBJ_FORMS[verb.id] ?? IMP_RU_PAST[verb.id]
  if (!rp) return ruPastForPron(verb, pron)
  if (ruPluralSubject(pron)) return rp.pl
  return pronGender(pron) === 'f' ? rp.f : rp.m
}

// ============================================================
// A2 ВОЛНА 5 (уроки 76–77): чередование корня («сапог») и
// condicional («бы») — пулы для коммуникативных осей
// ============================================================

/** Что ищут (урок 76): вещи и животные (в т.ч. еда — «No encuentro
 *  la sal») + места («No encuentro el hotel»). Абстракции и языки
 *  не ищут («No encuentro la vida» — нет) */
const ENCONTRAR_NOUNS: Word[] = [
  ...THING_NOUNS.filter((w) => w.nounClass === 'thing' || w.nounClass === 'food' || w.nounClass === 'animal'),
  ...HUMAN_PLACE_NOUNS,
]

/** Русское условное poder: ruPast — совершенный вид («смог»),
 *  для «бы» нужен несовершенный (мог бы/могла бы/могли бы) */
const PODER_COND_RU = { m: 'мог бы', f: 'могла бы', pl: 'могли бы' } as const

/** Инфинитивы condicional (урок 77): «полные без дополнения» +
 *  действия-желания («Me gustaría viajar» — путешествовать без
 *  объекта звучит), которых нет в консервативном BARE_OK_VERBS */
const COND_BARE_VERBS: Word[] = [
  ...BARE_OK_VERBS,
  ...['v-viajar', 'v-descansar', 'v-bailar', 'v-cantar', 'v-caminar', 'v-nadar', 'v-jugar'].map(getWord),
]

/** Инфинитивы приглашения «Vamos a…» (урок 78): действия, которые
 *  звучат как предложение («Давай танцевать», «Давай поедим»), —
 *  без модальных и «понимать/приходить», где «Давай понимать»
 *  не говорят */
const VAMOS_A_VERBS: Word[] = [
  'v-comer', 'v-bailar', 'v-cantar', 'v-caminar', 'v-nadar', 'v-jugar',
  'v-descansar', 'v-viajar', 'v-dormir', 'v-estudiar', 'v-trabajar', 'v-leer',
].map(getWord)

// ============================================================
// A2 ВОЛНА 6 (урок 79): imperativo III — приглашение с
// направлением «vamos a + место» (Vamos al cine) — пул осей
// ============================================================

/** Места приглашения «Vamos a…»: социальные и прогулочные — куда
 *  ЗОВУТ (кино, пляж, парк, ресторан), а не куда ходят по нужде
 *  (больница, банк). Испанская сторона: определённый артикль +
 *  контракция a + el = al (al cine, al centro), но «a la playa»;
 *  casa — особый случай «Vamos a casa» (без артикля). Русская
 *  сторона: готовое направление из ruCases.a («в кино», «на пляж»,
 *  «домой») — падеж русскоговорящий знает сам */
export const VAMOS_PLACE_NOUNS: Word[] = [
  'n-cine', 'n-playa', 'n-parque', 'n-restaurante', 'n-bar', 'n-teatro',
  'n-museo', 'n-plaza', 'n-mercado', 'n-bodega', 'n-fiesta', 'n-concierto',
  'n-centro', 'n-casa',
].map(getWord)

/** Русское направление для приглашений, когда ruCases.a нет
 *  (fiesta/concierto — класс thing): «на вечеринку», «на концерт» */
const VAMOS_PLACE_RU: Record<string, string> = {
  'n-fiesta': 'на вечеринку',
  'n-concierto': 'на концерт',
}

/**
 * Русское будущее по лицу субъекта: у глагола с естественной парой вида —
 * совершенный вид («куплю», «смогу»), у остальных — несовершенное
 * «буду + инфинитив» («буду работать»).
 */
function ruFutForm(verb: Word, pron: Word): string {
  const rf = verb.verb?.ruFut
  if (rf) return rf[ruIndexFor(pron)]
  return `${ruFuture(pron)} ${verb.verb?.ruInf ?? verb.ru[0] ?? verb.es}`
}

// ============================================================
// A2: СРАВНЕНИЯ (урок 43)
// ============================================================

/** Прилагательные с русской сравнительной степенью: «más caro que» →
 *  «дороже». Универсальные (хороший/большой) без ruComp — не в оси */
export const COMP_ADJECTIVES: Word[] = ALL_WORDS.filter(
  (w) => w.pos === 'adjective' && !!w.ruComp && w.id !== 'a-mejor' && w.id !== 'a-peor',
)

/** Прилагательные, для которых вариант «menos + прилагат.» не генерируем:
 *  размерные пары с прямым антонимом — «Mi café es menos pequeño que
 *  el vino — Мой кофе менее маленький, чем вино» (жалоба пользователя)
 *  не говорят ни по-испански, ни по-русски: противоположное значение
 *  естественно выражает «más + антоним» («más grande» = «больше»).
 *  «menos» остаётся там, где он употребителен: «menos caro» («менее
 *  дорогой»), «menos importante» и т. п. */
const NO_MENOS = new Set([
  'a-pequeno', 'a-grande', // меньше/больше
  'a-alto', 'a-bajo', // выше/ниже
  'a-corto', 'a-largo', // короче/длиннее
  'a-rapido', 'a-lento', // быстрее/медленнее
  'a-fuerte', 'a-debil', // сильнее/слабее
  'a-joven', // старше (más viejo)
  'a-barato', // дороже (más caro); «менее дешёвый» не говорят
])

/** Слово степени «más/menos» оси deg t-compar-adj: для прилагательных
 *  из NO_MENOS остаётся только «más» (без прилагательного — оба слова,
 *  так ось считается в приростах и индексе) */
function degWords(chosen: Fill): Word[] {
  const a = chosen.adj
  const adjId = a && typeof a === 'object' && 'id' in a ? a.id : null
  return ['adv-mas', 'adv-menos']
    .map(getWord)
    .filter((w) => w.id !== 'adv-menos' || !adjId || !NO_MENOS.has(adjId))
}

/** mejor/peor — сравнительные без «más»: «es mejor que» → «лучше» */
export const MEJOR_PEOR_ADJECTIVES: Word[] = ['a-mejor', 'a-peor'].map(getWord)

// ============================================================
// Общие render-хелперы для утверждение/отрицание/вопрос
// ============================================================

// ============================================================
// Шаблоны
// ============================================================

/** Родительная группа при «нет»: [мой/этот] [прилагательное] существительное.
 *  Точный перевод для neg-tener: «нет моего ключа», «нет хорошей одежды» —
 *  иначе эти слова выпадают из перевода и ответ не восстановить
 *  из промпта (жалоба «La hija no tiene poco tiempo»: «мало/много»
 *  и «el/la» с tener вообще не сочетаются — см. engine.objDetsForVerb).
 *  Артикль un/una не передаётся: счётное отвечает «un/una» по правилу
 *  урока 5, масса остаётся голой (см. tip шаблона tener) */
function ruTenerGenitive(noun: Word, det: Word | null, adj: Word | null): string {
  const parts: string[] = []
  const detGen = det ? ruDetGenitive(det, noun) : null
  if (detGen) parts.push(detGen)
  if (adj) parts.push(ruAdjGenitive(adj, noun))
  parts.push(ruGenitive(noun))
  return parts.join(' ')
}

// ============================================================
// B1: пулы и хелперы subjuntivo-шаблонов (уроки 81–88)
// ============================================================

/** Глаголы придаточного в subjuntivo-шаблонах: у всех осмысленный
 *  русский глосс ruPast («позвонил» — «чтобы ты позвонил») или
 *  ruFut («придёшь» — «надеюсь, что придёшь»). Отбор не механический:
 *  все — разговорные действия уроков A1–A2, естественно звучащие
 *  после «quiero que / espero que / me alegra que» */
const SUBJ_WISH_VERBS: Word[] = [
  'v-venir', 'v-llegar', 'v-llamar', 'v-ayudar', 'v-visitar', 'v-escuchar', 'v-cocinar',
  'v-comprar', 'v-limpiar', 'v-terminar', 'v-escribir', 'v-leer', 'v-dormir',
  'v-trabajar', 'v-descansar', 'v-volver', 'v-salir',
].map(getWord)

/** Глаголы косвенной речи «dijo que …»: тот же разговорный набор —
 *  чужие слова о действиях дня */
const INDIRECT_VERBS: Word[] = SUBJ_WISH_VERBS

/** Главное предложение «En cuanto …, мы …»: настоящее в значении
 *  будущего (hablamos — «поговорим») — повторяющиеся действия дня */
const SUBJ_MAIN_VERBS: Word[] = [
  'v-hablar', 'v-comer', 'v-trabajar', 'v-descansar', 'v-vivir', 'v-cocinar', 'v-leer',
].map(getWord)

/** Вторая часть «Si tuviera …, я бы …»: глаголы из таблицы русских
 *  прошедших несовершенного вида (RU_IMP_PAST) — глосс строится
 *  «путешествовал бы»: естественный русский для нереального условия */
const SI_COND_VERBS: Word[] = [
  'v-viajar', 'v-descansar', 'v-bailar', 'v-cantar', 'v-vivir',
  'v-dormir', 'v-leer', 'v-trabajar',
].map(getWord)

/** Существительные нереального условия «Si tuviera …»: то, чего нет
 *  и чего хочется (время, деньги, силы). Русская связка «было/была/были»
 *  задана явно — «время» по правилу окончаний дало бы ж.р. («была время») */
const SI_CONDITION_NOUNS: Word[] = ['n-tiempo', 'n-dinero', 'n-energia'].map(getWord)
const SI_NOUN_WAS: Record<string, string> = { 'n-tiempo': 'было', 'n-dinero': 'были', 'n-energia': 'была' }

/** Люди для поиска «Busco un X que hable …»: специалисты и соседи —
 *  родные (RELATIVE_NOUN_IDS) с неопределённым артиклем не сочетаются */
const RELATIVE_SEARCH_NOUNS: Word[] = [
  'n-vecino', 'n-maestro', 'n-medico', 'n-cocinero', 'n-abogado',
  'n-secretario', 'n-traductor', 'n-contador', 'n-programador',
].map(getWord)

/** Языки для «que hable {lang}» (урок 32) */
const LANGUAGES: Word[] = ['n-espanol', 'n-ruso', 'n-ingles'].map(getWord)

/** Что продают/сдают в объявлениях: вещи и жильё — «Se vende casa»,
 *  «Se alquila apartamento»; не еда («продаётся хлеб» — не объявление) */
const PASSIVE_SALE_NOUNS: Word[] = [
  'n-casa', 'n-carro', 'n-bicicleta', 'n-moto', 'n-telefono', 'n-computadora',
  'n-television', 'n-guitarra',
].map(getWord)

/** Что сдают: жильё — «Se alquila apartamento» */
const PASSIVE_RENT_NOUNS: Word[] = [
  'n-apartamento', 'n-casa', 'n-cuarto',
].map(getWord)

/** Кого ищут в вакансиях: профессии — «Se busca cocinero» */
const PASSIVE_JOB_NOUNS: Word[] = [
  'n-cocinero', 'n-camarero', 'n-maestro', 'n-medico', 'n-conductor',
  'n-secretario', 'n-traductor', 'n-programador', 'n-contador',
].map(getWord)

/** Глаголы догадок и молвы «Seguramente habrá llegado» /
 *  «Se dice que viene»: ежедневные действия с честными
 *  причастиями и совершенным русским прошедшим */
const SUPPOSE_VERBS: Word[] = [
  'v-llegar', 'v-volver', 'v-salir', 'v-dormir', 'v-perder', 'v-encontrar', 'v-empezar',
].map(getWord)

/** Что «само забывается» (se accidental, урок 151): важные мелочи
 *  дня — ключи, телефон, пароль; во мн.ч. глагол меняется: olvidan */
const FORGOTTEN_NOUNS: Word[] = [
  'n-llave', 'n-telefono', 'n-libro', 'n-carta', 'n-pasaporte',
  'n-contrasena', 'n-visado',
].map(getWord)

/** Вспомогательный глагол русского будущего («будешь работать») —
 *  кортеж [я, ты, он/она, мы, вы, они]; вежливое «Вы» (3s) и
 *  ustedes (3p) — «будете» (индекс 4). Зеркало RU_FUT_AUX из conj.ts */
const RU_FUT_AUX = ['буду', 'будешь', 'будет', 'будем', 'будете', 'будут'] as const

/** Русское будущее для subjuntivo-шаблонов «надеюсь/сомневаюсь, что …»:
 *  ruFut глагола («придёшь»), иначе «будешь + инфинитив» (несовершенное
 *  будущее грамматично всегда — «будешь звонить») */
function ruFutureForPron(verb: Word, pron: Word): string {
  const fut = verb.verb?.ruFut
  if (fut) return fut[ruIndexFor(pron)]
  return `${ruFuture(pron)} ${verb.verb?.ruInf ?? verb.ru[0] ?? verb.es}`
}

/** Русский глагол для present subjunctivo после эмоций/сомнения/
 *  вероятности («Me alegra que …», «Dudo que …», «Es posible que …»).
 *  Presente de subjuntivo по-русски — НАСТОЯЩЕЕ для несовершенного
 *  глагола и БУДУЩЕЕ для совершенного: время несёт контекст, вид —
 *  форму («que descanses» → «что ты отдыхаешь», «que vengas» →
 *  «что ты придёшь»; запрос пользователя: «Me alegra que descanses»
 *  переводилось «отдыхал» — должно быть «отдыхаешь»). Совершенный
 *  вид виден по monolexemic ruFut («придёт», «закончит»), несовер-
 *  шенный — по ruForms (настоящее, «отдыхает»); перфектsubj (haya +
 *  причастие) здесь не рендерится — о прошедшем говорят imperfecto
 *  de subjuntivo и отдельные шаблоны косвенной речи */
function ruPresentOrFutureForPron(verb: Word, pron: Word): string {
  const idx = ruIndexFor(pron)
  return (
    verb.verb?.ruFut?.[idx] ??
    verb.verb?.ruForms?.[idx] ??
    verb.verb?.ruInf ??
    verb.ru[0] ??
    verb.es
  )
}

export const TEMPLATES: Template[] = [
  // ==========================================================
  // ПЕРВЫЕ ФРАЗЫ (урок 2): Es un libro — сборка со второго урока
  // (аудит A1–A2: уроки 1–2 оставались без «Сборки фразы»)
  // ==========================================================
  {
    // «Es un libro / Es una mesa» — классическое «Это …» с un/una.
    // Существительные — первые слова урока 2 (casa/mesa/libro/llave,
    // перенесены из уроков 13/15). Артикль — только un/una: у «Es el
    // libro» («Это ТА книга») определённый артикль пришёл бы позже,
    // и в отрицании un/una отпадает, как в заказе («No quiero café»)
    id: 't-ser-un-np',
    title: 'ser + un/una + существит.',
    lesson: 2,
    group: 'ser/estar',
    // Контрастивная заметка (Lado): артикль — главное L1→L2 расхождение шаблона
    contrastGroup: 'ser-estar',
    contrastNote: 'un/una в русском не переводится: Es un libro — «это книга». Перед счётным предметом испанский обязан ставить артикль, русский обходится без него',
    // Микро-объяснение по типу ошибки (продуктивный провал): артикль —
    // главное расхождение L1→L2, ошибки здесь — почти всегда «забыл
    // un/una» или «не тот род» (detectErrorKind → wrongArticle)
    errorRules: {
      wrongArticle: 'Перед счётным предметом нужен артикль: un для мужского рода, una — для женского (una mesa). un/una в русский перевод не попадает',
    },
    // Self-explanation (Chi): почему в испанском нужен артикль, а в
    // русском нет — вопрос о СТРУКТУРЕ (показ на 1-й/3-й/7-й сборке)
    selfExplain: [
      {
        q: 'Почему Es un libro, а по-русски просто «это книга»?',
        options: [
          'По-испански перед счётным предметом артикль обязателен',
          'un здесь — числительное «один», его можно опустить',
          'Артикль нужен только перед именами людей',
        ],
        correct: 0,
        why: 'un/una — обязательный артикль счётного предмета; в русский он не переводится: Es una mesa — «это стол»',
      },
      {
        q: 'Как выбрать между un и una?',
        options: [
          'По последней букве существительного наугад',
          'По роду существительного: un libro, una mesa',
          'un всегда — una только во мн. ч.',
        ],
        correct: 1,
        why: 'un — для мужского рода (un libro), una — для женского (una mesa); род существительного нужно знать',
      },
    ],
    guidedDefaults: { 'o#noun': 'n-libro' },
    requires: ['v-ser'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: ['n-casa', 'n-mesa', 'n-libro', 'n-llave'].map(getWord),
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.indefinite,
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      // отрицание с артиклем: «No es una mesa» — у ser с предметом
      // un/una в отрицании остаётся (иначе «No es mesa» звучит обрывком;
      // профессии в t-pron-ser-prof — без артикля, там другое правило)
      const np = npEs(fill, 'o')
      if (kind === 'neg') return `No es ${np}`
      if (kind === 'yesno') return `¿Es ${np}?`
      return `Es ${np}`
    },
    ru: (fill, kind) => {
      // «Это книга» — un/una в русском не переводится (npRu — им.п.):
      // все три вида — «Это книга», «Это не книга», «Это книга?»
      const np = npRu(fill, 'o')
      if (kind === 'neg') return `Это не ${np}`
      return kind === 'yesno' ? `Это ${np}?` : `Это ${np}`
    },
  },

  // ==========================================================
  // СЕР: профессии и качества (безглагольный русский перевод)
  // ==========================================================
  {
    id: 't-pron-ser-prof',
    title: 'местоимение + ser + профессия',
    lesson: 10,
    group: 'ser/estar',
    contrastGroup: 'ser-estar',
    contrastNote: 'ser — кем человек ЯВЛЯЕТСЯ: профессия, национальность, кто он вообще. Как человек себя чувствует СЕЙЧАС — через estar (сравните с «местоимение + estar + состояние»)',
    contrastWith: ['t-pron-estar-state'],
    guidedDefaults: { s: 'p-yo', n: 'n-maestro' },
    requires: ['v-ser'],
    // Якорь — местоимение, зависимость — профессия того же рода
    units: [
      {
        kind: 'anchorDep',
        anchorRole: 's',
        anchors: SUBJECT_PRONOUNS,
        depRole: 'n',
        // партнёрские без притяжательного не говорят: «Ella es novia/esposa»
        // — «чья-то девушка/жена», по-русски «Она — девушка» неоднозначно
        // (жалоба пользователя); слово пары преподаётся в tener:
        // «Tengo una novia» ↔ «У меня есть девушка»
        deps: PROF_NOUNS.filter((n) => n.id !== 'n-gente' && !PARTNER_NOUN_IDS.has(n.id)),
        compat: (a, d) => !a.pronoun?.impliedGender || a.pronoun.impliedGender === d.gender,
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const n = fill.n as Word
      // Мн.ч. подлежащего: Ellos son hermanas (не «son hermana»)
      const noun = pronNumber(p) === 'pl' ? (n.nounPlural ?? n.es) : n.es
      const core = `${p.es} ${conjugate(getWord('v-ser'), pronPerson(p))} ${noun}`
      if (kind === 'neg') return capitalize(`${p.es} no ${conjugate(getWord('v-ser'), pronPerson(p))} ${noun}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${conjugate(getWord('v-ser'), pronPerson(p))} ${noun}`)}?`
      return capitalize(core)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const n = fill.n as Word
      // Согласование в числе: «Они — сёстры» (не «Они — сестра»)
      const ruNoun = ruNounForm(n, pronNumber(p))
      const core = `${capitalize(ruPron(p))} — ${ruNoun}`
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruNoun}`
      return kind === 'yesno' ? `${capitalize(ruPron(p))} — ${ruNoun}?` : core
    },
  },
  {
    id: 't-pron-ser-adj',
    title: 'местоимение + ser + качество',
    lesson: 17,
    group: 'ser/estar',
    contrastGroup: 'ser-estar',
    contrastNote: 'ser + качество — постоянная черта (Es simpático — «он симпатичный вообще»). Состояние на сейчас — estar: Está contento — «он доволен (сейчас)»',
    contrastWith: ['t-pron-estar-state'],
    // Постоянный признак — ser; частая ошибка — estar (смежный шаблон)
    errorRules: {
      wrongVerbForm: 'Здесь нужен ser: качество — постоянная черта («симпатичный вообще»). Состояние на сейчас («доволен сейчас») — это estar',
    },
    // Self-explanation (Chi): выбор ser/estar — осмысление ЯДРА правила
    selfExplain: [
      {
        q: '«Es simpática» — почему ser, а не estar?',
        options: [
          'Качество — постоянная черта («добрая вообще»)',
          'С прилагательными всегда ser',
          'ser ставят, когда говорят о женщинах',
        ],
        correct: 0,
        why: 'качество — постоянная черта → ser. Состояние на сейчас («доволен сейчас») — estar: Está contenta',
      },
    ],
    // «Собери сам по цели»: рассказать о себе и других — постоянная черта
    goal: { ru: 'Рассказать, какой ты или кто вокруг', es: 'Soy simpático' },
    guidedDefaults: { s: 'p-yo', adj: 'a-simpatico' },
    requires: ['v-ser'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'adj', words: PERSON_QUALITY_ADJECTIVES },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const a = fill.adj as Word
      const adjForm = a.adj![pronGender(p) === 'f' ? (pronNumber(p) === 'pl' ? 'fp' : 'f') : pronNumber(p) === 'pl' ? 'mp' : 'm']
      const verb = conjugate(getWord('v-ser'), pronPerson(p))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${adjForm}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${adjForm}`)}?`
      return capitalize(`${p.es} ${verb} ${adjForm}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const a = fill.adj as Word
      const adj = ruAdjForPron(a, p)
      const core = `${capitalize(ruPron(p))} — ${adj}`
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${adj}`
      return kind === 'yesno' ? `${capitalize(ruPron(p))} — ${adj}?` : core
    },
  },
  {
    id: 't-noun-ser-prof',
    title: 'существит. + ser + профессия',
    lesson: 10,
    group: 'ser/estar',
    contrastGroup: 'ser-estar',
    contrastNote: 'ser — кем ЯВЛЯЕТСЯ (постоянное). Где находится и как себя чувствует — всегда estar',
    contrastWith: ['t-noun-estar-place'],
    requires: ['v-ser'],
    // Подлежащее + профессия того же рода («El hombre es maestro»)
    units: [
      {
        kind: 'npDep',
        role: 's',
        nouns: PROF_NOUNS,
        number: 'sg',
        detSet: 'subject',
        bareAuto: false,
        detFilter: detNoIndefForRelatives,
        depRole: 'n',
        // Профессия/качество, не родня: «Отец — сын» не генерируем.
        // И не пол родне/детям/господину: «Сестра — не женщина»,
        // «Отец — мужчина» — тавтология или бессмыслица (жалоба)
        deps: PROF_NOUNS.filter((n) => !RELATIVE_NOUN_IDS.has(n.id) && n.id !== 'n-gente'),
        compat: (noun, dep) =>
          noun.gender === dep.gender
          && noun.id !== dep.id
          && !(GENDERED_PERSON_IDS.has(noun.id) && (dep.id === 'n-hombre' || dep.id === 'n-mujer' || dep.id === 'n-nino' || dep.id === 'n-nina')),
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const np = npEs(fill, 's')
      const n = fill.n as Word
      const verb = conjugate(getWord('v-ser'), npNumber(fill, 's') === 'pl' ? '3p' : '3s')
      if (kind === 'neg') return capitalize(`${np} no ${verb} ${n.es}`)
      if (kind === 'yesno') return `¿${capitalize(`${np} ${verb} ${n.es}`)}?`
      return capitalize(`${np} ${verb} ${n.es}`)
    },
    ru: (fill, kind) => {
      const np = npRu(fill, 's', { articleHint: true })
      const n = fill.n as Word
      const core = `${capitalize(np)} — ${n.ru[0]}`
      if (kind === 'neg') return `${capitalize(np)} не ${n.ru[0]}`
      return kind === 'yesno' ? `${capitalize(np)} — ${n.ru[0]}?` : core
    },
  },
  {
    id: 't-noun-ser-adj',
    title: 'существит. + ser + качество',
    lesson: 17,
    group: 'ser/estar',
    contrastGroup: 'ser-estar',
    contrastNote: 'ser + качество — постоянное свойство (La mesa es grande). Состояние предмета сейчас — estar: La sopa está caliente',
    contrastWith: ['t-pron-estar-state'],
    requires: ['v-ser'],
    // Прилагательное согласуется с существительным и по форме, и по смыслу:
    // «Молоко — вкусное» — да, «Молоко — трудное», «Кровать — лёгкая» — нет
    units: [
      {
        kind: 'npDep',
        role: 's',
        // время в «существит. + качество» не участвует: «Минута — сильная»,
        // «Год не старый» — не говорят (жалоба пользователя)
        nouns: GENERIC_NOUNS.filter(notTimeNoun),
        number: 'sg',
        detSet: 'subject',
        bareAuto: false,
        // без неопределённого артикля: утверждение о признаке — о конкретном
        // предмете, «(Какая-то) книга большая» — не говорят (жалоба пользователя:
        // если у предмета есть определение, он не может быть «каким-то»)
        detFilter: (d) => !d.det?.indefinite,
        depRole: 'adj',
        deps: QUALITY_ADJECTIVES.filter((a) => !ORDINAL_ADJ_IDS.has(a.id)),
        compat: (noun, dep) => adjCompatible(dep, noun),
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const np = npEs(fill, 's')
      const a = fill.adj as Word
      const num = npNumber(fill, 's')
      const g = (fill['s#noun'] as Word).gender ?? 'm'
      const adjForm = a.adj![num === 'pl' ? (g === 'm' ? 'mp' : 'fp') : g === 'm' ? 'm' : 'f']
      const verb = conjugate(getWord('v-ser'), num === 'pl' ? '3p' : '3s')
      if (kind === 'neg') return capitalize(`${np} no ${verb} ${adjForm}`)
      if (kind === 'yesno') return `¿${capitalize(`${np} ${verb} ${adjForm}`)}?`
      return capitalize(`${np} ${verb} ${adjForm}`)
    },
    ru: (fill, kind) => {
      const np = npRu(fill, 's', { articleHint: true })
      // прилагательное целиком, согласованное с существительным
      // (раньше здесь был split(' ')[0] — он резал «очень вкусное» и ломался
      //  на пояснениях в скобках: «Молоко — дорогой»)
      const adj = ruAdjForNoun(fill['s#noun'] as Word, fill.adj as Word)
      const core = `${capitalize(np)} — ${adj}`
      if (kind === 'neg') return `${capitalize(np)} не ${adj}`
      return kind === 'yesno' ? `${capitalize(np)} — ${adj}?` : core
    },
  },

  // ==========================================================
  // ЭСТАР: место и состояние
  // ==========================================================
  {
    id: 't-pron-estar-place',
    title: 'местоимение + estar + en + место',
    lesson: 13,
    group: 'ser/estar',
    contrastGroup: 'ser-estar',
    contrastNote: 'Место — только estar: Estoy en casa. ser в испанском место не выражает — первое правило выбора между ser и estar',
    contrastWith: ['t-pais-ser-de'],
    // Частая ошибка — ser вместо estar: место ser не выражает
    errorRules: {
      wrongVerbForm: 'Место — только estar: estoy/en está/están. ser место не выражает — это первое правило выбора между ser и estar',
    },
    // Self-explanation (Chi): место — первая половина правила ser/estar
    selfExplain: [
      {
        q: 'Какой глагол скажет, ГДЕ находится вещь?',
        options: [
          'ser: la llave es en la mesa',
          'estar: la llave está en la mesa',
          'haber: la llave hay en la mesa',
        ],
        correct: 1,
        why: 'место — только estar: está en la mesa. ser место не выражает — это первое правило выбора между ser и estar',
      },
    ],
    guidedDefaults: { s: 'p-yo', 'o#noun': 'n-casa' },
    requires: ['v-estar', 'prep-en'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'np', role: 'o', nouns: HUMAN_PLACE_NOUNS, number: 'sg', detSet: 'subject', bareAuto: true, withAdj: false },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const verb = conjugate(getWord('v-estar'), pronPerson(p))
      const np = npEs(fill, 'o')
      const noun = fill['o#noun'] as Word
      // «en casa» — без артикля; «en la escuela» — с артиклем
      const place = noun.id === 'n-casa' ? 'casa' : np
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} en ${place}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} en ${place}`)}?`
      return capitalize(`${p.es} ${verb} en ${place}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const noun = fill['o#noun'] as Word
      const detO = fill['o#det'] as Word | null
      // «en casa» — всегда голая форма («дома»), без подсказки и без
      // определителя; остальные места — с определителем («в моей школе»)
      // или подсказкой артикля («в (какой-то) школе»)
      const loc = noun.id === 'n-casa'
        ? noun.ruCases?.en ?? `в ${ruNounPhrase(noun)}`
        : ruNounCaseWithDet(noun, ruPossSwap(fill, 'o', detO), 'en', noun.ruCases?.en ?? `в ${ruNounPhrase(noun)}`)
      const core = `${capitalize(ruPron(p))} ${loc}`
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${loc}`
      return kind === 'yesno' ? `${capitalize(ruPron(p))} ${loc}?` : core
    },
  },
  {
    id: 't-pron-estar-state',
    title: 'местоимение + estar + состояние',
    lesson: 18,
    group: 'ser/estar',
    contrastGroup: 'ser-estar',
    contrastNote: 'estar + состояние — то, что СЕЙЧАС: усталость, настроение (Está cansado — «он устал сейчас»). Постоянная черта — ser (сравните с «местоимение + ser + качество»)',
    contrastWith: ['t-pron-ser-adj'],
    // Частая ошибка — ser вместо estar: состояние — временное
    errorRules: {
      wrongVerbForm: 'Здесь нужен estar: состояние — то, что сейчас («устал сейчас»). Постоянная черта («симпатичный вообще») — это ser',
    },
    // Self-explanation (Chi): вторая половина правила ser/estar —
    // состояние на сейчас
    selfExplain: [
      {
        q: '«Está cansado» — почему estar, а не ser?',
        options: [
          'Разницы нет, это просто стиль',
          'cansado всегда употребляется с estar',
          'Состояние на сейчас — временное, а не постоянная черта',
        ],
        correct: 2,
        why: 'состояние «устал сейчас» — временное → estar. Постоянная черта («симпатичный вообще») — ser: Es simpático',
      },
    ],
    // «Собери сам по цели»: состояние сейчас (устал, доволен)
    goal: { ru: 'Сказать, как ты себя чувствуешь', es: 'Estoy cansado' },
    guidedDefaults: { s: 'p-yo', adj: 'a-cansado' },
    requires: ['v-estar'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'adj', words: STATE_ADJ_PEOPLE },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const a = fill.adj as Word
      const verb = conjugate(getWord('v-estar'), pronPerson(p))
      const adjForm = a.adj![pronGender(p) === 'f' ? (pronNumber(p) === 'pl' ? 'fp' : 'f') : pronNumber(p) === 'pl' ? 'mp' : 'm']
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${adjForm}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${adjForm}`)}?`
      return capitalize(`${p.es} ${verb} ${adjForm}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const a = fill.adj as Word
      const adj = ruShortFor(a, p)
      const core = `${capitalize(ruPron(p))} ${adj}`
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${adj}`
      return kind === 'yesno' ? `${capitalize(ruPron(p))} ${adj}?` : core
    },
  },
  {
    id: 't-noun-estar-place',
    title: 'существит. + estar + en + место',
    lesson: 13,
    group: 'ser/estar',
    contrastGroup: 'ser-estar',
    contrastNote: 'Находиться где — всегда estar (главное расхождение ser/estar): ser с местом не употребляется',
    contrastWith: ['t-pais-ser-de'],
    guidedDefaults: { 's#noun': 'n-libro', 'o#noun': 'n-casa' },
    requires: ['v-estar', 'prep-en'],
    units: [
      { kind: 'np', role: 's', nouns: SURFACE_NOUNS, number: 'sg', detSet: 'subject', bareAuto: false, withAdj: false, detFilter: detNoIndefForRelatives },
      { kind: 'np', role: 'o', nouns: HUMAN_PLACE_NOUNS, number: 'sg', detSet: 'subject', bareAuto: true, withAdj: false, notDemonstrativeAs: 's' },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const np = npEs(fill, 's')
      const verb = conjugate(getWord('v-estar'), npNumber(fill, 's') === 'pl' ? '3p' : '3s')
      const noun = fill['o#noun'] as Word
      const place = noun.id === 'n-casa' ? 'casa' : npEs(fill, 'o')
      if (kind === 'neg') return capitalize(`${np} no ${verb} en ${place}`)
      if (kind === 'yesno') return `¿${capitalize(`${np} ${verb} en ${place}`)}?`
      return capitalize(`${np} ${verb} en ${place}`)
    },
    ru: (fill, kind) => {
      const np = npRu(fill, 's', { articleHint: true })
      const noun = fill['o#noun'] as Word
      const detO = fill['o#det'] as Word | null
      // casa — ES всегда голая форма («en casa»), подсказки нет
      const loc = noun.id === 'n-casa'
        ? noun.ruCases?.en ?? `в ${ruNounPhrase(noun)}`
        : ruNounCaseWithDet(noun, ruPossSwap(fill, 'o', detO), 'en', noun.ruCases?.en ?? `в ${ruNounPhrase(noun)}`)
      // «находится» — обязательно: безглагольное «Кровать на кухне» не
      // отличить от простой фразы про кровать (жалоба пользователя);
      //estar = находиться — так промпт прямо отвечает глаголу
      const core = `${capitalize(np)} находится ${loc}`
      if (kind === 'neg') return `${capitalize(np)} не находится ${loc}`
      return kind === 'yesno' ? `${capitalize(np)} находится ${loc}?` : core
    },
  },
  {
    // ¿Dónde está el banco? — «Где банк?» — базовая фраза спросить дорогу
    // (аудит: в переводчике мыслей «где банк» не находил ничего — шаблона
    // не было вовсе). casа — «¿Dónde está la casa?» / «Где дом?»
    id: 't-qw-donde-estar-place',
    title: '¿Dónde está + существит.?',
    lesson: 13,
    group: 'ser/estar',
    contrastGroup: 'ser-estar',
    contrastNote: '¿Dónde está…? — где НАХОДИТСЯ предмет (спросить дорогу). О происхождении человека — ¿De dónde eres? (ser de)',
    contrastWith: ['t-pais-ser-de'],
    requires: ['v-estar', 'prep-en'],
    questionWord: getWord('qw-donde'),
    units: [
      { kind: 'np', role: 'o', nouns: HUMAN_PLACE_NOUNS, number: 'sg', detSet: 'subject', bareAuto: true, withAdj: false },
    ],
    variants: ['qw'],
    render: (fill) => {
      const noun = fill['o#noun'] as Word
      const place = noun.id === 'n-casa' ? 'la casa' : npEs(fill, 'o')
      return `¿Dónde está ${place}?`
    },
    ru: (fill) => {
      const noun = fill['o#noun'] as Word
      if (noun.id === 'n-casa') return 'Где дом?'
      return `Где ${npRu(fill, 'o', { articleHint: true })}?`
    },
  },

  // ==========================================================
  // ИМЕТЬ: tener + существительное
  // ==========================================================
  {
    id: 't-pron-tener-noun',
    title: 'местоимение + tener + существит.',
    lesson: 6,
    group: 'глагол + дополнение',
    contrastGroup: 'tener-haber',
    contrastNote: 'tener — что есть У КОГО-то: Tengo un libro. hay — что вообще существует: Hay un libro en la mesa. По-русски оба «есть» — по-испански разные слова',
    contrastWith: ['t-hay-noun'],
    // «Собери сам по цели»: что есть у кого-то (tener ≠ hay — контраст)
    goal: { ru: 'Сказать, что у тебя есть', es: 'Tengo una llave' },
    // Отвлекающие — определитель и количество, запрещённые detFilter:
    // «Tengo EL libro», «Tengo MUCHO libro» — не говорят
    distractors: ['d-el', 'd-mucho', 'd-poco'],
    guidedDefaults: { s: 'p-yo', 'o#noun': 'n-llave' },
    requires: ['v-tener'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      {
        kind: 'np',
        role: 'o',
        nouns: GENERIC_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: true,
        withAdj: false,
        // «У меня есть семья/время/машина», но не «мало курицы», «есть музыка»
        nounFilter: (n) => TENER_NOUN_IDS.includes(n.id),
        // Детерминированная пара ES/RU (жалоба «нет времени» ↔ poco tiempo):
        // «мало/много» запрещены — «No tiene poco tiempo» читается
        // «у него НЕ мало времени», а русский промпт «нет времени»
        // отвечает «No tiene tiempo»;
        // определённый артикль тоже запрещён: «У меня есть ключ» тогда
        // отвечает ровно одна фраза — «Tengo una llave» (как учит tip
        // шаблона), а неисчисляемое остаётся голым: «Tengo tiempo»;
        // мой/этот исключаем — «У меня есть мой папа» неучительно и
        // неуклюже по-русски, у конструкции «есть X» нет места определителю
        detFilter: (d) => !d.det?.quantity && !d.det?.definite && !d.pronoun?.role,
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const verb = conjugate(getWord('v-tener'), pronPerson(p))
      // «У меня нет машины» → «No tengo coche» — в отрицании un/una
      // отпадает (генерическое отрицание; так же учит tip шаблона)
      const np = kind === 'neg' ? npEsBare(fill, 'o') : npEs(fill, 'o')
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${np}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${np}`)}?`
      return capitalize(`${p.es} ${verb} ${np}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const det = fill['o#det'] as Word | null
      const noun = fill['o#noun'] as Word
      const gen = ruTenerGenitive(noun, det, null)
      // «У меня есть…» / «У меня нет…»
      if (kind === 'neg') return `У ${p.pronoun?.ruGen} нет ${gen}`
      // tener — детерминированная пара ES/RU (tip урока 5): un у счётных
      // и голая форма у массы — БЕЗ выбора (определённый артикль и
      // количество запрещены), поэтому подсказка артикля не нужна
      if (kind === 'yesno') return `У ${p.pronoun?.ruGen} есть ${npRu(fill, 'o')}?`
      return `У ${p.pronoun?.ruGen} есть ${npRu(fill, 'o')}`
    },
  },
  {
    id: 't-pron-tener-num',
    title: 'местоимение + tener + числительное + существит.',
    // числа 0–10 — урок 5, tener — урок 6 (P5): конструкция осмыслена с 6-го
    lesson: 6,
    group: 'числа и время',
    // учебная широта: числа × вещи («у неё есть семьдесят сестёр») —
    // тренировка чисел, в живой речи такие сборки на грани (naturalness-аудит)
    naturalness: 3,
    function: 'description',
    requires: ['v-tener'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'num', words: NUMBERS_ALL },
      {
        kind: 'np',
        role: 'o',
        nouns: GENERIC_NOUNS,
        number: 'pl',
        detSet: 'none',
        bareAuto: false,
        withAdj: false,
        // «два брата», «три книги» — да; «три отца», «трое денег» — нет;
        // год/месяц/день исключены: «Tengo veinte años» — возраст,
        // по-русски «Мне двадцать лет» (другая конструкция)
        nounFilter: (n) => TENER_PLURAL_IDS.includes(n.id),
      },
    ],
    variants: ['aff', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const num = fill.num as Word
      const noun = fill['o#noun'] as Word
      const verb = conjugate(getWord('v-tener'), pronPerson(p))
      const core = `${p.es} ${verb} ${numEs(num, noun)} ${noun.nounPlural}`
      return kind === 'yesno' ? `¿${capitalize(core)}?` : capitalize(core)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const num = fill.num as Word
      const noun = fill['o#noun'] as Word
      const core = `У ${p.pronoun?.ruGen} есть ${ruNumPhrase(num, noun)}`
      return kind === 'yesno' ? `${core}?` : core
    },
  },

  // ==========================================================
  // HAY: есть/имеется
  // ==========================================================
  {
    id: 't-hay-noun',
    title: 'hay + существит.',
    lesson: 7,
    group: 'there is/are (hay)',
    contrastGroup: 'hay-estar',
    contrastNote: 'hay = «есть (что-то)» — о неопределённом, впервые упомянутом: Hay un libro. Конкретный предмет на своём месте — estar: El libro está en la mesa. С hay сочетаются только un/una/mucho/poco',
    contrastWith: ['t-pron-estar-place'],
    // «Собери сам по цели»: сказать, что здесь есть (hay ≠ está — контраст)
    goal: { ru: 'Сказать, что здесь есть', es: 'Hay un libro' },
    // Отвлекающие — определённый/притяжательный определитель: с hay
    // только un/una/mucho/poco («Hay EL libro», «Hay MI libro» — не говорят)
    distractors: ['d-el', 'd-la', 'p-mi'],
    guidedDefaults: { 'o#noun': 'n-libro' },
    requires: ['cstr-hay'],
    units: [
      {
        kind: 'np',
        role: 'o',
        // языки не бывают «hay»: «Hay español» — нет; только вещи/еда/напитки/абстрактные.
        // и не время: «Hay una semana» / «Есть (какая-то) неделя» — не говорят
        nouns: THING_NOUNS.filter((n) => n.nounClass !== 'language' && notTimeNoun(n) && !HAY_SUBJECT_DENY.has(n.id)),
        number: 'sg',
        detSet: 'object',
        bareAuto: true,
        withAdj: false,
        // vida — только «голая»: «Hay vida» («есть жизнь»), но
        // «Hay poca vida» ↔ «Есть мало жизни» и «Hay una vida» —
        // не говорят (жалоба). Остальным — как раньше; ужин/обед —
        // без «мало/много» (событие, не масса)
        detFilter: (d, n) => n?.id !== 'n-vida' && HAY_DET_OK(d) && !(n && MEAL_IDS.has(n.id) && !!d.det?.quantity),
      },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      // «Hay una mesa» — да; «Нет стола» → «No hay mesa» — в отрицании
      // неопределённый артикль отпадает (жалоба: промпт «Нет стола»
      // не подсказывает un, а ответ требовал «una»)
      const np = kind === 'neg' ? npEsBare(fill, 'o') : npEs(fill, 'o')
      return kind === 'neg' ? `No hay ${np}` : capitalize(`hay ${np}`)
    },
    ru: (fill, kind) => {
      const noun = fill['o#noun'] as Word
      const np = npRu(fill, 'o', { articleHint: true })
      // «Здесь есть хлеб» — не просто «Есть хлеб»: без места «есть + еда»
      // двусмысленно (кушать или имеется? — жалоба пользователя);
      // «здесь» снимает двусмысленность, в испанском ему отвечает hay.
      // Счётные продукты в отрицании — родительный мн.ч.: «нет яиц»
      const eatAmbiguous = noun.nounClass === 'food' || noun.nounClass === 'drink'
      if (kind === 'neg') return capitalize(`нет ${ruQuantityGen(noun)}`)
      return capitalize(`${eatAmbiguous ? 'здесь есть' : 'есть'} ${np}`)
    },
  },
  {
    id: 't-hay-place',
    title: 'hay + существит. + en + место',
    lesson: 7,
    group: 'there is/are (hay)',
    // произвольная пара «место × вещь» на грани естественности
    // («на таможне есть корова») — в живой речи место и предмет связаны
    // (naturalness-аудит; nounFilter ужесточён ниже)
    naturalness: 3,
    contrastGroup: 'hay-estar',
    contrastNote: 'Hay un banco en la calle — «на улице есть (какой-то) банк». Где он конкретно — ¿Dónde está el banco?',
    contrastWith: ['t-qw-donde-estar-place'],
    requires: ['cstr-hay', 'prep-en'],
    units: [
      {
        kind: 'np',
        role: 's',
        // языки не бывают «hay» — только вещи/еда/напитки/абстрактные;
        // время-календарь («Hay una semana en casa») — тоже нет, и
        // n-tiempo: «В твоей ванной есть время» не говорят — время есть
        // у человека, а не в месте (жалоба пользователя); «Hay tiempo»
        // без места остаётся в t-hay-noun
        nouns: THING_NOUNS.filter((n) => n.nounClass !== 'language' && notTimeNoun(n) && n.id !== 'n-tiempo' && !HAY_SUBJECT_DENY.has(n.id)),
        number: 'sg',
        detSet: 'object',
        bareAuto: true,
        withAdj: false,
        // vida — только «голая» (как в t-hay-noun): «Hay vida en el parque» —
        // да, «Hay poca vida …» ↔ «мало жизни» — нет; ужин/обед — без «мало/много»
        detFilter: (d, n) => n?.id !== 'n-vida' && HAY_DET_OK(d) && !(n && MEAL_IDS.has(n.id) && !!d.det?.quantity),
      },
      { kind: 'np', role: 'o', nouns: HUMAN_PLACE_NOUNS, number: 'sg', detSet: 'subject', bareAuto: true, withAdj: false,
        // Место у hay — определённое: «en la cocina», «en mi cocina», но не
        // «en una cocina» (жалоба пользователя: «речь про определённую кухню»,
        // а промпт с «(какой-то) кухней» звучал как про случайную): в русском
        // «На кухне нет кровати» — про известную кухню, артикль — la/el.
        // У estar-шаблонов неопределённое место звучит («Estoy en una escuela»)
        // и остаётся
        detFilter: (d) => !d.det?.indefinite },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const noun = fill['o#noun'] as Word
      // «В гостиной есть (какой-то) телефон» / «В гостиной нет телефона»
      // → «hay un teléfono…» / «No hay teléfono…» — артикль в отрицании
      const npS = kind === 'neg' ? npEsBare(fill, 's') : npEs(fill, 's')
      const place = noun.id === 'n-casa' ? 'casa' : npEs(fill, 'o')
      const core = `hay ${npS} en ${place}`
      return kind === 'neg' ? `No ${core}` : capitalize(core)
    },
    ru: (fill, kind) => {
      const placeN = fill['o#noun'] as Word
      const thingN = fill['s#noun'] as Word
      const detP = fill['o#det'] as Word | null
      const loc = placeN.id === 'n-casa'
        ? placeN.ruCases?.en ?? `в ${ruNounPhrase(placeN)}`
        : ruNounCaseWithDet(placeN, detP, 'en', placeN.ruCases?.en ?? `в ${ruNounPhrase(placeN)}`)
      return kind === 'neg'
        ? capitalize(`${loc} нет ${ruQuantityGen(thingN)}`)
        : capitalize(`${loc} есть ${npRu(fill, 's', { articleHint: true })}`)
    },
  },

  // ==========================================================
  // ГЛАГОЛ БЕЗ ДОПОЛНЕНИЯ: местоимение-подлежащее + глагол
  // ==========================================================
  {
    // «Я работаю», «Они не пишут», «¿Tú vives?» — самые простые фразы:
    // открываются уже после уроков 1 (местоимения) и 4 (базовые глаголы)
    id: 't-pron-v-bare',
    title: 'местоимение + глагол (без дополнения)',
    lesson: 4,
    group: 'глагол + дополнение',
    guidedDefaults: { s: 'p-yo', v: 'v-hablar' },
    requires: [],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: BARE_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const verb = conjugate(v, pronPerson(p))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb}`)}?`
      return capitalize(`${p.es} ${verb}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruVerbP(v, p)}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruVerbP(v, p)}?`
      return `${capitalize(ruPron(p))} ${ruVerbP(v, p)}`
    },
  },

  // ==========================================================
  // ГЛАГОЛ + ДОПОЛНЕНИЕ: местоимение-подлежащее
  // ==========================================================
  {
    id: 't-pron-v-do',
    title: 'местоимение + глагол + существит.',
    lesson: 4,
    group: 'глагол + дополнение',
    // «Собери сам по цели» (план Фаза 4): сказать о действии с предметом
    goal: { ru: 'Сказать, что ты делаешь', es: 'Yo como pan' },
    guidedDefaults: { s: 'p-yo', v: 'v-comer', 'o#noun': 'n-pan' },
    requires: [],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      // переносимое у llevar согласуется с подлежащим: «Ellos llevan los
      // teléfonos», не «Ellos llevan el teléfono» (жалоба: «все носят
      // один телефон?»)
      { kind: 'verbObj', verbRole: 'v', verbs: TRANSITIVE_VERBS, nounRole: 'o', nouns: THING_NOUNS, number: 'sg', detSet: 'object', bareAuto: true, withAdj: false, matchNumberRole: 's', matchPairs: LLEVAR_TIE_PAIRS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const verb = conjugate(v, pronPerson(p))
      // tener в отрицании — без un («No tengo coche»); pagar — с por
      // («paga por la comida», жалоба: «Ella paga la comida» без предлога)
      const np = esObjNP(v, kind === 'neg' && v.id === 'v-tener' ? npEsBare(fill, 'o') : npEs(fill, 'o'))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${np}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${np}`)}?`
      return capitalize(`${p.es} ${verb} ${np}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      // tener → «У меня есть…»: после «есть» — именительный падеж
      if (v.id === 'v-tener') {
        const det = fill['o#det'] as Word | null
        const noun = fill['o#noun'] as Word
        if (kind === 'neg') return `У ${p.pronoun?.ruGen} нет ${ruTenerGenitive(noun, det, null)}`
        // после «есть» — именительный падеж. Подсказка артикля НЕ нужна:
        // objDetsForVerb с tener допускает только un/una — пара
        // детерминирована (правило урока 5)
        const npNom = npRu(fill, 'o')
        if (kind === 'yesno') return `У ${p.pronoun?.ruGen} есть ${npNom}?`
        return `У ${p.pronoun?.ruGen} есть ${npNom}`
      }
      // necesitar → «Мне нужна машина» (не «Я нуждаюсь машина»)
      if (v.id === 'v-necesitar') {
        const det = fill['o#det'] as Word | null
        const noun = fill['o#noun'] as Word
        const need = ruNecesoForm(noun, npNumber(fill, 'o'), !!det?.det?.quantity)
        const np = npRu(fill, 'o', { articleHint: true })
        const dat = capitalize(p.pronoun?.ruDat ?? '')
        if (kind === 'neg') return `${dat} не ${need} ${np}`
        return kind === 'yesno' ? `${dat} ${need} ${np}?` : `${dat} ${need} ${np}`
      }
      const np = ruObjNP(v, npRuAcc(fill, 'o', true))
      // «(вообще, не сейчас)» — маркер простого времени у глаголов, которые есть и
      // в estar+герундии: промпт «Он ищет (вообще) телефон» → «Busca…»,
      // а «Он ищет (сейчас) телефон» → «Está buscando…»
      // Стативные (ver, recordar) без маркера: состояние не бывает
      // «вообще, не сейчас» (жалоба пользователя про «Я помню (вообще…)»)
      // llevar + переносимое — «носит с собой»: «Он носит с собой (вообще,
      // не сейчас) телефон» (без «с собой» фраза звучит неполно)
      const hint = timeHint(v)
      const soboy = ruLlevarSoboy(v, fill['o#noun'] as Word)
      const core = `${capitalize(ruPron(p))} ${ruVerbObjP(v, p)}${soboy}${hint} ${np}`
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruVerbObjP(v, p)}${soboy}${hint} ${np}`
      return kind === 'yesno' ? `${capitalize(ruPron(p))} ${ruVerbObjP(v, p)}${soboy}${hint} ${np}?` : core
    },
  },

  // ==========================================================
  // ВЫЖИВАНИЕ: «Мне нужен (какой-то) врач / такси» — necesitar
  // с лицами и транспортом (в THING_NOUNS их нет: person, transport).
  // Только un/una: неопределённое лицо без личного «a» («Necesito un
  // médico»); el/la с лицом потребовало бы «a», которого np не умеет.
  // «такси» — «Мне нужно такси» (ruNecesoForm согласует род)
  // ==========================================================
  {
    id: 't-pron-necesitar-np',
    title: 'местоимение + necesitar + существит.',
    lesson: 27,
    group: 'глагол + дополнение',
    requires: ['v-necesitar'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      {
        kind: 'np',
        role: 'o',
        nouns: NEED_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => d.id === 'd-un' || d.id === 'd-una',
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const np = npEs(fill, 'o')
      // спряжение по лицу («Él necesita», не «él necesito» —
      // раньше «necesito» был захардкожен для всех местоимений)
      const verb = conjugate(getWord('v-necesitar'), pronPerson(p))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${np}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${np}`)}?`
      return capitalize(`${p.es} ${verb} ${np}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const noun = fill['o#noun'] as Word
      const need = ruNecesoForm(noun, 'sg', false)
      const np = npRu(fill, 'o', { articleHint: true })
      const dat = capitalize(p.pronoun?.ruDat ?? '')
      if (kind === 'neg') return `${dat} не ${need} ${np}`
      return kind === 'yesno' ? `${dat} ${need} ${np}?` : `${dat} ${need} ${np}`
    },
  },
  {
    id: 't-pron-v-do-adj',
    title: 'местоимение + глагол + существит. + прилагат.',
    lesson: 17,
    group: 'глагол + дополнение',
    requires: [],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      // переносимое у llevar согласуется с подлежащим (как в t-pron-v-do)
      { kind: 'verbObj', verbRole: 'v', verbs: TRANSITIVE_VERBS, nounRole: 'o', nouns: THING_NOUNS, number: 'sg', detSet: 'object', bareAuto: true, withAdj: true, matchNumberRole: 's', matchPairs: LLEVAR_TIE_PAIRS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const verb = conjugate(v, pronPerson(p))
      // tener в отрицании — без un («No tengo coche pequeño»);
      // pagar — с por («paga por la comida pequeña»)
      const np = esObjNP(v, kind === 'neg' && v.id === 'v-tener' ? npEsBare(fill, 'o') : npEs(fill, 'o'))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${np}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${np}`)}?`
      return capitalize(`${p.es} ${verb} ${np}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      if (v.id === 'v-tener') {
        const det = fill['o#det'] as Word | null
        const adj = fill['o#adj'] as Word | null
        const noun = fill['o#noun'] as Word
        if (kind === 'neg') return `У ${p.pronoun?.ruGen} нет ${ruTenerGenitive(noun, det, adj)}`
        // после «есть» — именительный падеж (объект при tener — только
        // un/una, пара детерминирована — подсказка не нужна)
        const npNom = npRu(fill, 'o')
        if (kind === 'yesno') return `У ${p.pronoun?.ruGen} есть ${npNom}?`
        return `У ${p.pronoun?.ruGen} есть ${npNom}`
      }
      // necesitar → «Мне нужна маленькая кровать»
      if (v.id === 'v-necesitar') {
        const det = fill['o#det'] as Word | null
        const noun = fill['o#noun'] as Word
        const need = ruNecesoForm(noun, npNumber(fill, 'o'), !!det?.det?.quantity)
        const np = npRu(fill, 'o', { articleHint: true })
        const dat = capitalize(p.pronoun?.ruDat ?? '')
        if (kind === 'neg') return `${dat} не ${need} ${np}`
        return kind === 'yesno' ? `${dat} ${need} ${np}?` : `${dat} ${need} ${np}`
      }
      const np = ruObjNP(v, npRuAcc(fill, 'o', true))
      const hint = timeHint(v)
      const soboy = ruLlevarSoboy(v, fill['o#noun'] as Word)
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruVerbObjP(v, p)}${soboy}${hint} ${np}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruVerbObjP(v, p)}${soboy}${hint} ${np}?`
      return `${capitalize(ruPron(p))} ${ruVerbObjP(v, p)}${soboy}${hint} ${np}`
    },
  },
  {
    // Глагол + дополнение-лицо (личное «a»): Veo a mi madre
    id: 't-pron-v-person',
    title: 'местоимение + глагол + личное a + лицо',
    lesson: 10,
    group: 'глагол + дополнение',
    requires: [],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: PERSON_VERBS },
      { kind: 'np', role: 'o', nouns: PERSON_NOUNS, number: 'sg', detSet: 'subject', bareAuto: false, withAdj: false, detFilter: detNoDemoForRelatives },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const verb = conjugate(v, pronPerson(p))
      const noun = fill['o#noun'] as Word
      const det = fill['o#det'] as Word | null
      // Личное «a» + именная группа; contraction a+el → al
      const np = npEs(fill, 'o')
      const withA = joinPrepNP('a', np)
      const hasDet = !!det
      if (!hasDet) return capitalize(`${p.es} ${verb} ${withA}`)
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${withA}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${withA}`)}?`
      return capitalize(`${p.es} ${verb} ${withA}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const noun = fill['o#noun'] as Word
      const detO = fill['o#det'] as Word | null
      const ruCaseKey = PERSON_VERB_RU_CASE[v.id] ?? 'a'
      // подсказка артикля: «Veo a una maestra» → «вижу (какую-то) учительницу»;
      // мой/этот артикль заменяют собой и склоняются: «вижу мою мать»,
      // «помогаю моей маме» (dat у ayudar/llamar)
      const caseForm =
        noun.ruCases?.[ruCaseKey] ?? (ruCaseKey === 'dat' ? ruDative(noun) : ruAccusative(noun))
      const ruNoun = ruNounCaseWithDet(noun, ruPossSwap(fill, 'o', detO), ruCaseKey, caseForm)
      const ruCore = `${capitalize(ruPron(p))} ${ruVerbP(v, p)} ${ruNoun}`
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruVerbP(v, p)} ${ruNoun}`
      return kind === 'yesno' ? `${ruCore}?` : ruCore
    },
  },
  {
    // limpiar — уборка ПОМЕЩЕНИЙ: «Limpio la cocina» → «Я убираю кухню».
    // В общих глагольных шаблонах limpiar закрыт белым списком
    // («учитель убирает карандаш» — не говорят: жалоба пользователя),
    // здесь — единственное естественное дополнение: дом/кухня/комната/ванная
    id: 't-pron-v-limpiar',
    title: 'местоимение + limpiar + существит.',
    lesson: 41,
    group: 'глагол + дополнение',
    requires: ['v-limpiar'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      {
        kind: 'np',
        role: 'o',
        nouns: ['n-casa', 'n-cocina', 'n-cuarto', 'n-bano'].map(getWord),
        number: 'sg',
        detSet: 'subject',
        bareAuto: false,
        withAdj: false,
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const verb = conjugate(getWord('v-limpiar'), pronPerson(p))
      const core = `${p.es} ${verb} ${npEs(fill, 'o')}`
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${npEs(fill, 'o')}`)
      if (kind === 'yesno') return `¿${capitalize(core)}?`
      return capitalize(core)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const np = npRuAcc(fill, 'o', true)
      const core = `${capitalize(ruPron(p))} ${ruVerbP(getWord('v-limpiar'), p)} ${np}`
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruVerbP(getWord('v-limpiar'), p)} ${np}`
      return kind === 'yesno' ? `${core}?` : core
    },
  },
  {
    // Глагол + язык без предлога: hablo español
    id: 't-pron-v-lang',
    title: 'местоимение + глагол + язык',
    lesson: 32,
    group: 'глагол + дополнение',
    requires: [],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: LANGUAGE_VERBS },
      {
        kind: 'np',
        role: 'o',
        nouns: ALL_WORDS.filter((w) => w.nounClass === 'language'),
        number: 'sg',
        detSet: 'none',
        bareAuto: false,
        withAdj: false,
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const lang = fill['o#noun'] as Word
      const verb = conjugate(v, pronPerson(p))
      const core = `${p.es} ${verb} ${lang.es}`
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${lang.es}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${lang.es}`)}?`
      return capitalize(core)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const lang = fill['o#noun'] as Word
      // hablar/saber → «по-испански», aprender/estudiar → «испанский»
      const langRu = v.id === 'v-hablar' || v.id === 'v-saber' ? ruLanguageAdverb(lang) : ruAccusative(lang)
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruVerbObjP(v, p)} ${langRu}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruVerbObjP(v, p)} ${langRu}?`
      return `${capitalize(ruPron(p))} ${ruVerbObjP(v, p)} ${langRu}`
    },
  },
  {
    // Отрицание + nada: «No veo nada» — Я ничего не вижу
    id: 't-pron-v-nada',
    title: 'местоимение + no + глагол + nada',
    lesson: 30,
    group: 'глагол + дополнение',
    requires: ['p-nada'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: TRANSITIVE_VERBS },
    ],
    variants: ['neg'],
    render: (fill) => {
      const p = fill.s as Word
      const v = fill.v as Word
      return capitalize(`${p.es} no ${conjugate(v, pronPerson(p))} nada`)
    },
    ru: (fill) => {
      const p = fill.s as Word
      const v = fill.v as Word
      // necesitar: «No necesito nada» → «Мне ничего не нужно»
      if (v.id === 'v-necesitar') return `${capitalize(p.pronoun?.ruDat ?? '')} ничего не нужно`
      return `${capitalize(ruPron(p))} ничего не ${ruVerbObjP(v, p)}`
    },
  },

  // ==========================================================
  // ГЛАГОЛ + ДОПОЛНЕНИЕ: существительное-подлежащее
  // ==========================================================
  {
    id: 't-noun-v-do',
    title: 'существит. + глагол + существит.',
    lesson: 8,
    group: 'глагол + дополнение',
    guidedDefaults: { 's#noun': 'n-mujer', v: 'v-ver', 'o#noun': 'n-casa' },
    requires: [],
    units: [
      // родные — без неопределённого артикля: «(Какой-то) отец ест еду» — не говорят
      { kind: 'np', role: 's', nouns: PERSON_NOUNS, number: 'any', detSet: 'subject', bareAuto: false, withAdj: false, detFilter: detNoIndefForRelatives },
      // necesitar исключён: дательного падежа подлежащего во мн.ч. нет
      // («Дочкам нужна вода» не собрать — «Дочери нужна вода» не восстановить)
      // переносимое у llevar согласуется с подлежащим: «Sus padres llevan
      // esos boligrafos», не «Sus padres llevan ese boligrafo» (жалоба:
      // «Его отцы носят ту ручку — всё носят одну ручку?»)
      { kind: 'verbObj', verbRole: 'v', verbs: TRANSITIVE_VERBS.filter((x) => x.id !== 'v-necesitar'), nounRole: 'o', nouns: THING_NOUNS, number: 'sg', detSet: 'object', bareAuto: true, withAdj: false, matchNumberRole: 's', matchPairs: LLEVAR_TIE_PAIRS, notDemonstrativeAs: 's' },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const np = npEs(fill, 's')
      const v = fill.v as Word
      const verb = conjugate(v, npNumber(fill, 's') === 'pl' ? '3p' : '3s')
      // tener в отрицании — без un («El hombre no tiene coche»);
      // pagar — с por («paga por la comida»)
      const npO = esObjNP(v, kind === 'neg' && v.id === 'v-tener' ? npEsBare(fill, 'o') : npEs(fill, 'o'))
      if (kind === 'neg') return capitalize(`${np} no ${verb} ${npO}`)
      if (kind === 'yesno') return `¿${capitalize(`${np} ${verb} ${npO}`)}?`
      return capitalize(`${np} ${verb} ${npO}`)
    },
    ru: (fill, kind) => {
      const np = npRu(fill, 's', { articleHint: true })
      const v = fill.v as Word
      const subj = fill['s#noun'] as Word
      // глагол согласуется с РУССКИМ числом: «люди» мн.ч. при исп. singular
      // «Nuestra gente» («Наши люди не предлагает» — нет)
      const ruPl = npNumber(fill, 's') === 'pl' || !!subj.ruPluralOnly
      // «носить С СОБОЙ» при переносимом (как в t-pron-v-do, 4e5c3b0):
      // «Его отцы носят с собой ручки», не «носят ту ручку»
      // («нести» — только в герундии: «Está llevando…» → «несёт (сейчас)»)
      const ruIdx = ruPl ? 5 : 2
      const ruForm = ruVerbObjI(v, ruIdx)
      const soboy = ruLlevarSoboy(v, fill['o#noun'] as Word)
      const npO = ruObjNP(v, npRuAcc(fill, 'o', true))
      if (v.id === 'v-tener') {
        const det = fill['o#det'] as Word | null
        const noun = fill['o#noun'] as Word
        // Подлежащее-существительное: род мн.ч. («у родителей») и его
        // определитель («той девочки», «родителей») —
        // раньше мн.ч. и det терялись («Los padres tienen…» → «У отца есть…»).
        // Объект при tener — только un/una (objDetsForVerb) — без подсказки
        const sDet = fill['s#det'] as Word | null
        const subjNum = npNumber(fill, 's')
        const subjGen = subjNum === 'pl' ? ruGenitivePlural(subj) : ruGenitive(subj)
        const subjRu = ruNounCaseWithDet(subj, sDet, 'de', subjGen, subjNum)
        if (kind === 'neg') return `У ${subjRu} нет ${ruTenerGenitive(noun, det, null)}`
        const npNom = npRu(fill, 'o')
        return kind === 'yesno' ? `У ${subjRu} есть ${npNom}?` : `У ${subjRu} есть ${npNom}`
      }
      if (kind === 'neg') return `${capitalize(np)} не ${ruForm}${soboy} ${npO}`
      if (kind === 'yesno') return `${capitalize(np)} ${ruForm}${soboy} ${npO}?`
      return `${capitalize(np)} ${ruForm}${soboy} ${npO}`
    },
  },
  {
    id: 't-noun-v-do-adj',
    title: 'существит. + глагол + существит. + прилагат.',
    lesson: 17,
    group: 'глагол + дополнение',
    requires: [],
    units: [
      { kind: 'np', role: 's', nouns: PERSON_NOUNS, number: 'sg', detSet: 'subject', bareAuto: false, withAdj: false, detFilter: detNoIndefForRelatives },
      // necesitar исключён — как в t-noun-v-do (нет дат. падежа подлежащего)
      { kind: 'verbObj', verbRole: 'v', verbs: TRANSITIVE_VERBS.filter((x) => x.id !== 'v-necesitar'), nounRole: 'o', nouns: THING_NOUNS, number: 'sg', detSet: 'object', bareAuto: true, withAdj: true, notDemonstrativeAs: 's' },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const np = npEs(fill, 's')
      const v = fill.v as Word
      const verb = conjugate(v, '3s')
      // tener в отрицании — без un; pagar — с por (как в t-noun-v-do)
      const npO = esObjNP(v, kind === 'neg' && v.id === 'v-tener' ? npEsBare(fill, 'o') : npEs(fill, 'o'))
      if (kind === 'neg') return capitalize(`${np} no ${verb} ${npO}`)
      if (kind === 'yesno') return `¿${capitalize(`${np} ${verb} ${npO}`)}?`
      return capitalize(`${np} ${verb} ${npO}`)
    },
    ru: (fill, kind) => {
      const np = npRu(fill, 's', { articleHint: true })
      const v = fill.v as Word
      const npO = ruObjNP(v, npRuAcc(fill, 'o', true))
      // русское число подлежащего: «Его люди слышит» — нет (аудит фраз);
      // «носить С СОБОЙ» при переносимом — как в t-noun-v-do
      const ruIdx = (fill['s#noun'] as Word).ruPluralOnly ? 5 : 2
      const ruForm = ruVerbObjI(v, ruIdx)
      const soboy = ruLlevarSoboy(v, fill['o#noun'] as Word)
      if (v.id === 'v-tener') {
        const subj = fill['s#noun'] as Word
        const det = fill['o#det'] as Word | null
        const adj = fill['o#adj'] as Word | null
        const noun = fill['o#noun'] as Word
        // после «есть» — именительный падеж (объект при tener — только
        // un/una, детерминировано). Определитель ПОДЛЕЖАЩЕГО виден
        // в промпте: «У той девочки есть …» ↔ «Esa niña tiene…»
        const sDet = fill['s#det'] as Word | null
        const subjRu = ruNounCaseWithDet(subj, sDet, 'de', ruGenitive(subj), 'sg')
        const npNom = npRu(fill, 'o')
        if (kind === 'neg') return `У ${subjRu} нет ${ruTenerGenitive(noun, det, adj)}`
        return kind === 'yesno' ? `У ${subjRu} есть ${npNom}?` : `У ${subjRu} есть ${npNom}`
      }
      if (kind === 'neg') return `${capitalize(np)} не ${ruForm}${soboy} ${npO}`
      if (kind === 'yesno') return `${capitalize(np)} ${ruForm}${soboy} ${npO}?`
      return `${capitalize(np)} ${ruForm}${soboy} ${npO}`
    },
  },
  {
    // Существительное-подлежащее + глагол с лицом: El niño ve a la maestra.
    // Подлежащее и дополнение не совпадают: «Una maestra ve a la maestra» — не генерируем
    id: 't-noun-v-person',
    title: 'существит. + глагол + личное a + лицо',
    lesson: 10,
    group: 'глагол + дополнение',
    requires: [],
    units: [
      { kind: 'np', role: 's', nouns: PERSON_NOUNS, number: 'sg', detSet: 'subject', bareAuto: false, withAdj: false, detFilter: detNoIndefForRelatives },
      { kind: 'free', role: 'v', words: PERSON_VERBS },
      { kind: 'np', role: 'o', nouns: PERSON_NOUNS, number: 'sg', detSet: 'subject', bareAuto: false, withAdj: false, notSameNounAs: 's', detFilter: detNoDemoForRelatives, notDemonstrativeAs: 's' },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const np = npEs(fill, 's')
      const v = fill.v as Word
      const verb = conjugate(v, '3s')
      const npO = joinPrepNP('a', npEs(fill, 'o'))
      if (kind === 'neg') return capitalize(`${np} no ${verb} ${npO}`)
      if (kind === 'yesno') return `¿${capitalize(`${np} ${verb} ${npO}`)}?`
      return capitalize(`${np} ${verb} ${npO}`)
    },
    ru: (fill, kind) => {
      const np = npRu(fill, 's', { articleHint: true })
      const v = fill.v as Word
      const noun = fill['o#noun'] as Word
      const detO = fill['o#det'] as Word | null
      const ruCaseKey = PERSON_VERB_RU_CASE[v.id] ?? 'a'
      // артикль → подсказка «(какую-то)»; мой/этот — склоняются:
      // «знает эту женщину», «зовёт моего брата»
      const caseForm =
        noun.ruCases?.[ruCaseKey] ?? (ruCaseKey === 'dat' ? ruDative(noun) : ruAccusative(noun))
      const ruNoun = ruNounCaseWithDet(noun, ruPossSwap(fill, 'o', detO), ruCaseKey, caseForm)
      // глагол согласуется с РУССКИМ числом подлежащего: «люди» — мн. ч.
      // при исп. singular «La gente» («Люди не помогает» — нет, жалоба
      // пользователя; как в t-noun-v-do)
      const ruForm = ruVerbI(v, (fill['s#noun'] as Word).ruPluralOnly ? 5 : 2)
      if (kind === 'neg') return `${capitalize(np)} не ${ruForm} ${ruNoun}`
      if (kind === 'yesno') return `${capitalize(np)} ${ruForm} ${ruNoun}?`
      return `${capitalize(np)} ${ruForm} ${ruNoun}`
    },
  },

  // ==========================================================
  // ГЛАГОЛ + ПРЕДЛОГ + СУЩЕСТВИТЕЛЬНОЕ
  // ==========================================================
  {
    id: 't-pron-v-prep-np',
    title: 'местоимение + глагол + предлог + существит.',
    lesson: 23,
    group: 'глагол + предлог',
    requires: [],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'verbPrep', verbRole: 'v', verbs: PREP_VERBS, prepRole: 'prep', preps: wordsByPos('preposition'), nounRole: 'o', nouns: GENERIC_NOUNS, number: 'sg', detFilter: detNoPossNoDemoForPersona },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const prep = fill.prep as Word
      const verb = conjugate(v, pronPerson(p))
      const noun = fill['o#noun'] as Word
      // «casa» — голая форма с любым предлогом (en casa, a casa, de casa)
      const np = noun.id === 'n-casa' ? 'casa' : npEs(fill, 'o')
      const es = joinPrepNP(prep.es, np)
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${es}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${es}`)}?`
      return capitalize(`${p.es} ${verb} ${es}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const prep = fill.prep as Word
      const noun = fill['o#noun'] as Word
      const detO = fill['o#det'] as Word | null
      // Русская падежная форма по предлогу (с учётом pensar en → «о»):
      // артикль → «в (какой-то) школе», мой/этот → «в моей школе»
      const ruKey = verbPrepRuKey(v.id, prep.id)
      const ruNoun = ruNounCaseWithDet(
        noun,
        ruPossSwap(fill, 'o', detO),
        ruKey,
        noun.ruCases?.[ruKey as import('../types').RuCaseKey] ?? `? ${noun.ru[0] ?? noun.es}`,
      )
      // estar → без глагола: «Я в школе»
      if (v.id === 'v-estar') {
        if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruNoun}`
        if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruNoun}?`
        return `${capitalize(ruPron(p))} ${ruNoun}`
      }
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruVerbP(v, p)} ${ruNoun}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruVerbP(v, p)} ${ruNoun}?`
      return `${capitalize(ruPron(p))} ${ruVerbP(v, p)} ${ruNoun}`
    },
  },
  {
    // conmigo/contigo — слитые формы con + mí/ti (теория урока 23 была
    // без фраз): «Ven conmigo» → «Ты идёшь со мной». Комбинации — только
    // естественные: «с тобой» идёт с я/мы, «со мной» — все, кроме я и мы
    // («мы идём со мной», «ты идёшь с тобой» не генерируем).
    // Без отрицания: «Я не иду с тобой» — русское отрицание движения
    // требует вида («не хожу/не поеду»), не генерируем
    id: 't-via-con-pron',
    title: 'местоимение + ir + con + местоимение',
    lesson: 23,
    group: 'глагол + предлог',
    requires: ['p-conmigo', 'p-contigo', 'v-ir'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: ['v-ir', 'v-venir', 'v-salir', 'v-volver'].map(getWord) },
      {
        kind: 'free',
        role: 'o',
        words: (chosen) => {
          const s = chosen.s as Word | undefined
          if (!s) return CON_PRONOUNS
          // «я/мы … с тобой»; остальные — «со мной»
          if (s.id === 'p-yo' || s.id === 'p-nosotros') return [getWord('p-contigo')]
          return [getWord('p-conmigo')]
        },
      },
    ],
    variants: ['aff', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const o = fill.o as Word
      const verb = conjugate(v, pronPerson(p))
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${o.es}`)}?`
      return capitalize(`${p.es} ${verb} ${o.es}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const o = fill.o as Word
      // «со мной» — эвфония уже в переводе слова (p-conmigo)
      const core = `${capitalize(ruPron(p))} ${ruVerbP(v, p)} ${o.ru[0] ?? o.es}`
      return kind === 'yesno' ? `${core}?` : core
    },
  },

  // ==========================================================
  // МОДАЛЬНЫЕ ГЛАГОЛЫ И КОНСТРУКЦИИ + ИНФИНИТИВ
  // ==========================================================
  {
    id: 't-pron-modal-inf',
    title: 'местоимение + модальный глагол + инфинитив',
    lesson: 6,
    group: 'модальные глаголы',
    // «Собери сам по цели»: желания и возможности («хочу/могу + инф.»)
    goal: { ru: 'Сказать, что хочешь или можешь сделать', es: 'Quiero comer' },
    guidedDefaults: { s: 'p-yo', v: 'v-querer', v2: 'v-comer' },
    requires: [],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: MODAL_VERBS },
      // «puede comer» — да; «puede poder», «quiero necesitar»,
      // «quiero conocer» (без объекта висит) — нет
      { kind: 'free', role: 'v2', words: BARE_OK_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const v2 = fill.v2 as Word
      const verb = conjugate(v, pronPerson(p))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${v2.es}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${v2.es}`)}?`
      return capitalize(`${p.es} ${verb} ${v2.es}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const v2 = fill.v2 as Word
      const inf = v2.verb?.ruInf ?? v2.ru[0]
      // necesitar → «Мне нужно…», остальные → «Я могу/хочу…»
      let core: string
      if (v.id === 'v-necesitar') {
        core = `${capitalize(p.pronoun?.ruDat ?? '')} нужно ${inf}`
        if (kind === 'neg') core = `${capitalize(p.pronoun?.ruDat ?? '')} не нужно ${inf}`
      } else {
        core = `${capitalize(ruPron(p))} ${ruVerbP(v, p)} ${inf}`
        if (kind === 'neg') core = `${capitalize(ruPron(p))} не ${ruVerbP(v, p)} ${inf}`
      }
      return kind === 'yesno' ? `${core.replace('?', '')}?`.replace('..', '.') : core
    },
  },
  {
    id: 't-pron-tener-que-inf',
    title: 'местоимение + tener que + инфинитив',
    lesson: 7,
    group: 'модальные глаголы',
    requires: ['v-tener', 'cstr-tener-que'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      // «должен работать», но не «должен мочь», «должен знать (кого?)»
      { kind: 'free', role: 'v2', words: BARE_OK_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v2 = fill.v2 as Word
      const verb = conjugate(getWord('v-tener'), pronPerson(p))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} que ${v2.es}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} que ${v2.es}`)}?`
      return capitalize(`${p.es} ${verb} que ${v2.es}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v2 = fill.v2 as Word
      const inf = v2.verb?.ruInf ?? v2.ru[0]
      // должны (мн.ч. и вежливое «вы») / должен / должна
      const must = ruPluralSubject(p) ? 'должны' : pronGender(p) === 'f' ? 'должна' : 'должен'
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${must} ${inf}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${must} ${inf}?`
      return `${capitalize(ruPron(p))} ${must} ${inf}`
    },
  },
  {
    id: 't-pron-ir-a-inf',
    title: 'местоимение + ir a + инфинитив',
    lesson: 7,
    group: 'модальные глаголы',
    errorRules: {
      wrongVerbForm: 'Будущее через ir a: voy a comer — план, близкое будущее. Форма на -é (comeré) — прогноз и обещание (futuro simple)',
    },
    tense: ['futuro'],
    // «Собери сам по цели»: планы и ближайшее будущее
    goal: { ru: 'Рассказать о планах', es: 'Voy a comer' },
    guidedDefaults: { s: 'p-yo', v2: 'v-comer' },
    function: 'plans',
    contrastGroup: 'ir-futuro',
    contrastNote: 'ir a + инфинитив — план, ближайшее будущее (разговорное): Voy a comer. Прогноз, обещание, далёкое будущее — futuro: Comeré mañana',
    contrastWith: ['t-fut-adv-bare'],
    requires: ['v-ir', 'cstr-ir-a'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      // «буду изучать», но не «буду мочь», «буду знать» — инфинитив
      // без дополнения не звучит (переходные и модальные исключены)
      { kind: 'free', role: 'v2', words: BARE_OK_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v2 = fill.v2 as Word
      const verb = conjugate(getWord('v-ir'), pronPerson(p))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} a ${v2.es}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} a ${v2.es}`)}?`
      return capitalize(`${p.es} ${verb} a ${v2.es}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v2 = fill.v2 as Word
      const inf = v2.verb?.ruInf ?? v2.ru[0]
      // ir a + инфинитив = будущее время: «Я буду есть»
      const fut = ruFuture(p)
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${fut} ${inf}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${fut} ${inf}?`
      return `${capitalize(ruPron(p))} ${fut} ${inf}`
    },
  },
  {
    id: 't-hay-que-inf',
    title: 'hay que + инфинитив',
    lesson: 7,
    group: 'модальные глаголы',
    requires: ['cstr-hay-que'],
    // «надо работать», но не «надо мочь», «надо узнать (что?)»
    units: [{ kind: 'free', role: 'v2', words: BARE_OK_VERBS }],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const v2 = fill.v2 as Word
      return kind === 'neg' ? `No hay que ${v2.es}` : capitalize(`hay que ${v2.es}`)
    },
    ru: (fill, kind) => {
      const v2 = fill.v2 as Word
      const inf = v2.verb?.ruInf ?? v2.ru[0]
      return kind === 'neg' ? capitalize(`не нужно ${inf}`) : capitalize(`нужно ${inf}`)
    },
  },

  // ==========================================================
  // GUSTAR: нравиться
  // ==========================================================
  {
    id: 't-pron-gustar-np',
    title: 'me gusta + существит.',
    lesson: 7,
    group: 'gustar',
    // Порядок слов в gustar — главное расхождение: по-русски «я люблю
    // кофе», по-испански сначала то, что нравится (продуктивный провал:
    // detectErrorKind → wrongOrder попадает в это правило)
    errorRules: {
      wrongOrder: 'В gustar сначала ТО, ЧТО нравится, потом кому: me gusta el café (буквально «кофе нравится мне»). Кому — me/te/le/les/nos, перед глаголом',
    },
    // Self-explanation (Chi): порядок слов gustar — главное расхождение
    // с русским («я люблю кофе» vs «кофе нравится мне»)
    selfExplain: [
      {
        q: 'Какой порядок слов в me gusta el café?',
        options: [
          'Сначала кто любит: yo gusta el café',
          'Сначала то, что нравится, потом кому: me gusta el café',
          'Глагол всегда первый: gusta me el café',
        ],
        correct: 1,
        why: 'gustar дословно «нравится»: el café нравится мне. Кому — me/te/le/les/nos — стоит ПЕРЕД глаголом; «я люблю кофе» по-испански не говорят',
      },
      {
        q: 'Как сказать «ей нравится музыка»?',
        options: [
          'Le gusta la música',
          'Ella gusta la música',
          'La gusta la música',
        ],
        correct: 0,
        why: 'кому — косвенное местоимение перед глаголом: le (ей/ему). «Ella gusta…» не говорят: субъект фразы — la música, а не ella',
      },
    ],
    // «Собери сам по цели»: сказать, что нравится (порядок слов — главный контраст)
    goal: { ru: 'Сказать, что тебе нравится', es: 'Me gusta la música' },
    // Отвлекающие — другие получатели (не то лицо): «TE gusta» к «мне» —
    // типичная ошибка порядка и лица; свой io отсеется по ответу
    distractors: ['p-te', 'p-le', 'p-les', 'p-nos'],
    guidedDefaults: { io: 'p-me', 'o#noun': 'n-musica' },
    requires: ['v-gustar'],
    units: [
      { kind: 'free', role: 'io', words: IO_PRONOUNS },
      {
        kind: 'np',
        role: 'o',
        // время не «нравится»: «Ему не нравится мой час», «Мне нравятся
        // его месяцы», «Тебе не нравится мой момент» — не говорят
        // (жалоба пользователя); то, что нравится, — вещи/еда/животные/
        // мероприятия, а календарное время живёт в своих шаблонах
        // (n-tiempo тоже: «нравится время» — так же странно)
        nouns: THING_NOUNS.filter((n) => notTimeNoun(n) && n.id !== 'n-tiempo'),
        number: 'any',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        // «Me gustan los libros» — да; «Нам нравится мало риса» — количество
        // с gustar не сочетаем; неопределённый артикль тоже: «Me gusta una
        // cama» — редкий/странный испанский, а в переводе «una» не видно
        detFilter: (d) => !d.det?.quantity && !d.det?.indefinite,
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const io = fill.io as Word
      const num = npNumber(fill, 'o')
      const verb = conjugate(getWord('v-gustar'), num === 'pl' ? '3p' : '3s')
      const np = npEs(fill, 'o')
      if (kind === 'neg') return `No ${io.es} ${verb} ${np}`
      if (kind === 'yesno') return `¿${capitalize(`${io.es} ${verb} ${np}`)}?`
      return capitalize(`${io.es} ${verb} ${np}`)
    },
    ru: (fill, kind) => {
      const io = fill.io as Word
      const det = fill['o#det'] as Word | null
      const num = det?.det?.quantity ? 'sg' : npNumber(fill, 'o')
      const np = npRu(fill, 'o')
      // глагол согласуется с РУССКОЙ формой: plural-only существительное
      // («часы», «деньги») — «нравятся», даже когда el reloj — ед.ч.
      // (аудит: «нравится часы» — нет)
      const oNoun = fill['o#noun'] as Word
      const g = ruGustarForm(oNoun, oNoun.ruPluralOnly ? 'pl' : num)
      // el/la = «вообще, с артиклем» (еда/вещь в принципе): пометка в промпте —
      // иначе «Me gusta el arroz» не отличить от «Me gusta arroz» (жалоба);
      // формулировка отличается от маркера времени «(вообще, не сейчас)»,
      // чтобы одинаковые слова не значили разное
      const general = det?.det?.definite ? ' (вообще, с артиклем)' : ''
      if (kind === 'neg') return `${capitalize(io.ru[0] ?? '')} не ${g} ${np}${general}`
      if (kind === 'yesno') return `${capitalize(io.ru[0] ?? '')} ${g} ${np}${general}?`
      return `${capitalize(io.ru[0] ?? '')} ${g} ${np}${general}`
    },
  },

  // ==========================================================
  // LE/LES: получатель действия (dar, escribir, decir)
  // Правило: кому? → le (мн.ч. les) ПЕРЕД глаголом. lo/la — прямые
  // дополнения («что?») и получателем не бывают. Местоимение-получатель
  // задаёт и подразумеваемое подлежащее: me → ты (Me das), te/le/les →
  // я (Te/Le/Les doy), nos → вы (Nos dan).
  // ==========================================================
  ioDoTemplate('t-io-dar-np', 'v-dar', 'dar + кому + существит.'),
  ioDoTemplate('t-io-escribir-np', 'v-escribir', 'escribir + кому + существит.'),
  ioDoTemplate('t-io-decir-np', 'v-decir', 'decir + кому + существит.'),

  // ==========================================================
  // НАРЕЧИЯ
  // ==========================================================
  {
    // «No siempre trabajo» — единственное корректное «no» перед наречием;
    // у остальных наречий отрицание строится отдельными шаблонами
    // («tampoco», «ya no», «todavía no»), иначе получается
    // «No también trabajan» / «Они не тоже работают»
    id: 't-pron-v-adverb',
    title: 'местоимение + siempre + глагол',
    lesson: 25,
    group: 'наречия',
    requires: [],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'adv', words: PREVERB_ADVERBS_NEG_OK },
      // «Всегда иду/прихожу/понимаю» без обстоятельства не говорят
      // (жалоба «¿Ustedes siempre van?»): ir/venir требуют куда,
      // entender/vivir — стативные/направленные без места не звучат
      { kind: 'free', role: 'v', words: SIEMPRE_QW_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const adv = fill.adv as Word
      const v = fill.v as Word
      const verb = conjugate(v, pronPerson(p))
      const neg = kind === 'neg' ? 'no ' : ''
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${adv.es} ${verb}`)}?`
      return capitalize(`${p.es} ${neg}${adv.es} ${verb}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const adv = fill.adv as Word
      const v = fill.v as Word
      const ruForm = ruVerbP(v, p)
      const neg = kind === 'neg' ? 'не ' : ''
      const core = `${capitalize(ruPron(p))} ${neg}${adv.ru[0]} ${ruForm}`
      return kind === 'yesno' ? `${core}?` : core
    },
  },
  {
    // Наречия, у которых нет формы «no + наречие»: только утверждение
    // и вопрос («Ellos ya trabajan», «¿Todavía trabajan?»).
    // Отрицание — в шаблоне t-pron-adv-no-v и t-pron-tampoco-v
    id: 't-pron-v-adverb2',
    title: 'местоимение + también/ya/casi + глагол',
    lesson: 25,
    group: 'наречия',
    requires: [],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'adv', words: PREVERB_ADVERBS_NO_NEG },
      // casi/apenas сочетаются только со стативами/умениями
      // («casi entiendo», «apenas hablo») — движение и действия
      // «почти приходишь» не говорят (аудит наречий)
      {
        kind: 'free',
        role: 'v',
        words: (chosen) => {
          const adv = chosen.adv as Word | undefined
          return adv?.id === 'adv-casi' || adv?.id === 'adv-apenas' ? CASI_APRENS_VERBS : PRONOUN_CONJ_VERBS
        },
      },
    ],
    variants: ['aff', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const adv = fill.adv as Word
      const v = fill.v as Word
      const verb = conjugate(v, pronPerson(p))
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${adv.es} ${verb}`)}?`
      return capitalize(`${p.es} ${adv.es} ${verb}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const adv = fill.adv as Word
      const v = fill.v as Word
      const core = `${capitalize(ruPron(p))} ${adv.ru[0]} ${ruVerbP(v, p)}`
      return kind === 'yesno' ? `${core}?` : core
    },
  },
  {
    // «Ya no trabajo» / «Todavía no trabajo» — особое отрицание:
    // наречие стоит ПЕРЕД «no» (уже не / ещё не)
    id: 't-pron-adv-no-v',
    title: 'местоимение + ya no + глагол',
    lesson: 25,
    group: 'наречия',
    requires: [],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'adv', words: NEG_ADV_ADVERBS },
      { kind: 'free', role: 'v', words: PRONOUN_CONJ_VERBS },
    ],
    variants: ['neg'],
    render: (fill) => {
      const p = fill.s as Word
      const adv = fill.adv as Word
      const v = fill.v as Word
      const verb = conjugate(v, pronPerson(p))
      return capitalize(`${p.es} ${adv.es} no ${verb}`)
    },
    ru: (fill) => {
      const p = fill.s as Word
      const adv = fill.adv as Word
      const v = fill.v as Word
      const negRu = NEG_BEFORE_ADVERB_RU[adv.id] ?? `${adv.ru[0]} не`
      return `${capitalize(ruPron(p))} ${negRu} ${ruVerbP(v, p)}`
    },
  },
  {
    // «Ellos tampoco trabajan» — корректное отрицание для «también».
    // Требует изученного tampoco: слово из урока 19
    id: 't-pron-tampoco-v',
    title: 'местоимение + tampoco + глагол',
    lesson: 25,
    group: 'наречия',
    requires: ['adv-tampoco'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: PRONOUN_CONJ_VERBS },
    ],
    variants: ['neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const verb = conjugate(v, pronPerson(p))
      const core = `${p.es} tampoco ${verb}`
      return kind === 'yesno' ? `¿${capitalize(core)}?` : capitalize(core)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const core = `${capitalize(ruPron(p))} тоже не ${ruVerbP(v, p)}`
      return kind === 'yesno' ? `${core}?` : core
    },
  },
  {
    // «Nunca como» — никогда не ем (отдельно: никогда не сочетается с «no»)
    id: 't-pron-nunca-v',
    title: 'местоимение + nunca + глагол',
    lesson: 25,
    group: 'наречия',
    requires: ['adv-nunca'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: PRONOUN_CONJ_VERBS },
    ],
    variants: ['aff', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const verb = conjugate(v, pronPerson(p))
      const core = `${p.es} nunca ${verb}`
      return kind === 'yesno' ? `¿${capitalize(core)}?` : capitalize(core)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const core = `${capitalize(ruPron(p))} никогда не ${ruVerbP(v, p)}`
      return kind === 'yesno' ? `${core}?` : core
    },
  },
  {
    id: 't-pron-v-place-adv',
    title: 'местоимение + глагол + aquí/allí',
    lesson: 25,
    group: 'наречия',
    requires: [],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: PLACE_ADV_VERBS },
      { kind: 'free', role: 'adv', words: PLACE_ADVERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const adv = fill.adv as Word
      const verb = conjugate(v, pronPerson(p))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${adv.es}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${adv.es}`)}?`
      return capitalize(`${p.es} ${verb} ${adv.es}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const adv = fill.adv as Word
      // estar → «Я здесь» (без глагола)
      if (v.id === 'v-estar') {
        const core = `${capitalize(ruPron(p))} ${adv.ru[0]}`
        if (kind === 'neg') return `${capitalize(ruPron(p))} не ${adv.ru[0]}`
        return kind === 'yesno' ? `${core}?` : core
      }
      // dirAdv: «возвращаюсь сюда», «вхожу туда» (не «здесь/там»)
      const place = v.verb?.dirAdv ? (DIR_ADV_RU[adv.id] ?? adv.ru[0]) : adv.ru[0]
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruVerbP(v, p)} ${place}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruVerbP(v, p)} ${place}?`
      return `${capitalize(ruPron(p))} ${ruVerbP(v, p)} ${place}`
    },
  },
  {
    id: 't-pron-v-manner',
    title: 'местоимение + глагол + наречие образа действия',
    lesson: 26,
    group: 'наречия',
    requires: [],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: MANNER_VERBS },
      // Наречие зависит от глагола: «понимают вместе», «спит медленно»
      // не генерируем (жалоба «Ustedes no entienden juntos»); вместе —
      // только для двоих и больше: «yo bebo juntos» нет (аудит наречий)
      {
        kind: 'free',
        role: 'adv',
        words: (chosen) => {
          const plural = (chosen.s as Word | undefined)?.pronoun?.impliedNumber === 'pl'
          return mannerAdverbsFor(chosen.v as Word | undefined).filter((a) => plural || a.id !== 'adv-juntos')
        },
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const adv = fill.adv as Word
      const verb = conjugate(v, pronPerson(p))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${adv.es}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${adv.es}`)}?`
      return capitalize(`${p.es} ${verb} ${adv.es}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const adv = fill.adv as Word
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruVerbP(v, p)} ${adv.ru[0]}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruVerbP(v, p)} ${adv.ru[0]}?`
      return `${capitalize(ruPron(p))} ${ruVerbP(v, p)} ${adv.ru[0]}`
    },
  },

  // ==========================================================
  // ЭСТАР + ГЕРУНДИЙ: «Я (сейчас) ем»
  // ==========================================================
  {
    id: 't-pron-estar-gerund',
    title: 'местоимение + estar + герундий',
    lesson: 32,
    group: 'модальные глаголы',
    contrastGroup: 'gerund-present',
    contrastNote: 'estar + герундий — процесс ПРЯМО СЕЙЧАС: Estoy comiendo — «я (сейчас) ем». Вообще, обычно — обычное presente: Como poco',
    contrastWith: ['t-pron-v-bare'],
    requires: ['v-estar', 'cstr-estar-gerundio'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      // переносимое у llevar согласуется с подлежащим (как в t-pron-v-do):
      // «Están llevando los teléfonos», не «…el teléfono» при мн.ч.
      { kind: 'verbObj', verbRole: 'v', verbs: ESTAR_GERUND_VERBS, nounRole: 'o', nouns: THING_NOUNS, number: 'sg', detSet: 'object', bareAuto: true, withAdj: false, matchNumberRole: 's', matchPairs: LLEVAR_TIE_PAIRS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const ger = gerundOf(v)
      // pagar: «Está pagando por la comida» — испанский предлог при «за»
      const np = esObjNP(v, npEs(fill, 'o'))
      const estar = conjugate(getWord('v-estar'), pronPerson(p))
      if (kind === 'neg') return capitalize(`${p.es} no ${estar} ${ger} ${np}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${estar} ${ger} ${np}`)}?`
      return capitalize(`${p.es} ${estar} ${ger} ${np}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const np = ruObjNP(v, npRuAcc(fill, 'o', true))
      // estar + герундий ≈ русское настоящее: «Я ем (сейчас) хлеб» —
      // маркер отделяет от простого «Я ем (вообще) хлеб» (Busco…);
      // estudiar — «изучаю»: «Я изучаю (сейчас) слово» (не «учусь слово»);
      // llevar + переносимое — «нести»: «Он несёт (сейчас) телефон»;
      // recordar — «вспоминаю»: «Я вспоминаю (сейчас) его имя» (не
      // «помню (сейчас)» — помнить состояние, ему «сейчас» не подходит)
      const form = ruVerbObjForNoun(v, p, fill['o#noun'] as Word)
      const hint = timeHint(v, true)
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${form}${hint} ${np}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${form}${hint} ${np}?`
      return `${capitalize(ruPron(p))} ${form}${hint} ${np}`
    },
  },

  // ==========================================================
  // ЧИСЛА И ВРЕМЯ
  // ==========================================================
  {
    id: 't-hace-tiempo',
    title: 'hace + срок (назад)',
    lesson: 32,
    group: 'числа и время',
    function: 'narration',
    requires: ['cstr-hace-tiempo'],
    // «двести минут/сорок часов назад» не говорят: минуты — до 60,
    // часы — до суток, дни — до месяца. Малые числа (2–12, 20, 30)
    // дают естественные сроки для всех единиц (аудит hace-фраз)
    units: [
      { kind: 'free', role: 'num', words: NUMBERS_TIME_OK },
      { kind: 'np', role: 'o', nouns: TIME_NOUNS, number: 'pl', detSet: 'none', bareAuto: false, withAdj: false },
    ],
    variants: ['aff'],
    render: (fill) => {
      const num = fill.num as Word
      const noun = fill['o#noun'] as Word
      return capitalize(`hace ${numEs(num, noun)} ${noun.nounPlural}`)
    },
    ru: (fill) => {
      const num = fill.num as Word
      const noun = fill['o#noun'] as Word
      return `${capitalize(ruNumPhrase(num, noun))} назад`
    },
  },
  {
    // «desde hace» — продолжительность ДО СИХ ПОР: «Vivo aquí desde hace
    // dos años» → «Я живу здесь уже два года». Закрывает теорию prep-desde
    // (урок 23: «Vivo aquí desde 2020») и hace + время («тому назад»,
    // урок 11): теперь обе стороны конструкции собираются в фразах.
    // Без отрицания: «не живу здесь уже два года» — редкий, путаный смысл
    id: 't-desde-hace',
    title: 'глагол + desde hace + срок',
    lesson: 23,
    group: 'числа и время',
    // prep-desde — урок 23 (curriculum): активен, когда «desde» изучен
    requires: ['v-vivir', 'n-ano', 'prep-desde'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: DURATIVE_VERBS },
      {
        kind: 'free',
        role: 'num',
        // + num-uno («уже год» — без него ед.ч. не собрать); без num-mil:
        // «уже тысяча лет» — неграмматично (нужен вин. «тысячу»)
        words: [getWord('num-uno'), ...NUMBERS_TIME_OK],
      },
      { kind: 'np', role: 'o', nouns: TIME_NOUNS, number: 'pl', detSet: 'none', bareAuto: false, withAdj: false },
    ],
    variants: ['aff', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const num = fill.num as Word
      const noun = fill['o#noun'] as Word
      const verb = conjugate(v, pronPerson(p))
      // «un año» — ед.ч. существительного при uno; дальше — мн.ч. («dos años»)
      const nounEs = num.id === 'num-uno' ? noun.es : (noun.nounPlural ?? noun.es)
      const dur = `${numEs(num, noun)} ${nounEs}`
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} aquí desde hace ${dur}`)}?`
      return capitalize(`${p.es} ${verb} aquí desde hace ${dur}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const num = fill.num as Word
      const noun = fill['o#noun'] as Word
      // «уже год» (ед.ч. — винительный: «уже неделю»), дальше «уже два года»
      const singular = DESDE_HACE_RU_SG[noun.id] ?? noun.ru[0] ?? noun.es
      const dur = num.id === 'num-uno' ? `уже ${singular}` : `уже ${ruNumPhrase(num, noun)}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruVerbP(v, p)} здесь ${dur}?`
      return `${capitalize(ruPron(p))} ${ruVerbP(v, p)} здесь ${dur}`
    },
  },

  // ==========================================================
  // ДНИ НЕДЕЛИ И МЕСЯЦЫ (уроки 35–36)
  // ==========================================================
  dayTemplate('t-dia-el', 'el', 'el + день недели + глагол'),
  dayTemplate('t-dia-los', 'los', 'los + дни недели + глагол'),
  {
    id: 't-hoy-es-dia',
    title: 'Hoy es + день недели',
    lesson: 35,
    group: 'дни и месяцы',
    requires: [],
    units: [{ kind: 'free', role: 'day', words: DAYS }],
    variants: ['aff', 'qw'],
    render: (fill, kind) =>
      kind === 'qw' ? '¿Qué día es hoy?' : capitalize(`Hoy es ${(fill.day as Word).es}`),
    ru: (fill, kind) =>
      kind === 'qw' ? 'Какой сегодня день?' : `Сегодня ${(fill.day as Word).ru[0]}`,
  },
  {
    id: 't-cumpleanos-mes',
    title: 'день рождения + en + месяц',
    lesson: 36,
    group: 'дни и месяцы',
    requires: ['n-cumpleanos'],
    units: [{ kind: 'free', role: 'mes', words: MONTHS }],
    variants: ['aff'],
    render: (fill) => `Mi cumpleaños es en ${(fill.mes as Word).es}`,
    ru: (fill) => `Мой день рождения в ${MONTH_RU_PREP[(fill.mes as Word).id] ?? (fill.mes as Word).ru[0]}`,
  },
  {
    id: 't-qw-cuando-cumpleanos',
    title: '¿Cuándo es + день рождения?',
    lesson: 36,
    group: 'дни и месяцы',
    requires: ['n-cumpleanos', 'qw-cuando'],
    units: [],
    variants: ['qw'],
    render: () => '¿Cuándo es tu cumpleaños?',
    ru: () => 'Когда твой день рождения?',
  },

  // ==========================================================
  // ЦЕНЫ И ЧАСЫ (урок 37)
  // ==========================================================
  {
    id: 't-qw-que-hora',
    title: '¿Qué hora es?',
    lesson: 37,
    group: 'цены и часы',
    function: 'time',
    requires: ['v-ser', 'qw-que'],
    units: [],
    variants: ['qw'],
    render: () => '¿Qué hora es?',
    ru: () => 'Сколько времени?',
  },
  {
    id: 't-es-la-hora',
    title: 'Es la + час',
    lesson: 37,
    group: 'цены и часы',
    function: 'time',
    // num-doce (урок 34): часы имеют смысл, когда числа 1–12 уже изучены
    requires: ['num-doce'],
    units: [{ kind: 'free', role: 'num', words: HOURS_1_12 }],
    variants: ['aff'],
    render: (fill) => {
      const num = fill.num as Word
      const h = NUM_VALUE[num.id] ?? 2
      return h === 1 ? 'Es la una en punto' : `Son las ${num.es} en punto`
    },
    ru: (fill) => {
      const num = fill.num as Word
      const h = NUM_VALUE[num.id] ?? 2
      // «Сейчас ровно час», «Сейчас ровно два часа», «…пять часов»
      if (h === 1) return 'Сейчас ровно час'
      const word = h <= 4 ? 'часа' : 'часов'
      return `Сейчас ровно ${num.ru[0] ?? num.es} ${word}`
    },
  },
  {
    id: 't-qw-cuanto-cuesta',
    title: '¿Cuánto cuesta + существит.?',
    lesson: 37,
    group: 'цены и часы',
    requires: ['v-costar'],
    units: [
      {
        kind: 'np',
        role: 's',
        nouns: PRICE_NOUNS,
        number: 'any',
        detSet: 'subject',
        bareAuto: false,
        withAdj: false,
        // «¿Cuánto cuestan unos carros?» — не спрашивают цену «каких-то
        // машин» (жалоба пользователя); un/una в ед.ч. остаются
        // («¿Cuánto cuesta un carro?» — да)
        detFilter: (d) => d.id !== 'd-unos' && d.id !== 'd-unas',
      },
    ],
    variants: ['qw'],
    render: (fill) => {
      const verb = conjugate(getWord('v-costar'), npNumber(fill, 's') === 'pl' ? '3p' : '3s')
      return `¿Cuánto ${verb} ${npEs(fill, 's')}?`
    },
    ru: (fill) => {
      const noun = fill['s#noun'] as Word
      const det = fill['s#det'] as Word | null
      const pl = npNumber(fill, 's') === 'pl' || noun.ruPluralOnly === true
      // «¿Cuánto cuestan los carros?» — вопрос цены вообще: пометка
      // «(вообще)» после слова («Сколько стоят машины (вообще)?» —
      // формулировка пользователя), а не «(какие-то)» (un) — иначе звучит
      // как про случайные машины
      const generic = !!det?.det?.definite && pl
      const np = generic ? `${npRu(fill, 's')} (вообще)` : npRu(fill, 's', { articleHint: true })
      return pl ? `Сколько стоят ${np}?` : `Сколько стоит ${np}?`
    },
  },
  {
    id: 't-cuesta-num',
    title: 'cuesta + цена',
    lesson: 37,
    group: 'цены и часы',
    requires: ['v-costar'],
    units: [
      { kind: 'free', role: 'num', words: NUMBERS_ALL },
      { kind: 'np', role: 'o', nouns: MONEY_NOUNS, number: 'pl', detSet: 'none', bareAuto: false, withAdj: false },
    ],
    variants: ['aff', 'yesno'],
    render: (fill, kind) => {
      const num = fill.num as Word
      const noun = fill['o#noun'] as Word
      const core = `Cuesta ${numEs(num, noun)} ${noun.nounPlural}`
      return kind === 'yesno' ? `¿${capitalize(core)}?` : capitalize(core)
    },
    ru: (fill, kind) => {
      const num = fill.num as Word
      const noun = fill['o#noun'] as Word
      // «Стоит тридцать долларов» звучит как обрывок: в русском безличное
      // cuesta требует «это» (жалоба пользователя: «Это стоит тридцать
      // долларов»); испанский остаётся безличным — «Cuesta treinta dólares»
      const core = `Это стоит ${ruNumPhrase(num, noun)}`
      return kind === 'yesno' ? `${core}?` : core
    },
  },

  // ==========================================================
  // ПОГОДА (урок 38): безличные фразы — «hace frío», «llueve»
  // ==========================================================
  {
    // «¿Qué tiempo hace?» — главный вопрос о погоде. Испанский «hace»
    // (hacer) — дословно «что время делает?», русская фраза без глагола
    id: 't-qw-que-tiempo',
    title: '¿Qué tiempo hace?',
    lesson: 38,
    group: 'погода',
    // погода открывается уроком 38 (n-clima), а не сразу после «времени»
    requires: ['n-clima', 'v-hacer', 'n-tiempo'],
    questionWord: getWord('qw-que'),
    units: [],
    variants: ['qw'],
    render: () => '¿Qué tiempo hace?',
    // «(сейчас)» — запрос пользователя: испанский presente читается
    // и как «вообще»; подсказка уточняет, что вопрос о текущей погоде
    ru: () => 'Какая погода (сейчас)?',
  },
  {
    // «Hace calor / frío / viento / sol / fresco» — безлично:
    // по-испански «делает» погоду (hacer), по-русски — наречие на -о
    id: 't-hace-clima',
    title: 'hace + погода',
    lesson: 38,
    group: 'погода',
    requires: ['n-calor'],
    units: [{ kind: 'free', role: 'wx', words: WEATHER_HACE }],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const wx = fill.wx as Word
      const core = kind === 'neg' ? `No hace ${wx.es}` : `Hace ${wx.es}`
      return kind === 'yesno' ? `¿${core}?` : core
    },
    ru: (fill, kind) => {
      const wx = fill.wx as Word
      const ru = WEATHER_HACE_RU[wx.id] ?? wx.ru[0] ?? ''
      // «(сейчас)» — presente в испанском читается как «вообще»;
      // уточняем, что речь о текущей погоде (запрос пользователя)
      const core = kind === 'neg' ? `Не ${ru} (сейчас)` : `${capitalize(ru)} (сейчас)`
      return kind === 'yesno' ? `${core}?` : core
    },
  },
  {
    // «Hace buen / mal tiempo» — самая частая оценка погоды.
    // Ось — buen/mal (a-bueno/a-malo из урока 13), сам «tiempo» фиксирован:
    // apócopa bueno → buen перед м.р. ед.ч. («buen tiempo»)
    id: 't-tiempo-bueno',
    title: 'hace buen tiempo',
    lesson: 38,
    group: 'погода',
    requires: ['n-clima', 'v-hacer'],
    units: [{ kind: 'free', role: 'wx', words: ['a-bueno', 'a-malo'].map(getWord) }],
    variants: ['aff', 'yesno'],
    render: (fill, kind) => {
      const wx = fill.wx as Word
      const core = `Hace ${wx.id === 'a-bueno' ? 'buen' : 'mal'} tiempo`
      return kind === 'yesno' ? `¿${core}?` : core
    },
    ru: (fill, kind) => {
      const wx = fill.wx as Word
      const ru = wx.id === 'a-bueno' ? 'Хорошая погода (сейчас)' : 'Плохая погода (сейчас)'
      return kind === 'yesno' ? `${ru}?` : ru
    },
  },
  {
    // «Está nublado / despejado» — небо (безлично): estar + прилагательное
    id: 't-esta-nublado',
    title: 'está + состояние погоды',
    lesson: 38,
    group: 'погода',
    requires: ['v-estar', 'a-nublado'],
    units: [{ kind: 'free', role: 'sky', words: WEATHER_SKY }],
    variants: ['aff', 'yesno'],
    render: (fill, kind) => {
      const sky = fill.sky as Word
      const core = kind === 'yesno' ? `¿Está ${sky.adj!.m}?` : `Está ${sky.adj!.m}`
      return core
    },
    ru: (fill, kind) => {
      const sky = fill.sky as Word
      const ru = (WEATHER_SKY_RU[sky.id] ?? sky.ru[0] ?? '') + ' (сейчас)'
      return kind === 'yesno' ? `${ru}?` : ru
    },
  },
  {
    // «Llueve / Nieva» — осадки: безличные глаголы, только 3-е лицо.
    // Русский тоже безличный: «идёт дождь», отрицание — «дождя нет»
    id: 't-llueve-nieva',
    title: 'llover / nevar (дождь, снег)',
    lesson: 38,
    group: 'погода',
    requires: ['v-llover'],
    units: [{ kind: 'free', role: 'v', words: WEATHER_PRECIP }],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const v = fill.v as Word
      const form = v.verb!.forms['3s']
      if (kind === 'neg') return `No ${form}`
      if (kind === 'yesno') return `¿${capitalize(form)}?`
      return capitalize(form)
    },
    ru: (fill, kind) => {
      const v = fill.v as Word
      const ru = WEATHER_PRECIP_RU[v.id] ?? { aff: v.ru[0] ?? '', neg: v.ru[0] ?? '' }
      if (kind === 'neg') return capitalize(ru.neg)
      if (kind === 'yesno') return `${capitalize(ru.aff)}?`
      return capitalize(ru.aff)
    },
  },
  {
    // «Hace veinte grados» — температура (числа из урока 34).
    // Русское согласование: двадцать один градус / два градуса / двадцать градусов
    id: 't-hace-grados',
    title: 'hace + градусы',
    lesson: 38,
    group: 'погода',
    requires: ['n-grado'],
    units: [{ kind: 'free', role: 'num', words: WEATHER_TEMPS }],
    variants: ['aff', 'yesno'],
    render: (fill, kind) => {
      const num = fill.num as Word
      const grado = getWord('n-grado')
      // «Hace un grado» — при uno существительное в ед.ч. (0 и 2+ — мн.ч.)
      const nounForm = num.id === 'num-uno' ? grado.es : grado.nounPlural
      const core = `Hace ${numEs(num, grado)} ${nounForm}`
      return kind === 'yesno' ? `¿${core}?` : core
    },
    ru: (fill, kind) => {
      const num = fill.num as Word
      // «(сейчас)» — уточнение температуры воздуха сейчас (запрос
      // пользователя: «пять градусов… наверное нужно уточнять в скобках»)
      const core = capitalize(ruNumPhrase(num, getWord('n-grado'))) + ' (сейчас)'
      return kind === 'yesno' ? `${core}?` : core
    },
  },

  // ==========================================================
  // КАФЕ И МАГАЗИН (урок 39): сценарные фразы заказа
  // ==========================================================
  {
    // «Quiero un café» — заказ в кафе/магазине. Подлежащего нет
    // (как в io-шаблонах: Te doy… / Я даю…), в вопросе — «ты»:
    // «¿Quieres un café?» — предложение. Артикль — только un/una
    // (правило урока 5; el/la в заказе не звучит, «Quiero el café» — нет)
    id: 't-cafe-quiero',
    title: 'quiero + существит. (заказ)',
    lesson: 39,
    group: 'кафе и магазин',
    // «Собери сам по цели»: живая ситуация — заказать в кафе
    goal: { ru: 'Сделать заказ в кафе', es: 'Quiero un café' },
    // Отвлекающие — определённые артикли: заказ с un/una («quiero EL café» —
    // не говорят, см. detFilter)
    distractors: ['d-el', 'd-la', 'd-los'],
    guidedDefaults: { 'o#noun': 'n-cafe' },
    requires: ['n-cuenta'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: CAFE_ORDER_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.indefinite,
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      // в отрицании артикль отпадает: «No quiero café» — так же, как
      // «No tengo coche» и «No hay mesa» (правило генерического отрицания)
      const np = kind === 'neg' ? npEsBare(fill, 'o') : npEs(fill, 'o')
      if (kind === 'neg') return `No quiero ${np}`
      if (kind === 'yesno') return `¿Quieres ${np}?`
      return `Quiero ${np}`
    },
    ru: (fill, kind) => {
      // hint=true: в плитках обязателен un/una — промпт помечает «(какой-то)»;
      // в отрицании un/una отпадает — подсказки нет
      const np = npRuAcc(fill, 'o', kind !== 'neg')
      if (kind === 'neg') return `Я не хочу ${np}`
      if (kind === 'yesno') return `Хочешь ${np}?`
      return `Я хочу ${np}`
    },
  },
  {
    // «Pido un menú» — pedir (e→i: pido/pides) — глагол заказа.
    // Как quiero: без подлежащего, в вопросе «ты», артикль un/una
    id: 't-cafe-pido',
    title: 'pido + существит. (заказ)',
    lesson: 39,
    group: 'кафе и магазин',
    requires: ['n-cuenta'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: CAFE_ORDER_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.indefinite,
      },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      // в отрицании — без un/una: «No pido menú» (как «No quiero café»)
      const np = kind === 'neg' ? npEsBare(fill, 'o') : npEs(fill, 'o')
      return kind === 'neg' ? `No pido ${np}` : `Pido ${np}`
    },
    ru: (fill, kind) => {
      const np = npRuAcc(fill, 'o', kind !== 'neg') // hint: un/una обязателен в плитках утверждения
      return kind === 'neg' ? `Я не заказываю ${np}` : `Я заказываю ${np}`
    },
  },
  {
    // «¿Tiene agua?» — вопрос продавцу/официанту (usted): «У вас есть …?».
    // Без артикля — только еда/напитки и menú (mass/order-words):
    // un/el в перевод не видны — неоднозначность в сборке (см. gustar)
    id: 't-cafe-tiene',
    title: '¿Tiene + существит.?',
    lesson: 39,
    group: 'кафе и магазин',
    requires: ['n-cuenta'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: CAFE_ORDER_NOUNS,
        number: 'sg',
        detSet: 'none',
        bareAuto: false,
        withAdj: false,
      },
    ],
    variants: ['yesno'],
    render: (fill) => `¿Tiene ${npEs(fill, 'o')}?`,
    ru: (fill) => `У вас есть ${npRu(fill, 'o')}?`,
  },
  {
    // «La cuenta, por favor» — фиксированная фраза (самая частая в кафе):
    // по-русски тоже без глагола. Единственная фраза с cuenta
    id: 't-cafe-cuenta',
    title: 'La cuenta, por favor',
    lesson: 39,
    group: 'кафе и магазин',
    requires: ['n-cuenta'],
    units: [],
    variants: ['aff'],
    render: () => 'La cuenta, por favor',
    ru: () => 'Счёт, пожалуйста',
  },
  {
    // «Me gustaría un café» — вежливый заказ (P4: podría/gustaría).
    // Тот же пул и артикль un/una, что в t-cafe-quiero, но желание
    // «мягче»: me gustaría — «я хотел бы». Подлежащего нет (как в заказе),
    // в вопросе — «ты»: «¿Te gustaría un café?» — предложение гостю.
    // Без отрицания: «No me gustaría pan» в заказе не говорят
    id: 't-cafe-gustaria',
    title: 'me gustaría + существит. (заказ)',
    lesson: 39,
    group: 'кафе и магазин',
    contrastGroup: 'quiero-gustaria',
    contrastNote: 'me gustaría — вежливее, чем quiero: заказ-пожелание (¿Qué le gustaría?). Прямой заказ — quiero + что-то',
    contrastWith: ['t-cafe-quiero'],
    requires: ['n-cuenta'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: CAFE_ORDER_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.indefinite,
      },
    ],
    variants: ['aff', 'yesno'],
    render: (fill, kind) => {
      const np = npEs(fill, 'o')
      if (kind === 'yesno') return `¿Te gustaría ${np}?`
      return `Me gustaría ${np}`
    },
    ru: (fill, kind) => {
      // Винительный падеж: «Я хотел бы картошку», не «картошка» —
      // npRu давал именительный (жалоба пользователя: «Я хотел бы картошка»).
      // un/una обязателен в обоих вариантах (detFilter — только неопределённые)
      const np = npRuAcc(fill, 'o', true)
      if (kind === 'yesno') return `Ты хотел бы ${np}?`
      return `Я хотел бы ${np}`
    },
  },
  {
    // «¿Podría pagar, por favor?» — вежливая просьба через podría (P4):
    // сослагательное не входит в курс — фраза-формула (как La cuenta),
    // слово-конструкция cstr-podria-pagar урока 39. Единственная фраза
    id: 't-podria-pagar',
    title: '¿Podría pagar?',
    lesson: 39,
    group: 'кафе и магазин',
    requires: ['cstr-podria-pagar'],
    units: [],
    variants: ['aff'],
    render: () => '¿Podría pagar, por favor?',
    ru: () => 'Можно заплатить, пожалуйста?',
  },
  {
    // «¿Me trae la cuenta, por favor?» — вежливая просьба официанту
    // (usted-форма trae; P4). Слово-конструкция cstr-trae-cuenta урока 39
    id: 't-trae-cuenta',
    title: '¿Me trae la cuenta?',
    lesson: 39,
    group: 'кафе и магазин',
    requires: ['cstr-trae-cuenta'],
    units: [],
    variants: ['aff'],
    render: () => '¿Me trae la cuenta, por favor?',
    ru: () => 'Принесите счёт, пожалуйста?',
  },

  // ==========================================================
  // ВОПРОСЫ С ВОПРОСИТЕЛЬНЫМИ СЛОВАМИ
  // ==========================================================
  // pagar исключён: «¿Qué pagas?» без дополнения не звучит
  qwTemplate('t-qw-que', 'qw-que', 'что', TRANSITIVE_VERBS.filter((v) => v.id !== 'v-pagar'), '¿Qué? + глагол'),
  // «¿Dónde trabajas?» → «Где ты работаешь?», но у глаголов направления —
  // adónde/куда: «¿Adónde regresas?» → «Куда ты возвращаешься?» (жалоба:
  // «Где ты возвращаешься? (скорее всего Куда)»). entrar/regresar
  // помечены dirAdv — вопрос подбирается по глаголу, не по слову «где»
  {
    id: 't-qw-donde',
    title: '¿Dónde? + estar',
    lesson: 3,
    group: 'вопросы',
    requires: ['qw-donde'],
    questionWord: getWord('qw-donde'),
    units: [{ kind: 'free', role: 'v', words: PLACE_ADV_VERBS }],
    variants: ['qw'],
    render: (fill) => {
      const v = fill.v as Word
      return `¿${v.verb?.dirAdv ? 'Adónde' : 'Dónde'} ${v.verb!.forms['2s']}?`
    },
    ru: (fill) => {
      const v = fill.v as Word
      // estar → «Где ты?» (в русском без глагола)
      if (v.id === 'v-estar') return 'Где ты?'
      return `${v.verb?.dirAdv ? 'Куда' : 'Где'} ты ${ruVerbI(v, 1)}?`
    },
  },
  // «Когда/почему ты понимаешь/живёшь/идёшь?» — бессмыслица без
  // обстоятельства (жалоба «¿Por qué entiendes?»): ir/venir требуют
  // куда, entender спрашивают только с «не», vivir — где
  qwTemplate('t-qw-cuando', 'qw-cuando', 'когда', SIEMPRE_QW_VERBS, '¿Cuándo? + глагол'),
  qwTemplate('t-qw-porque', 'qw-por-que', 'почему', SIEMPRE_QW_VERBS, '¿Por qué? + глагол'),
  {
    id: 't-qw-quien',
    title: '¿Quién? + глагол',
    lesson: 3,
    group: 'вопросы',
    // «Quién» — тоже слово: появляется только после изучения
    requires: ['qw-quien'],
    questionWord: getWord('qw-quien'),
    units: [{ kind: 'free', role: 'v', words: PRONOUN_CONJ_VERBS }],
    variants: ['qw'],
    render: (fill) => `¿Quién ${(fill.v as Word).verb!.forms['3s']}?`,
    ru: (fill) => `Кто ${(fill.v as Word).verb!.ruForms![2]}?`,
  },
  {
    id: 't-qw-como-estar',
    title: '¿Cómo? + estar',
    lesson: 3,
    group: 'вопросы',
    // без изученного «cómo» фраза не собирается (раньше «¿Cómo estás?»
    // выдавалось до изучения вопросительного слова)
    requires: ['v-estar', 'qw-como'],
    questionWord: getWord('qw-como'),
    units: [{ kind: 'free', role: 's', words: ['p-tu', 'p-usted'].map(getWord) }],
    variants: ['qw'],
    render: (fill) => `¿Cómo está${(fill.s as Word).id === 'p-tu' ? 's' : ''} ${(fill.s as Word).es}?`,
    ru: (fill) => `Как ${ruPron(fill.s as Word)}?`,
  },
  {
    id: 't-qw-cuantos-anos',
    title: '¿Cuántos años? + tener',
    lesson: 12,
    group: 'вопросы',
    requires: ['v-tener', 'n-ano', 'qw-cuanto'],
    questionWord: getWord('qw-cuanto'),
    // ты / Вы (вежливо) / Вы (мн.ч.): форма глагола — по лицу
    // местоимения (tienes / tiene / tienen)
    units: [{ kind: 'free', role: 's', words: ['p-tu', 'p-usted', 'p-ustedes'].map(getWord) }],
    variants: ['qw'],
    render: (fill) =>
      `¿Cuántos años ${conjugate(getWord('v-tener'), pronPerson(fill.s as Word))} ${(fill.s as Word).es}?`,
    ru: (fill) => {
      const p = fill.s as Word
      // Вежливое обращение — «Вам» с большой буквы; у «вы» мн.ч. — пометка
      // после слова: иначе «¿…tienen ustedes?» не отличить от «¿…tiene usted?»
      if (p.id === 'p-tu') return 'Сколько тебе лет?'
      if (p.id === 'p-ustedes') return 'Сколько Вам (мн. ч.) лет?'
      return 'Сколько Вам лет?'
    },
  },
  {
    id: 't-qw-cual-es',
    title: '¿Cuál es + существит.?',
    lesson: 12,
    group: 'вопросы',
    requires: ['v-ser', 'qw-cual'],
    questionWord: getWord('qw-cual'),
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: ALL_WORDS.filter((w) => notSpecialNoun(w) && (w.nounClass === 'thing' || w.nounClass === 'abstract')),
        number: 'sg',
        detSet: 'subject',
        bareAuto: false,
        withAdj: false,
        // «¿Cuál es la respuesta?» — да; «¿Cuál es una tarde?» — нет:
        // только определённый артикль, без времени суток;
        // «¿Cuál es la vida/el amor/el mundo?» — нет: cuál спрашивает
        // выбор из множества, у таких слов множества нет (аудит вопросов)
        detFilter: (d) => !!d.det?.definite,
        nounFilter: (n) => notTimeNoun(n) && n.id !== 'n-tiempo' && !CUAL_NO_SET.has(n.id),
      },
    ],
    variants: ['qw'],
    render: (fill) => `¿Cuál es ${npEs(fill, 'o')}?`,
    ru: (fill) => {
      const noun = fill['o#noun'] as Word
      const g = noun.ruGender ?? 'm'
      // plural-only русские переводы: «Какие деньги?», «Какие часы?»
      const num = noun.ruPluralOnly ? 'pl' : 'sg'
      // «¿Cuál es el carro?» — выбор из конкретных предметов: «Которая машина?»;
      // для абстрактного («¿Cuál es la respuesta?») и plural-only
      // («¿Cuál es el reloj?» → часы) — «Какой ответ?»/«Какие часы?»
      // («Которые часы?» без «из…» не говорят)
      const q = ruAdjForm(noun.nounClass === 'abstract' || noun.ruPluralOnly ? 'какой' : 'который', g, num)
      return capitalize(`${q} ${npRu(fill, 'o')}?`)
    },
    // Короткая форма в «Сборке»: «Которая сумка?» → и «¿Cuál es la bolsa?»
    // (каноничная — она учит ser и строится из тех же плиток), и «¿Cuál bolsa?»
    // — RAE допускает cuál перед существительным, просьба пользователя.
    // С mi/este короткой формы нет: «¿Cuál mi bolsa?» теряет «моя»
    altEs: (fill) => {
      const det = fill['o#det'] as Word | null
      if (!det || !det.det?.definite) return []
      return [`¿Cuál ${npEsBare(fill, 'o')}?`]
    },
  },

  // ==========================================================
  // A2 · ПРОШЕДШЕЕ ВРЕМЯ (уроки 40–42): Pretérito indefinido
  // «Ayer trabajé», «Anoche estuve en casa», «Comí pan»,
  // «Tuve un problema», «No pude dormir»
  // ==========================================================
  {
    // Маркер времени + действие без дополнения: «Ayer trabajé»,
    // «La semana pasada descansé». Испанский маркер — в начале,
    // в общем вопросе — в конце («¿Trabajaste ayer?»)
    id: 't-past-adv-bare',
    title: 'местоимение + глагол (indefinido)',
    lesson: 40,
    group: 'прошедшее время',
    contrastGroup: 'imperf-indef',
    contrastNote: 'indefinido — точечное завершённое «сделал»: Trabajé ayer (один раз, факт). Процесс и повторяемость «делал» — imperfecto',
    contrastWith: ['t-imp-adv-bare'],
    // Времена (errorRules): форма глагола решает время, русский вид не подсказывает
    errorRules: {
      wrongVerbForm: 'Здесь indefinido: точечное завершённое «сделал» (ayer trabajé — один раз, факт). Процесс и повторяемость «делал» — imperfecto',
    },
    tense: ['indefinido'],
    // A2-гейт: маркер урока 40 — без него «Ayer trabajé» открывалось бы на уроке 19
    requires: ['adv-anoche'],
    units: [
      { kind: 'free', role: 'm', words: PAST_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: PAST_BARE_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const past = pastOf(v, pronPerson(p))
      if (kind === 'neg') return capitalize(`${m.es} ${p.es} no ${past}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${past} ${m.es}`)}?`
      return capitalize(`${m.es} ${p.es} ${past}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const mRu = PAST_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      const ruV = ruPastForPron(v, p)
      if (kind === 'neg') return `${mRu} ${ruPron(p)} не ${ruV}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruV} ${mRu.toLowerCase()}?`
      return `${mRu} ${ruPron(p)} ${ruV}`
    },
  },
  {
    // estar в прошедшем + место + маркер: «Anoche estuve en casa»,
    // «La semana pasada estuve en el trabajo»
    id: 't-past-estar-place',
    title: 'местоимение + estar (indefinido) + место',
    lesson: 40,
    group: 'прошедшее время',
    requires: ['v-estar', 'adv-anoche'],
    errorRules: {
      wrongVerbForm: 'Здесь форма прош. времени estar: estuve en casa (точечный факт «был»). Для «находился там вообще» — imperfecto estaba',
    },
    tense: ['indefinido'],
    units: [
      { kind: 'free', role: 'm', words: PAST_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'np', role: 'o', nouns: HUMAN_PLACE_NOUNS, number: 'sg', detSet: 'subject', bareAuto: true, withAdj: false },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const verb = pastOf(getWord('v-estar'), pronPerson(p))
      const noun = fill['o#noun'] as Word
      const place = noun.id === 'n-casa' ? 'casa' : npEs(fill, 'o')
      if (kind === 'neg') return capitalize(`${m.es} ${p.es} no ${verb} en ${place}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} en ${place} ${m.es}`)}?`
      return capitalize(`${m.es} ${p.es} ${verb} en ${place}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const noun = fill['o#noun'] as Word
      const detO = fill['o#det'] as Word | null
      const loc = noun.id === 'n-casa'
        ? noun.ruCases?.en ?? `в ${ruNounPhrase(noun)}`
        : ruNounCaseWithDet(noun, ruPossSwap(fill, 'o', detO), 'en', noun.ruCases?.en ?? `в ${ruNounPhrase(noun)}`)
      const was = ruPastForPron(getWord('v-estar'), p)
      const mRu = PAST_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      if (kind === 'neg') return `${mRu} ${ruPron(p)} не ${was} ${loc}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${was} ${loc} ${mRu.toLowerCase()}?`
      return `${mRu} ${ruPron(p)} ${was} ${loc}`
    },
  },
  {
    // Погода в прошлом (безлично): «Ayer llovió» → «Вчера шёл дождь»,
    // «¿Nevó ayer?» → «Вчера шёл снег?»
    id: 't-past-weather',
    title: 'погода (indefinido)',
    lesson: 40,
    group: 'прошедшее время',
    requires: ['v-llover', 'adv-anoche'],
    tense: ['indefinido'],
    units: [
      { kind: 'free', role: 'm', words: PAST_MARKERS },
      { kind: 'free', role: 'v', words: WEATHER_PRECIP },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const v = fill.v as Word
      const past = pastOf(v, '3s')
      if (kind === 'neg') return capitalize(`${m.es} no ${past}`)
      if (kind === 'yesno') return `¿${capitalize(`${past} ${m.es}`)}?`
      return capitalize(`${m.es} ${past}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const v = fill.v as Word
      const w = WEATHER_PAST_RU[v.id] ?? { aff: v.ru[0] ?? '', neg: `не ${v.ru[0] ?? ''}` }
      const mRu = PAST_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      if (kind === 'neg') return `${mRu} ${w.neg}`
      if (kind === 'yesno') return `${mRu} ${w.aff}?`
      return `${mRu} ${w.aff}`
    },
  },
  {
    // ser в прошедшем + качество: «La película fue interesante»,
    // «El café no fue barato» — noun-подлежащее, согласование adj
    id: 't-past-ser-adj',
    title: 'существит. + ser (indefinido) + качество',
    lesson: 40,
    group: 'прошедшее время',
    requires: ['v-ser', 'adv-anoche'],
    tense: ['indefinido'],
    units: [
      {
        kind: 'npDep',
        role: 's',
        nouns: THING_NOUNS.filter(notTimeNoun),
        number: 'sg',
        detSet: 'subject',
        bareAuto: false,
        // без неопределённого артикля: «(Какая-то) книга была большая» —
        // не говорят: признак известен — предмет конкретный
        // (жалоба пользователя; как в t-noun-ser-adj)
        detFilter: (d) => !d.det?.indefinite,
        depRole: 'adj',
        // mejor/peor — ТОЛЬКО в шаблоне сравнения: «La canción fue mejor»
        // без сравнения звучит оборванной
        deps: QUALITY_ADJECTIVES.filter((a) => a.id !== 'a-mejor' && a.id !== 'a-peor'),
        compat: (noun, dep) => adjSemCompatible(dep, noun),
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const np = npEs(fill, 's')
      const a = fill.adj as Word
      const noun = fill['s#noun'] as Word
      const adjForm = a.adj![noun.gender === 'f' ? 'f' : 'm']
      if (kind === 'neg') return capitalize(`${np} no fue ${adjForm}`)
      if (kind === 'yesno') return `¿${capitalize(`${np} fue ${adjForm}`)}?`
      return capitalize(`${np} fue ${adjForm}`)
    },
    ru: (fill, kind) => {
      const np = npRu(fill, 's', { articleHint: true })
      const a = fill.adj as Word
      const noun = fill['s#noun'] as Word
      const g = noun.ruGender ?? 'm'
      const was = g === 'f' ? 'была' : g === 'n' ? 'было' : 'был'
      const adj = ruAdjForm(a.ru[0] ?? a.adj!.m, g, 'sg')
      if (kind === 'neg') return capitalize(`${np} не ${was} ${adj}`)
      if (kind === 'yesno') return `${capitalize(np)} ${was} ${adj}?`
      return capitalize(`${np} ${was} ${adj}`)
    },
  },
  {
    // Прошедшее + прямое дополнение: «Comí pan», «Leí el libro»,
    // «Pagó por la comida», «No pude…» нет — это t-past-modal-inf
    id: 't-past-obj',
    title: 'местоимение + глагол + существит. (indefinido)',
    lesson: 41,
    group: 'прошедшее время',
    contrastGroup: 'imperf-indef',
    contrastNote: 'indefinido — точечное завершённое «сделал»: Comí la comida (факт, один раз). Регулярно/вообще «делал» — imperfecto',
    contrastWith: ['t-imp-obj'],
    errorRules: {
      wrongVerbForm: 'Здесь indefinido: точечное «сделал» (comí la comida — в тот раз). Регулярное и фоновое «делал» — imperfecto',
    },
    tense: ['indefinido'],
    // A2-гейт: глаголы оси — урока 41+, но для явности — маркер A2
    requires: ['adv-anoche'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'verbObj', verbRole: 'v', verbs: PAST_OBJ_VERBS, nounRole: 'o', nouns: THING_NOUNS, number: 'sg', detSet: 'object', bareAuto: true, withAdj: false },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const verb = pastOf(v, pronPerson(p))
      // pagar — с por («pagó por la comida», как в настоящем)
      const np = esObjNP(v, npEs(fill, 'o'))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${np}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${np}`)}?`
      return capitalize(`${p.es} ${verb} ${np}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const objPast = RU_PAST_OBJ_FORMS[v.id]
      const ruV = objPast
        ? (ruPluralSubject(p) ? objPast.pl : pronGender(p) === 'f' ? objPast.f : objPast.m)
        : ruPastForPron(v, p)
      const np = ruObjNP(v, npRuAcc(fill, 'o', true))
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruV} ${np}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruV} ${np}?`
      return `${capitalize(ruPron(p))} ${ruV} ${np}`
    },
  },
  {
    // tener в прошедшем: «Tuve un problema» → «У меня была проблема»,
    // отрицание — «не было»: «No tuve tiempo» → «У меня не было времени»
    id: 't-past-tener-noun',
    title: 'местоимение + tener (indefinido) + существит.',
    lesson: 42,
    group: 'прошедшее время',
    requires: ['v-tener', 'adv-anoche'],
    tense: ['indefinido'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      {
        kind: 'np',
        role: 'o',
        nouns: GENERIC_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: true,
        withAdj: false,
        nounFilter: (n) => TENER_NOUN_IDS.includes(n.id) && !RELATIVE_NOUN_IDS.has(n.id),
        detFilter: (d) => !d.det?.quantity && !d.det?.definite && !d.pronoun?.role,
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const verb = pastOf(getWord('v-tener'), pronPerson(p))
      const np = kind === 'neg' ? npEsBare(fill, 'o') : npEs(fill, 'o')
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${np}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${np}`)}?`
      return capitalize(`${p.es} ${verb} ${np}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const noun = fill['o#noun'] as Word
      const det = fill['o#det'] as Word | null
      // «У меня был/была/было…» — род по русскому переводу существительного
      const g = noun.ruGender ?? 'm'
      const was = noun.ruPluralOnly ? 'были' : g === 'f' ? 'была' : g === 'n' ? 'было' : 'был'
      if (kind === 'neg') return `У ${p.pronoun?.ruGen} не было ${ruTenerGenitive(noun, det, null)}`
      if (kind === 'yesno') return `У ${p.pronoun?.ruGen} ${was} ${npRu(fill, 'o')}?`
      return `У ${p.pronoun?.ruGen} ${was} ${npRu(fill, 'o')}`
    },
  },
  {
    // Модальные в прошедшем + инфинитив: «No pude dormir» →
    // «Я не смог спать», «Quise comer» → «Я хотел есть»
    id: 't-past-modal-inf',
    title: 'местоимение + модальный глагол (indefinido) + инфинитив',
    lesson: 42,
    group: 'прошедшее время',
    requires: ['adv-anoche'],
    tense: ['indefinido'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: MODAL_VERBS.filter((v) => !!v.verb?.past && !!v.verb?.ruPast && v.id !== 'v-necesitar') },
      { kind: 'free', role: 'v2', words: BARE_OK_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const v2 = fill.v2 as Word
      const verb = pastOf(v, pronPerson(p))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${v2.es}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${v2.es}`)}?`
      return capitalize(`${p.es} ${verb} ${v2.es}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const v2 = fill.v2 as Word
      const inf = v2.verb?.ruInf ?? v2.ru[0]
      const ruV = ruPastForPron(v, p)
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruV} ${inf}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruV} ${inf}?`
      return `${capitalize(ruPron(p))} ${ruV} ${inf}`
    },
  },
  {
    // ¿Dónde estuviste? — «Где ты был?» (род по местоимению)
    id: 't-qw-donde-estar-past',
    title: '¿Dónde? + estar (indefinido)',
    lesson: 40,
    group: 'прошедшее время',
    requires: ['v-estar', 'adv-anoche'],
    tense: ['indefinido'],
    questionWord: getWord('qw-donde'),
    units: [{ kind: 'free', role: 's', words: SUBJECT_PRONOUNS }],
    variants: ['qw'],
    render: (fill) => {
      const p = fill.s as Word
      return `¿Dónde ${pastOf(getWord('v-estar'), pronPerson(p))} ${p.es}?`
    },
    ru: (fill) => {
      const p = fill.s as Word
      return `Где ${ruPron(p).toLowerCase()} ${ruPastForPron(getWord('v-estar'), p)}?`
    },
  },
  {
    // ¿Qué hiciste? — «Что ты сделал?» (hacer — ruPast «сделал»)
    id: 't-qw-que-hiciste',
    title: '¿Qué? + глагол (indefinido)',
    lesson: 42,
    group: 'прошедшее время',
    requires: ['v-hacer', 'adv-anoche'],
    tense: ['indefinido'],
    questionWord: getWord('qw-que'),
    units: [{ kind: 'free', role: 's', words: SUBJECT_PRONOUNS }],
    variants: ['qw'],
    render: (fill) => {
      const p = fill.s as Word
      return `¿Qué ${pastOf(getWord('v-hacer'), pronPerson(p))} ${p.es}?`
    },
    ru: (fill) => {
      const p = fill.s as Word
      return `Что ${ruPron(p).toLowerCase()} ${ruPastForPron(getWord('v-hacer'), p)}?`
    },
  },

  // ==========================================================
  // A2 · СРАВНЕНИЯ (урок 43): «El café es más caro que el té»
  // ==========================================================
  {
    // más/menos + прилагательное + que: «El café es más caro que el té»
    // → «Кофе дороже воды»; menos → «менее дорогой, чем вода».
    // Существительные — товары с ценой (PAST_PRICE_NOUNS): произвольные
    // пары («бумага менее старая, чем песо») бессмысленны
    id: 't-compar-adj',
    title: 'существит. + ser + más/menos + прилагат. + que + существит.',
    lesson: 43,
    group: 'сравнения',
    // A2-гейт: adv-menos урока 43 — иначе «más caro que» открылось бы на уроке 20
    requires: ['v-ser', 'adv-menos'],
    units: [
      {
        kind: 'npDep',
        role: 's',
        nouns: PAST_PRICE_NOUNS,
        number: 'sg',
        detSet: 'subject',
        bareAuto: false,
        depRole: 'adj',
        deps: COMP_ADJECTIVES,
        compat: (noun, dep) => adjSemCompatible(dep, noun) && compNounOk(dep, noun) && !!dep.ruComp,
      },
      { kind: 'free', role: 'deg', degMatchAs: 'adj', words: degWords },
      {
        kind: 'np',
        role: 'o',
        nouns: PAST_PRICE_NOUNS,
        number: 'sg',
        detSet: 'subject',
        bareAuto: false,
        withAdj: false,
        notSameNounAs: 's',
        notDemonstrativeAs: 's',
        // второй член сравнения должен уметь то же качество, что и первый:
        // «машина не менее быстрая, чем рубашка» — рубашка не бывает быстрой
        // (жалоба пользователя); «adj» — ключ заполнения npDep-оси выше
        adjMatchAs: 'adj',
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const npS = npEs(fill, 's')
      const npO = npEs(fill, 'o')
      const deg = (fill.deg as Word).es
      const a = fill.adj as Word
      const noun = fill['s#noun'] as Word
      const adjForm = a.adj![noun.gender === 'f' ? 'f' : 'm']
      const core = `${npS} es ${deg} ${adjForm} que ${npO}`
      if (kind === 'neg') return capitalize(`${npS} no es ${deg} ${adjForm} que ${npO}`)
      if (kind === 'yesno') return `¿${capitalize(core)}?`
      return capitalize(core)
    },
    ru: (fill, kind) => {
      const npS = npRu(fill, 's', { articleHint: true })
      const a = fill.adj as Word
      const nounS = fill['s#noun'] as Word
      const g = nounS.ruGender ?? 'm'
      const comp = a.ruComp!
      const degId = (fill.deg as Word).id
      if (degId === 'adv-menos') {
        const npO = npRu(fill, 'o', { articleHint: true })
        const full = ruAdjForm(a.ru[0] ?? a.adj!.m, g, 'sg')
        const core = `${npS} менее ${full}, чем ${npO}`
        if (kind === 'neg') return capitalize(`${npS} не менее ${full}, чем ${npO}`)
        return kind === 'yesno' ? `${capitalize(npS)} менее ${full}, чем ${npO}?` : capitalize(core)
      }
      // второй член сравнения — в родительном: un/una → «(какого-то)»,
      // el/la — голое существительное («дороже кофе»),
      // «меньше моего стула» (раньше определитель и подсказка терялись)
      const gen = npRuGen(fill, 'o')
      if (kind === 'neg') return capitalize(`${npS} не ${comp} ${gen}`)
      if (kind === 'yesno') return `${capitalize(npS)} ${comp} ${gen}?`
      return capitalize(`${npS} ${comp} ${gen}`)
    },
  },
  {
    // mejor/peor без «más»: «El libro es mejor que la película» →
    // «Книга лучше фильма». Товары с ценой — осмысленные пары
    id: 't-compar-mejor',
    title: 'существит. + ser + mejor/peor + que + существит.',
    lesson: 43,
    group: 'сравнения',
    requires: ['v-ser', 'adv-menos'],
    units: [
      {
        kind: 'npDep',
        role: 's',
        nouns: PAST_PRICE_NOUNS,
        number: 'sg',
        detSet: 'subject',
        bareAuto: false,
        depRole: 'adj',
        deps: MEJOR_PEOR_ADJECTIVES,
        compat: () => true,
      },
      {
        kind: 'np',
        role: 'o',
        nouns: PAST_PRICE_NOUNS,
        number: 'sg',
        detSet: 'subject',
        bareAuto: false,
        withAdj: false,
        notSameNounAs: 's',
        notDemonstrativeAs: 's',
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const npS = npEs(fill, 's')
      const npO = npEs(fill, 'o')
      const adj = (fill.adj as Word).es
      if (kind === 'neg') return capitalize(`${npS} no es ${adj} que ${npO}`)
      if (kind === 'yesno') return `¿${capitalize(`${npS} es ${adj} que ${npO}`)}?`
      return capitalize(`${npS} es ${adj} que ${npO}`)
    },
    ru: (fill, kind) => {
      const npS = npRu(fill, 's', { articleHint: true })
      const comp = (fill.adj as Word).ruComp!
      // как в t-compar-adj: родительный с подсказкой («лучше моей книги»)
      const gen = npRuGen(fill, 'o')
      if (kind === 'neg') return capitalize(`${npS} не ${comp} ${gen}`)
      if (kind === 'yesno') return `${capitalize(npS)} ${comp} ${gen}?`
      return capitalize(`${npS} ${comp} ${gen}`)
    },
  },
  {
    // Равенство: tan + прилагательное + como — «такой же дорогой, как».
    // Теория урока 43 («Равенство: tan… como») была без фраз — закрываем
    // тем же пулом товаров, что t-compar-adj. Русский: «такой/такая же»
    // согласуется с подлежащим, второй член — как + именительный
    id: 't-compar-tan-como',
    title: 'существит. + ser + tan + прилагат. + como + существит.',
    lesson: 43,
    group: 'сравнения',
    // A2-гейт: adv-menos урока 43 — как в t-compar-adj
    requires: ['v-ser', 'adv-menos'],
    units: [
      {
        kind: 'npDep',
        role: 's',
        nouns: PAST_PRICE_NOUNS,
        number: 'sg',
        detSet: 'subject',
        bareAuto: false,
        depRole: 'adj',
        deps: COMP_ADJECTIVES,
        compat: (noun, dep) => adjSemCompatible(dep, noun) && compNounOk(dep, noun) && !!dep.ruComp,
      },
      {
        kind: 'np',
        role: 'o',
        nouns: PAST_PRICE_NOUNS,
        number: 'sg',
        detSet: 'subject',
        bareAuto: false,
        withAdj: false,
        notSameNounAs: 's',
        notDemonstrativeAs: 's',
        // «такой же быстрый, как» — второй член должен уметь то же качество
        adjMatchAs: 'adj',
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const npS = npEs(fill, 's')
      const npO = npEs(fill, 'o')
      const a = fill.adj as Word
      const noun = fill['s#noun'] as Word
      const adjForm = a.adj![noun.gender === 'f' ? 'f' : 'm']
      if (kind === 'neg') return capitalize(`${npS} no es tan ${adjForm} como ${npO}`)
      if (kind === 'yesno') return `¿${capitalize(`${npS} es tan ${adjForm} como ${npO}`)}?`
      return capitalize(`${npS} es tan ${adjForm} como ${npO}`)
    },
    ru: (fill, kind) => {
      const npS = npRu(fill, 's', { articleHint: true })
      const npO = npRu(fill, 'o', { articleHint: true })
      const a = fill.adj as Word
      const nounS = fill['s#noun'] as Word
      const g = nounS.ruGender ?? 'm'
      // утверждение/вопрос — «такой же», отрицание — «не такой» (без «же»):
      // «не такой же большой, как» звучит спором, а не сравнением
      const tanRu = g === 'f' ? 'такая же' : g === 'n' ? 'такое же' : 'такой же'
      const tanRuNeg = g === 'f' ? 'такая' : g === 'n' ? 'такое' : 'такой'
      const adjRu = ruAdjForm(a.ru[0] ?? a.adj!.m, g, 'sg')
      if (kind === 'neg') return capitalize(`${npS} не ${tanRuNeg} ${adjRu}, как ${npO}`)
      if (kind === 'yesno') return `${capitalize(npS)} ${tanRu} ${adjRu}, как ${npO}?`
      return capitalize(`${npS} ${tanRu} ${adjRu}, как ${npO}`)
    },
  },

  // ==========================================================
  // A2 · ТЕЛО И ЗДОРОВЬЕ (урок 44): «Me duele la cabeza»
  // ==========================================================
  {
    // dolor в 3-м лице: «Me duele la cabeza», «Le duelen los ojos» —
    // duele/duelen по числу ЧАСТИ ТЕЛА (не по лицу!)
    id: 't-duele',
    title: 'me duele + часть тела',
    lesson: 44,
    group: 'здоровье',
    // «Собери сам по цели»: живая ситуация — у врача («что болит»)
    goal: { ru: 'Сказать, что у тебя болит', es: 'Me duele la cabeza' },
    // Отвлекающие — другие получатели («TE duele» к «у меня»): датив
    // при боли — частая ошибка
    distractors: ['p-te', 'p-le', 'p-les', 'p-nos'],
    requires: [],
    units: [
      { kind: 'free', role: 'io', words: IO_PRONOUNS },
      {
        kind: 'np',
        role: 'o',
        nouns: DUELE_PARTS,
        number: 'any',
        detSet: 'subject',
        bareAuto: false,
        withAdj: false,
        // при боли — только определённый артикль: «me duele LA cabeza»
        detFilter: (d) => !!d.det?.definite,
      },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const io = fill.io as Word
      const num = npNumber(fill, 'o')
      const verb = num === 'pl' ? 'duelen' : 'duele'
      const np = npEs(fill, 'o')
      // отрицание ПЕРЕД местоимением-дополнением: «No me duele la cabeza»
      if (kind === 'neg') return capitalize(`No ${io.es} ${verb} ${np}`)
      return capitalize(`${io.es} ${verb} ${np}`)
    },
    ru: (fill, kind) => {
      const io = fill.io as Word
      const noun = fill['o#noun'] as Word
      const num = npNumber(fill, 'o')
      const gen = DUELE_GEN[io.id] ?? io.pronoun?.ruGen ?? 'меня'
      // глагол согласуется с РУССКОЙ формой: plural-only («волосы») —
      // «болят», даже когда el pelo — ед.ч. (аудит: «болит волосы» — нет);
      // сам pelo исключён из шаблона (DUELE_PARTS) — двойная защита,
      // а пояснения в скобках («ухо (снаружи)») в фразу не попадают
      const ruNum: 'sg' | 'pl' = noun.ruPluralOnly ? 'pl' : num
      const verb = ruNum === 'pl' ? 'болят' : 'болит'
      const np = ruBodyGloss(noun, ruNum)
      if (kind === 'neg') return `У ${gen} не ${verb} ${np}`
      return `У ${gen} ${verb} ${np}`
    },
  },
  {
    // ¿Qué te duele? — «Что у тебя болит?». Без части тела в вопросе:
    // испанскому «¿Qué te duele?» соответствует ровно «Что у тебя болит?»
    id: 't-qw-que-duele',
    title: '¿Qué me duele?',
    lesson: 44,
    group: 'здоровье',
    requires: [],
    questionWord: getWord('qw-que'),
    units: [
      { kind: 'free', role: 'io', words: IO_PRONOUNS },
    ],
    variants: ['qw'],
    render: (fill) => {
      const io = fill.io as Word
      return `¿Qué ${io.es} duele?`
    },
    ru: (fill) => {
      const io = fill.io as Word
      const gen = DUELE_GEN[io.id] ?? io.pronoun?.ruGen ?? 'меня'
      return `Что у ${gen} болит?`
    },
  },

  // ==========================================================
  // A2 · ТРАНСПОРТ (урок 45): «Voy en guagua» → «Я еду на автобусе»
  // ==========================================================
  {
    // ir + en + транспорт: «Voy en guagua» — по-русски «еду», не «иду».
    // Без отрицания: «No voy en guagua» звучит «я не еду» — избегаем
    id: 't-transport-ir',
    title: 'местоимение + ir + en + транспорт',
    lesson: 45,
    group: 'транспорт',
    requires: ['v-ir'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'np', role: 'o', nouns: TRANSPORT_NOUNS, number: 'sg', detSet: 'none', bareAuto: false, withAdj: false },
    ],
    variants: ['aff', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const noun = fill['o#noun'] as Word
      const verb = conjugate(getWord('v-ir'), pronPerson(p))
      const core = `${p.es} ${verb} en ${noun.es}`
      return kind === 'yesno' ? `¿${capitalize(core)}?` : capitalize(core)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const noun = fill['o#noun'] as Word
      // корабль/лодка — «плыву», остальной транспорт — «еду»
      const forms = noun.id === 'n-barco' ? RU_SWIM_FORMS : RU_GO_FORMS
      const go = forms[p.id] ?? ruVerbP(getWord('v-ir'), p)
      const by = noun.ruCases?.en ?? `на ${ruNounPhrase(noun)}`
      const core = `${capitalize(ruPron(p))} ${go} ${by}`
      return kind === 'yesno' ? `${core}?` : core
    },
  },

  // ==========================================================
  // A2 · БОЛЬШИЕ ЧИСЛА И ЦЕНЫ (урок 47): «¿Cuánto costó el boleto?»
  // ==========================================================
  {
    // ¿Cuánto costó…? в прошлом: род «стоил/стоила/стоило» по
    // русскому переводу товара
    id: 't-qw-cuanto-costo',
    title: '¿Cuánto costó + существит.?',
    lesson: 47,
    group: 'цены и часы',
    // A2-гейт: boleto урока 45 — иначе «¿Cuánto costó?» открылось бы на уроке 37
    requires: ['v-costar', 'n-boleto'],
    units: [
      {
        kind: 'np',
        role: 's',
        nouns: PAST_PRICE_NOUNS,
        number: 'any',
        detSet: 'subject',
        bareAuto: false,
        withAdj: false,
        // «¿Cuánto costaron unos boletos?» — не спрашивают (зеркало
        // t-qw-cuanto-cuesta)
        detFilter: (d) => d.id !== 'd-unos' && d.id !== 'd-unas',
      },
    ],
    variants: ['qw'],
    render: (fill) => {
      const verb = pastOf(getWord('v-costar'), npNumber(fill, 's') === 'pl' ? '3p' : '3s')
      return `¿Cuánto ${verb} ${npEs(fill, 's')}?`
    },
    ru: (fill) => {
      const noun = fill['s#noun'] as Word
      const det = fill['s#det'] as Word | null
      const pl = npNumber(fill, 's') === 'pl' || noun.ruPluralOnly === true
      // los/las мн.ч. — пометка «(вообще)» (как в t-qw-cuanto-cuesta)
      const generic = !!det?.det?.definite && pl
      const np = generic ? `${npRu(fill, 's')} (вообще)` : npRu(fill, 's', { articleHint: true })
      if (pl) return `Сколько стоили ${np}?`
      const g = noun.ruGender ?? 'm'
      const was = g === 'f' ? 'стоила' : g === 'n' ? 'стоило' : 'стоил'
      return `Сколько ${was} ${np}?`
    },
  },
  {
    // Цена в прошлом: «Costó quinientos pesos» → «Стоил пятьсот песо»
    id: 't-costo-num',
    title: 'costó + цена',
    lesson: 47,
    group: 'цены и часы',
    // A2-гейт: num-mil урока 47 — иначе «Costó cien pesos» открылось бы на уроке 37
    requires: ['v-costar', 'num-mil'],
    units: [
      { kind: 'free', role: 'num', words: NUMBERS_ALL },
      { kind: 'np', role: 'o', nouns: MONEY_NOUNS, number: 'pl', detSet: 'none', bareAuto: false, withAdj: false },
    ],
    variants: ['aff', 'yesno'],
    render: (fill, kind) => {
      const num = fill.num as Word
      const noun = fill['o#noun'] as Word
      const core = `Costó ${numEs(num, noun)} ${noun.nounPlural}`
      return kind === 'yesno' ? `¿${capitalize(core)}?` : capitalize(core)
    },
    ru: (fill, kind) => {
      const num = fill.num as Word
      const noun = fill['o#noun'] as Word
      // безличное costó: «это стоило» (ср. t-cuesta-num — жалоба
      // пользователя про обрывок «Стоит тридцать долларов»)
      const core = `Это стоило ${ruNumPhrase(num, noun)}`
      return kind === 'yesno' ? `${core}?` : core
    },
  },

  // ==========================================================
  // A2 · ВОЗВРАТНЫЕ ГЛАГОЛЫ (урок 48): «Me levanto a las siete»
  // ==========================================================
  {
    // Возвратный глагол + «a la/las + час»: «Me levanto a las siete»
    // → «Я встаю в семь». Частица me/te/se/nos/se по лицу
    id: 't-refl-hora',
    title: 'местоимение + возвратный глагол + a la(s) + час',
    lesson: 48,
    group: 'возвратные глаголы',
    requires: ['v-levantarse'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'num', words: HOURS_1_12 },
      { kind: 'free', role: 'v', words: REFL_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const num = fill.num as Word
      const v = fill.v as Word
      const refl = reflForm(v, pronPerson(p))
      const hour = aLasHour(num)
      if (kind === 'neg') return capitalize(`${p.es} no ${refl} ${hour}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${refl} ${hour}`)}?`
      return capitalize(`${p.es} ${refl} ${hour}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const num = fill.num as Word
      const v = fill.v as Word
      const ruV = ruVerbP(v, p)
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruV} ${hourRu(num)}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruV} ${hourRu(num)}?`
      return `${capitalize(ruPron(p))} ${ruV} ${hourRu(num)}`
    },
  },
  {
    // Часть дня + возвратный глагол: «Por la mañana me ducho»
    // → «Утром я моюсь». Пул глаголов зависит от части дня
    // («Утром ложусь спать» не генерируем)
    id: 't-refl-daytime',
    title: 'время суток + местоимение + возвратный глагол',
    lesson: 48,
    group: 'возвратные глаголы',
    requires: ['adv-por-manana'],
    units: [
      { kind: 'free', role: 'm', words: DAYTIME_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      {
        kind: 'free',
        role: 'v',
        words: (chosen) => {
          const m = chosen.m as Word | undefined
          if (!m) return REFL_VERBS
          const ok = DAYTIME_REFLEXIVE_VERBS[m.id]
          return ok ? REFL_VERBS.filter((v) => ok.includes(v.id)) : REFL_VERBS
        },
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const refl = reflForm(v, pronPerson(p))
      if (kind === 'neg') return capitalize(`${m.es} ${p.es} no ${refl}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${refl} ${m.es}`)}?`
      return capitalize(`${m.es} ${p.es} ${refl}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const ruV = ruVerbP(v, p)
      const mRu = DAYTIME_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      if (kind === 'neg') return `${mRu} ${ruPron(p)} не ${ruV}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruV} ${mRu.toLowerCase()}?`
      return `${mRu} ${ruPron(p)} ${ruV}`
    },
  },
  {
    // Часть тела у возвратного глагола — с артиклем, не с притяжательным:
    // «Me cepillo los dientes» → «Я чищу зубы». Контраст с русским — то,
    // ради чего приложение: по-испански «мои зубы» не говорят (артикль),
    // по-русски «-ся» исчезает («мою руки», не «мою себе руки»).
    // Часть тела своя у каждого — pool зависит от глагола
    id: 't-refl-body',
    title: 'местоимение + возвратный глагол + часть тела',
    lesson: 48,
    group: 'возвратные глаголы',
    requires: ['v-cepillarse', 'v-lavarse'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: REFL_BODY_VERBS },
      {
        kind: 'free',
        role: 'o',
        words: (chosen) => {
          const v = chosen.v as Word | undefined
          const ids: string[] = v ? REFL_BODY_NOUNS[v.id] ?? [] : REFL_BODY_NOUN_LIST.map((x) => x.id)
          return ids.map(getWord)
        },
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const noun = fill.o as Word
      const num = REFL_BODY_NUMBER[noun.id] ?? 'sg'
      // артикль по роду и числу части тела: los dientes, las manos, la cara
      const art = num === 'pl' ? (noun.gender === 'f' ? 'las' : 'los') : noun.gender === 'f' ? 'la' : 'el'
      const nounEs = num === 'pl' ? (noun.nounPlural ?? noun.es) : noun.es
      const refl = reflForm(v, pronPerson(p))
      if (kind === 'neg') return capitalize(`${p.es} no ${refl} ${art} ${nounEs}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${refl} ${art} ${nounEs}`)}?`
      return capitalize(`${p.es} ${refl} ${art} ${nounEs}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const noun = fill.o as Word
      const num = REFL_BODY_NUMBER[noun.id] ?? 'sg'
      // «зубы/руки» — мн.ч. (ruPlural), «лицо» — ед.ч.; «-ся» не повторяем
      const bodyRu = num === 'pl' ? ruPlural(noun) : (noun.ru[0] ?? noun.es)
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruVerbP(v, p)} ${bodyRu}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruVerbP(v, p)} ${bodyRu}?`
      return `${capitalize(ruPron(p))} ${ruVerbP(v, p)} ${bodyRu}`
    },
  },
  {
    // ¿A qué hora te levantas? — «Во сколько ты встаёшь?» (по лицу субъекта)
    id: 't-qw-a-que-hora',
    title: '¿A qué hora? + возвратный глагол',
    lesson: 48,
    group: 'возвратные глаголы',
    requires: ['v-levantarse'],
    questionWord: getWord('qw-cuando'),
    units: [{ kind: 'free', role: 's', words: SUBJECT_PRONOUNS }],
    variants: ['qw'],
    render: (fill) => {
      const p = fill.s as Word
      const v = getWord('v-levantarse')
      return `¿A qué hora ${reflForm(v, pronPerson(p))} ${p.es}?`
    },
    ru: (fill) => {
      const p = fill.s as Word
      const v = getWord('v-levantarse')
      return `Во сколько ${ruPron(p).toLowerCase()} ${ruVerbP(v, p)}?`
    },
  },

  // ==========================================================
  // A2 · IMPERFECTO (урок 49): привычное и повторявшееся —
  // «Antes yo trabajaba», «Normalmente leía libros».
  // В русском время то же («работал»), что и у indefinido, —
  // различие несёт МАРКЕР: «вчера» → trabajé, «раньше» → trabajaba
  // ==========================================================
  {
    // Маркер habitual + действие без дополнения: «Antes yo descansaba»
    id: 't-imp-adv-bare',
    title: 'местоимение + глагол (imperfecto)',
    lesson: 49,
    group: 'imperfecto',
    contrastGroup: 'imperf-indef',
    contrastNote: 'imperfecto — «делал»: процесс, фон, повторяемость (Trabajaba mucho — работал много и регулярно). Точечное «сделал» — indefinido',
    contrastWith: ['t-past-adv-bare'],
    errorRules: {
      wrongVerbForm: 'Здесь imperfecto: фоновое и повторяемое «делал» (trabajaba mucho — работал вообще/регулярно). Точечное «сделал» — indefinido',
    },
    tense: ['imperfecto'],
    // A2-гейт: adv-antes урока 49 — иначе «Antes trabajaba»
    // открылось бы через adv-ayer на уроке 19
    requires: ['adv-antes'],
    units: [
      { kind: 'free', role: 'm', words: IMP_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: HABIT_BARE_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const imp = imperfectOf(v, pronPerson(p))
      if (kind === 'neg') return capitalize(`${m.es} ${p.es} no ${imp}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${imp} ${m.es}`)}?`
      return capitalize(`${m.es} ${p.es} ${imp}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const mRu = IMP_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      const ruV = ruImpPastFor(v, p)
      if (kind === 'neg') return `${mRu} ${ruPron(p)} не ${ruV}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruV} ${mRu.toLowerCase()}?`
      return `${mRu} ${ruPron(p)} ${ruV}`
    },
  },
  {
    // Маркер habitual + прямое дополнение: «Antes yo leía libros»,
    // «Normalmente yo pagaba por la comida» (pagar — с por)
    id: 't-imp-obj',
    title: 'местоимение + глагол + существит. (imperfecto)',
    lesson: 49,
    group: 'imperfecto',
    contrastGroup: 'imperf-indef',
    contrastNote: 'imperfecto — «делал»: вообще, регулярно, в процессе (Comía bien — ел хорошо, вообще). Точечное «сделал» — indefinido: Comí bien (в тот раз)',
    contrastWith: ['t-past-obj'],
    errorRules: {
      wrongVerbForm: 'Здесь imperfecto: «делал вообще/регулярно» (comía bien — ел хорошо, вообще). Точечный факт «сделал» — indefinido',
    },
    tense: ['imperfecto'],
    requires: ['adv-antes'],
    units: [
      { kind: 'free', role: 'm', words: IMP_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'verbObj', verbRole: 'v', verbs: PAST_OBJ_VERBS, nounRole: 'o', nouns: THING_NOUNS, number: 'sg', detSet: 'object', bareAuto: true, withAdj: false },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const imp = imperfectOf(v, pronPerson(p))
      const np = esObjNP(v, npEs(fill, 'o'))
      if (kind === 'neg') return capitalize(`${m.es} ${p.es} no ${imp} ${np}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${imp} ${np} ${m.es}`)}?`
      return capitalize(`${m.es} ${p.es} ${imp} ${np}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const mRu = IMP_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      const ruV = ruImpPastObjFor(v, p)
      const np = ruObjNP(v, npRuAcc(fill, 'o', true))
      if (kind === 'neg') return `${mRu} ${ruPron(p)} не ${ruV} ${np}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${ruV} ${np} ${mRu.toLowerCase()}?`
      return `${mRu} ${ruPron(p)} ${ruV} ${np}`
    },
  },

  // ==========================================================
  // A2 · FUTURO SIMPLE (урок 50): «Mañana yo trabajaré».
  // Правильные: инфинитив + -é/-ás/-á/-emos/-éis/-án;
  // неправильные основы: tendré, haré, saldré, diré, podré…
  // ==========================================================
  {
    // Маркер будущего + действие без дополнения: «Mañana yo dormiré»
    id: 't-fut-adv-bare',
    title: 'местоимение + глагол (futuro)',
    lesson: 50,
    group: 'будущее время',
    contrastGroup: 'ir-futuro',
    contrastNote: 'Futuro — прогноз, обещание, будущее вообще (Hablaré mañana). План на ближайшее — ir a + инфинитив: Voy a hablar con él',
    contrastWith: ['t-pron-ir-a-inf'],
    errorRules: {
      wrongVerbForm: 'Здесь futuro simple: одно слово с окончанием -é/-á («hablaré — буду говорить»). Разговорный план — ir a: voy a hablar',
    },
    tense: ['futuro'],
    // A2-гейт: adv-esta-noche урока 50 — «Завтра» слово A1 (урок 19)
    requires: ['adv-esta-noche'],
    units: [
      { kind: 'free', role: 'm', words: FUT_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: HABIT_BARE_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const fut = futureOf(v, pronPerson(p))
      if (kind === 'neg') return capitalize(`${m.es} ${p.es} no ${fut}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${fut} ${m.es}`)}?`
      return capitalize(`${m.es} ${p.es} ${fut}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const mRu = FUT_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      // будущее несовершенного вида: «буду работать»
      const ruV = ruFutForm(v, p)
      if (kind === 'neg') return `${mRu} ${ruPron(p)} не ${ruV}`
      // «скоро» в конце вопроса по-русски не говорят — оставляем впереди
      // (согласовано с davai: «скоро» не переносим)
      if (kind === 'yesno') {
        return m.id === 'adv-pronto'
          ? `${mRu} ${capitalize(ruPron(p))} ${ruV}?`
          : `${capitalize(ruPron(p))} ${ruV} ${mRu.toLowerCase()}?`
      }
      return `${mRu} ${ruPron(p)} ${ruV}`
    },
  },
  {
    // Маркер будущего + прямое дополнение: «Esta noche yo compraré pan»
    // → «Сегодня вечером я куплю хлеб» (совершенный вид — ruFut)
    id: 't-fut-obj',
    title: 'местоимение + глагол + существит. (futuro)',
    lesson: 50,
    group: 'будущее время',
    requires: ['adv-esta-noche'],
    errorRules: {
      wrongVerbForm: 'Здесь futuro simple: «сделаю/буду делать» одним словом (comeré — поем). План через ir a: voy a comer',
    },
    tense: ['futuro'],
    units: [
      { kind: 'free', role: 'm', words: FUT_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'verbObj', verbRole: 'v', verbs: PAST_OBJ_VERBS, nounRole: 'o', nouns: THING_NOUNS, number: 'sg', detSet: 'object', bareAuto: true, withAdj: false },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const fut = futureOf(v, pronPerson(p))
      const np = esObjNP(v, npEs(fill, 'o'))
      if (kind === 'neg') return capitalize(`${m.es} ${p.es} no ${fut} ${np}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${fut} ${np} ${m.es}`)}?`
      return capitalize(`${m.es} ${p.es} ${fut} ${np}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const mRu = FUT_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      // у глагола с естественной парой вида — совершенное будущее
      // («куплю»); у остальных — «буду + инфинитив»
      const ruV = ruFutForm(v, p)
      const np = ruObjNP(v, npRuAcc(fill, 'o', true))
      if (kind === 'neg') return `${mRu} ${ruPron(p)} не ${ruV} ${np}`
      // «скоро» в конце вопроса не говорят — оставляем впереди
      if (kind === 'yesno') {
        return m.id === 'adv-pronto'
          ? `${mRu} ${capitalize(ruPron(p))} ${ruV} ${np}?`
          : `${capitalize(ruPron(p))} ${ruV} ${np} ${mRu.toLowerCase()}?`
      }
      return `${mRu} ${ruPron(p)} ${ruV} ${np}`
    },
  },
  {
    // estar в будущем + место: «Mañana yo estaré en casa»
    // → «Завтра я буду дома» (русское «буду» совпадает)
    id: 't-fut-estar-place',
    title: 'местоимение + estar (futuro) + место',
    lesson: 50,
    group: 'будущее время',
    requires: ['v-estar', 'adv-esta-noche'],
    tense: ['futuro'],
    units: [
      { kind: 'free', role: 'm', words: FUT_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'np', role: 'o', nouns: HUMAN_PLACE_NOUNS, number: 'sg', detSet: 'subject', bareAuto: true, withAdj: false },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const verb = futureOf(getWord('v-estar'), pronPerson(p))
      const noun = fill['o#noun'] as Word
      const place = noun.id === 'n-casa' ? 'casa' : npEs(fill, 'o')
      if (kind === 'neg') return capitalize(`${m.es} ${p.es} no ${verb} en ${place}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} en ${place} ${m.es}`)}?`
      return capitalize(`${m.es} ${p.es} ${verb} en ${place}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const noun = fill['o#noun'] as Word
      const detO = fill['o#det'] as Word | null
      const loc = noun.id === 'n-casa'
        ? noun.ruCases?.en ?? `в ${ruNounPhrase(noun)}`
        : ruNounCaseWithDet(noun, ruPossSwap(fill, 'o', detO), 'en', noun.ruCases?.en ?? `в ${ruNounPhrase(noun)}`)
      const mRu = FUT_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      // «буду» по лицу подлежащего: «Ты будешь…», не «Ты буду»
      // (жалоба пользователя); «он/она» — «будет» (см. ruFuture)
      const be = ruFuture(p)
      if (kind === 'neg') return `${mRu} ${ruPron(p)} не ${be} ${loc}`
      // «скоро» в конце вопроса не говорят: «Скоро ты будешь в той комнате?»
      if (kind === 'yesno') {
        return m.id === 'adv-pronto'
          ? `${mRu} ${capitalize(ruPron(p))} ${be} ${loc}?`
          : `${capitalize(ruPron(p))} ${be} ${loc} ${mRu.toLowerCase()}?`
      }
      return `${mRu} ${ruPron(p)} ${be} ${loc}`
    },
  },
  {
    // tener в будущем: «Mañana yo tendré tiempo» → «Завтра у меня будет время»,
    // отрицание — «не будет»: «No tendré tiempo» → «У меня не будет времени»
    id: 't-fut-tener-noun',
    title: 'местоимение + tener (futuro) + существит.',
    lesson: 50,
    group: 'будущее время',
    requires: ['v-tener', 'adv-esta-noche'],
    tense: ['futuro'],
    units: [
      { kind: 'free', role: 'm', words: FUT_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      {
        kind: 'np',
        role: 'o',
        nouns: GENERIC_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: true,
        withAdj: false,
        nounFilter: (n) => TENER_NOUN_IDS.includes(n.id) && !RELATIVE_NOUN_IDS.has(n.id),
        detFilter: (d) => !d.det?.quantity && !d.det?.definite && !d.pronoun?.role,
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const verb = futureOf(getWord('v-tener'), pronPerson(p))
      const np = kind === 'neg' ? npEsBare(fill, 'o') : npEs(fill, 'o')
      if (kind === 'neg') return capitalize(`${m.es} ${p.es} no ${verb} ${np}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${np} ${m.es}`)}?`
      return capitalize(`${m.es} ${p.es} ${verb} ${np}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const noun = fill['o#noun'] as Word
      const det = fill['o#det'] as Word | null
      const mRu = FUT_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      if (kind === 'neg') return `${mRu} у ${p.pronoun?.ruGen} не будет ${ruTenerGenitive(noun, det, null)}`
      if (kind === 'yesno') return `${mRu} у ${p.pronoun?.ruGen} будет ${npRu(fill, 'o')}?`
      return `${mRu} у ${p.pronoun?.ruGen} будет ${npRu(fill, 'o')}`
    },
  },
  {
    // Модальный poder в будущем + инфинитив: «Mañana yo podré descansar»
    // → «Завтра я смогу отдохнуть» (querer/в будущем без инфинитива звучит
    // оборванно — только poder)
    id: 't-fut-poder-inf',
    title: 'местоимение + poder (futuro) + инфинитив',
    lesson: 50,
    group: 'будущее время',
    requires: ['v-poder', 'adv-esta-noche'],
    tense: ['futuro'],
    units: [
      { kind: 'free', role: 'm', words: FUT_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v2', words: BARE_OK_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v2 = fill.v2 as Word
      const fut = futureOf(getWord('v-poder'), pronPerson(p))
      if (kind === 'neg') return capitalize(`${m.es} ${p.es} no ${fut} ${v2.es}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${fut} ${v2.es} ${m.es}`)}?`
      return capitalize(`${m.es} ${p.es} ${fut} ${v2.es}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v2 = fill.v2 as Word
      const mRu = FUT_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      const inf = v2.verb?.ruInf ?? v2.ru[0]
      const ruV = ruFutForm(getWord('v-poder'), p)
      if (kind === 'neg') return `${mRu} ${ruPron(p)} не ${ruV} ${inf}`
      // «скоро» в конце вопроса не говорят — оставляем впереди
      if (kind === 'yesno') {
        return m.id === 'adv-pronto'
          ? `${mRu} ${capitalize(ruPron(p))} ${ruV} ${inf}?`
          : `${capitalize(ruPron(p))} ${ruV} ${inf} ${mRu.toLowerCase()}?`
      }
      return `${mRu} ${ruPron(p)} ${ruV} ${inf}`
    },
  },
  {
    // ¿Qué harás mañana? — «Что ты будешь делать завтра?»
    id: 't-qw-que-haras',
    title: '¿Qué? + глагол (futuro)',
    lesson: 50,
    group: 'будущее время',
    requires: ['v-hacer', 'adv-esta-noche'],
    tense: ['futuro'],
    questionWord: getWord('qw-que'),
    units: [
      { kind: 'free', role: 'm', words: FUT_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
    ],
    variants: ['qw'],
    render: (fill) => {
      const m = fill.m as Word
      const p = fill.s as Word
      return `¿Qué ${futureOf(getWord('v-hacer'), pronPerson(p))} ${p.es} ${m.es}?`
    },
    ru: (fill) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const mRu = FUT_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      // «скоро» — не в конце: «Что ты скоро будешь делать?»
      if (m.id === 'adv-pronto') return `Что ${ruPron(p).toLowerCase()} скоро ${ruFutForm(getWord('v-hacer'), p)}?`
      return `Что ${ruPron(p).toLowerCase()} ${ruFutForm(getWord('v-hacer'), p)} ${mRu.toLowerCase()}?`
    },
  },

  // ==========================================================
  // A2 · PERFECTO COMPUESTO (урок 74): «Hoy he comido».
  // haber в настоящем + причастие — «недавнее» прошедшее: результат
  // налицо (hoy, ya, esta semana, esta mañana). Причастия: правильные
  // считаются (hablado/comido), неправильные — visto/hecho/dicho…
  // ==========================================================
  {
    // Маркер недавнего + действие без дополнения: «Hoy he trabajado»
    id: 't-perf-adv-bare',
    title: 'местоимение + haber + причастие',
    lesson: 74,
    group: 'perfecto compuesto',
    contrastGroup: 'perf-indef',
    contrastNote: 'he + причастие — результат к настоящему: He trabajado hoy (сегодня, уже). Законченное вчера/давно — indefinido: Trabajé ayer',
    contrastWith: ['t-past-adv-bare'],
    errorRules: {
      wrongVerbForm: 'Здесь perfecto: he + причастие — период ещё идёт (hoy he trabajado — сегодня). Закрытый период (ayer) — indefinido',
    },
    tense: ['perfecto'],
    // A2-гейт: adv-esta-semana урока 74 — без него «Hoy he comido»
    // открылось бы на уроке 25 через adv-hoy (маркер настоящего)
    requires: ['adv-esta-semana'],
    units: [
      { kind: 'free', role: 'm', words: PERFECT_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: PERFECT_BARE_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const perf = perfectOf(v, pronPerson(p))
      if (kind === 'neg') {
        // «ya» отрицается одной связкой: «Ya no he trabajado»
        if (m.id === 'adv-ya') return capitalize(`Ya no ${perf}`)
        return capitalize(`${m.es} ${p.es} no ${perf}`)
      }
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${perf} ${m.es}`)}?`
      return capitalize(`${m.es} ${p.es} ${perf}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const ruV = ruPastForPron(v, p)
      if (kind === 'neg') {
        // «Ya no he trabajado» → «Я ещё не работал» (естественный русский)
        if (m.id === 'adv-ya') return `${capitalize(ruPron(p))} ещё не ${ruV}`
        const mRu = PERFECT_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
        return `${mRu} ${ruPron(p)} не ${ruV}`
      }
      if (kind === 'yesno') {
        if (m.id === 'adv-ya') return `${capitalize(ruPron(p))} уже ${ruV}?`
        const mRu = PERFECT_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
        return `${capitalize(ruPron(p))} ${ruV} ${mRu.toLowerCase()}?`
      }
      if (m.id === 'adv-ya') return `${capitalize(ruPron(p))} уже ${ruV}`
      const mRu = PERFECT_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      return `${mRu} ${ruPron(p)} ${ruV}`
    },
  },
  {
    // Маркер недавнего + прямое дополнение: «Ya he visto la película»,
    // «Esta semana he comprado pan» (семантика дополнения — verbObj)
    id: 't-perf-obj',
    title: 'местоимение + haber + причастие + существит.',
    lesson: 74,
    group: 'perfecto compuesto',
    contrastGroup: 'perf-indef',
    contrastNote: 'perfecto — опыт и результат к настоящему (He comido — уже съел, сегодня). Вчера/давно — indefinido: Comí ayer',
    contrastWith: ['t-past-obj'],
    errorRules: {
      wrongVerbForm: 'Здесь perfecto: «уже сделал к сейчас» (he comido — уже поел). Вчера/давно — indefinido (comí ayer)',
    },
    tense: ['perfecto'],
    requires: ['adv-esta-semana'],
    units: [
      { kind: 'free', role: 'm', words: PERFECT_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'verbObj', verbRole: 'v', verbs: PERFECT_OBJ_VERBS, nounRole: 'o', nouns: THING_NOUNS, number: 'sg', detSet: 'object', bareAuto: true, withAdj: false },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const perf = perfectOf(v, pronPerson(p))
      const np = esObjNP(v, npEs(fill, 'o'))
      if (kind === 'neg') {
        if (m.id === 'adv-ya') return capitalize(`Ya no ${perf} ${np}`)
        return capitalize(`${m.es} ${p.es} no ${perf} ${np}`)
      }
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${perf} ${np} ${m.es}`)}?`
      return capitalize(`${m.es} ${p.es} ${perf} ${np}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const p = fill.s as Word
      const v = fill.v as Word
      const ruV = ruPastForPron(v, p)
      const np = ruObjNP(v, npRuAcc(fill, 'o', true))
      if (kind === 'neg') {
        if (m.id === 'adv-ya') return `${capitalize(ruPron(p))} ещё не ${ruV} ${np}`
        const mRu = PERFECT_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
        return `${mRu} ${ruPron(p)} не ${ruV} ${np}`
      }
      if (kind === 'yesno') {
        if (m.id === 'adv-ya') return `${capitalize(ruPron(p))} уже ${ruV} ${np}?`
        const mRu = PERFECT_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
        return `${capitalize(ruPron(p))} ${ruV} ${np} ${mRu.toLowerCase()}?`
      }
      if (m.id === 'adv-ya') return `${capitalize(ruPron(p))} уже ${ruV} ${np}`
      const mRu = PERFECT_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      return `${mRu} ${ruPron(p)} ${ruV} ${np}`
    },
  },

  // ==========================================================
  // A2 · КОНТРАСТ ДВУХ ПРОШЕДШИХ (урок 75): фон (imperfecto) +
  // эпизод (indefinido) в одной фразе — «Mientras yo trabajaba,
  // ella llegó». Самая частая ошибка русскоговорящих: русский вид
  // («работал/поработал») мапится на два испанских времени неточно,
  // поэтому контраст тренируется парой в одном предложении.
  // ==========================================================
  {
    // Союз фона + длительное действие (imperfecto) + эпизод (indefinido):
    // «Mientras yo trabajaba, ella llegó», «Cuando yo comía, él salió».
    // Русский разносит вид по позициям: фон — «работал», эпизод — «приехал»
    id: 't-contr-imp-past',
    title: 'Cuando + imperfecto, + indefinido',
    lesson: 75,
    group: 'два прошедших',
    contrastGroup: 'imperf-indef',
    contrastNote: 'Ключ пары: imperfecto = «делал» (фон, процесс, повторялось), indefinido = «сделал» (точечное, завершилось): Antes trabajaba… — раньше работал (вообще)',
    contrastWith: ['t-past-obj', 't-imp-obj'],
    // Mastery learning (Bloom): контраст двух времён в одном предложении
    // — самая сложная форма пары; открывается после прочного освоения
    // чистого indefinido с дополнением (порог — 6 верных сборок)
    masteryGate: { prevTemplateId: 't-past-obj', threshold: 6 },
    errorRules: {
      wrongVerbForm: 'Две части — два времени: фон, во время которого что-то шло («работал») — imperfecto; вклинившийся эпизод («приехал») — indefinido. Русский вид сам показывает разницу',
    },
    tense: ['imperfecto', 'indefinido'],
    // Гейт — c-mientras урока 75: без него «Mientras…» открылось бы
    // сразу после урока 42 (через pastOf глаголов эпизода)
    requires: ['c-mientras'],
    units: [
      { kind: 'free', role: 'm', words: CONTR_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v1', words: HABIT_BARE_VERBS },
      // Второй субъект ≠ первый: «Mientras yo trabajaba, yo llegó» — нет
      { kind: 'free', role: 's2', words: (chosen) => SUBJECT_PRONOUNS.filter((w) => w.id !== (chosen.s as Word | undefined)?.id) },
      { kind: 'free', role: 'v2', words: (chosen) => INTERRUPT_VERBS.filter((w) => w.id !== (chosen.v1 as Word | undefined)?.id) },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const s = fill.s as Word
      const v1 = fill.v1 as Word
      const s2 = fill.s2 as Word
      const v2 = fill.v2 as Word
      const imp = imperfectOf(v1, pronPerson(s))
      const past = pastOf(v2, pronPerson(s2))
      if (kind === 'neg') return capitalize(`${m.es} ${s.es} ${imp}, ${s2.es} no ${past}`)
      return capitalize(`${m.es} ${s.es} ${imp}, ${s2.es} ${past}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const s = fill.s as Word
      const v1 = fill.v1 as Word
      const s2 = fill.s2 as Word
      const v2 = fill.v2 as Word
      const mRu = CONTR_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      const ruV1 = ruImpPastFor(v1, s)
      const ruV2 = ruPastForPron(v2, s2)
      if (kind === 'neg') return `${mRu} ${ruPron(s)} ${ruV1}, ${ruPron(s2)} не ${ruV2}`
      return `${mRu} ${ruPron(s)} ${ruV1}, ${ruPron(s2)} ${ruV2}`
    },
  },
  {
    // Одно и то же действие в двух временах — минимальная пара:
    // «Antes yo trabajaba, ahora yo trabajo». Один глагол на обе части:
    // форма imperfecto против формы presente — контраст виден напрямую
    id: 't-contr-antes-ahora',
    title: 'Antes + imperfecto, ahora + presente',
    lesson: 75,
    group: 'два прошедших',
    // Гейт — adv-de-nino урока 75 (в оси маркеров): пара «до/теперь»
    // требует уже знакомого imperfecto (урок 49) — раньше смешивать рано
    requires: ['adv-de-nino'],
    errorRules: {
      wrongVerbForm: 'Antes — imperfecto («раньше работал»), ahora — presente («теперь работаю»). Одна форма на обе части не подходит',
    },
    tense: ['imperfecto', 'presente'],
    units: [
      { kind: 'free', role: 'm', words: CONTR_IMP_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: HABIT_BARE_VERBS },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const s = fill.s as Word
      const v = fill.v as Word
      const imp = imperfectOf(v, pronPerson(s))
      const pres = conjugate(v, pronPerson(s))
      if (kind === 'neg') return capitalize(`${m.es} ${s.es} ${imp}, ahora ${s.es} no ${pres}`)
      return capitalize(`${m.es} ${s.es} ${imp}, ahora ${s.es} ${pres}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const s = fill.s as Word
      const v = fill.v as Word
      const mRu = CONTR_IMP_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      const ruVImp = ruImpPastFor(v, s)
      const ruVPres = ruVerbP(v, s)
      if (kind === 'neg') return `${mRu} ${ruPron(s)} ${ruVImp}, теперь ${ruPron(s)} не ${ruVPres}`
      return `${mRu} ${ruPron(s)} ${ruVImp}, теперь ${ruPron(s)} ${ruVPres}`
    },
  },

  // ==========================================================
  // A2 · ВОЛНА 7 (урок 80): ТРИ ПРОШЕДШИХ — выбор времени по
  // маркеру. Perfecto (отрезок не закрыт: hoy, esta semana) против
  // indefinido (отрезок закрыт: ayer, la semana pasada, el otro
  // día) — контраст на уже известных действиях. Русский вид не
  // решает: «работал» и там и там — время выбирает маркер. Плюс
  // «ещё не»: Todavía no he comido — результата налицо нет.
  // Мини-тема справочника: ref-tres-pasados
  // ==========================================================

  {
    // Минимальная пара в одной фразе: один субъект, два действия,
    // маркер каждой части решает время: «Esta semana he descansado,
    // ayer trabajé». По-русски обе части — несов. вид («отдыхал /
    // работал»): выбор времени показывает МАРКЕР, не русский перевод
    id: 't-contr-perf-indef',
    title: 'Hoy + perfecto, ayer + indefinido',
    lesson: 80,
    group: 'три прошедших',
    contrastGroup: 'perf-indef',
    contrastNote: 'Hoy he comido / Ayer comí: perfecto — период ещё идёт (сегодня, на этой неделе, уже/ещё), indefinido — период закрыт (вчера, тогда, давно)',
    contrastWith: ['t-perf-obj', 't-past-obj'],
    // Mastery learning: контраст perfectо/indefinido после прочного
    // освоения самого perfecto (порог — 6 верных сборок)
    masteryGate: { prevTemplateId: 't-perf-obj', threshold: 6 },
    errorRules: {
      wrongVerbForm: 'Маркер решает время: hoy/esta semana — perfecto (период открыт: he descansado), ayer/la semana pasada — indefinido (закрыт: trabajé)',
    },
    tense: ['perfecto', 'indefinido'],
    // Гейт — adv-otro-dia урока 80: без него пара открылась бы на
    // уроке 74 (через PERFECT_MARKERS + PAST_MARKERS)
    requires: ['adv-otro-dia'],
    units: [
      { kind: 'free', role: 'm', words: PERFECT_PERIOD_MARKERS },
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v1', words: CONTR_PERF_PAST_VERBS },
      { kind: 'free', role: 'm2', words: PAST_MARKERS },
      { kind: 'free', role: 'v2', words: (chosen) => CONTR_PERF_PAST_VERBS.filter((x) => x.id !== (chosen.v1 as Word | undefined)?.id) },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const m = fill.m as Word
      const s = fill.s as Word
      const v1 = fill.v1 as Word
      const m2 = fill.m2 as Word
      const v2 = fill.v2 as Word
      const perf = perfectOf(v1, pronPerson(s))
      const past = pastOf(v2, pronPerson(s))
      if (kind === 'neg') return capitalize(`${m.es} ${s.es} ${perf}, ${m2.es} ${s.es} no ${past}`)
      return capitalize(`${m.es} ${s.es} ${perf}, ${m2.es} ${s.es} ${past}`)
    },
    ru: (fill, kind) => {
      const m = fill.m as Word
      const s = fill.s as Word
      const v1 = fill.v1 as Word
      const m2 = fill.m2 as Word
      const v2 = fill.v2 as Word
      const mRu = PERFECT_MARKER_RU[m.id] ?? capitalize(m.ru[0] ?? m.es)
      const m2Ru = PAST_MARKER_RU[m2.id] ?? capitalize(m2.ru[0] ?? m2.es)
      const ruV1 = ruPastForPron(v1, s)
      const ruV2 = ruPastForPron(v2, s)
      if (kind === 'neg') return `${mRu} ${ruPron(s)} ${ruV1}, ${m2Ru.toLowerCase()} ${ruPron(s)} не ${ruV2}`
      return `${mRu} ${ruPron(s)} ${ruV1}, ${m2Ru.toLowerCase()} ${ruPron(s)} ${ruV2}`
    },
  },
  {
    // «Todavía no he comido» — «ещё не»: результата до сих пор нет.
    // Ответ на приглашение «Vamos a comer» (урок 78) и на «¿Ya has
    // comido?» — пара «уже / ещё не» держит семантику результата.
    // Без субъекта-плитки: «Todavía no he comido» — самая естественная
    // форма (как «Vamos al cine» без «nosotros»)
    id: 't-perf-todavia-no',
    title: 'Todavía no + perfecto',
    lesson: 80,
    group: 'спасательные фразы',
    contrastGroup: 'perf-indef',
    contrastNote: 'Todavía no he… — «ещё не… (до сих пор)»: perfecto держит связь с настоящим, поэтому вместо indefinido',
    requires: ['adv-todavia-no'],
    tense: ['perfecto'],
    units: [
      { kind: 'free', role: 'v', words: TODAVIA_NO_VERBS },
    ],
    variants: ['neg'],
    render: (fill) => `Todavía no ${perfectOf(fill.v as Word, '1s')}`,
    ru: (fill) => {
      const v = fill.v as Word
      return `Я ещё не ${TODAVIA_NO_RU[v.id] ?? ruPastForPron(v, getWord('p-yo'))}`
    },
  },

  // ==========================================================
  // A2 · ЧЕРЕДОВАНИЕ КОРНЯ (урок 76): «правило сапога» — e→ie /
  // o→ue / e→i меняются ТОЛЬКО под ударением; nosotros
  // сохраняет основу. Новые глаголы урока — prefiero, encuentro,
  // cuento, almuerzo; формы хранятся в данных (verb.forms),
  // общие пулы (t-pron-v-do, прошедшее, будущее) подхватывают их
  // автоматически — здесь только коммуникативные оси.
  // ==========================================================

  {
    // «Prefiero el café» — родовое предпочтение: определённый артикль
    // (генерика), не un («Prefiero un café» = один из, не то). Гейт —
    // v-preferir: до урока 76 preferir неизвестен
    id: 't-prefiero-np',
    title: 'местоимение + preferir + существит. (e → ie)',
    lesson: 76,
    group: 'чередование корня',
    requires: ['v-preferir'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      {
        kind: 'np',
        role: 'o',
        nouns: CAFE_ORDER_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.definite,
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const verb = conjugate(getWord('v-preferir'), pronPerson(p))
      const np = npEs(fill, 'o')
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${np}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${np}`)}?`
      return capitalize(`${p.es} ${verb} ${np}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      // форма по лицу: «Мы предпочитаем», не «Мы предпочитаю» (жалоба
      // пользователя); прямой объект — винительный: «предпочитаю
      // воду/креветку», не именительный «предпочитаю вода»
      const verb = ruVerbP(getWord('v-preferir'), p)
      const np = npRuAcc(fill, 'o')
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${verb} ${np}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${verb} ${np}?`
      return `${capitalize(ruPron(p))} ${verb} ${np}`
    },
  },
  {
    // «No encuentro mi teléfono» — фраза выживания: поиск потерянного.
    // Определители полные (mi/tu/el/un): «No encuentro mi llave»,
    // «No encuentro el hotel»; масса голая («No encuentro dinero»)
    id: 't-no-encuentro-np',
    title: 'местоимение + encontrar + существит. (o → ue)',
    lesson: 76,
    group: 'чередование корня',
    requires: ['v-encontrar'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      {
        kind: 'np',
        role: 'o',
        nouns: ENCONTRAR_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: true,
        withAdj: false,
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const verb = conjugate(getWord('v-encontrar'), pronPerson(p))
      const np = npEs(fill, 'o')
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${np}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${np}`)}?`
      return capitalize(`${p.es} ${verb} ${np}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      // форма по лицу: «Мы находим», не «Мы нахожу» (жалоба пользователя)
      const verb = ruVerbP(getWord('v-encontrar'), p)
      const np = npRuAcc(fill, 'o', kind !== 'neg')
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${verb} ${np}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${verb} ${np}?`
      return `${capitalize(ruPron(p))} ${verb} ${np}`
    },
  },
  {
    // «Almuerzo a las dos» — обед по часам (как acostarse в t-refl-hora,
    // но без частицы): «в час / в два часа» — механика aLasHour
    id: 't-almuerzo-hora',
    title: 'местоимение + almorzar + во сколько (o → ue)',
    lesson: 76,
    group: 'чередование корня',
    function: 'routine',
    requires: ['v-almorzar'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'num', words: HOURS_1_12 },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const num = fill.num as Word
      const verb = conjugate(getWord('v-almorzar'), pronPerson(p))
      const hour = aLasHour(num)
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${hour}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${hour}`)}?`
      return capitalize(`${p.es} ${verb} ${hour}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const num = fill.num as Word
      // форма по лицу: «Мы обедаем», не «Мы обедаю» (жалоба пользователя)
      const verb = ruVerbP(getWord('v-almorzar'), p)
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${verb} ${hourRu(num)}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${verb} ${hourRu(num)}?`
      return `${capitalize(ruPron(p))} ${verb} ${hourRu(num)}`
    },
  },

  // ==========================================================
  // A2 · CONDICIONAL (урок 77): «мягкая» модальность «бы» —
  // ¿Podrías ayudarme? (просьба), Me gustaría viajar (желание),
  // Deberías descansar (совет). Формы — conditionalOf: инфинитив
  // + -ía, неправильные основы совпадают с futuro (podría, haría).
  // Развитие формул урока 39 (¿Podría pagar?) до любого глагола.
  // ==========================================================

  {
    // «Podría viajar» — возможность/просьба «бы»: формы по лицу
    // (podría/podrías/podría…), инфинитив — полные без дополнения
    id: 't-pron-podria-inf',
    title: 'местоимение + podría + инфинитив',
    lesson: 77,
    group: 'condicional',
    requires: ['cstr-podria'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v2', words: COND_BARE_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v2 = fill.v2 as Word
      const verb = conditionalOf(getWord('v-poder'), pronPerson(p))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${v2.es}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${v2.es}`)}?`
      return capitalize(`${p.es} ${verb} ${v2.es}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v2 = fill.v2 as Word
      const inf = v2.verb?.ruInf ?? v2.ru[0]
      // «мог бы» — несовершенный вид: род (я/она), «Вы (вежл.)» — мн.ч.
      const cond = ruPluralSubject(p) ? PODER_COND_RU.pl : pronGender(p) === 'f' ? PODER_COND_RU.f : PODER_COND_RU.m
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${cond} ${inf}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${cond} ${inf}?`
      return `${capitalize(ruPron(p))} ${cond} ${inf}`
    },
  },
  {
    // «Me gustaría viajar» — вежливое желание (aff/neg — «я»,
    // yesno — «ты»: предложение гостю, как в t-cafe-gustaria).
    // Русское «хотелось бы» не зависит от рода — удобно для глосса
    id: 't-gustaria-inf',
    title: 'me gustaría + инфинитив',
    lesson: 77,
    group: 'condicional',
    contrastGroup: 'quiero-gustaria',
    contrastNote: 'me gustaría — мягкое «хотелось бы» (вежливо, мечта): Me gustaría viajar. Прямое «хочу» — quiero: Quiero comer',
    contrastWith: ['t-cafe-quiero'],
    requires: ['cstr-me-gustaria'],
    units: [{ kind: 'free', role: 'v2', words: COND_BARE_VERBS }],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const v2 = fill.v2 as Word
      if (kind === 'neg') return `No me gustaría ${v2.es}`
      if (kind === 'yesno') return `¿Te gustaría ${v2.es}?`
      return `Me gustaría ${v2.es}`
    },
    ru: (fill, kind) => {
      const v2 = fill.v2 as Word
      const inf = v2.verb?.ruInf ?? v2.ru[0]
      if (kind === 'neg') return `Мне не хотелось бы ${inf}`
      if (kind === 'yesno') return `Тебе хотелось бы ${inf}?`
      return `Мне хотелось бы ${inf}`
    },
  },
  {
    // «Deberías descansar» — совет «бы»: условное от deber, правильный
    // глагол — deber + -ía (debería/deberías…). Русский — дательный
    // + «следовало бы» (мягче, чем «должен» урока 63)
    id: 't-pron-deberia-inf',
    title: 'местоимение + debería + инфинитив',
    lesson: 77,
    group: 'condicional',
    requires: ['cstr-deberia'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v2', words: COND_BARE_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v2 = fill.v2 as Word
      const verb = conditionalOf(getWord('v-deber'), pronPerson(p))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${v2.es}`)
      if (kind === 'yesno') return `¿${capitalize(`${p.es} ${verb} ${v2.es}`)}?`
      return capitalize(`${p.es} ${verb} ${v2.es}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v2 = fill.v2 as Word
      const inf = v2.verb?.ruInf ?? v2.ru[0]
      const dat = capitalize(p.pronoun?.ruDat ?? '')
      if (kind === 'neg') return `${dat} не следовало бы ${inf}`
      if (kind === 'yesno') return `${dat} следовало бы ${inf}?`
      return `${dat} следовало бы ${inf}`
    },
  },

  // ==========================================================
  // A2 · IMPERATIVO II (урок 78): запреты — no + форма «наоборот»
  // (-ar → -es: hables; -er/-ir → -as: comas, duermas). Формы
  // impNeg хранятся у глаголов с урока 33 — урок собирает их в
  // правило. Главная фраза выживания: No hables tan rápido
  // ==========================================================
  {
    // «No hables tan rápido» — запрет + образ действия: антипод
    // t-imp-manner («Habla despacio, por favor»). Образы — только
    // «опасные» (tan rápido, así), иначе запрет не звучит:
    // «No hables despacio» — не говорят
    id: 't-imp-no-manner',
    title: 'No + повелительное (ты) + наречие',
    lesson: 78,
    group: 'спасательные фразы',
    requires: ['adv-tan-rapido'],
    units: [
      { kind: 'free', role: 'v', words: IMP_MANNER_VERBS },
      { kind: 'free', role: 'a', words: ['adv-tan-rapido', 'adv-asi'].map(getWord) },
    ],
    variants: ['neg'],
    render: (fill, kind) => {
      const v = fill.v as Word
      const a = fill.a as Word
      return `No ${v.verb!.impNeg!} ${a.es}`
    },
    ru: (fill, kind) => {
      const v = fill.v as Word
      const a = fill.a as Word
      const imp = v.verb!.ruImpNeg ?? v.verb!.ruImp!
      return `Не ${imp} ${a.ru[0] ?? a.es}`
    },
  },
  {
    // «Vamos a comer» — приглашение: форма «мы» конструкции ir a
    // (урок 7) без местоимения — тонкий смысл «мы» = «давай».
    // Русский — «давай + инфинитив» (несовершенный вид):
    // «Давай танцевать», «Давай есть»
    id: 't-vamos-a-inf',
    title: 'Vamos a + инфинитив (приглашение)',
    lesson: 78,
    group: 'модальные глаголы',
    function: 'plans',
    requires: ['cstr-vamos-a'],
    units: [{ kind: 'free', role: 'v2', words: VAMOS_A_VERBS }],
    variants: ['aff', 'yesno'],
    render: (fill, kind) => {
      const v2 = fill.v2 as Word
      if (kind === 'yesno') return `¿Vamos a ${v2.es}?`
      return capitalize(`vamos a ${v2.es}`)
    },
    ru: (fill, kind) => {
      const v2 = fill.v2 as Word
      const inf = v2.verb?.ruInf ?? v2.ru[0]
      if (kind === 'yesno') return `Давай ${inf}?`
      return capitalize(`давай ${inf}`)
    },
  },

  // ==========================================================
  // IMPERATIVO III (урок 79, волна 6): приглашение с направлением —
  // «vamos a» урока 78 принимает МЕСТО вместо инфинитива — и
  // вежливый запрет: usted-формы Imperativo I (урок 33) в задаче
  // запрета урока 78. Мини-тема справочника: ref-imperativo-place
  // ==========================================================
  {
    // «Vamos al cine» — приглашение с направлением. Контракция
    // a + el = al (al cine, al centro), но a + la не сливается
    // (a la playa, a la fiesta); дом — без артикля: Vamos a casa.
    // Русский — «давай + направление»: падеж (в кино, на пляж,
    // домой) берётся из ruCases.a — как в «Voy a la escuela» (урок 14),
    // но с задачей приглашения, а не маршрута
    id: 't-vamos-a-place',
    title: 'Vamos a + место (приглашение)',
    lesson: 79,
    group: 'модальные глаголы',
    function: 'plans',
    requires: ['cstr-vamos-place'],
    units: [
      {
        kind: 'np',
        role: 'pl',
        nouns: VAMOS_PLACE_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.definite,
      },
    ],
    variants: ['aff', 'yesno'],
    render: (fill, kind) => {
      const noun = fill['pl#noun'] as Word
      // «a casa» — без артикля; «al cine» / «a la playa» — с артиклем
      const dest = noun.id === 'n-casa' ? 'a casa' : joinPrepNP('a', npEs(fill, 'pl'))
      if (kind === 'yesno') return `¿Vamos ${dest}?`
      return capitalize(`Vamos ${dest}`)
    },
    ru: (fill, kind) => {
      const noun = fill['pl#noun'] as Word
      const dest = noun.ruCases?.a ?? VAMOS_PLACE_RU[noun.id] ?? noun.ru[0] ?? noun.es
      if (kind === 'yesno') return `Давай ${dest}?`
      return capitalize(`Давай ${dest}`)
    },
  },
  {
    // «No hable tan rápido, por favor» — вежливый запрет: usted-формы
    // Imperativo I (урок 33: hable, coma — ряды espere/déme) в задаче
    // запрета урока 78. У «usted» утверждение и запрет совпадают
    // по форме (hable / No hable): «наоборот» (-es/-as) работает
    // только на «ты». por favor обязателен — без него запрет на
    // «вы» звучит грубо
    id: 't-impU-no-manner',
    title: 'No + повелительное (Вы) + наречие',
    lesson: 79,
    group: 'спасательные фразы',
    requires: ['adv-tan-rapido'],
    units: [
      { kind: 'free', role: 'v', words: IMPU_MANNER_VERBS },
      { kind: 'free', role: 'a', words: ['adv-tan-rapido', 'adv-asi'].map(getWord) },
    ],
    variants: ['neg'],
    render: (fill) => `No ${(fill.v as Word).verb!.impU!} ${(fill.a as Word).es}, por favor`,
    ru: (fill) => {
      const v = fill.v as Word
      const a = fill.a as Word
      return `Не ${v.verb!.ruImpNegU ?? v.verb!.ruImpU!} ${a.ru[0] ?? a.es}, пожалуйста`
    },
  },

  // ==========================================================
  // ИМПЕРАТИВ (уроки 33+): спасательные фразы — попроси и останови.
  // Формы impT/impNeg/ruImp живут в данных глаголов (verbs.ts).
  // ==========================================================
  {
    // «Espera», «Ven», «Lee» — императив без обстоятельства: только
    // глаголы, которые сами по себе звучат как просьба.
    // Гейт cstr-espera (урок 33): «Lee» без изученного императива —
    // преждевременно (после урока 4 читатель ещё не просит)
    id: 't-imp-bare',
    title: 'повелительное (ты), без дополнения',
    lesson: 33,
    group: 'спасательные фразы',
    requires: ['cstr-espera'],
    units: [
      { kind: 'free', role: 'v', words: IMP_BARE_VERBS },
    ],
    variants: ['aff'],
    render: (fill) => capitalize((fill.v as Word).verb!.impT!),
    ru: (fill) => capitalize((fill.v as Word).verb!.ruImp!),
  },
  {
    // «Espera aquí», «Ven aquí» + запреты «No esperes aquí»:
    // место императива — обстоятельство, как у PLACE_ADV_VERBS.
    // Русское «место» зависит от глагола: жди ЗДЕСЬ, но иди СЮДА
    id: 't-imp-place',
    title: 'повелительное (ты) + место',
    lesson: 33,
    group: 'спасательные фразы',
    requires: ['v-esperar'],
    units: [
      { kind: 'free', role: 'v', words: IMP_PLACE_VERBS },
      { kind: 'free', role: 'a', words: PLACE_ADVERBS },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const v = fill.v as Word
      const a = fill.a as Word
      const core = `${v.verb!.impT!} ${a.es}`
      return kind === 'neg' ? `No ${v.verb!.impNeg!} ${a.es}` : capitalize(core)
    },
    ru: (fill, kind) => {
      const v = fill.v as Word
      const a = fill.a as Word
      const place = IMP_PLACE_RU[v.id]?.[a.id] ?? a.ru[0] ?? 'здесь'
      const imp = kind === 'neg' ? (v.verb!.ruImpNeg ?? v.verb!.ruImp!) : v.verb!.ruImp!
      return kind === 'neg' ? `Не ${imp} ${place}` : capitalize(`${imp} ${place}`)
    },
  },
  {
    // «Habla despacio, por favor» — самая частая фраза выживания:
    // императив + образ действия + смягчение
    id: 't-imp-manner',
    title: 'повелительное (ты) + наречие',
    lesson: 33,
    group: 'спасательные фразы',
    requires: ['v-hablar', 'adv-despacio'],
    units: [
      { kind: 'free', role: 'v', words: IMP_MANNER_VERBS },
      { kind: 'free', role: 'a', words: ['adv-despacio'].map(getWord) },
    ],
    variants: ['aff'],
    render: (fill) => `${capitalize((fill.v as Word).verb!.impT!)} ${(fill.a as Word).es}, por favor`,
    ru: (fill) => {
      const v = fill.v as Word
      // «Говори медленнее» — наречие despacio при императиве звучит сравнением
      const advRu = v.id === 'v-hablar' ? 'медленнее' : (IMP_MANNER_RU[v.id] ?? 'медленно')
      return `${capitalize(v.verb!.ruImp!)} ${advRu}, пожалуйста`
    },
  },

  // ==========================================================
  // РЕСКАТЕ-ШАБЛОНЫ С ДОПОЛНЕНИЕМ: Dame un café / Dime la verdad
  // (cstr-слова урока 33 получают комбинаторику по словарю еды/речи)
  // ==========================================================
  {
    // «Dame un café, por favor» — просьба о еде/напитке. Артикль un/una
    // обязателен (как в заказе t-cafe-quiero); «No dame» — не говорят
    id: 't-dame-np',
    title: 'Dame + существит.',
    lesson: 33,
    group: 'спасательные фразы',
    requires: ['cstr-dame'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: CAFE_ORDER_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.indefinite,
      },
    ],
    variants: ['aff'],
    render: (fill) => `Dame ${npEs(fill, 'o')}, por favor`,
    ru: (fill) => `Дай мне ${npRuAcc(fill, 'o', true)}, пожалуйста`,
  },
  {
    // «Dime la verdad» — просьба о речи: определённый артикль
    // (правду-то конкретную просим); «Dime una verdad» — не звучит
    id: 't-dime-np',
    title: 'Dime + существит.',
    lesson: 33,
    group: 'спасательные фразы',
    requires: ['cstr-dime'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: DIME_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.definite,
      },
    ],
    variants: ['aff'],
    render: (fill) => `Dime ${npEs(fill, 'o')}`,
    ru: (fill) => `Скажи мне ${npRuAcc(fill, 'o', true)}`,
  },

  // ==========================================================
  // ВЕЖЛИВЫЕ СПАСАТЕЛЬНЫЕ ФРАЗЫ (урок 33): те же просьбы на «вы»
  // (usted) — к незнакомому, старшему, чиновнику. Формы impU/
  // ruImpU/ruImpNegU — в данных глаголов
  // ==========================================================
  {
    // «Deme un café, por favor» — вежливый заказ в кафе и магазине
    id: 't-deme-np',
    title: 'Deme + существит. (Вы)',
    lesson: 33,
    group: 'спасательные фразы',
    requires: ['cstr-deme'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: CAFE_ORDER_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.indefinite,
      },
    ],
    variants: ['aff'],
    render: (fill) => `Deme ${npEs(fill, 'o')}, por favor`,
    ru: (fill) => `Дайте мне ${npRuAcc(fill, 'o', true)}, пожалуйста`,
  },
  {
    // «Dígame la verdad» — вежливая просьба о речи (определённый артикль)
    id: 't-digame-np',
    title: 'Dígame + существит. (Вы)',
    lesson: 33,
    group: 'спасательные фразы',
    requires: ['cstr-digame'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: DIME_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.definite,
      },
    ],
    variants: ['aff'],
    render: (fill) => `Dígame ${npEs(fill, 'o')}`,
    ru: (fill) => `Скажите мне ${npRuAcc(fill, 'o', true)}`,
  },
  {
    // «Espere aquí», «Venga aquí» + вежливый запрет «No espere aquí»:
    // usted-аналог t-imp-place, русское «место» — из той же карты
    id: 't-impU-place',
    title: 'повелительное (Вы) + место',
    lesson: 33,
    group: 'спасательные фразы',
    requires: ['v-esperar'],
    units: [
      { kind: 'free', role: 'v', words: IMPU_PLACE_VERBS },
      { kind: 'free', role: 'a', words: PLACE_ADVERBS },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const v = fill.v as Word
      const a = fill.a as Word
      return kind === 'neg' ? `No ${v.verb!.impU!} ${a.es}` : capitalize(`${v.verb!.impU!} ${a.es}`)
    },
    ru: (fill, kind) => {
      const v = fill.v as Word
      const a = fill.a as Word
      const place = IMP_PLACE_RU[v.id]?.[a.id] ?? a.ru[0] ?? 'здесь'
      const imp = kind === 'neg' ? (v.verb!.ruImpNegU ?? v.verb!.ruImpU!) : v.verb!.ruImpU!
      return kind === 'neg' ? `Не ${imp} ${place}` : capitalize(`${imp} ${place}`)
    },
  },
  {
    // «Hable despacio, por favor» — вежливая фраза выживания
    id: 't-impU-manner',
    title: 'повелительное (Вы) + наречие',
    lesson: 33,
    group: 'спасательные фразы',
    requires: ['v-hablar', 'adv-despacio'],
    units: [
      { kind: 'free', role: 'v', words: IMPU_MANNER_VERBS },
      { kind: 'free', role: 'a', words: ['adv-despacio'].map(getWord) },
    ],
    variants: ['aff'],
    render: (fill) => `${capitalize((fill.v as Word).verb!.impU!)} ${(fill.a as Word).es}, por favor`,
    ru: (fill) => {
      const v = fill.v as Word
      const advRu = v.id === 'v-hablar' ? 'медленнее' : (IMP_MANNER_RU[v.id] ?? 'медленно')
      return `${capitalize(v.verb!.ruImpU!)} ${advRu}, пожалуйста`
    },
  },

  // ==========================================================
  // БЫТОВЫЕ ПРОСЬБЫ (урок 33): положи, открой, закрой, включи,
  // выключи. Каждая семья глаголов — своя пара «ты»/«вы»-шаблонов
  // с точной комбинаторикой (без зависимых осей)
  // ==========================================================
  {
    // «Abre la puerta», «Cierra la ventana» — на «ты»
    id: 't-abre-obj',
    title: 'Abre + существит.',
    lesson: 33,
    group: 'спасательные фразы',
    requires: ['v-abrir'],
    units: [
      { kind: 'free', role: 'v', words: IMP_DOOR_VERBS },
      {
        kind: 'np',
        role: 'o',
        nouns: IMP_DOOR_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.definite,
      },
    ],
    variants: ['aff'],
    render: (fill) => `${capitalize((fill.v as Word).verb!.impT!)} ${npEs(fill, 'o')}`,
    ru: (fill) => `${capitalize((fill.v as Word).verb!.ruImp!)} ${npRuAcc(fill, 'o', true)}`,
  },
  {
    // «Abra la puerta», «Cierre la ventana» — то же на «вы»
    id: 't-abre-objU',
    title: 'Abra + существит. (Вы)',
    lesson: 33,
    group: 'спасательные фразы',
    requires: ['v-abrir'],
    units: [
      { kind: 'free', role: 'v', words: IMP_DOOR_VERBS },
      {
        kind: 'np',
        role: 'o',
        nouns: IMP_DOOR_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.definite,
      },
    ],
    variants: ['aff'],
    render: (fill) => `${capitalize((fill.v as Word).verb!.impU!)} ${npEs(fill, 'o')}`,
    ru: (fill) => `${capitalize((fill.v as Word).verb!.ruImpU!)} ${npRuAcc(fill, 'o', true)}`,
  },
  {
    // «Prende la luz», «Apaga la computadora» — на «ты»
    id: 't-prende-obj',
    title: 'Prende + существит.',
    lesson: 33,
    group: 'спасательные фразы',
    requires: ['v-prender'],
    units: [
      { kind: 'free', role: 'v', words: IMP_POWER_VERBS },
      {
        kind: 'np',
        role: 'o',
        nouns: IMP_POWER_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.definite,
      },
    ],
    variants: ['aff'],
    render: (fill) => `${capitalize((fill.v as Word).verb!.impT!)} ${npEs(fill, 'o')}`,
    ru: (fill) => `${capitalize((fill.v as Word).verb!.ruImp!)} ${npRuAcc(fill, 'o', true)}`,
  },
  {
    // «Prenda la luz», «Apague la computadora» — то же на «вы»
    id: 't-prende-objU',
    title: 'Prenda + существит. (Вы)',
    lesson: 33,
    group: 'спасательные фразы',
    requires: ['v-prender'],
    units: [
      { kind: 'free', role: 'v', words: IMP_POWER_VERBS },
      {
        kind: 'np',
        role: 'o',
        nouns: IMP_POWER_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.definite,
      },
    ],
    variants: ['aff'],
    render: (fill) => `${capitalize((fill.v as Word).verb!.impU!)} ${npEs(fill, 'o')}`,
    ru: (fill) => `${capitalize((fill.v as Word).verb!.ruImpU!)} ${npRuAcc(fill, 'o', true)}`,
  },
  {
    // «Pon el libro en la mesa» — что и куда положить, на «ты».
    // Русское «куда» — направление («на стол»), не место («на столе»)
    id: 't-pon-place',
    title: 'Pon + существит. + en + место',
    lesson: 33,
    group: 'спасательные фразы',
    requires: ['v-poner', 'prep-en'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: PON_OBJ_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.definite,
      },
      {
        kind: 'np',
        role: 'l',
        nouns: PON_PLACE_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.definite,
      },
    ],
    variants: ['aff'],
    render: (fill) => `Pon ${npEs(fill, 'o')} en ${npEs(fill, 'l')}`,
    ru: (fill) => `Положи ${npRuAcc(fill, 'o', true)} ${PON_PLACE_RU[(fill['l#noun'] as Word).id] ?? ''}`,
  },
  {
    // «Ponga el libro en la mesa» — то же на «вы»
    id: 't-pon-placeU',
    title: 'Ponga + существит. + en + место (Вы)',
    lesson: 33,
    group: 'спасательные фразы',
    requires: ['v-poner', 'prep-en'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: PON_OBJ_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.definite,
      },
      {
        kind: 'np',
        role: 'l',
        nouns: PON_PLACE_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.definite,
      },
    ],
    variants: ['aff'],
    render: (fill) => `Ponga ${npEs(fill, 'o')} en ${npEs(fill, 'l')}`,
    ru: (fill) => `Положите ${npRuAcc(fill, 'o', true)} ${PON_PLACE_RU[(fill['l#noun'] as Word).id] ?? ''}`,
  },

  // ==========================================================
  // ПРЯМОЕ ДОПОЛНЕНИЕ — МЕСТОИМЕНИЕ (урок 30): lo, la, los, las.
  // «Lo veo» — Я вижу его. Место clитики — перед глаголом,
  // в русском утверждении — после глагола, в отрицании — перед «не»
  // ==========================================================
  {
    id: 't-pron-do',
    title: 'местоимение + lo/la + глагол',
    lesson: 30,
    group: 'прямое дополнение',
    contrastGroup: 'lo-le',
    contrastNote: 'lo/la — «его/её» про ВЕЩЬ (прямое дополнение): Lo veo — «вижу его (стол)». le — про лицо в роли «кому»: Le escribo. В Латинской Америке личное дополнение «его» — lo: Lo veo',
    contrastWith: ['t-io-dar-np'],
    requires: ['p-lo', 'v-ver'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'o', words: DO_CLITICS },
      { kind: 'free', role: 'v', words: DO_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const c = fill.o as Word
      const v = fill.v as Word
      const verb = conjugate(v, pronPerson(p))
      // «Yo lo veo» / «Yo no lo veo» / «¿Tú lo ves?»
      if (kind === 'neg') return capitalize(`${p.es} no ${c.es} ${verb}`)
      if (kind === 'yesno') return `¿${capitalize(p.es)} ${c.es} ${verb}?`
      return capitalize(`${p.es} ${c.es} ${verb}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const c = fill.o as Word
      const v = fill.v as Word
      const verb = ruVerbI(v, ruIndexFor(p))
      const cRu = DO_CLITIC_RU[c.id] ?? c.ru[0] ?? 'его'
      // «Я вижу его» / «Я его не вижу» / «Ты его видишь?»
      if (kind === 'neg') return capitalize(`${ruPron(p)} ${cRu} не ${verb}`)
      if (kind === 'yesno') return `${capitalize(ruPron(p))} ${cRu} ${verb}?`
      return capitalize(`${ruPron(p)} ${verb} ${cRu}`)
    },
  },
  {
    // «¿Ves a alguien?» / «No veo a nadie» — alguien/nadie — тоже
    // прямые дополнения: с людьми обязательное личное «a»,
    // в русском — «кого-то» (вин.) / «никого» (род. при отрицании)
    id: 't-pron-alguien',
    title: 'местоимение + глагол + alguien',
    lesson: 30,
    group: 'прямое дополнение',
    requires: ['p-alguien', 'v-ver'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: DO_VERBS },
      {
        kind: 'free',
        role: 'o',
        words: ['p-alguien', 'p-nadie'].map(getWord),
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const o = fill.o as Word
      const verb = conjugate(v, pronPerson(p))
      if (o.id === 'p-nadie') {
        // nadie — только в отрицании: «No veo a nadie»
        return kind === 'yesno'
          ? `¿${capitalize(p.es)} no ${verb} a nadie?`
          : capitalize(`${p.es} no ${verb} a nadie`)
      }
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} a nadie`)
      if (kind === 'yesno') return `¿${capitalize(p.es)} ${verb} a alguien?`
      return capitalize(`${p.es} ${verb} a alguien`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const o = fill.o as Word
      const verb = ruVerbI(v, ruIndexFor(p))
      // nadie — всегда отрицание; положительный вопрос — «кого-то»
      const nobody = o.id === 'p-nadie' || kind === 'neg'
      if (nobody) return `${capitalize(ruPron(p))} никого не ${verb}${kind === 'yesno' ? '?' : ''}`
      if (kind === 'yesno') return `${capitalize(ruPron(p))} кого-то ${verb}?`
      return capitalize(`${ruPron(p)} ${verb} кого-то`)
    },
  },
  {
    id: 't-saludo',
    title: 'приветствие: Hola',
    lesson: 1,
    group: 'приветствия и вежливость',
    requires: ['cstr-hola'],
    units: [
      {
        kind: 'free',
        role: 'sal',
        words: ['cstr-hola', 'cstr-buenos-dias', 'cstr-buenas-tardes', 'cstr-buenas-noches', 'cstr-adios', 'cstr-hasta-luego'].map(getWord),
      },
    ],
    variants: ['aff'],
    render: (fill) => {
      const sal = fill.sal as Word
      return sal.construction?.fixedEs ?? sal.es
    },
    ru: (fill) => {
      const sal = fill.sal as Word
      return sal.construction?.fixedRu ?? sal.ru[0] ?? sal.es
    },
  },
  {
    id: 't-cortesia',
    title: 'вежливое слово: Gracias',
    lesson: 3,
    group: 'приветствия и вежливость',
    requires: ['cstr-gracias'],
    units: [
      {
        kind: 'free',
        role: 'sal',
        words: ['cstr-gracias', 'cstr-por-favor', 'cstr-perdon', 'cstr-disculpe', 'cstr-de-nada', 'cstr-lo-siento', 'cstr-mucho-gusto', 'cstr-salud'].map(getWord),
      },
    ],
    variants: ['aff'],
    render: (fill) => {
      const sal = fill.sal as Word
      return sal.construction?.fixedEs ?? sal.es
    },
    ru: (fill) => {
      const sal = fill.sal as Word
      return sal.construction?.fixedRu ?? sal.ru[0] ?? sal.es
    },
  },
  {
    id: 't-hola-que-tal',
    title: 'Hola, ¿qué tal?',
    // урок 3: в фразе есть «qué tal» — гейт по qw-que (урок 3),
    // иначе «qué» появляется раньше, чем вопросительные изучены
    lesson: 3,
    group: 'приветствия и вежливость',
    requires: ['cstr-hola', 'qw-que'],
    units: [],
    variants: ['aff'],
    render: () => 'Hola, ¿qué tal?',
    ru: () => 'Привет, как дела?',
  },
  {
    id: 't-bien-gracias',
    title: 'ответ: Bien, gracias',
    lesson: 3,
    group: 'приветствия и вежливость',
    requires: ['cstr-gracias'],
    units: [],
    variants: ['aff'],
    render: () => 'Bien, gracias',
    ru: () => 'Хорошо, спасибо',
  },
  {
    id: 't-mucho-gusto-preg',
    title: 'Mucho gusto + ¿cómo te llamas?',
    lesson: 3,
    group: 'приветствия и вежливость',
    requires: ['cstr-mucho-gusto'],
    units: [],
    variants: ['qw'],
    render: () => 'Mucho gusto, ¿cómo te llamas?',
    ru: () => 'Очень приятно, как тебя зовут?',
  },

  // ==========================================================
  // СТРАНЫ (урок 67): ¿De dónde eres? — Soy de México,
  // ¿Vas a España? —prepare поездки
  // ==========================================================
  {
    id: 't-pais-de',
    title: 'ser de + страна (откуда?)',
    lesson: 67,
    group: 'страны',
    requires: ['v-ser', 'prep-de'],
    units: [
      { kind: 'free', role: 'pais', words: COUNTRIES },
    ],
    variants: ['yesno', 'qw'],
    render: (fill, kind) => {
      const pais = fill.pais as Word
      if (kind === 'qw') return '¿De dónde eres?'
      return `¿Eres de ${pais.es}?`
    },
    ru: (fill, kind) => {
      const pais = fill.pais as Word
      if (kind === 'qw') return 'Откуда ты?'
      return `Ты ${ruFromCountry(pais)}?`
    },
  },
  {
    id: 't-pais-ser-de',
    title: 'местоимение + ser de + страна',
    lesson: 67,
    group: 'страны',
    contrastGroup: 'ser-estar',
    contrastNote: 'ser de — происхождение: Soy de Rusia — «я из России (родом)». Где нахожусь сейчас — estar: Ahora estoy en México',
    contrastWith: ['t-pron-estar-place'],
    requires: ['v-ser', 'prep-de'],
    units: [
      { kind: 'free', role: 'pais', words: COUNTRIES },
    ],
    variants: ['aff'],
    render: (fill) => {
      const pais = fill.pais as Word
      return `Soy de ${pais.es}`
    },
    ru: (fill) => {
      const pais = fill.pais as Word
      return `Я ${ruFromCountry(pais)}`
    },
  },
  {
    id: 't-pais-ir',
    title: 'местоимение + ir a + страна',
    lesson: 67,
    group: 'страны',
    function: 'plans',
    contrastNote: 'ir a + страна — «ехать В страну»: направление по-испански всегда a, по-русски «в/на». Откуда человек — ser de: Soy de Rusia',
    requires: ['v-ir'],
    units: [
      { kind: 'free', role: 'pais', words: COUNTRIES },
    ],
    variants: ['aff'],
    render: (fill) => {
      const pais = fill.pais as Word
      return `Voy a ${pais.es}`
    },
    ru: (fill) => {
      const pais = fill.pais as Word
      return `Я еду ${pais.ruCases?.a ?? `в ${pais.ru[0] ?? pais.es}`}`
    },
  },

  // ==========================================================
  // СПОРТ И ДОСУГ (урок 61): Me gusta el fútbol, Vamos al cine
  // (массовые слова — fútbol/deporte — только здесь и в слове)
  // ==========================================================
  {
    id: 't-gusta-deporte',
    title: 'me gusta + вид спорта',
    lesson: 61,
    group: 'gustar',
    requires: ['v-gustar'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: SPORT_HOBBY_NOUNS,
        number: 'sg',
        detSet: 'subject',
        bareAuto: false,
        withAdj: false,
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const np = npEs(fill, 'o')
      // отрицание gustar — «No me gusta …» (не «Me gusta no …» —
      // незасчитываемая сборка, аудит фраз)
      if (kind === 'yesno') return `¿Te gusta ${np}?`
      if (kind === 'neg') return capitalize(`No me gusta ${np}`)
      return capitalize(`Me gusta ${np}`)
    },
    ru: (fill, kind) => {
      // подсказка артикля как в t-pron-gustar-np: «Мне нравится мой концерт»,
      // «Мне нравится театр (вообще, с артиклем)»
      const name = npRu(fill, 'o', { articleHint: true })
      if (kind === 'yesno') return `Тебе нравится ${name.toLowerCase()}?`
      return kind === 'neg' ? `Мне не нравится ${name.toLowerCase()}` : `Мне нравится ${name.toLowerCase()}`
    },
  },

  // ==========================================================
  // B1 (уроки 81–88): SUBJUNTIVO — форма «желаемого мира».
  // Русский передаёт её через «чтобы» + прошедшее (желание),
  // «что + будущее» (надежда, сомнение) и «бы» (нереальное).
  // Гейт — конструкции уроков 82–85 (cstr-*); subjunctive
  // формы — es.subjunctiveOf (yo-основа) + SUBJ_IRREGULAR.
  // ==========================================================

  {
    // Урок 81 — урок ОБРАЗОВАНИЯ subjuntivo, единственная его
    // конструкция — «Ojalá — всегда + subjuntivo» (теория урока).
    // Шаблон гейтится словом урока (adv-ojala), поэтому «Сборка
    // фразы» в практике по уроку 81 показывает subjuntivo сразу,
    // не дожидаясь конструкций «Quiero que…» урока 82. Формы —
    // subjunctiveOf: yo-основы неправильных сохраняются
    // (vengo → venga, salgo → salga, duermo → duerma).
    // Русское «хоть бы …» — глосс слова (adv-ojala: «хоть бы,
    // дай бог») и образец урока 159 «Ojalá hubiera estudiado —
    // Хоть бы я учился раньше»; Ojalá не спрашивает — вариантов
    // yesno нет.
    id: 't-subj-ojala',
    title: 'Ojalá + subjuntivo',
    lesson: 81,
    group: 'subjuntivo',
    requires: ['adv-ojala'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS.filter((p) => p.id !== 'p-yo') },
      { kind: 'free', role: 'v', words: SUBJ_WISH_VERBS },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const verb = subjunctiveOf(v, pronPerson(p))
      if (kind === 'neg') return capitalize(`Ojalá no ${verb}`)
      return capitalize(`Ojalá ${verb}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      // «хоть бы» — та же рамка желания: совершенный вид первым
      const ruV = ruWishPastFor(v, p)
      if (kind === 'neg') return `Хоть бы ${ruPron(p).toLowerCase()} не ${ruV}`
      return `Хоть бы ${ruPron(p).toLowerCase()} ${ruV}`
    },
  },
  {
    // Желание о другом человеке: «Quiero que me llames» →
    // «Я хочу, чтобы ты позвонил». Отрицание — в придаточном
    // («чтобы НЕ позвонил»), вопрос — ¿Quieres que…?
    id: 't-subj-want',
    title: 'querer que + subjuntivo',
    lesson: 82,
    group: 'subjuntivo',
    contrastGroup: 'subj-indic',
    contrastNote: 'querer que + subjuntivo — желание о ДРУГОМ человеке: Quiero que trabajes — «хочу, чтобы ты работал» (русское «чтобы» = сигнал subjuntivo). Своё действие — инфинитив: Quiero trabajar',
    requires: ['cstr-quiere-que'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS.filter((p) => p.id !== 'p-yo') },
      { kind: 'free', role: 'v', words: SUBJ_WISH_VERBS },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const verb = subjunctiveOf(v, pronPerson(p))
      if (kind === 'yesno') return `¿Quieres que ${verb}?`
      if (kind === 'neg') return capitalize(`No quiero que ${verb}`)
      return capitalize(`Quiero que ${verb}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      // рамка желания «(не) хочу, чтобы…» — совершенный вид первым
      // («чтобы ты позвонил», не «звонил»; замечание пользователя)
      const ruV = ruWishPastFor(v, p)
      if (kind === 'yesno') return `Хочешь, чтобы ${ruPron(p).toLowerCase()} ${ruV}?`
      if (kind === 'neg') return `Я не хочу, чтобы ${ruPron(p).toLowerCase()} ${ruV}`
      return `Я хочу, чтобы ${ruPron(p).toLowerCase()} ${ruV}`
    },
  },
  {
    // Надежда: «Espero que vengas» → «Надеюсь, что ты придёшь»
    // (по-русски — изъявительное с будущим, по-испански — subjuntivo)
    id: 't-subj-hope',
    title: 'esperar que + subjuntivo',
    lesson: 82,
    group: 'subjuntivo',
    requires: ['cstr-espero-que'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS.filter((p) => p.id !== 'p-yo') },
      { kind: 'free', role: 'v', words: SUBJ_WISH_VERBS },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const verb = subjunctiveOf(v, pronPerson(p))
      if (kind === 'neg') return capitalize(`No espero que ${verb}`)
      return capitalize(`Espero que ${verb}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const ruV = ruFutureForPron(v, p)
      if (kind === 'neg') return `Не надеюсь, что ${ruPron(p).toLowerCase()} ${ruV}`
      return `Надеюсь, что ${ruPron(p).toLowerCase()} ${ruV}`
    },
  },
  {
    // Радость: «Me alegra que estés aquí» → «Меня радует, что ты здесь»;
    // «Me alegra que descanses» → «Меня радует, что ты отдыхаешь» —
    // presente de subjuntivo по-русски НАСТОЯЩЕЕ (несов. вид) или
    // БУДУЩЕЕ (сов. вид: «que vengas» — «придёшь»), НЕ прошедшее
    // (запрос пользователя)
    id: 't-subj-alegra',
    title: 'me alegra que + subjuntivo',
    lesson: 83,
    group: 'subjuntivo',
    contrastGroup: 'subj-indic',
    contrastNote: 'me alegra que + subjuntivo — эмоция о факте другого человека: Me alegra que estés aquí. Чувства о чужом факте → subjuntivo',
    requires: ['cstr-me-alegra-que'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS.filter((p) => p.id !== 'p-yo') },
      { kind: 'free', role: 'v', words: SUBJ_WISH_VERBS },
    ],
    variants: ['aff'],
    render: (fill) => {
      const p = fill.s as Word
      const v = fill.v as Word
      return capitalize(`Me alegra que ${subjunctiveOf(v, pronPerson(p))}`)
    },
    ru: (fill) => {
      const p = fill.s as Word
      const v = fill.v as Word
      return `Меня радует, что ${ruPron(p).toLowerCase()} ${ruPresentOrFutureForPron(v, p)}`
    },
  },
  {
    // Сожаление: «Siento que no puedas venir» → «Мне жаль, что ты не можешь
    // прийти» — presente de subjuntivo → русское настоящее/будущее по
    // виду (puedas → «не можешь»; vengas → «не придёшь» в neg)
    id: 't-subj-siento',
    title: 'sentir que + subjuntivo',
    lesson: 83,
    group: 'subjuntivo',
    requires: ['cstr-siento-que'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS.filter((p) => p.id !== 'p-yo') },
      { kind: 'free', role: 'v', words: SUBJ_WISH_VERBS },
    ],
    variants: ['aff'],
    render: (fill) => {
      const p = fill.s as Word
      const v = fill.v as Word
      return capitalize(`Siento que ${subjunctiveOf(v, pronPerson(p))}`)
    },
    ru: (fill) => {
      const p = fill.s as Word
      const v = fill.v as Word
      return `Мне жаль, что ${ruPron(p).toLowerCase()} ${ruPresentOrFutureForPron(v, p)}`
    },
  },
  {
    // Раздражение: «Me molesta que llegues tarde» — subjuntivo
    // после эмоции; без «тарде» — просто «что ты приходишь»;
    // по-русски настоящее/будущее по виду, не прошедшее
    id: 't-subj-molesta',
    title: 'me molesta que + subjuntivo',
    lesson: 83,
    group: 'subjuntivo',
    requires: ['cstr-me-molesta-que'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS.filter((p) => p.id !== 'p-yo') },
      { kind: 'free', role: 'v', words: SUBJ_WISH_VERBS },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      if (kind === 'neg') return capitalize(`Me molesta que no ${subjunctiveOf(v, pronPerson(p))}`)
      return capitalize(`Me molesta que ${subjunctiveOf(v, pronPerson(p))}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      if (kind === 'neg') return `Меня раздражает, что ${ruPron(p).toLowerCase()} не ${ruPresentOrFutureForPron(v, p)}`
      return `Меня раздражает, что ${ruPron(p).toLowerCase()} ${ruPresentOrFutureForPron(v, p)}`
    },
  },
  {
    // Сомнение: «Dudo que sea verdad» → «Сомневаюсь, что это правда»
    // (presente de subjuntivo → русское настоящее для несов. вида
    // («отдыхает»), будущее для сов. («придёт»))
    id: 't-subj-dudo',
    title: 'dudar que + subjuntivo',
    lesson: 84,
    group: 'subjuntivo',
    contrastGroup: 'subj-indic',
    contrastNote: 'dudar que + subjuntivo — сомневаюсь (Dudo que sea fácil). creer que + presente — считаю фактом: Creo que es fácil. Сомнение → subjuntivo, вера → обычное время',
    requires: ['cstr-dudo-que'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS.filter((p) => p.id !== 'p-yo') },
      { kind: 'free', role: 'v', words: SUBJ_WISH_VERBS },
    ],
    variants: ['aff'],
    render: (fill) => {
      const p = fill.s as Word
      const v = fill.v as Word
      return capitalize(`Dudo que ${subjunctiveOf(v, pronPerson(p))}`)
    },
    ru: (fill) => {
      const p = fill.s as Word
      const v = fill.v as Word
      return `Сомневаюсь, что ${ruPron(p).toLowerCase()} ${ruPresentOrFutureForPron(v, p)}`
    },
  },
  {
    // Неверие: «No creo que llueva» → «Не думаю, что дождь пойдёт»
    // (Creo que llueve — уверенность → обычное время, subjuntivo только в «не думаю»)
    id: 't-subj-no-creo',
    title: 'no creer que + subjuntivo',
    lesson: 84,
    group: 'subjuntivo',
    requires: ['cstr-no-creo-que'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS.filter((p) => p.id !== 'p-yo') },
      { kind: 'free', role: 'v', words: SUBJ_WISH_VERBS },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      if (kind === 'neg') return capitalize(`Creo que ${conjugate(v, pronPerson(p))}`)
      return capitalize(`No creo que ${subjunctiveOf(v, pronPerson(p))}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      // обе ветки о том же событии: «не думаю, что придёт» (subjuntivo)
      // и «думаю, что придёт» (presente) — русская форма по виду:
      // несов. «работает», сов. «придёт»
      if (kind === 'neg') return `Я думаю, что ${ruPron(p).toLowerCase()} ${ruPresentOrFutureForPron(v, p)}`
      return `Я не думаю, что ${ruPron(p).toLowerCase()} ${ruPresentOrFutureForPron(v, p)}`
    },
  },
  {
    // Вероятность: «Es posible que llegue tarde» → «Возможно, он придёт поздно»
    id: 't-subj-es-posible',
    title: 'es posible que + subjuntivo',
    lesson: 84,
    group: 'subjuntivo',
    contrastGroup: 'subj-indic',
    contrastNote: 'es posible que + subjuntivo — «возможно, что…»: неопределённость и предположение переключают глагол в subjuntivo',
    requires: ['cstr-es-posible-que'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS.filter((p) => p.id !== 'p-yo') },
      { kind: 'free', role: 'v', words: SUBJ_WISH_VERBS },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      if (kind === 'neg') return capitalize(`Es posible que no ${subjunctiveOf(v, pronPerson(p))}`)
      return capitalize(`Es posible que ${subjunctiveOf(v, pronPerson(p))}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      if (kind === 'neg') return `Возможно, ${ruPron(p).toLowerCase()} не ${ruPresentOrFutureForPron(v, p)}`
      return `Возможно, ${ruPron(p).toLowerCase()} ${ruPresentOrFutureForPron(v, p)}`
    },
  },
  {
    // Будущее после «как только»: «En cuanto llegues, hablamos» →
    // «Как только ты придёшь, мы поговорим» — придаточное в subjuntivo
    // (события ещё нет), главное — настоящее со значением будущего
    id: 't-subj-en-cuanto',
    title: 'en cuanto + subjuntivo',
    lesson: 85,
    group: 'subjuntivo',
    requires: ['adv-en-cuanto'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS.filter((p) => p.id !== 'p-yo') },
      { kind: 'free', role: 'v', words: SUBJ_WISH_VERBS },
      { kind: 'free', role: 'v2', words: SUBJ_MAIN_VERBS },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const v2 = fill.v2 as Word
      const sub = subjunctiveOf(v, pronPerson(p))
      const main = conjugate(v2, '1p')
      if (kind === 'neg') return capitalize(`En cuanto ${sub}, no ${main}`)
      return capitalize(`En cuanto ${sub}, ${main}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const v2 = fill.v2 as Word
      const sub = ruFutureForPron(v, p)
      // «мы поговорим»: ruFut у глагола, иначе «будем + инфинитив»
      const fut = v2.verb?.ruFut?.[3]
      const main = fut ?? `будем ${v2.verb?.ruInf ?? v2.ru[0]}`
      if (kind === 'neg') return `Как только ${ruPron(p).toLowerCase()} ${sub}, мы не будем ${v2.verb?.ruInf ?? v2.ru[0]}`
      return `Как только ${ruPron(p).toLowerCase()} ${sub}, мы ${main}`
    },
  },
  {
    // Относительное придаточное о несуществующем человеке:
    // «Busco un vecino que hable ruso» → «Ищу соседа, который говорит
    // по-русски» — только un/una: человека ещё нет, он существует в желании
    id: 't-subj-relatives',
    title: 'существит. + que + subjuntivo',
    lesson: 86,
    group: 'subjuntivo',
    // Mastery learning: относительное придаточное — subjuntivo внутри
    // именной группы, сложнее базовых конструкций; после прочного
    // освоения «querer que…» (порог — 6 верных сборок)
    masteryGate: { prevTemplateId: 't-subj-want', threshold: 6 },
    requires: ['n-secretario'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: RELATIVE_SEARCH_NOUNS,
        number: 'sg',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        detFilter: (d) => !!d.det?.indefinite,
      },
      { kind: 'free', role: 'lang', words: LANGUAGES },
    ],
    variants: ['aff'],
    render: (fill) => {
      const np = npEs(fill, 'o')
      const lang = fill.lang as Word
      return capitalize(`Busco ${np} que hable ${lang.es}`)
    },
    ru: (fill) => {
      const np = npRuAcc(fill, 'o')
      const lang = fill.lang as Word
      // subjuntivo о человеке, которого ещё нет: по-русски «который бы»
      // (Справочник 86: «ищу соседа, который ГОВОРИЛ БЫ по-русски»);
      // род/число — по РУССКОМУ существительному (n-maestra → «учительница»)
      const noun = fill['o#noun'] as Word
      const g = noun.ruGender ?? 'm'
      const who = g === 'f' ? 'которая' : g === 'n' ? 'которое' : 'который'
      const would = g === 'f' ? 'говорила бы' : g === 'n' ? 'говорило бы' : 'говорил бы'
      return `Ищу ${np.toLowerCase()}, ${who} ${would} ${ruLanguageAdverb(lang)}`
    },
  },
  {
    // Нереальное условие: «Si tuviera tiempo, viajaría» → «Если бы у меня
    // было время, я бы путешествовал» — Si + imperfecto de subjuntivo →
    // condicional; подлежащее опускается, «я» понятно из формы
    id: 't-subj-si',
    title: 'Si + imperfecto subjuntivo, + condicional',
    lesson: 88,
    group: 'нереальные условия',
    // Mastery learning: нереальное условие — вершина subjuntivo-контура
    // (imperfecto de subjuntivo + condicional); после освоения придаточных
    // «en cuanto…» (порог — 6 верных сборок)
    masteryGate: { prevTemplateId: 't-subj-en-cuanto', threshold: 6 },
    requires: ['n-sueno'],
    units: [
      { kind: 'free', role: 'x', words: SI_CONDITION_NOUNS },
      { kind: 'free', role: 'v2', words: SI_COND_VERBS },
    ],
    variants: ['aff'],
    render: (fill) => {
      const noun = fill.x as Word
      const v2 = fill.v2 as Word
      return capitalize(`Si tuviera ${noun.es}, ${conditionalOf(v2, '1s')}`)
    },
    ru: (fill) => {
      const noun = fill.x as Word
      const v2 = fill.v2 as Word
      const was = SI_NOUN_WAS[noun.id] ?? 'было'
      // «бы» входит в глосс (путешествовал бы) — «я» без повторного «бы»
      const ruV = `${IMP_RU_PAST[v2.id]?.m ?? v2.verb?.ruInf ?? v2.ru[0]} бы`
      return `Если бы у меня ${was} ${noun.ru[0]}, я ${ruV}`
    },
  },

  // ==========================================================
  // B1 финал (уроки 117–120): косвенная речь и безличный пассив
  // ==========================================================

  {
    // Косвенная речь: «Estoy cansado» → «Dijo que estaba cansado» —
    // чужие слова пересказываются прошедшим (сдвиг на шаг назад:
    // present → imperfecto — imperfectOf, факт → indefinido — pastOf)
    id: 't-indirect-dijo',
    title: 'dije que + indefinido',
    lesson: 117,
    group: 'косвенная речь',
    requires: ['cstr-dijo-que'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: INDIRECT_VERBS },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      // «сказал» согласуется с подлежащим: Yo dije / Tú dijiste /
      // Ella dijo / Nosotros dijimos (v-decir — indefinido с диакритикой)
      const said = pastOf(getWord('v-decir'), pronPerson(p))
      const verb = pastOf(v, pronPerson(p))
      if (kind === 'neg') return capitalize(`${p.es} ${said} que no ${verb}`)
      return capitalize(`${p.es} ${said} que ${verb}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const ruV = ruPastForPron(v, p)
      // «сказал/сказала/сказали» — по роду и числу подлежащего
      const said = ruPluralSubject(p) ? 'сказали' : pronGender(p) === 'f' ? 'сказала' : 'сказал'
      if (kind === 'neg') return `${capitalize(ruPron(p))} ${said}, что не ${ruV}`
      return `${capitalize(ruPron(p))} ${said}, что ${ruV}`
    },
  },

  // Безличный пассив: кто делает — неважно. Глагол согласуется
  // с подлежащим («Se vende casa» / «Se venden carros»), но в
  // объявлении ед.ч. звучит естественней — число фиксировано sg
  {
    id: 't-passive-vender',
    title: 'se vende + существит.',
    lesson: 120,
    group: 'пассив',
    requires: ['cstr-se-vende'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: PASSIVE_SALE_NOUNS,
        number: 'sg',
        detSet: 'none',
        bareAuto: true,
        withAdj: false,
      },
    ],
    variants: ['aff'],
    render: (fill) => {
      const noun = fill['o#noun'] as Word
      return capitalize(`Se vende ${noun.es}`)
    },
    ru: (fill) => {
      const noun = fill['o#noun'] as Word
      return `Продаётся ${noun.ru[0]}`
    },
  },
  {
    id: 't-passive-alquilar',
    title: 'se alquila + существит.',
    lesson: 120,
    group: 'пассив',
    requires: ['cstr-se-alquila'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: PASSIVE_RENT_NOUNS,
        number: 'sg',
        detSet: 'none',
        bareAuto: true,
        withAdj: false,
      },
    ],
    variants: ['aff'],
    render: (fill) => {
      const noun = fill['o#noun'] as Word
      return capitalize(`Se alquila ${noun.es}`)
    },
    ru: (fill) => {
      const noun = fill['o#noun'] as Word
      return `Сдаётся ${noun.ru[0]}`
    },
  },
  {
    // «Se busca cocinero» — объявление о вакансии; лица без артикля
    id: 't-passive-buscar',
    title: 'se busca + существит.',
    lesson: 120,
    group: 'пассив',
    requires: ['cstr-se-busca'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: PASSIVE_JOB_NOUNS,
        number: 'sg',
        detSet: 'none',
        bareAuto: true,
        withAdj: false,
      },
    ],
    variants: ['aff'],
    render: (fill) => {
      const noun = fill['o#noun'] as Word
      return capitalize(`Se busca ${noun.es}`)
    },
    ru: (fill) => {
      const noun = fill['o#noun'] as Word
      return `Ищется ${noun.ru[0]}`
    },
  },

  // ==========================================================
  // B2 (уроки 121–124, 151–159): перфектные формы haber,
  // se accidental, безличная молва, косвенная речь III.
  // haber + причастие в трёх режимах: habría hecho («сделал бы
  // уже»), habré hecho («к моменту сделаю»), si hubiera hecho
  // («если бы сделал»). Причастие — participleOf (freír → freído
  // учтён). Русский: «бы» + прошедшее, будущее, «наверное, уже».
  // ==========================================================

  {
    // Condicional compuesto: «Yo habría terminado el informe» →
    // «Я бы уже закончил отчёт» — то, что случилось бы раньше,
    // если бы… (отрицание в главной части)
    id: 't-condperf',
    title: 'местоимение + habría + причастие',
    lesson: 121,
    group: 'condicional compuesto',
    requires: ['cstr-habria'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'verbObj', verbRole: 'v', verbs: PAST_OBJ_VERBS, nounRole: 'o', nouns: THING_NOUNS, number: 'sg', detSet: 'object', bareAuto: true, withAdj: false },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const verb = condPerfectOf(v, pronPerson(p))
      const np = esObjNP(v, npEs(fill, 'o'))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${np}`)
      return capitalize(`${p.es} ${verb} ${np}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      // «бы» не склоняется: «я бы закончил», «она бы закончила»,
      // «Вы бы закончили» — форма по роду/числу субъекта
      const ruV = `${ruPastForPron(v, p)} бы`
      const np = ruObjNP(v, npRuAcc(fill, 'o', true))
      if (kind === 'neg') return `${capitalize(ruPron(p))} бы не ${ruPastForPron(v, p)} ${np}`
      return `${capitalize(ruPron(p))} ${ruV} ${np}`
    },
  },
  {
    // Futuro perfecto: «Yo habré terminado el informe» →
    // «Я закончу отчёт (к тому моменту)» — действие будет
    // ЗАВЕРШЕНО к моменту
    id: 't-futperf',
    title: 'местоимение + habrá + причастие',
    lesson: 123,
    group: 'futuro perfecto',
    requires: ['cstr-habre'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'verbObj', verbRole: 'v', verbs: PAST_OBJ_VERBS, nounRole: 'o', nouns: THING_NOUNS, number: 'sg', detSet: 'object', bareAuto: true, withAdj: false },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const verb = futPerfectOf(v, pronPerson(p))
      const np = esObjNP(v, npEs(fill, 'o'))
      if (kind === 'neg') return capitalize(`${p.es} no ${verb} ${np}`)
      return capitalize(`${p.es} ${verb} ${np}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      // совершенное будущее из ruFut; без него — аналитическое
      // «буду + инфинитив» (грамматично всегда)
      const i = ruIndexFor(p)
      const inf = (v.verb?.ruInf ?? v.ru[0] ?? v.es).replace(/\s*\([^)]*\)/g, '').trim()
      const ruV = v.verb?.ruFut?.[i] ?? `${RU_FUT_AUX[i]} ${inf}`
      const np = ruObjNP(v, npRuAcc(fill, 'o', true))
      if (kind === 'neg') return `${capitalize(ruPron(p))} не ${ruV} ${np}`
      return `${capitalize(ruPron(p))} ${ruV} ${np}`
    },
  },
  {
    // Догадка о прошлом: «Seguramente habrá llegado» →
    // «Наверное, я уже приехал» — habré/habrán как предположение
    id: 't-suppose-perf',
    title: 'Seguramente + futuro perfecto',
    lesson: 124,
    group: 'futuro perfecto',
    requires: ['adv-seguramente'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: SUPPOSE_VERBS },
    ],
    variants: ['aff'],
    render: (fill) => {
      const p = fill.s as Word
      const v = fill.v as Word
      return capitalize(`Seguramente ${futPerfectOf(v, pronPerson(p))}`)
    },
    ru: (fill) => {
      const p = fill.s as Word
      const v = fill.v as Word
      // «наверное, уже + прошедшее»: совершенный вид (ruPast данных —
      // «приехал», «вернулся»)
      const rp = RU_PERF_PAST[v.id] ?? { m: ruPastForPron(v, p), f: ruPastForPron(v, p), pl: ruPastForPron(v, p) }
      const ruV = ruPluralSubject(p) ? rp.pl : pronGender(p) === 'f' ? rp.f : rp.m
      return `Наверное, ${ruPron(p).toLowerCase()} уже ${ruV}`
    },
  },
  {
    // Si + pluscuamperfecto: «Si hubiera tenido tiempo,
    // habría viajado» → «Если бы у меня было время, я бы поехал»
    // — нереальное условие в ПРОШЛОМ (оба действия не случились)
    id: 't-si-hubiera',
    title: 'Si + pluscuamperfecto subj., + condicional perfecto',
    lesson: 122,
    group: 'нереальные условия',
    requires: ['cstr-si-hubiera'],
    units: [
      { kind: 'free', role: 'x', words: SI_CONDITION_NOUNS },
      { kind: 'free', role: 'v2', words: SI_COND_VERBS },
    ],
    variants: ['aff'],
    render: (fill) => {
      const noun = fill.x as Word
      const v2 = fill.v2 as Word
      return capitalize(`Si ${impSubjPerfectOf(getWord('v-tener'), '1s')} ${noun.es}, ${condPerfectOf(v2, '1s')}`)
    },
    ru: (fill) => {
      const noun = fill.x as Word
      const v2 = fill.v2 as Word
      const was = SI_NOUN_WAS[noun.id] ?? 'было'
      // «бы» в глоссе (путешествовал бы) — «я» без повторного «бы»
      const ruV = `${IMP_RU_PAST[v2.id]?.m ?? v2.verb?.ruPast?.m ?? v2.verb?.ruInf ?? v2.ru[0]} бы`
      return `Если бы у меня ${was} ${noun.ru[0]}, я ${ruV}`
    },
  },
  {
    // Se accidental: «Se me olvidaron las llaves» → «Я забыл
    // ключи» — действие «случилось само», вины не видно
    id: 't-se-me-olvido',
    title: 'se me olvida + существит. (se accidental)',
    lesson: 151,
    group: 'se accidental',
    requires: ['cstr-se-me-olvido'],
    units: [
      {
        kind: 'np',
        role: 'o',
        nouns: FORGOTTEN_NOUNS,
        number: 'any',
        detSet: 'object',
        bareAuto: false,
        withAdj: false,
        // только определённый артикль: «Se me olvidan LAS llaves» —
        // голая форма («Se me olvidan llaves») не звучит, а un/una
        // («одна из ключей») меняет смысл
        detFilter: (d) => !!d.det?.definite,
      },
    ],
    variants: ['aff'],
    render: (fill) => {
      const num = fill['o#num'] === 'pl' ? 'pl' : 'sg'
      // npEs включает определённый артикль из fill: «Se me olvidan las llaves»
      return capitalize(`Se me ${num === 'pl' ? 'olvidan' : 'olvida'} ${npEs(fill, 'o')}`)
    },
    ru: (fill) => {
      const noun = fill['o#noun'] as Word
      const num = fill['o#num'] === 'pl' ? 'pl' : 'sg'
      // совершенный вид olvidar — «забыл»; винительный мн.ч.
      // неодушевлённых = именительный: «Я забыл ключи»
      return `Я забыл ${num === 'pl' ? ruPlural(noun) : noun.ru[0] ?? noun.es}`
    },
  },
  {
    // Безличная молва: «Se dice que llegará» →
    // «Говорят, что он придёт» — источник не назван
    id: 't-se-dice-que',
    title: 'se dice que + …',
    lesson: 152,
    group: 'se impersonal',
    requires: ['cstr-se-dice-que'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: SUPPOSE_VERBS },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      // молва о будущем: «Se dice que llegará mañana» — будущее,
      // не настоящее; подлежащее-местоимение в испанском опускается
      // (форма несёт лицо), по-русски появляется: «говорят, что он приедет»
      const verb = futureOf(v, pronPerson(p))
      if (kind === 'neg') return capitalize(`Se dice que no ${verb}`)
      return capitalize(`Se dice que ${verb}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      // молва о будущем: «говорят, что придёт»
      const ruV = ruFutureForPron(v, p)
      if (kind === 'neg') return `Говорят, что ${ruPron(p).toLowerCase()} не ${ruV}`
      return `Говорят, что ${ruPron(p).toLowerCase()} ${ruV}`
    },
  },
  {
    // Косвенная речь III: «Dijo que vendría» → «Он сказал, что
    // придёт» — futuro сдвигается на condicional (vendrá → vendría)
    id: 't-indirect-futuro',
    title: 'dije que + condicional (будущее в прошлом)',
    lesson: 157,
    group: 'косвенная речь',
    requires: ['cstr-dijo-que'],
    units: [
      { kind: 'free', role: 's', words: SUBJECT_PRONOUNS },
      { kind: 'free', role: 'v', words: INDIRECT_VERBS },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      const said = pastOf(getWord('v-decir'), pronPerson(p))
      const verb = conditionalOf(v, pronPerson(p))
      if (kind === 'neg') return capitalize(`${p.es} ${said} que no ${verb}`)
      return capitalize(`${p.es} ${said} que ${verb}`)
    },
    ru: (fill, kind) => {
      const p = fill.s as Word
      const v = fill.v as Word
      // русский не сдвигает будущее: «придёт» и в прямой, и в
      // косвенной речи — сдвиг показывает только испанская форма
      const ruV = ruFutureForPron(v, p)
      const said = ruPluralSubject(p) ? 'сказали' : pronGender(p) === 'f' ? 'сказала' : 'сказал'
      if (kind === 'neg') return `${capitalize(ruPron(p))} ${said}, что не ${ruV}`
      return `${capitalize(ruPron(p))} ${said}, что ${ruV}`
    },
  },
  {
    // Ojalá + pluscuamperfecto: «Ojalá hubiera llegado» →
    // «Хоть бы приехал раньше!» — сожаление о прошлом
    id: 't-ojala-hubiera',
    title: 'Ojalá + pluscuamperfecto subjuntivo',
    lesson: 159,
    group: 'subjuntivo',
    contrastNote: 'Ojalá + pluscuamperfecto — «хоть бы… (но уже поздно)»: сожаление о прошлом, которое не случилось',
    requires: ['cstr-ojala-hubiera'],
    units: [
      { kind: 'free', role: 'v', words: SUPPOSE_VERBS },
    ],
    variants: ['aff'],
    render: (fill) => {
      const v = fill.v as Word
      return capitalize(`Ojalá ${impSubjPerfectOf(v, '1s')}`)
    },
    ru: (fill) => {
      const v = fill.v as Word
      // совершенный вид из данных («приехал») — сожаление о НЕслучившемся
      // читается совершенным: «Хоть бы приехал раньше!»; несовершенный —
      // фолбэк («Хоть бы спал раньше!»)
      const m = v.verb?.ruPast?.m ?? RU_PERF_PAST[v.id]?.m ?? IMP_RU_PAST[v.id]?.m ?? v.verb?.ruInf ?? v.ru[0] ?? v.es
      return `Хоть бы ${m} раньше!`
    },
  },
]

/**
 * Шаблон «le/les + глагол дания/речи + вещь»: получатель действия.
 * Урок 26 — с местоимениями-дополнениями; глагол везёт сам себя:
 * decir (урок 29) добавит фразы только после его изучения (countTemplate).
 */
/** Совершенный вид для вопросов-предложений («Дать/Написать/Сказать…?») */
const OFFER_INF: Record<string, string> = {
  'v-dar': 'дать',
  'v-escribir': 'написать',
  'v-decir': 'сказать',
}

function ioDoTemplate(id: string, verbId: string, title: string): Template {
  const verb = getWord(verbId)
  const nouns = verbObjAllowedNouns(verb, GENERIC_NOUNS)
  return {
    id,
    title,
    lesson: 7,
    group: 'le/les (получатель)',
    requires: [],
    // le/les-порядок: получатель — ПЕРЕД глаголом («не то слово»-правило
    // не ставлю: перепутанное существительное — другой разбор)
    errorRules: {
      wrongOrder: 'Кому — le/les — перед глаголом: Le escribo una carta (буквально «ему пишу письмо»). Предмет — после глагола',
    },
    units: [
      { kind: 'free', role: 'io', words: IO_PRONOUNS },
      { kind: 'free', role: 'v', words: [verb] },
      {
        kind: 'np',
        role: 'o',
        nouns,
        number: 'sg',
        detSet: 'object',
        bareAuto: true,
        withAdj: false,
        // «много/мало» здесь не генерируем: «le escribo mucho nombre» — нет
        detFilter: (d) => !d.det?.quantity,
      },
    ],
    variants: ['aff', 'neg', 'yesno'],
    render: (fill, kind) => {
      const io = fill.io as Word
      const v = fill.v as Word
      const verbForm = conjugate(v, ioSubjectFor(io).person)
      // подразумеваемое подлежащее — получатель: nos → «Вы» —
      // притяжательное tu с ним несогласовано, подменяем на su
      // («Nos escriben su libro», не «tu libro» — жалоба пользователя)
      const np = npEs(fill, 'o', io.id === 'p-nos' ? 'adressee' : 'auto')
      if (kind === 'neg') return `No ${io.es} ${verbForm} ${np}`
      if (kind === 'yesno') return `¿${capitalize(`${io.es} ${verbForm} ${np}`)}?`
      return capitalize(`${io.es} ${verbForm} ${np}`)
    },
    ru: (fill, kind) => {
      const io = fill.io as Word
      const v = fill.v as Word
      const subj = ioSubjectFor(io)
      // подлежащее подразумевается получателем: me → ты, nos → вы —
      // притяжательное tu с ним совпадает по лицу → русский «свой»
      const possCtx: PossCtx = io.id === 'p-me' ? 'tu' : io.id === 'p-nos' ? 'adressee' : 'none'
      const np = npRuAcc(fill, 'o', true, possCtx)
      const verbRu = ruVerbI(v, subj.ruIdx)
      const ioRu = io.ru[0] ?? ''
      // Вопрос с подразумеваемым «я» — предложение действия: «Дать ему книгу?»
      // (а не «Я даю ему книгу?»). Отрицание — отдельный вариант (утверждение):
      // «Я не даю ему книгу». С «ты»/«вы» — обычный вопрос
      if (kind === 'yesno' && subj.ruSubj === 'Я') {
        // «Дать тебе чечевицу?» — совершенный вид (не «Давать тебе…?»)
        const inf = OFFER_INF[v.id] ?? v.verb?.ruInf ?? v.ru[0] ?? v.es
        return `${capitalize(inf)} ${ioRu} ${np}?`
      }
      if (kind === 'neg') return `${subj.ruSubj} не ${verbRu} ${ioRu} ${np}`
      if (kind === 'yesno') return `${subj.ruSubj} ${verbRu} ${ioRu} ${np}?`
      return `${subj.ruSubj} ${verbRu} ${ioRu} ${np}`
    },
  }
}

/**
 * Подлежащее, подразумеваемое получателем: me → ты (Me das),
 * te/le/les → я (Te/Le/Les doy), nos → вы (Nos dan). Форма глагола
 * ставится под это лицо, и русский перевод начинается с того же субъекта.
 */
function ioSubjectFor(io: Word): { person: VerbPerson; ruSubj: string; ruIdx: number } {
  switch (io.id) {
    case 'p-me':
      return { person: '2s', ruSubj: 'Ты', ruIdx: 1 }
    case 'p-nos':
      return { person: '3p', ruSubj: 'Вы', ruIdx: 4 }
    case 'p-te':
    case 'p-le':
    case 'p-les':
      return { person: '1s', ruSubj: 'Я', ruIdx: 0 }
    default:
      return { person: '1s', ruSubj: 'Я', ruIdx: 0 }
  }
}

/** Вопросительный шаблон: ¿QW + глагол (2-е лицо ед.ч.)? */
function qwTemplate(id: string, qwId: string, ruQw: string, verbs: Word[], title: string): Template {
  return {
    id,
    title,
    lesson: 3,
    group: 'вопросы',
    requires: [qwId],
    questionWord: getWord(qwId),
    units: [{ kind: 'free', role: 'v', words: verbs }],
    variants: ['qw'],
    render: (fill) => {
      const qw = getWord(qwId)
      const v = fill.v as Word
      return `¿${capitalize(qw.es)} ${v.verb!.forms['2s']}?`
    },
    ru: (fill) => {
      const v = fill.v as Word
      // estar → «Где ты?» (в русском без глагола)
      if (v.id === 'v-estar') return `${capitalize(ruQw)} ты?`
      // necesitar → «Что тебе нужно?» (не «Что ты нуждаешься?»)
      if (v.id === 'v-necesitar') return `${capitalize(ruQw)} тебе нужно?`
      // tener → «Что у тебя есть?» (не «Что ты имеешь?» — калка с tener)
      if (v.id === 'v-tener') return `${capitalize(ruQw)} у тебя есть?`
      // «¿Qué estudias?» — вопрос про дополнение: «Что ты изучаешь?»
      const form = qwId === 'qw-que' ? ruVerbObjI(v, 1) : ruVerbI(v, 1)
      return `${capitalize(ruQw)} ты ${form}?`
    },
  }
}

/**
 * Русский предлог «в» → «во» перед сочетаниями согласных (во вторник,
 * во времени, во Франции); в остальных случаях «в» (в пятницу, в среду).
 * Форма нужна с заглавной: фраза начинается с этого предлога.
 */
function ruInPrep(word: string): 'В' | 'Во' {
  return /^(?:в[бвгджзйклмнпрстфхцчшщ]|ф[бвгджзйклмнпрстфхцчшщ]|мн)/.test(word.toLowerCase())
    ? 'Во'
    : 'В'
}

/**
 * Шаблон дня недели с определителем: el lunes = «в понедельник» (конкретный
 * день), los lunes = «по понедельникам» (повторяемость). Глагол в 1-м лице
 * (подлежащее «я» подразумевается): El lunes trabajo — В понедельник я работаю.
 */
function dayTemplate(id: string, art: 'el' | 'los', title: string): Template {
  const esArt = art === 'el' ? 'El' : 'Los'
  const ruPre = (dayId: string) =>
    art === 'el' ? `${ruInPrep(DAY_RU[dayId]!.acc)} ${DAY_RU[dayId]!.acc}` : `По ${DAY_RU[dayId]!.datPl}`
  return {
    id,
    title,
    lesson: 35,
    group: 'дни и месяцы',
    requires: [],
    units: [
      { kind: 'free', role: 'day', words: DAYS },
      { kind: 'free', role: 'v', words: DAY_VERBS },
    ],
    variants: ['aff', 'neg'],
    render: (fill, kind) => {
      const day = fill.day as Word
      const v = fill.v as Word
      const form = conjugate(v, '1s')
      // «los» = повторяемость («по субботам») → мн. число: los sábados,
      // los domingos; у lunes–viernes форма мн. числа совпадает с ед.
      const dayForm = art === 'los' ? (day.nounPlural ?? day.es) : day.es
      return capitalize(`${esArt} ${dayForm}${kind === 'neg' ? ' no' : ''} ${form}`)
    },
    ru: (fill, kind) => {
      const day = fill.day as Word
      const v = fill.v as Word
      return `${ruPre(day.id)} я ${kind === 'neg' ? 'не ' : ''}${ruVerbI(v, 0)}`
    },
  }
}


/** Русское будущее время: буду/будешь/будет/будем/будете/будут.
 *  «он» (p-el) — тоже ЕДИНСТВЕННОЕ число («он будет жить»):
 *  раньше он попадал в общий «будут» — «он будут жить» (ошибка). */
function ruFuture(pron: Word): string {
  const id = pron.id
  if (id === 'p-yo') return 'буду'
  if (id === 'p-tu') return 'будешь'
  if (id === 'p-usted' || id === 'p-ustedes') return 'будете'
  if (id === 'p-nosotros') return 'будем'
  if (id === 'p-el' || id === 'p-ella') return 'будет'
  return 'будут'
}

/** «Откуда» для страны: готовая форма из ruCases.de («из Мексики»,
 *  «с Кубы» — остров); без неё — запасное «из + именительный» */
function ruFromCountry(pais: Word): string {
  return pais.ruCases?.de ?? `из ${pais.ru[0] ?? pais.es}`
}

// Экспорт для тестов и страниц
export function allTemplates(): Template[] {
  return TEMPLATES
}

/** Индекс «id → шаблон» (лениво, при первом обращении) */
let BY_ID: Map<string, Template> | null = null

/** Шаблон по id: errorRules/contrastWith в «Сборке фразы» и Конструкторе */
export function templateById(id: string): Template | undefined {
  if (!BY_ID) {
    BY_ID = new Map(TEMPLATES.map((t) => [t.id, t]))
  }
  return BY_ID.get(id)
}
