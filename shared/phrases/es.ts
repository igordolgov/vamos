// ============================================================
// shared/phrases/es.ts — испанская грамматика для движка фраз.
//
// Артикли, согласование прилагательных, contracciones (al, del),
// личное «a», герундий. Все функции чистые — легко тестируются.
// ============================================================

import type { GramNumber, Word } from '../types'

/** Форма существительного в нужном числе */
export function nounForm(noun: Word, number: GramNumber): string {
  return number === 'pl' ? (noun.nounPlural ?? noun.es) : noun.es
}

/**
 * Артикль: определённый (el/la/los/las) или неопределённый (un/una/...).
 * Учитывает articleGender (el agua — ж.р., но артикль мужской).
 */
export function esArticle(noun: Word, number: GramNumber, definite: boolean): string {
  // Особый артикль (el agua) действует только в ед.ч.; во мн.ч. — «las aguas»
  const g = (number === 'sg' ? noun.articleGender : undefined) ?? noun.gender ?? 'm'
  if (definite) {
    if (number === 'pl') return g === 'm' ? 'los' : 'las'
    return g === 'm' ? 'el' : 'la'
  }
  if (number === 'pl') return g === 'm' ? 'unos' : 'unas'
  return g === 'm' ? 'un' : 'una'
}

/** Формы согласования определителя: adj либо pronoun.forms (mi/mis) */
export function detFormsOf(det: Word): import('../types').AdjectiveForms | undefined {
  return det.adj ?? det.pronoun?.forms
}

/**
 * Испанская именная группа: [определитель] [артикль] [существительное] [прилагательное].
 *
 * bare = без артикля — для неисчисляемых и языков:
 * «Como pan», «hablo español», «No tengo dinero».
 */
/** Существительные, в испанском существующие только во мн.ч.:
 *  определитель и прилагательное согласуются во мн.ч.
 *  («esos lentes sucios», не «ese lentes sucio») */
const ES_PLURAL_ONLY = new Set(['n-lentes'])

/** Прилагательные, которые в испанском стоят ПЕРЕД существительным:
 *  сравнительные степени и порядковые («su peor caracol», «el último
 *  dólar» — не «caracol peor», «dólar último») */
const ES_PRE_ADJ = new Set([
  'peor', 'mejor', 'primero', 'primera', 'segundo', 'segunda',
  'tercero', 'tercera', 'último', 'última', 'mismo', 'misma',
])

export function esNounPhrase(
  noun: Word,
  opts: { number?: GramNumber; definite?: boolean | null; det?: Word; adj?: Word } = {},
): string {
  const rawNumber = opts.number ?? 'sg'
  const number = ES_PLURAL_ONLY.has(noun.id) ? 'pl' : rawNumber
  const parts: string[] = []

  const g = noun.gender ?? 'm'
  const adjKey: keyof import('../types').AdjectiveForms =
    number === 'pl' ? (g === 'm' ? 'mp' : 'fp') : g === 'm' ? 'm' : 'f'
  const adjForm = opts.adj?.adj?.[adjKey]
  const preAdj = !!adjForm && (ES_PRE_ADJ.has(opts.adj!.es) || (adjForm ? ES_PRE_ADJ.has(adjForm) : false))

  // Согласованный определитель: mi casa, este libro, mucho trabajo
  const detForms = opts.det ? detFormsOf(opts.det) : undefined
  if (opts.det && detForms) {
    const key = detKey(noun, number)
    parts.push(detForms[key])
  }

  // Артикль (если не «голое» существительное)
  if (opts.definite !== null && opts.definite !== undefined) {
    parts.push(esArticle(noun, number, opts.definite))
  }

  // Пред-прилагательное: antes del sustantivo («su peor caracol»)
  if (preAdj) parts.push(adjForm!)

  parts.push(nounForm(noun, number))

  // Прилагательное после существительного, согласованное в роде и числе
  if (opts.adj?.adj && !preAdj) {
    parts.push(adjForm!)
  }

  return parts.join(' ')
}

