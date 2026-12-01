// check-indefinite.mjs — аудит НЕОПРЕДЕЛЁННОГО артикля (un/una/unos/unas):
// ищем места, где испанский поставил бы артикль не так, как носитель.
//
// Фокус:
//  N1  отрицание + un/una: «No tengo un coche» → носитель: «No tengo coche»
//  N2  hay/unos-unas с неисчисляемыми и generic-мн.ч.
//  N3  ser + un/una + профессия (повтор R5, но с контекстом)
//  N4  un/una с неопределённым значением, где голая форма идиоматичнее
//      (напр. «Busco un trabajo» ок, «Necesito un tiempo» — нет)
//  N5  сводка: какие шаблоны вообще генерируют un/una и сколько фраз
//
// Запуск: npx vite-node scripts/check-indefinite.mjs
import { allTemplates } from '../shared/phrases/templates.ts'
import { walkFills, templateReady } from '../shared/phrases/engine.ts'
import { ALL_WORDS } from '../shared/data/words/index.ts'

const known = new Set(ALL_WORDS.map((w) => w.id))
const INDEF = /\b(un|una|unos|unas)\b/

// Существительное по форме (для N2/N4)
const nounByForm = new Map()
for (const w of ALL_WORDS) {
  if (w.pos !== 'noun') continue
  nounByForm.set(w.es.toLowerCase(), w)
  if (w.nounPlural) nounByForm.set(w.nounPlural.toLowerCase(), w)
}

/** N1: отрицание + неопределённый артикль (No tengo un coche) */
function checkNegIndef(es) {
  const t = es.toLowerCase().replace(/[¿?¡!.]/g, '')
  const w = t.split(/\s+/)
  const out = []
  for (let i = 1; i < w.length; i++) {
    if (w[i - 1] !== 'no') continue
    // «no un/una …» сразу после глагола-скрипки: рамка отрицания не валидна,
    // нас интересует «No + V + un …» — смотрим на окно: no V un X
    if (INDEF.test(w[i + 1] ?? '') || INDEF.test(w[i] ?? '')) {
      const seg = w.slice(Math.max(0, i - 2), i + 3).join(' ')
      if (/^no\s+\S+\s+(un|una|unos|unas)\b/.test(seg)) out.push(seg)
    }
  }
  return out
}

/** N2: hay + unos/unas и hay + un/una + неисчисляемое */
function checkHay(es) {
  const t = es.toLowerCase().replace(/[¿?¡!.]/g, '')
  const out = []
  const m = t.match(/\b(hay|no hay)\s+(un|una|unos|unas)\s+(\S+)/)
  if (m) {
    const nounW = nounByForm.get(m[3])
    if (nounW && nounW.nounClass !== 'food' && nounW.nounClass !== 'drink' &&
        !['persona', 'hombre', 'mujer', 'problema', 'pregunta', 'idea', 'libro'].includes(m[3])) {
      out.push(`${m[1]} ${m[2]} ${m[3]}`)
    }
  }
  return out
}

const perTemplate = new Map() // t.id → [{es, ru, kind, flags}]
let total = 0, withIndef = 0
const flags = { N1: [], N2: [], N3: [] }

for (const t of allTemplates()) {
  if (!templateReady(t, known)) continue
  const bucket = []
  walkFills(t, known, (fill, kind) => {
    total++
    const es = t.render(fill, kind)
    if (!es || !INDEF.test(es)) return
    withIndef++
    const ru = t.ru(fill, kind)
    const fl = []
    for (const d of checkNegIndef(es)) fl.push('N1 ' + d)
    for (const d of checkHay(es)) fl.push('N2 ' + d)
    if (/\b(soy|eres|es|somos|son)\s+(un|una|unos|unas)\b/i.test(es)) fl.push('N3 ser+артикль')
    bucket.push({ es, ru, kind, flags: fl })
    for (const f of fl) {
      const key = f.split(/\s+/)[0]
      const tgt = flags[key]
      if (tgt && tgt.length < 40 && !tgt.some((x) => x.includes(es))) tgt.push(`${es}  —  ${ru}  [${t.id}/${kind}] ${f}`)
    }
  }, { maxLeaves: 60_000 })
  if (bucket.length) perTemplate.set(t.id, bucket)
}

console.log(`фраз: ${total}, с un/una/unos/unas: ${withIndef}`)

console.log('\n=== N1: отрицание + неопределённый артикль ===')
console.log(flags.N1.length ? flags.N1.join('\n') : 'нет')
console.log('\n=== N2: hay + un/una (сомнительные существительные) ===')
console.log(flags.N2.length ? flags.N2.join('\n') : 'нет')
console.log('\n=== N3: ser + un/una ===')
console.log(flags.N3.length ? flags.N3.join('\n') : 'нет')

console.log('\n=== по шаблонам: сколько фраз с un/una (топ-30) ===')
const rows = [...perTemplate.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 30)
for (const [id, list] of rows) console.log(`${id}: ${list.length}`)
