// verify-carry-tie.mjs — проверка согласования числа переносимого
// дополнения (vamos): отсутствие «отцы несут одну ручку», консистентность
// countTemplate с перечислением (малый и средний словари), точность
// gainsTemplate.
import { allTemplates } from '../shared/phrases/templates.ts'
import {
  countTemplate,
  enumerateTemplate,
  gainsTemplate,
  sampleFill,
  walkFills,
} from '../shared/phrases/engine.ts'
import { ALL_WORDS } from '../shared/data/words/index.ts'

const ALL = new Set(ALL_WORDS.map((w) => w.id))
const T = (id) => allTemplates().find((t) => t.id === id)
const CARRY = new Set(['n-llave', 'n-telefono', 'n-libro', 'n-pluma', 'n-lapiz', 'n-computadora', 'n-carta'])
const lessons = (n) => new Set(ALL_WORDS.filter((w) => w.lesson <= n).map((w) => w.id))

let fails = 0
const fail = (msg) => { fails++; console.error('FAIL:', msg) }
const ok = (msg) => console.log('ok:', msg)

// 1. Полные заливки (walkFills): нет «pl-подлежащее + sg-переносимое»
for (const id of ['t-noun-v-do', 't-pron-v-do', 't-pron-v-do-adj', 't-pron-estar-gerund']) {
  const t = T(id)
  let bad = 0, tiePl = 0
  walkFills(t, ALL, (fill) => {
    const v = fill.v
    const oN = fill['o#noun']
    if (!v || !oN) return
    if (v.id !== 'v-llevar' || !CARRY.has(oN.id)) return
    const sNum = fill['s#num'] ?? (fill.s && fill.s.pronoun ? fill.s.pronoun.impliedNumber : null)
    if (sNum === 'pl') {
      if (fill['o#num'] !== 'pl') bad++
      else tiePl++
    }
  }, { maxLeaves: 200_000 })
  if (bad > 0) fail(`${id}: ${bad} заливок с pl-подлежащим и sg-переносимым`)
  else ok(`${id}: нет pl+sg переносимого (pl-согласованных заливок в сэмпле: ${tiePl})`)
}

// 2. Точные перечисления на МАЛОМ синтетическом словаре
const small = new Set([
  'p-yo', 'p-ellos', 'p-usted', 'p-el', 'p-ella', 'p-nosotros',
  'n-padre', 'n-amigo', 'n-mujer',
  'v-llevar', 'v-buscar', 'v-comer', 'v-tener', 'v-limpiar', 'v-recordar',
  'n-telefono', 'n-pluma', 'n-dinero', 'n-camisa', 'n-libro', 'n-comida', 'n-casa',
  'd-el', 'd-la', 'd-los', 'd-las', 'd-un', 'd-una', 'd-unos', 'd-unas',
  'd-ese', 'p-mi', 'p-su', 'a-nuevo', 'v-estar', 'cstr-estar-gerundio',
])
for (const id of ['t-noun-v-do', 't-pron-v-do', 't-pron-v-do-adj', 't-pron-estar-gerund']) {
  const t = T(id)
  const n = countTemplate(t, small)
  const { phrases, total } = enumerateTemplate(t, small, 0, 1_000_000)
  if (n !== total || total !== phrases.length) fail(`${id}[small]: count=${n} total=${total} len=${phrases.length}`)
  else ok(`${id}[small]: count==total==len=${n}`)
  if (n === 0) fail(`${id}[small]: пусто — словарь не годится`)
}

function allFills(id, known) {
  const t = T(id)
  const out = []
  enumerateTemplate(t, known, 0, 1_000_000).phrases.forEach((p) => out.push(p))
  return out
}

// t-noun-v-do (подлежащее-существительное)
{
  const ps = allFills('t-noun-v-do', small)
  const bad = ps.filter((p) => /padres llevan (no )?(ese|el|un|mi) (teléfono|pluma|libro)\b/.test(p.es) || /amigos llevan (no )?(ese|el|un|mi) (teléfono|pluma|libro)\b/.test(p.es))
  if (bad.length) fail(`t-noun-v-do: ед. переносимое при мн. подлежащем: ${bad.slice(0, 3).map((p) => p.es).join('; ')}`)
  else ok('t-noun-v-do: нет «Sus padres llevan ese bolígrafo»-класса')
  if (ps.some((p) => /padres llevan (no )?(esos|los|unos|mis) (teléfonos|plumas|libros)\b/.test(p.es))) ok('t-noun-v-do: «Sus padres llevan esos bolígrafos»-класс собирается')
  else fail('t-noun-v-do: нет мн. переносимого при мн. подлежащем')
  // dinero (масса) и camisa (форма) остаются в ед.ч.
  if (ps.some((p) => /llevan (no )?el dinero/.test(p.es))) ok('t-noun-v-do: dinero не согласуется (масса)')
  else fail('t-noun-v-do: пропало «llevan el dinero»')
  if (ps.some((p) => /llevan (no )?la camisa/.test(p.es))) ok('t-noun-v-do: camisa не согласуется (форма на всех)')
  else fail('t-noun-v-do: пропало «llevan la camisa»')
  // RU: «носить с собой» + мн.ч. существительного
  const ruPl = ps.filter((p) => /носят с собой/.test(p.ru) && (p.ru.includes(' ручки') || p.ru.includes(' телефоны') || p.ru.includes(' книги')))
  if (ruPl.length) ok(`t-noun-v-do RU: «${ruPl[0].es}» → «${ruPl[0].ru}»`)
  else fail('t-noun-v-do RU: нет «носят с собой» с мн. переносимым')
  if (ps.some((p) => /носят (ту|ту самую|какую-то) ручку/.test(p.ru))) fail('t-noun-v-do RU: осталось «носят ручку» (ед. при мн. подлежащем)')
  else ok('t-noun-v-do RU: «носят ручку» отсутствует')
  // ед. подлежащее — ед. переносимое, «носит с собой»
  if (ps.some((p) => /носит с собой/.test(p.ru) && p.ru.includes(' телефон'))) ok('t-noun-v-do RU: ед. — «носит с собой телефон»')
  else fail('t-noun-v-do RU: нет «носит с собой» при ед. подлежащем')
}