/** Ключ формы для определителя (mi/mis, este/esta/estos/estas) */
function detKey(noun: Word, number: GramNumber): keyof import('../types').AdjectiveForms {
  const g = noun.gender ?? 'm'
  return number === 'pl' ? (g === 'm' ? 'mp' : 'fp') : g === 'm' ? 'm' : 'f'
}

/**
 * Личное «a» перед прямым дополнением — лицом:
 * «Veo A la maestra», но «Veo la película».
 */
export function needsPersonalA(noun: Word): boolean {
  return noun.nounClass === 'person' || noun.nounClass === 'family'
}

/**
 * Склейка предлога с именной группой + contracciones:
 * a + el → al (al banco), de + el → del (del mercado).
 */
export function joinPrepNP(prep: string, np: string): string {
  if ((prep === 'a' || prep === 'de') && np.startsWith('el ')) {
    return prep + 'l' + np.slice(2)  // a + el banco → al banco
  }
  return prep + ' ' + np
}

/** Форма глагола для лица. Возвратные (levantarse) — с частицей:
 *  «me levanto», «se acuesta» — в любой точке вызова */
export function conjugate(verb: Word, person: import('../types').VerbPerson): string {
  const f = verb.verb?.forms[person] ?? verb.es
  return verb.verb?.refl ? `${reflPronOf(person)} ${f}` : f
}

/**
 * Форма прошедшего времени (Pretérito indefinido, A2).
 *
 * Неправильные глаголы и глаголы с орфографическими изменениями
 * (jugué, busqué, empecé, durmió, leyó) хранят формы в verb.past;
 * у правильных формы вычисляются по инфинитиву:
 * — -ar: hablé, hablaste, habló, hablamos, hablasteis, hablaron;
 * — -er / -ir: comí, comiste, comió, comimos, comisteis, comieron.
 */
export function pastOf(verb: Word, person: import('../types').VerbPerson): string {
  const stored = verb.verb?.past?.[person]
  if (stored) return stored
  // возвратные (levantarse): формы считаются по основе без -se —
  // «me levanté», не «me levantarsé»
  const inf = verb.verb?.refl ?? verb.es
  const stem = inf.slice(0, -2)
  if (inf.endsWith('ar')) {
    const p: Record<import('../types').VerbPerson, string> = {
      '1s': 'é', '2s': 'aste', '3s': 'ó', '1p': 'amos', '2p': 'asteis', '3p': 'aron',
    }
    return stem + p[person]
  }
  const p: Record<import('../types').VerbPerson, string> = {
    '1s': 'í', '2s': 'iste', '3s': 'ió', '1p': 'imos', '2p': 'isteis', '3p': 'ieron',
  }
  return stem + p[person]
}

/** Герундий: правильный вычисляется, неправильный берётся из данных */
export function gerundOf(verb: Word): string {
  if (verb.verb?.gerund) return verb.verb.gerund
  const inf = verb.es
  if (inf.endsWith('ar')) return inf.slice(0, -2) + 'ando'
  return inf.slice(0, -2) + 'iendo'
}

/**
 * Прошедшее несовершенное (Pretérito imperfecto, A2 урок 49).
 * Неправильных мало (ser → era, ir → iba) — они хранят формы в verb.imp;
 * у правильных вычисляются по инфинитиву:
 * — -ar: hablaba, hablabas, hablaba, hablábamos, hablabais, hablaban;
 * — -er / -ir: comía, comías, comía, comíamos, comíais, comían.
 */
