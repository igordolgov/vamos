// ============================================================
// shared/phrases/diff-hint.ts — целевая подсказка при неверной
// сборке фразы.
//
// Общий tip шаблона («почему путают + лайфхак») полезен, но не
// отвечает на вопрос «ЧТО именно я сделал не так?». Здесь сравнивается
// собранная фраза с правильным ответом, и если ошибка однозначная —
// одна вставка / одна замена / одна перестановка — возвращается
// объяснение именно этого правила:
//
//   артикль        — пропущен, лишний, не тот род/число/определённость;
//   le/les         — получатель действия (dar, escribir, decir, gustar);
//                    lo/la — прямое дополнение, получателем не бывает;
//   контракция     — a + el = al, de + el = del;
//   личное «a»     — перед дополнением-человеком;
//   предлог        — en/con/sin/para/sobre…;
//   «no» и «que»   — позиция отрицания, связка hay que;
//   форма глагола  — согласование с подлежащим (son/es, tiene/tienen)
//                    и ВРЕМЯ/наклонение (prefieren/preferirán, tengo/tuve,
//                    trabajaba/trabajó, podré/podría, espere/espera):
//                    испанская форма обязана совпадать по времени
//                    с русским глаголом в переводе (запрос пользователя:
//                    подсказки — по ситуации, здесь по форме/времени);
//   местоимение    — лишнее подлежащее опускается, es/son требует его;
//   порядок слов   — слова верные, но перемешаны.
//
// Если ошибок несколько или ошибка словарная (не то слово) —
// возвращается null: компонент показывает общий tip шаблона.
// ============================================================

import type { VerbPerson, Word } from '../types'
import { wordsByPos } from '../data/words'
import { bareAllowed } from './engine'
import { pastOf, imperfectOf, futureOf, conditionalOf, gerundOf, participleOf } from './es'

// ============================================================
// Словари токенов
// ============================================================

/** Артикль → род/число/определённость (по токену из фразы) */
export interface ArticleInfo {
  def: boolean
  gender: 'm' | 'f'
  number: 'sg' | 'pl'
}

const ARTICLE_INFO: Record<string, ArticleInfo> = {
  el: { def: true, gender: 'm', number: 'sg' },
  la: { def: true, gender: 'f', number: 'sg' },
  los: { def: true, gender: 'm', number: 'pl' },
  las: { def: true, gender: 'f', number: 'pl' },
  un: { def: false, gender: 'm', number: 'sg' },
  una: { def: false, gender: 'f', number: 'sg' },
  unos: { def: false, gender: 'm', number: 'pl' },
  unas: { def: false, gender: 'f', number: 'pl' },
}

/** Притяжательные / указательные / количество: токен → перевод */
const DET_TOKEN_RU: Record<string, string> = {
  mi: 'мой', mis: 'мои', tu: 'твой', tus: 'твои',
  su: 'его/её/ваш', sus: 'их/ваш (мн.)',
  nuestro: 'наш', nuestra: 'наша', nuestros: 'наши', nuestras: 'наши',
  este: 'этот', esta: 'эта', estos: 'эти', estas: 'эти',
  ese: 'тот', esa: 'та', esos: 'те', esas: 'те',
  mucho: 'много', mucha: 'много', muchos: 'много', muchas: 'много',
  poco: 'мало', poca: 'мало', pocos: 'мало', pocas: 'мало',
}

const QUANT = new Set(['mucho', 'mucha', 'muchos', 'muchas', 'poco', 'poca', 'pocos', 'pocas'])

/** Местоимения-дополнения: косвенные (получатель) и прямые */
const IO_SET = new Set(['me', 'te', 'le', 'les', 'nos'])
const DO_SET = new Set(['lo', 'la', 'los', 'las'])

/** Подлежащие-местоимения */
const SUBJ_SET = new Set(['yo', 'tú', 'él', 'ella', 'usted', 'nosotros', 'ustedes', 'ellos', 'ellas'])

/** Глоссарий местоимений (без словарных поисков — детерминированно) */
const PRON_RU: Record<string, string> = {
  me: 'мне/меня', te: 'тебе', le: 'ему/ей', les: 'им', nos: 'нам/нас',
  lo: 'его', la: 'её', los: 'их (м.р.)', las: 'их (ж.р.)',
  yo: 'я', tú: 'ты', él: 'он', ella: 'она', usted: 'Вы (вежл.)',
  nosotros: 'мы', ustedes: 'Вы (мн. ч.)', ellos: 'они', ellas: 'они',
}

/** Глоссарий предлогов */
const PREP_RU: Record<string, string> = {
  a: 'к/в', de: 'из/от', en: 'в/на', con: 'с',
  para: 'для/чтобы', sin: 'без', sobre: 'о/на', por: 'по/через',
}

