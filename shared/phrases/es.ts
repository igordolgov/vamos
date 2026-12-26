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
  'v-resolver': 'resuelto',
  // B2: freír — ударное í (frito — только в прилагательном «жареный»)
  'v-freir': 'freído',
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

// ============================================================
// Subjuntivo (B1, уроки 81–88)
// ============================================================

/**
 * Presente de subjuntivo у глаголов с чередованием корня и у
 * полностью особых: у них yo-основы недостаточно (nosotros
 * «правила сапога» в subjuntivo меняет иначе: prefiramos,
 * durmamos, cuente → contemos). Ключи — id слов словаря.
 * Все остальные глаголы (правильные и «yo-иррегулярные»:
 * tenga, haga, conozca, diga) вычисляются в subjunctiveOf.
 */
const SUBJ_IRREGULAR: Record<string, Record<import('../types').VerbPerson, string>> = {
  'v-ser': { '1s': 'sea', '2s': 'seas', '3s': 'sea', '1p': 'seamos', '2p': 'seáis', '3p': 'sean' },
  'v-estar': { '1s': 'esté', '2s': 'estés', '3s': 'esté', '1p': 'estemos', '2p': 'estéis', '3p': 'estén' },
  'v-ir': { '1s': 'vaya', '2s': 'vayas', '3s': 'vaya', '1p': 'vayamos', '2p': 'vayáis', '3p': 'vayan' },
  'v-dar': { '1s': 'dé', '2s': 'des', '3s': 'dé', '1p': 'demos', '2p': 'deis', '3p': 'den' },
  'v-saber': { '1s': 'sepa', '2s': 'sepas', '3s': 'sepa', '1p': 'sepamos', '2p': 'sepáis', '3p': 'sepan' },
  'v-haber': { '1s': 'haya', '2s': 'hayas', '3s': 'haya', '1p': 'hayamos', '2p': 'hayáis', '3p': 'hayan' },
  // boot verbs: e→ie / o→ue (nosotros/vosotros «расклеиваются»)
  'v-querer': { '1s': 'quiera', '2s': 'quieras', '3s': 'quiera', '1p': 'queramos', '2p': 'queráis', '3p': 'quieran' },
  'v-poder': { '1s': 'pueda', '2s': 'puedas', '3s': 'pueda', '1p': 'podamos', '2p': 'podáis', '3p': 'puedan' },
  'v-preferir': { '1s': 'prefiera', '2s': 'prefieras', '3s': 'prefiera', '1p': 'prefiramos', '2p': 'prefiráis', '3p': 'prefieran' },
  'v-pensar': { '1s': 'piense', '2s': 'pienses', '3s': 'piense', '1p': 'pensemos', '2p': 'penséis', '3p': 'piensen' },
  'v-entender': { '1s': 'entienda', '2s': 'entiendas', '3s': 'entienda', '1p': 'entendamos', '2p': 'entendáis', '3p': 'entiendan' },
  'v-empezar': { '1s': 'empiece', '2s': 'empieces', '3s': 'empiece', '1p': 'empecemos', '2p': 'empecéis', '3p': 'empiecen' },
  'v-cerrar': { '1s': 'cierre', '2s': 'cierres', '3s': 'cierre', '1p': 'cerremos', '2p': 'cerréis', '3p': 'cierren' },
  'v-recordar': { '1s': 'recuerde', '2s': 'recuerdes', '3s': 'recuerde', '1p': 'recordemos', '2p': 'recordéis', '3p': 'recuerden' },
  'v-encontrar': { '1s': 'encuentre', '2s': 'encuentres', '3s': 'encuentre', '1p': 'encontremos', '2p': 'encontréis', '3p': 'encuentren' },
  'v-contar': { '1s': 'cuente', '2s': 'cuentes', '3s': 'cuente', '1p': 'contemos', '2p': 'contéis', '3p': 'cuenten' },
  'v-almorzar': { '1s': 'almuerce', '2s': 'almuerces', '3s': 'almuerce', '1p': 'almorcemos', '2p': 'almorcéis', '3p': 'almuercen' },
  'v-jugar': { '1s': 'juegue', '2s': 'juegues', '3s': 'juegue', '1p': 'juguemos', '2p': 'juguéis', '3p': 'jueguen' },
  'v-dormir': { '1s': 'duerma', '2s': 'duermas', '3s': 'duerma', '1p': 'durmamos', '2p': 'durmáis', '3p': 'duerman' },
  'v-volver': { '1s': 'vuelva', '2s': 'vuelvas', '3s': 'vuelva', '1p': 'volvamos', '2p': 'volváis', '3p': 'vuelvan' },
  'v-costar': { '1s': 'cueste', '2s': 'cuestes', '3s': 'cueste', '1p': 'costemos', '2p': 'costéis', '3p': 'cuesten' },
  'v-despertarse': { '1s': 'despierte', '2s': 'despiertes', '3s': 'despierte', '1p': 'despertemos', '2p': 'despertéis', '3p': 'despierten' },
  'v-divertirse': { '1s': 'divierta', '2s': 'diviertas', '3s': 'divierta', '1p': 'divirtamos', '2p': 'divirtáis', '3p': 'diviertan' },
  // B1: чередование в новых глаголах (nosotros «расклеивается»)
  'v-resolver': { '1s': 'resuelva', '2s': 'resuelvas', '3s': 'resuelva', '1p': 'resolvamos', '2p': 'resolváis', '3p': 'resuelvan' },
  'v-sugerir': { '1s': 'sugiera', '2s': 'sugieras', '3s': 'sugiera', '1p': 'sugiramos', '2p': 'sugiráis', '3p': 'sugieran' },
  'v-recomendar': { '1s': 'recomiende', '2s': 'recomiendes', '3s': 'recomiende', '1p': 'recomendemos', '2p': 'recomendéis', '3p': 'recomienden' },
  // B2: boot verbs новых глаголов (yo-основа даёт 1s/2s/3s/3p —
  // «сапог» расклеивается в nosotros/vosotros — полная парадигма)
  'v-aprobar': { '1s': 'apruebe', '2s': 'apruebes', '3s': 'apruebe', '1p': 'aprobemos', '2p': 'aprobéis', '3p': 'aprueben' },
  'v-gobernar': { '1s': 'gobierne', '2s': 'gobiernes', '3s': 'gobierne', '1p': 'gobernemos', '2p': 'gobernéis', '3p': 'gobiernen' },
  'v-defender': { '1s': 'defienda', '2s': 'defiendas', '3s': 'defienda', '1p': 'defendamos', '2p': 'defendáis', '3p': 'defiendan' },
  'v-advertir': { '1s': 'advierta', '2s': 'adviertas', '3s': 'advierta', '1p': 'advirtamos', '2p': 'advirtáis', '3p': 'adviertan' },
  'v-freir': { '1s': 'fría', '2s': 'frías', '3s': 'fría', '1p': 'friamos', '2p': 'friáis', '3p': 'frían' },
}