export function imperfectOf(verb: Word, person: import('../types').VerbPerson): string {
  const stored = verb.verb?.imp?.[person]
  if (stored) return stored
  // возвратные — по основе без -se: «me levantaba», не «me levantarsaba»
  const inf = verb.verb?.refl ?? verb.es
  const stem = inf.slice(0, -2)
  if (inf.endsWith('ar')) {
    const p: Record<import('../types').VerbPerson, string> = {
      '1s': 'aba', '2s': 'abas', '3s': 'aba', '1p': 'ábamos', '2p': 'abais', '3p': 'aban',
    }
    return stem + p[person]
  }
  const p: Record<import('../types').VerbPerson, string> = {
    '1s': 'ía', '2s': 'ías', '3s': 'ía', '1p': 'íamos', '2p': 'íais', '3p': 'ían',
  }
  return stem + p[person]
}

/**
 * Будущее простое (Futuro simple, A2 урок 50). Неправильные основы
 * (tener → tendr-, hacer → har-, salir → saldr-) хранят ПОЛНЫЕ формы
 * в verb.fut; у правильных — инфинитив целиком + окончание:
 * hablaré, hablarás, hablará, hablaremos, hablaréis, hablarán.
 */
export function futureOf(verb: Word, person: import('../types').VerbPerson): string {
  const stored = verb.verb?.fut?.[person]
  if (stored) return stored
  const p: Record<import('../types').VerbPerson, string> = {
    '1s': 'é', '2s': 'ás', '3s': 'á', '1p': 'emos', '2p': 'éis', '3p': 'án',
  }
  // возвратные: инфинитив-основа без -se + окончание («me levantaré»)
  return (verb.verb?.refl ?? verb.es) + p[person]
}

/**
 * Condicional simple (A2 урок 77): «мог бы / работал бы».
 * Правильные глаголы: инфинитив + -ía (hablaría, comería).
 * У неправильных основа совпадает с futuro simple — она берётся из
 * хранимой формы fut[1s] без -é (poder → podré → podría, tener →
 * tendría, hacer → haría). Отдельное поле cond не нужно: каждый
 * неправильный condicional уже обязан иметь футурную основу.
 */
const COND_ENDINGS: Record<import('../types').VerbPerson, string> = {
  '1s': 'ía', '2s': 'ías', '3s': 'ía', '1p': 'íamos', '2p': 'íais', '3p': 'ían',
}

export function conditionalOf(verb: Word, person: import('../types').VerbPerson): string {
  const fut1s = verb.verb?.fut?.['1s']
  // возвратные: инфинитив-основа без -se («me levantaría»)
  const stem = fut1s ? fut1s.slice(0, -1) : (verb.verb?.refl ?? verb.es)
  return stem + COND_ENDINGS[person]
}

/**
 * Причастие прошедшего времени (participio, A2 урок 74 — perfecto
 * compuesto). Неправильные — карта PARTICIPLE_IRREGULAR (visto, hecho,
 * dicho, escrito, puesto, abierto, vuelto и орфографическое leído);
 * у правильных вычисляется по инфинитиву: -ar → -ado, -er/-ir → -ido.
 * Возвратные — по основе без -se (levantarse → levantado).
 */
const PARTICIPLE_IRREGULAR: Record<string, string> = {
  'v-ver': 'visto',
  'v-hacer': 'hecho',
  'v-decir': 'dicho',
  'v-escribir': 'escrito',
  'v-poner': 'puesto',
  'v-abrir': 'abierto',
  'v-volver': 'vuelto',
  'v-leer': 'leído',
  'v-oir': 'oído',
}

export function participleOf(verb: Word): string {
  const stored = PARTICIPLE_IRREGULAR[verb.id]
  if (stored) return stored
  // возвратные: levantarse → levantado (по основе без -se)
  const inf = verb.verb?.refl ?? verb.es
  if (inf.endsWith('ar')) return inf.slice(0, -2) + 'ado'
  return inf.slice(0, -2) + 'ido'
}

/** haber в настоящем — вспомогательный глагол perfecto compuesto
 *  (парадигма хранится по всем лицам словаря; в фразах 3p = han) */