/** Лица для объяснения формы глагола */
const PERSON_RU: Record<VerbPerson, string> = {
  '1s': '«я»', '2s': '«ты»', '3s': '«он/она/вы»', '1p': '«мы»', '2p': '«вы»', '3p': '«они/вы (мн.)»',
}

/** Лица спряжения — обход всех осей */
const PERSONS: VerbPerson[] = ['1s', '2s', '3s', '1p', '2p', '3p']

/**
 * Грамматическая ось глагольной формы: что она выражает. Раньше индекс
 * знал только настоящее время — ошибка ВРЕМЕНИ (prefieren вместо
 * preferirán, tengo вместо tuve, trabajaba вместо trabajó, podré вместо
 * podría) не классифицировалась: пользователь вместо подсказки про
 * форму/время видел общий tip шаблона (запрос пользователя: подсказки
 * должны быть по ситуации — в данном случае по форме/времени глагола).
 */
type VerbAxis =
  | 'pres'
  | 'past'
  | 'impf'
  | 'fut'
  | 'cond'
  | 'inf'
  | 'ger'
  | 'part'
  | 'impT'
  | 'impNeg'
  | 'impU'

/** Название оси для подсказки */
const AXIS_RU: Record<VerbAxis, string> = {
  pres: 'настоящее время',
  past: 'прошедшее законченное (indefinido)',
  impf: 'прошедшее длительное (imperfecto)',
  fut: 'будущее время',
  cond: 'условное наклонение («бы»)',
  inf: 'инфинитив (после quiero/tengo que/voy a…)',
  ger: 'герундий («делая»)',
  part: 'причастие (для «he visto»)',
  impT: 'повелительное («ты»)',
  impNeg: 'запрет («no…»)',
  impU: 'вежливое повелительное («вы»)',
}

/** Одна глагольная форма: слово + ось + лицо (у безличных осей лица нет) */
interface VerbFormRef {
  verb: Word
  axis: VerbAxis
  person?: VerbPerson
}

/**
 * Индекс форм глаголов: токен → ВСЕ прочтения (глагол + ось + лицо).
 * Охватывает все оси курса — хранимые и вычисляемые (pastOf/
 * imperfectOf/futureOf/conditionalOf, герундий, причастие, императивы).
 * Один токен может иметь несколько прочтений («espera» — наст. 3s ИЛИ
 * повелительное; «fue» — indefinido ser ИЛИ ir): подсказка перебирает
 * все, чтобы не назвать не ту ось.
 */
const FORMS: Map<string, VerbFormRef[]> = (() => {
  const m = new Map<string, VerbFormRef[]>()
  const push = (f: string | undefined, ref: VerbFormRef) => {
    if (!f) return
    const key = f.toLowerCase()
    const arr = m.get(key)
    if (arr) {
      if (!arr.some((r) => r.verb.id === ref.verb.id && r.axis === ref.axis && r.person === ref.person)) arr.push(ref)
    } else m.set(key, [ref])
  }
  for (const v of wordsByPos('verb')) {
    if (!v.verb) continue
    push(v.es, { verb: v, axis: 'inf' })
    for (const p of PERSONS) {
      push(v.verb.forms[p], { verb: v, axis: 'pres', person: p })
      push(pastOf(v, p), { verb: v, axis: 'past', person: p })
      push(imperfectOf(v, p), { verb: v, axis: 'impf', person: p })
      push(futureOf(v, p), { verb: v, axis: 'fut', person: p })
      push(conditionalOf(v, p), { verb: v, axis: 'cond', person: p })
    }
    push(v.verb.impT, { verb: v, axis: 'impT' })
    push(v.verb.impNeg, { verb: v, axis: 'impNeg' })
    push(v.verb.impU, { verb: v, axis: 'impU' })
    // Форма «ustedes» дрилла «Спряжений» (запрос пользователя
    // «lean/hablen»): форма «usted» + «-n» — present subjuntivo 3p
    // (см. impUForm в shared/conj.ts). Русский глосс тот же
    // (ruImpU — «вы»-форма: «подождите» подходит обеим)
    if (v.verb.impU) push(`${v.verb.impU}n`, { verb: v, axis: 'impU' })
    push(gerundOf(v), { verb: v, axis: 'ger' })
    push(participleOf(v), { verb: v, axis: 'part' })
  }
  return m
})()

/** Индекс лица в русских парадигмах-кортежах [я, ты, он/она, мы, вы, они]:
 *  ruForms/ruFut — массивы по порядку лиц, а не по ключам «1s»… «3p» */
const PERSON_INDEX: Record<VerbPerson, 0 | 1 | 2 | 3 | 4 | 5> = { '1s': 0, '2s': 1, '3s': 2, '1p': 3, '2p': 4, '3p': 5 }