// t-pron-v-do (местоимение-подлежащее)
{
  const ps = allFills('t-pron-v-do', small)
  const bad = ps.filter((p) => /^(Ellos|Ellas|Nosotros|Ustedes) (no )?llevan (el|un|ese|mi) (teléfono|pluma|libro)\b/.test(p.es))
  if (bad.length) fail(`t-pron-v-do: ${bad.slice(0, 3).map((p) => p.es).join('; ')}`)
  else ok('t-pron-v-do: нет «Ellos llevan el teléfono»-класса')
  if (ps.some((p) => p.es === 'Ellos llevan los teléfonos')) ok('t-pron-v-do: «Ellos llevan los teléfonos»')
  else fail('t-pron-v-do: нет «Ellos llevan los teléfonos»')
  if (ps.some((p) => /llevan (no )?el dinero/.test(p.es))) ok('t-pron-v-do: dinero не согласуется')
  else fail('t-pron-v-do: пропало «Ellos llevan el dinero»')
  if (ps.some((p) => p.es === 'Yo llevo el teléfono')) ok('t-pron-v-do: «Yo llevo el teléfono»')
  else fail('t-pron-v-do: пропало «Yo llevo el teléfono»')
  if (ps.some((p) => /носят с собой .* телефоны/.test(p.ru))) ok('t-pron-v-do RU: «Они носят с собой … телефоны»')
  else fail('t-pron-v-do RU: нет мн. «носят с собой телефоны»')
}

// t-pron-estar-gerund
{
  const ps = allFills('t-pron-estar-gerund', small)
  const bad = ps.filter((p) => /^(Ellos|Ellas|Nosotros|Ustedes) están llevando (el|un|ese|mi) (teléfono|pluma|libro)\b/.test(p.es))
  if (bad.length) fail(`t-pron-estar-gerund: ${bad.slice(0, 3).map((p) => p.es).join('; ')}`)
  else ok('t-pron-estar-gerund: нет ед. переносимого при pl-подлежащем')
  if (ps.some((p) => /están llevando los teléfonos/.test(p.es))) ok('t-pron-estar-gerund: «Están llevando los teléfonos»')
  else fail('t-pron-estar-gerund: нет мн.')
  if (ps.some((p) => /несут .* телефоны/.test(p.ru))) ok('t-pron-estar-gerund RU: «несут (сейчас) телефоны»')
  else fail('t-pron-estar-gerund RU: нет «несут … телефоны»')
}

// 3. Средний словарь: count == enumerate полностью
for (const id of ['t-noun-v-do', 't-pron-v-do', 't-pron-v-do-adj', 't-pron-estar-gerund']) {
  for (const n of [6, 8, 10, 12, 14, 16]) {
    const known = lessons(n)
    const t = T(id)
    const c = countTemplate(t, known)
    if (c === 0 || c > 400_000) continue
    const { phrases, total } = enumerateTemplate(t, known, 0, 500_000)
    if (c !== total || total !== phrases.length) fail(`${id}[lessons≤${n}]: count=${c} total=${total} len=${phrases.length}`)
    else ok(`${id}[lessons≤${n}]: count==enumerate=${c}`)
    break
  }
}

// 4. Прирост = прямая дельта (шаблоны с согласованием)
const base = lessons(16)
for (const id of ['t-noun-v-do', 't-pron-v-do']) {
  const t = T(id)
  const gains = gainsTemplate(t, base)
  for (const wid of ['n-pluma', 'n-libro', 'v-llevar', 'n-mesa', 'd-el', 'a-blanco', 'p-ellos', 'p-yo', 'p-mi', 'n-padre']) {
    if (!ALL_WORDS.some((x) => x.id === wid)) continue
    const ext = new Set([...base, wid])
    const direct = countTemplate(t, ext) - countTemplate(t, base)
    const g = gains.get(wid) ?? 0
    if (g !== direct) fail(`${id} gains(${wid})=${g} != direct=${direct}`)
  }
  ok(`${id}: gains совпадают с прямой дельтой`)
}

// 5. Общий итог по словарю
let total = 0
for (const t of allTemplates()) total += countTemplate(t, ALL)
ok(`всего фраз по словарю: ${total.toLocaleString('ru-RU')}`)

// 6. sampleFill не даёт плохих заливок
let badSample = 0
for (let i = 0; i < 3000; i++) {
  for (const id of ['t-noun-v-do', 't-pron-v-do', 't-pron-estar-gerund']) {
    const fill = sampleFill(T(id), ALL)
    if (!fill) continue
    const v = fill.v
    const oN = fill['o#noun']
    if (v.id === 'v-llevar' && CARRY.has(oN.id)) {
      const sNum = fill['s#num'] ?? (fill.s && fill.s.pronoun ? fill.s.pronoun.impliedNumber : null)
      if (sNum === 'pl' && fill['o#num'] !== 'pl') badSample++
    }
  }
}
if (badSample) fail(`sampleFill: ${badSample} плохих заливок`)
else ok('sampleFill: 3000 × 3 шаблонов без pl+sg')

console.log(fails === 0 ? 'ALL CHECKS PASSED' : `FAILURES: ${fails}`)
process.exit(fails === 0 ? 0 : 1)