const HABER_PRESENT: Record<import('../types').VerbPerson, string> = {
  '1s': 'he', '2s': 'has', '3s': 'ha', '1p': 'hemos', '2p': 'habéis', '3p': 'han',
}

/**
 * Pretérito perfecto compuesto (A2 урок 74): haber в настоящем +
 * причастие — «He comido paella», «Ya has visto la película».
 * Латинская Америка в речи чаще берёт indefinido, но перфект нужен
 * для «сегодня/на этой неделе» — маркеров недавнего прошлого.
 */
export function perfectOf(verb: Word, person: import('../types').VerbPerson): string {
  return `${HABER_PRESENT[person]} ${participleOf(verb)}`
}

/**
 * Возвратная частица по лицу: me/te/se/nos/os/se.
 * (Приложение использует латиноамериканский набор лиц — os в
 * упражнениях и карточке не появляется, слот хранится для полноты.)
 */
export function reflPronOf(person: import('../types').VerbPerson): string {
  const p: Record<import('../types').VerbPerson, string> = {
    '1s': 'me', '2s': 'te', '3s': 'se', '1p': 'nos', '2p': 'os', '3p': 'se',
  }
  return p[person]
}

/** Форма возвратного глагола: levantarse + yo → «me levanto»
 *  (частица + форма основы verb.refl в нужном лице) */
export function reflForm(verb: Word, person: import('../types').VerbPerson): string {
  if (!verb.verb?.refl) return conjugate(verb, person)
  const base = verb.verb.refl
  const forms = verb.verb?.forms ?? regularFormsOf(base)
  return `${reflPronOf(person)} ${forms[person]}`
}

/** Правильное спряжение по инфинитиву-основе (для возвратных без forms) */
function regularFormsOf(base: string): Record<import('../types').VerbPerson, string> {
  const stem = base.slice(0, -2)
  const ending = base.slice(-2)
  if (ending === 'ar') {
    return { '1s': stem + 'o', '2s': stem + 'as', '3s': stem + 'a', '1p': stem + 'amos', '2p': stem + 'áis', '3p': stem + 'an' }
  }
  if (ending === 'er') {
    return { '1s': stem + 'o', '2s': stem + 'es', '3s': stem + 'e', '1p': stem + 'emos', '2p': stem + 'éis', '3p': stem + 'en' }
  }
  return { '1s': stem + 'o', '2s': stem + 'es', '3s': stem + 'e', '1p': stem + 'imos', '2p': stem + 'ís', '3p': stem + 'en' }
}

/** Лицо глагола для подлежащего-местоимения */
export function personOfPronoun(pron: Word): import('../types').VerbPerson {
  return pron.pronoun?.person ?? '3s'
}

/** Форма глагола для существительного-подлежащего (всегда 3-е лицо) */
export function personOfNoun(number: GramNumber): import('../types').VerbPerson {
  return number === 'pl' ? '3p' : '3s'
}

/** Форма глагола для implied gender/number местоимения (nosotros → mp) */
export function impliedAdjKey(pron: Word): keyof import('../types').AdjectiveForms {
  const g = pron.pronoun?.impliedGender ?? 'm'
  const num = pron.pronoun?.impliedNumber ?? 'sg'
  return num === 'pl' ? (g === 'm' ? 'mp' : 'fp') : g === 'm' ? 'm' : 'f'
}

/** Обёртка вопроса: ¿…? */
export function questionMark(s: string): string {
  return `¿${s}?`
}

/** Заглавная первая буква (для начала предложения).
 *  Первая БУКВА, а не первый символ: «(какой-то) учитель…» →
 *  «(Какой-то) учитель…» (подсказки артикля начинаются со скобки) */
export function capitalize(s: string): string {
  const i = s.search(/\p{L}/u)
  if (i < 0) return s
  return s.slice(0, i) + s.charAt(i).toUpperCase() + s.slice(i + 1)
}