/**
 * Русский перевод конкретной испанской формы — если выводится из данных
 * (ruForms/ruFut/ruPast, императивы). Для «3p» оба русских прочтения:
 * форма одна для «они» и «вы (мн.)» («предпочитают» / «вы предпочитаете»)
 */
function formGlossRu(ref: VerbFormRef): string | null {
  const vb = ref.verb.verb
  if (!vb) return null
  const p = ref.person
  if (ref.axis === 'pres' && p) {
    const rf = vb.ruForms
    if (!rf) return null
    if (p === '3p' && rf[4] && rf[4] !== rf[5]) return `${rf[4]} / ${rf[5]}`
    return rf[PERSON_INDEX[p]] ?? null
  }
  if (ref.axis === 'fut' && p) {
    const rf = vb.ruFut
    if (rf) {
      if (p === '3p' && rf[4] && rf[4] !== rf[5]) return `${rf[4]} / ${rf[5]}`
      return rf[PERSON_INDEX[p]] ?? null
    }
    // Будущее несовершенного вида: «буду/будешь… + инфинитив»
    if (vb.ruInf) {
      const aux = p === '1s' ? 'буду' : p === '2s' ? 'будешь' : p === '3s' ? 'будет' : p === '1p' ? 'будем' : p === '2p' ? 'будете' : 'будут'
      return `${aux} ${vb.ruInf}`
    }
    return null
  }
  if (ref.axis === 'past' && p && vb.ruPast) {
    return p === '1p' || p === '2p' || p === '3p' ? vb.ruPast.pl : vb.ruPast.m
  }
  if (ref.axis === 'inf') return vb.ruInf ?? ref.verb.ru[0] ?? null
  if (ref.axis === 'impT') return vb.ruImp ?? null
  // Запрет: «не говори», а не «говори» — как в глоссе Спряжений
  // (conj.ts): ruImpNeg/ruImp хранятся без частицы «не»
  if (ref.axis === 'impNeg') {
    const g = vb.ruImpNeg ?? vb.ruImp
    return g ? `не ${g}` : null
  }
  if (ref.axis === 'impU') return vb.ruImpU ?? null
  return null
}

/** Чтения формы ОДНОГО глагола через «или»: «настоящее время — «ждёт»» */
function axisReadings(refs: VerbFormRef[]): string {
  const seen = new Set<string>()
  const parts: string[] = []
  for (const r of refs) {
    const gloss = formGlossRu(r)
    const label = gloss ? `${AXIS_RU[r.axis]} — «${gloss}»` : AXIS_RU[r.axis]
    if (!seen.has(label)) {
      seen.add(label)
      parts.push(label)
    }
  }
  return parts.join(' или ')
}

const NOUNS: Word[] = wordsByPos('noun')

// ============================================================
// Словарный индекс: испанская форма (любая) → слово словаря.
// Нужен для СЛОВАРНЫХ ошибок («не то слово»): раньше замена
// существительного/наречия/прилагательного не классифицировалась
// (null) — пользователь видел только общий tip шаблона, а не
// подсказку про СВОЮ ошибку.
// ============================================================

/** Все формы слова: базовая, альтернативы, спряжения глагола (все оси
 *  времени/наклонения — как в FORMS), род/число прилагательного и
 *  местоимения, мн.ч. существительного */
function allWordForms(w: Word): string[] {
  const out = [w.es, ...(w.esAlt ?? [])]
  if (w.verb) {
    out.push(...Object.values(w.verb.forms))
    for (const p of PERSONS) {
      out.push(pastOf(w, p), imperfectOf(w, p), futureOf(w, p), conditionalOf(w, p))
    }
    out.push(gerundOf(w), participleOf(w))
    if (w.verb.impT) out.push(w.verb.impT)
    if (w.verb.impNeg) out.push(w.verb.impNeg)
    if (w.verb.impU) out.push(w.verb.impU)
  }
  if (w.adj) out.push(w.adj.m, w.adj.f, w.adj.mp, w.adj.fp)
  if (w.pronoun?.forms)
    out.push(w.pronoun.forms.m, w.pronoun.forms.f, w.pronoun.forms.mp, w.pronoun.forms.fp)
  if (w.nounPlural) out.push(w.nounPlural)
  return out.filter((s): s is string => !!s).map((s) => s.toLowerCase())
}

/** Индекс «форма → слова» строится один раз (словарь статичен) */
const TOKEN_WORDS: Map<string, Word[]> = (() => {
  const m = new Map<string, Word[]>()
  for (const w of wordsByPos('noun'))
    for (const f of allWordForms(w)) {
      const list = m.get(f)
      if (list) list.push(w)
      else m.set(f, [w])
    }
  for (const pos of ['verb', 'adjective', 'adverb', 'pronoun', 'determiner', 'preposition', 'question', 'conjunction', 'number', 'construction'] as const) {
    for (const w of wordsByPos(pos))
      for (const f of allWordForms(w)) {
        const list = m.get(f)
        if (list) list.push(w)
        else m.set(f, [w])
      }
  }
  return m
})()