/**
 * Presente de subjuntivo (B1, урок 81).
 *
 * Правило «yo-основы»: берём форму «yo» настоящего, убираем -o
 * и добавляем противоположную гласную: hablo → hable, como →
 * coma; tengo → tenga, conozco → conozca, digo → diga; e→i у
 * -ir глаголов идёт по всем лицам: pido → pida, pidamos.
 * Boot verbs и особые — из SUBJ_IRREGULAR. Орфография -car/-gar/-zar:
 * все окончания -ar в subjuntivo начинаются с «e», поэтому замена
 * согласной идёт во ВСЕХ лицах: busco → busque, llego → llegue,
 * abrazo → abrace, niego → niegue (almorzar/empezar/jugar хранятся
 * в SUBJ_IRREGULAR — до правила не доходят). Возвратные:
 * форма считается по основе verb.refl (частицу добавляет
 * вызывающий шаблон, как в reflForm).
 */
export function subjunctiveOf(verb: Word, person: import('../types').VerbPerson): string {
  const stored = SUBJ_IRREGULAR[verb.id]?.[person]
  if (stored) return stored
  const inf = verb.verb?.refl ?? verb.es
  const yo = verb.verb?.forms?.['1s'] ?? verb.es
  const stem = yo.endsWith('o') ? yo.slice(0, -1) : yo
  if (inf.endsWith('ar')) {
    const p: Record<import('../types').VerbPerson, string> = {
      '1s': 'e', '2s': 'es', '3s': 'e', '1p': 'emos', '2p': 'éis', '3p': 'en',
    }
    // c/g/z перед «e» меняются на qu/gu/c: busc- → busqu-, lleg- → llegu-,
    // abraz- → abrac- (yo-основа всегда кончается этой согласной)
    const ortho = inf.endsWith('car') ? 'qu' : inf.endsWith('gar') ? 'gu' : inf.endsWith('zar') ? 'c' : null
    if (ortho) return stem.slice(0, -1) + ortho + p[person]
    return stem + p[person]
  }
  const p: Record<import('../types').VerbPerson, string> = {
    '1s': 'a', '2s': 'as', '3s': 'a', '1p': 'amos', '2p': 'áis', '3p': 'an',
  }
  return stem + p[person]
}

/**
 * Imperfecto de subjuntivo (B1, уроки 87–88): «Si yo fuera tú…».
 * У глаголов с сильным прошедшим (ser → fuera, tener → tuviera,
 * hacer → hiciera) и у boot verbs хранятся полные формы —
 * вычисление по yo-основе для них неверно. Правильные глаголы:
 * инфинитивная основа + -ara-окончания (hablar → hablara,
 * comer → comiera). Используется в шаблоне «Si tuviera…» —
 * ось глаголов отобрана по SUBJ_IMP, поэтому вычисление
 * доходит только до правильных глаголов.
 */
