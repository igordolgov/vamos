// ============================================================
// scripts/bench-gains.mjs — где именно теряется время в gains.
// Запуск: bun scripts/bench-gains.mjs
// ============================================================
import { performance } from 'node:perf_hooks'
import { emptyProgress } from '../shared/types'
import { gainsTemplate, templateReady } from '../shared/phrases/engine'
import { allTemplates } from '../shared/phrases/templates'
import { ALL_WORDS } from '../shared/data/words'

const p = emptyProgress()
const knownIds = ALL_WORDS.slice(0, 120).map((w) => w.id)
for (const id of knownIds) p.words[id] = { correct: 3, wrong: 1, knownAt: 1e12 }
const known = new Set(knownIds)

const templates = allTemplates()
console.log('шаблонов всего:', templates.length)

const rows = []
for (const t of templates) {
  if (!templateReady(t, known)) continue
  const t0 = performance.now()
  const g = gainsTemplate(t, known)
  const dt = performance.now() - t0
  rows.push({ id: t.id, dt, gains: g.size })
}
console.log('ready-шаблонов:', rows.length)
rows.sort((a, b) => b.dt - a.dt)
console.log('\nТоп-12 самых дорогих gainsTemplate:')
for (const r of rows.slice(0, 12)) console.log(r.id.padEnd(26), r.dt.toFixed(1) + ' ms', 'gains:', r.gains)
const total = rows.reduce((s, r) => s + r.dt, 0)
const top = rows.slice(0, 5).reduce((s, r) => s + r.dt, 0)
console.log('\nсуммарно gains:', total.toFixed(1) + ' ms, из них топ-5:', top.toFixed(1) + ' ms')

// Для сравнения: countTemplate по всем шаблонам (phraseStats)
const t0 = performance.now()
let totalPhrases = 0
for (const t of templates) totalPhrases += countTemplate(t, known)
console.log('countTemplate по всем (phraseStats):', (performance.now() - t0).toFixed(1) + ' ms', 'фраз:', totalPhrases)