/** Слово по испанской форме (первое в словаре) */
function tokenWord(token: string): Word | undefined {
  return TOKEN_WORDS.get(token.toLowerCase())?.[0]
}

/** Названия частей речи для словарных подсказок */
const POS_RU: Partial<Record<Word['pos'], string>> = {
  noun: 'существительное', verb: 'глагол', adjective: 'прилагательное',
  adverb: 'наречие', pronoun: 'местоимение', determiner: 'артикль/определитель',
  preposition: 'предлог', question: 'вопросительное слово', conjunction: 'союз',
  number: 'числительное', construction: 'конструкция',
}

/** Существительное по испанскому токену (ед.ч. или форма мн.ч.) */
function nounByToken(token: string): Word | undefined {
  if (!token) return undefined
  return NOUNS.find((w) => w.es === token || w.nounPlural === token)
}

function isPersonWord(w: Word | undefined): boolean {
  return !!w && (w.nounClass === 'person' || w.nounClass === 'family')
}

function isDetToken(t: string): boolean {
  return !!ARTICLE_INFO[t] || !!DET_TOKEN_RU[t]
}

// ============================================================
// Выравнивание: минимальная правка (Левенштейн с разбором операций)
// ============================================================

interface EditOp {
  kind: 'ins' | 'del' | 'sub'
  /** позиция лишнего токена в built (del/sub) */
  bi?: number
  /** позиция пропущенного токена в ответе (ins/sub) */
  ai?: number
}

function editScript(b: string[], a: string[]): { dist: number; ops: EditOp[] } {
  const n = b.length
  const m = a.length
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = 0; i <= n; i++) dp[i]![0] = i
  for (let j = 0; j <= m; j++) dp[0]![j] = j
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      dp[i]![j] = Math.min(
        dp[i - 1]![j - 1]! + (b[i - 1] === a[j - 1] ? 0 : 1),
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
      )
    }
  }
  // Обратный проход: собираем операции минимальной правки
  const ops: EditOp[] = []
  let i = n
  let j = m
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && b[i - 1] === a[j - 1] && dp[i]![j] === dp[i - 1]![j - 1]) {
      i--
      j--
      continue
    }
    if (i > 0 && j > 0 && dp[i]![j] === dp[i - 1]![j - 1]! + 1) {
      ops.push({ kind: 'sub', bi: i - 1, ai: j - 1 })
      i--
      j--
      continue
    }
    if (i > 0 && dp[i]![j] === dp[i - 1]![j]! + 1) {
      ops.push({ kind: 'del', bi: i - 1 })
      i--
      continue
    }
    ops.push({ kind: 'ins', ai: j - 1 })
    j--
  }
  ops.reverse()
  return { dist: dp[n]![m]!, ops }
}

function sameMultiset(x: string[], y: string[]): boolean {
  if (x.length !== y.length) return false
  const sx = [...x].sort()
  const sy = [...y].sort()
  return sx.every((s, i) => s === sy[i])
}

// ============================================================
// Классификация одиночных правок
// ============================================================

/** Подсказка про получателя: le/les vs lo/la/… (правило получателя) */
function ioSubHint(bt: string, at: string): string {
  const bothIO = IO_SET.has(bt) && IO_SET.has(at)
  if (bothIO && (bt === 'le' || bt === 'les') && (at === 'le' || at === 'les')) {
    return '«le» — одному получателю (ему/ей/вам), «les» — нескольким (им). Получатель ставится ПЕРЕД глаголом: «Le escribo una carta» — «пишу ему письмо».'
  }
  if (at === 'le' || at === 'les') {
    return `Получатель действия («кому?») — «${at}»: Le doy el libro — «даю ЕМУ книгу». Так работают dar, escribir, decir, gustar… А «${bt}» (${PRON_RU[bt] ?? bt}) — прямое дополнение («что?»), получателя оно не выражает.`
  }
  return `me — «мне/меня», te — «тебе», le — «ему/ей», nos — «нам», les — «им». По переводу здесь нужен «${at}» (${PRON_RU[at] ?? at}).`
}