const SUBJ_IMP: Record<string, Record<import('../types').VerbPerson, string>> = {
  'v-ser': { '1s': 'fuera', '2s': 'fueras', '3s': 'fuera', '1p': 'fuéramos', '2p': 'fuerais', '3p': 'fueran' },
  'v-ir': { '1s': 'fuera', '2s': 'fueras', '3s': 'fuera', '1p': 'fuéramos', '2p': 'fuerais', '3p': 'fueran' },
  'v-estar': { '1s': 'estuviera', '2s': 'estuvieras', '3s': 'estuviera', '1p': 'estuviéramos', '2p': 'estuvierais', '3p': 'estuvieran' },
  'v-tener': { '1s': 'tuviera', '2s': 'tuvieras', '3s': 'tuviera', '1p': 'tuviéramos', '2p': 'tuvierais', '3p': 'tuvieran' },
  'v-poder': { '1s': 'pudiera', '2s': 'pudieras', '3s': 'pudiera', '1p': 'pudiéramos', '2p': 'pudierais', '3p': 'pudieran' },
  'v-querer': { '1s': 'quisiera', '2s': 'quisieras', '3s': 'quisiera', '1p': 'quisiéramos', '2p': 'quisierais', '3p': 'quisieran' },
  'v-saber': { '1s': 'supiera', '2s': 'supieras', '3s': 'supiera', '1p': 'supiéramos', '2p': 'supierais', '3p': 'supieran' },
  'v-hacer': { '1s': 'hiciera', '2s': 'hicieras', '3s': 'hiciera', '1p': 'hiciéramos', '2p': 'hicierais', '3p': 'hicieran' },
  'v-decir': { '1s': 'dijera', '2s': 'dijeras', '3s': 'dijera', '1p': 'dijéramos', '2p': 'dijerais', '3p': 'dijeran' },
  'v-venir': { '1s': 'viniera', '2s': 'vinieras', '3s': 'viniera', '1p': 'viniéramos', '2p': 'vinierais', '3p': 'vinieran' },
  'v-dar': { '1s': 'diera', '2s': 'dieras', '3s': 'diera', '1p': 'diéramos', '2p': 'dierais', '3p': 'dieran' },
  'v-haber': { '1s': 'hubiera', '2s': 'hubieras', '3s': 'hubiera', '1p': 'hubiéramos', '2p': 'hubierais', '3p': 'hubieran' },
}

export function impSubjunctiveOf(verb: Word, person: import('../types').VerbPerson): string {
  const stored = SUBJ_IMP[verb.id]?.[person]
  if (stored) return stored
  const inf = verb.verb?.refl ?? verb.es
  const stem = inf.slice(0, -2)
  if (inf.endsWith('ar')) {
    const p: Record<import('../types').VerbPerson, string> = {
      '1s': 'ara', '2s': 'aras', '3s': 'ara', '1p': 'áramos', '2p': 'arais', '3p': 'aran',
    }
    return stem + p[person]
  }
  const p: Record<import('../types').VerbPerson, string> = {
    '1s': 'iera', '2s': 'ieras', '3s': 'iera', '1p': 'iéramos', '2p': 'ierais', '3p': 'ieran',
  }
  return stem + p[person]
}

// ============================================================
// Перфектные формы B2 (уроки 121–124, 154): haber + причастие
// в трёх «режимах» — condicional compuesto («сделал бы уже»),
// futuro perfecto («к моменту сделаю») и pluscuamperfecto de
// subjuntivo («если бы сделал раньше»). Механика та же, что у
// perfectOf (A2): вспомогательный haber + причастие — причастие
// у перфектных форм НЕ меняется по лицам и числам.
// ============================================================

/** haber в condicional: habría, habrías… (на «бы» в прошлом) */
const HABER_COND: Record<import('../types').VerbPerson, string> = {
  '1s': 'habría', '2s': 'habrías', '3s': 'habría', '1p': 'habríamos', '2p': 'habríais', '3p': 'habrían',
}

/** haber в futuro: habré, habrás… («к пятнице закончу») */
const HABER_FUT: Record<import('../types').VerbPerson, string> = {
  '1s': 'habré', '2s': 'habrás', '3s': 'habrá', '1p': 'habremos', '2p': 'habréis', '3p': 'habrán',
}

/** Condicional compuesto (B2, урок 121): habría + причастие */
export function condPerfectOf(verb: Word, person: import('../types').VerbPerson): string {
  return `${HABER_COND[person]} ${participleOf(verb)}`
}

/** Futuro perfecto (B2, уроки 123–124): habré + причастие */
export function futPerfectOf(verb: Word, person: import('../types').VerbPerson): string {
  return `${HABER_FUT[person]} ${participleOf(verb)}`
}

/** Pluscuamperfecto de subjuntivo (B2, уроки 122, 154): hubiera + причастие —
 *  haber в imperfecto de subjuntivo + причастие. Слова v-haber в
 *  корпусе нет (hay живёт в конструкции cstr-hay) — формы хранит
 *  константа (как HABER_PRESENT выше) */
const HABER_IMP_SUBJ: Record<import('../types').VerbPerson, string> = {
  '1s': 'hubiera', '2s': 'hubieras', '3s': 'hubiera', '1p': 'hubiéramos', '2p': 'hubierais', '3p': 'hubieran',
}

export function impSubjPerfectOf(verb: Word, person: import('../types').VerbPerson): string {
  return `${HABER_IMP_SUBJ[person]} ${participleOf(verb)}`
}