/** Артикли/определители: замена одного на другой */
function detSubHint(bt: string, at: string, a: string[], ai: number, b: string[], bi: number): string {
  const ab = ARTICLE_INFO[bt]
  const aa = ARTICLE_INFO[at]
  const nounTok = a[ai + 1] ?? b[bi + 1] ?? ''
  const np = nounTok ? `${at} ${nounTok}` : at
  if (ab && aa) {
    if (ab.def !== aa.def) {
      return `Определённый и неопределённый артикль не взаимозаменяемы: в переводе «какой-то» → «un/una», без «какой-то» → «el/la». По переводу здесь «${np}».`
    }
    if (ab.number !== aa.number) {
      return `Артикль согласуется в числе с существительным: мн.ч. → «${np}».`
    }
    const noun = nounByToken(nounTok)
    if (noun?.gender) {
      const trap =
        noun.articleGender && noun.articleGender !== noun.gender
          ? ' (ж.р. с ударного «а-» берёт «el»: el agua, el mapa)'
          : ''
      return `Артикль согласуется в роде: «${nounTok}» — ${noun.gender === 'f' ? 'ж.р.' : 'м.р.'}${trap} → «${np}».`
    }
    return `Артикль согласуется с существительным в роде и числе: «${np}».`
  }
  if (QUANT.has(bt) && QUANT.has(at)) {
    return `Количество согласуется с существительным в роде и числе: «${np}» (mucha — ж.р., muchos/muchas — мн.ч.).`
  }
  const ruA = DET_TOKEN_RU[at]
  const ruB = DET_TOKEN_RU[bt]
  if (ruA && ruB) return `«${bt}» — это «${ruB}», а по переводу нужно «${at}» — «${ruA}».`
  if (ruA) {
    return `В переводе есть «${ruA}» — нужен определитель «${at}», а не артикль «${bt}». Артикль рядом с ним не ставится: «${np}».`
  }
  if (ruB) return `Определитель «${bt}» («${ruB}») здесь не подходит — по переводу нужен «${at}»: «${np}».`
  return `Здесь нужен «${at}», а не «${bt}»: «${np}».`
}

/** Замена токена */
function classifySub(bt: string, at: string, a: string[], ai: number, b: string[], bi: number): string | null {
  // le/les ↔ lo/la/… — правило получателя (dar, escribir, decir, gustar)
  if ((IO_SET.has(at) && (IO_SET.has(bt) || DO_SET.has(bt))) || (IO_SET.has(bt) && DO_SET.has(at))) {
    return ioSubHint(bt, at)
  }
  if (isDetToken(bt) && isDetToken(at)) return detSubHint(bt, at, a, ai, b, bi)
  const bRefs = FORMS.get(bt) ?? []
  const aRefs = FORMS.get(at) ?? []
  if (aRefs.length) {
    if (bRefs.length) {
      // Пара «тот же глагол»: приоритет — совпадение по оси (ошибка ЛИЦА,
      // son/es), затем разные оси (ошибка ВРЕМЕНИ, prefieren/preferirán)
      const pairs = bRefs.flatMap((br) => aRefs.map((ar) => ({ br, ar }))).filter(({ br, ar }) => ar.verb.id === br.verb.id)
      if (pairs.length) {
        // Совпадает ОСЬ (время) — ошибка ЛИЦА, пусть даже persons разные;
        // безличные оси (inf/ger/impT…) с совпадающей осью дают одинаковый
        // токен и до этой ветки не доходят
        const sameAxis = pairs.find(({ br, ar }) => ar.axis === br.axis)
        if (sameAxis) {
          const { br, ar } = sameAxis
          const axisNote = ar.axis !== 'pres' ? ` (${AXIS_RU[ar.axis]})` : ''
          return `Форма глагола зависит от того, кто делает: «${at}» — ${PERSON_RU[ar.person!]}${axisNote}. «${bt}» — ${PERSON_RU[br.person!]}. Глагол «${ar.verb.es}» (${ar.verb.ru[0] ?? ''}) согласуется с подлежащим.`
        }
        const { br, ar } = pairs[0]!
        const sameVerbA = aRefs.filter((x) => x.verb.id === ar.verb.id)
        const sameVerbB = bRefs.filter((x) => x.verb.id === br.verb.id)
        return `Время глагола должно совпадать с русским переводом: здесь ${axisReadings(sameVerbA)} — нужна форма «${at}». «${bt}» — это ${axisReadings(sameVerbB)}. Ориентируйся на русский глагол: его время подсказывает испанскую форму.`
      }
      const ar0 = aRefs[0]!
      const br0 = bRefs[0]!
      return `По переводу нужен глагол «${at}» (${ar0.verb.ru[0] ?? ''}), а не «${bt}» (${br0.verb.ru[0] ?? ''}).`
    }
    // Вставленное — не глагольная форма, а по переводу нужен глагол
    const ar0 = aRefs[0]!
    return `По переводу здесь глагол «${at}» (${ar0.verb.ru[0] ?? ''}, ${AXIS_RU[ar0.axis]}).`
  }
  // СЛОВАРНАЯ замена («не то слово»): оба токена известны словарю —
  // объясняем, какое слово нужно и почему вставленное не подходит
  const wa = tokenWord(at)
  const wb = tokenWord(bt)
  if (wa && wb) {
    if (wa.pos === 'preposition' && wb.pos === 'preposition') {
      return `По переводу здесь нужен предлог «${at}» (${PREP_RU[at] ?? wa.ru[0] ?? ''}), а не «${bt}» (${PREP_RU[bt] ?? wb.ru[0] ?? ''}).`
    }
    if (wa.pos === 'verb' && wb.pos !== 'verb') {
      return `«${bt}» (${wb.ru[0] ?? bt}) — ${POS_RU[wb.pos] ?? 'не глагол'}, а по переводу здесь глагол: «${at}» (${wa.ru[0] ?? at}).`
    }
    if (wb.pos === 'verb' && wa.pos !== 'verb') {
      return `«${bt}» — глагол («${wb.ru[0] ?? bt}»), а по переводу здесь ${POS_RU[wa.pos] ?? 'другое слово'}: «${at}» (${wa.ru[0] ?? at}).`
    }
    return `По переводу нужно слово «${at}» (${wa.ru.join(', ')}), а не «${bt}» (${wb.ru.join(', ')}).`
  }
  if (wa) return `По переводу здесь нужно слово «${at}» (${wa.ru.join(', ')}) — «${bt}» не подходит.`
  return null
}

/** Первый следующий токен-существительное (перепрыгивая артикли) */
function nextNoun(a: string[], from: number): Word | undefined {
  for (let j = from; j < a.length; j++) {
    const w = nounByToken(a[j]!)
    if (w) return w
  }
  return undefined
}

/** Вставка (в ответе есть токен, в сборке его нет) */
function classifyIns(at: string, a: string[], ai: number): string | null {
  if (IO_SET.has(at)) {
    return `Не хватает «${at}» (${PRON_RU[at]}) — это получатель действия («кому?»). Он ставится ПЕРЕД глаголом: Le doy el libro — «я даю ему книгу». С dar/escribir/decir получатель обязателен, если в переводе есть «кому».`
  }
  if (ARTICLE_INFO[at]) {
    const info = ARTICLE_INFO[at]!
    const nounTok = a[ai + 1] ?? ''
    const noun = nounByToken(nounTok)
    if (info.def) {
      // gustar: «нравится рис» → Me gusta EL arroz — то, что нравится,
      // подлежащее и несёт артикль (еда вообще); жалоба пользователя
      const prev = ai > 0 ? a[ai - 1] : undefined
      if (prev === 'gusta' || prev === 'gustan') {
        return `То, что нравится, — подлежащее и стоит с артиклем: «${at} ${nounTok}». Me gusta el arroz — «нравится рис» (еда вообще); «Me gusta arroz» — ошибка.`
      }
      const gender = noun?.gender ? ` («${nounTok}» — ${noun.gender === 'f' ? 'ж.р.' : 'м.р.'})` : ''
      return `Существительное в испанском почти не обходится без артикля: нужен «${at} ${nounTok}» — определённый (в переводе нет «какой-то»)${gender}.`
    }
    return `В переводе «какой-то/несколько» — нужен неопределённый артикль: «${at} ${nounTok}».`
  }
  if (DET_TOKEN_RU[at]) {
    return `В переводе есть «${DET_TOKEN_RU[at]}» — нужен определитель «${at}».`
  }
  if (at === 'a') {
    const next = nextNoun(a, ai + 1)
    if (isPersonWord(next)) {
      return 'Перед дополнением-человеком нужен предлог «a»: Veo a la maestra — «вижу учительницу». Перед вещами «a» не ставится.'
    }
    return `Не хватает предлога «a» (${PREP_RU.a}).`
  }
  if (at === 'al' || at === 'del') {
    return `Не хватает «${at}» — это слияние: ${at === 'al' ? 'a + el = al' : 'de + el = del'} («${at} banco»). В испанском a и de всегда сливаются с «el».`
  }
  if (at === 'no') {
    return 'Не хватает «no» — отрицание ставится ПЕРЕД глаголом (и перед le/les): No le doy el libro.'
  }
  if (at === 'que') {
    return 'Нужен «que»: конструкция «hay que + инфинитив» — «надо что-то делать».'
  }
  if (PREP_RU[at]) {
    return `Не хватает предлога «${at}» (${PREP_RU[at]}): испанский глагол часто требует предлог, которого нет в русском.`
  }
  if (SUBJ_SET.has(at)) {
    return `Здесь нужно местоимение «${at}» (${PRON_RU[at] ?? at}): по форме глагола не понять, кто делает — она одинакова для él/ella/usted.`
  }
  const vRefs = FORMS.get(at) ?? []
  if (vRefs.length) {
    const v0 = vRefs[0]!
    return `Пропущен глагол: «${at}» (${v0.verb.ru[0] ?? ''}, ${AXIS_RU[v0.axis]}). В испанском предложении глагол обязателен.`
  }
  // Словарный fallback: пропущено известное слово (существительное,
  // прилагательное, наречие…) — раньше возвращался null и показывался
  // общий tip вместо объяснения КОНКРЕТНОЙ ошибки
  const w = tokenWord(at)
  if (w) {
    if (w.pos === 'noun') {
      return `Пропущено существительное «${at}» (${w.ru.join(', ')}): в переводе есть «${w.ru[0]}» — во фразе это слово должно стоять.`
    }
    if (w.pos === 'adjective') {
      return `Пропущено прилагательное «${at}» (${w.ru.join(', ')}): в переводе есть «${w.ru[0]}». Прилагательное ставится ПОСЛЕ существительного и согласуется с ним в роде и числе.`
    }
    return `Пропущено слово «${at}» (${w.ru.join(', ')}): в переводе есть «${w.ru[0]}».`
  }
  return null
}

/** Лишний токен (в сборке есть, в ответе нет) */
function classifyDel(bt: string, b: string[], bi: number): string | null {
  if (IO_SET.has(bt)) {
    return `«${bt}» (${PRON_RU[bt]}) — только когда есть получатель («кому?»). В этой фразе получателя нет — местоимение лишнее.`
  }
  if (SUBJ_SET.has(bt)) {
    return 'Местоимение-подлежащее обычно опускают: форма глагола сама говорит, кто делает — «(Yo) tengo un gato». В этом задании фраза собирается без него.'
  }
  if (bt === 'a') {
    return 'Личное «a» нужно только перед людьми: Veo a la maestra, но Veo la película. Здесь дополнение — не человек.'
  }
  if (bt === 'no') {
    return 'Здесь отрицание не нужно — перевод утвердительный. «no» ставится только перед глаголом в отрицании.'
  }
  if (ARTICLE_INFO[bt]) {
    const prev = bi > 0 ? b[bi - 1] : undefined
    const nextTok = b[bi + 1] ?? ''
    const nounTok = nextTok
    if (isDetToken(nextTok)) {
      // «la mi casa» — артикль рядом с другим определителем не ставится
      return `Артикль не ставится рядом с другим определителем: «${nextTok}» (${DET_TOKEN_RU[nextTok] ?? 'определитель'}) уже определяет существительное. «mi casa», не «la mi casa».`
    }
    if (prev === 'hay') {
      return 'После «hay» неисчисляемое стоит без артикля: Hay agua, Hay ropa, Hay comida. Артикль — только со счётными: Hay una idea.'
    }
    if (prev === 'sin') return 'После «sin» артикля нет: sin azúcar — «без сахара».'
    const noun = nounByToken(nounTok)
    if (noun && noun.id === 'n-casa' && prev === 'en') {
      return '«En casa» — устойчивое выражение («дома») — без артикля.'
    }
    if (noun && bareAllowed(noun, 'sg')) {
      return `«${nounTok}» здесь без артикля: речь о веществе/понятии в целом, не о конкретном (Tengo ropa, Como pan, Hablo español).`
    }
    return 'Здесь артикль не нужен: перевод говорит о предмете вообще (вещество, язык, класс), а не о конкретном.'
  }
  if (DET_TOKEN_RU[bt]) {
    return `Определитель «${bt}» (${DET_TOKEN_RU[bt]}) здесь лишний — в переводе нет «${DET_TOKEN_RU[bt]}».`
  }
  // Лишняя форма глагола: действие собрано, но в переводе его нет
  // («Tengo que iré» → лишнее «iré») — раньше падало в словарный fallback
  const bVerb = FORMS.get(bt) ?? []
  if (bVerb.length) {
    const b0 = bVerb[0]!
    return `«${bt}» — форма глагола «${b0.verb.es}» (${b0.verb.ru[0] ?? ''}, ${AXIS_RU[b0.axis]}): по переводу этого действия здесь нет, оно лишнее.`
  }
  // Словарный fallback: лишнее известное слово («не то слово вставлено»)
  const w = tokenWord(bt)
  if (w) {
    return `Слово «${bt}» (${w.ru.join(', ')}) здесь лишнее: в переводе его нет.`
  }
  return null
}

/** Контракции проверяются до выравнивания: «a el» ломает выравнивание */
function contractionHint(b: string[], answer: string[]): string | null {
  for (let i = 0; i < b.length - 1; i++) {
    const cur = b[i]!
    const next = b[i + 1]!
    if ((cur === 'a' || cur === 'de') && next === 'el') {
      const fused = cur === 'a' ? 'al' : 'del'
      if (!answer.includes(fused)) continue // слияния здесь не ожидается — дальше разберёт выравнивание
      return `Предлог всегда сливается с артиклем «el»: ${cur} + el = ${fused} (${fused} banco — «${cur === 'a' ? 'к банку' : 'из банка'}»). «${cur} el» в испанском не бывает.`
    }
  }
  return null
}

const ORDER_HINT =
  'Слова все верные, но порядок другой. В испанском: кто? → что делает? → что? Отрицание «no» и местоимение-получатель (le/les) ставятся ПЕРЕД глаголом: No le doy el libro.'

// ============================================================
// Главный вход
// ============================================================

/**
 * Целевая подсказка по разнице собранной фразы и ответа.
 *
 * built — токены пользователя, answer — правильный ответ (с
 * заглавными — нормализуются), altAnswers — допустимые варианты без
 * подлежащего-местоимения. Возвращает текст подсказки про КОНКРЕТНОЕ
 * правило или null, если ошибка не однозначная (несколько правок,
 * словарная ошибка) — тогда показывается общий tip шаблона.
 */
export function targetedHint(
  built: string[],
  answer: string[],
  altAnswers?: string[],
): string | null {
  const b = built.map((s) => s.trim().toLowerCase()).filter(Boolean)
  const answers: string[][] = [
    answer.map((s) => s.trim().toLowerCase()).filter(Boolean),
    ...(altAnswers ?? []).map((s) =>
      s
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean),
    ),
  ]
  if (b.length === 0 || answers[0]!.length === 0) return null

  // Точное совпадение (регистр/пробелы) — подсказка не нужна
  if (answers.some((a) => a.join(' ') === b.join(' '))) return null

  // Контракция — до выравнивания (a el = 2 токена против al)
  const contraction = contractionHint(b, answers[0]!)
  if (contraction) return contraction

  // Перестановка: слова те же, порядок другой
  if (answers.some((a) => sameMultiset(b, a))) return ORDER_HINT

  // Однозначная правка: сравниваем с ответом и с альтернативами,
  // берём ту версию, где правка минимальна
  let best: { dist: number; hint: string | null } | null = null
  for (const a of answers) {
    const { dist, ops } = editScript(b, a)
    let hint: string | null = null
    if (dist <= 1 && ops.length === 1) {
      const op = ops[0]!
      hint =
        op.kind === 'sub'
          ? classifySub(b[op.bi!]!, a[op.ai!]!, a, op.ai!, b, op.bi!)
          : op.kind === 'ins'
            ? classifyIns(a[op.ai!]!, a, op.ai!)
            : classifyDel(b[op.bi!]!, b, op.bi!)
    }
    if (!best || dist < best.dist || (dist === best.dist && hint && !best.hint)) {
      best = { dist, hint }
    }
    if (best.hint && best.dist <= 1) break
  }
  return best && best.dist <= 1 ? best.hint : null
}

// ============================================================
// Тип ошибки (сводный план, слой C): ErrorKind для errorRules —
// микро-объяснений конкретного шаблона. Классификация по той же
// разнице «собранное ↔ ответ», что и targetedHint, но грубее:
// порядок / форма глагола / артикль / не то слово.
// ============================================================

/**
 * Определить тип ошибки сборки. Совпадение с ответом или альтернативой
 * → 'other' (ошибки нет); слова те же, порядок другой → 'wrongOrder';
 * одна замена: форма глагола → 'wrongVerbForm', артикль → 'wrongArticle',
 * остальное → 'wrongWord'; несколько правок → 'wrongWord'.
 */
export function detectErrorKind(
  built: string[],
  answer: string[],
  altAnswers?: string[],
): import('./schema').ErrorKind {
  const b = built.map((s) => s.trim().toLowerCase()).filter(Boolean)
  const answers: string[][] = [
    answer.map((s) => s.trim().toLowerCase()).filter(Boolean),
    ...(altAnswers ?? []).map((s) =>
      s
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean),
    ),
  ]
  if (b.length === 0 || answers[0]!.length === 0) return 'other'
  if (answers.some((a) => a.join(' ') === b.join(' '))) return 'other'
  // Перестановка: слова те же, порядок другой
  if (answers.some((a) => sameMultiset(b, a))) return 'wrongOrder'
  // Одна замена — классифицируем по ТОМУ (верному) токену:
  // ser↔estar — форма глагола, un↔la — артикль, остальное — слово
  for (const a of answers) {
    const { dist, ops } = editScript(b, a)
    if (dist === 1 && ops.length === 1 && ops[0]!.kind === 'sub') {
      const at = a[ops[0]!.ai!]!
      if (ARTICLE_INFO[at]) return 'wrongArticle'
      const w = tokenWord(at)
      if (w?.pos === 'verb') return 'wrongVerbForm'
      return 'wrongWord'
    }
  }
  return 'wrongWord'
}
