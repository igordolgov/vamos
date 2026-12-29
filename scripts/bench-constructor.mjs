// ============================================================
// scripts/bench-constructor.mjs — стоимость «Конструктора»:
// пересчёт пулов/плиток/целей при каждом ответе (known меняется —
// computeds invalidated). Запуск: bun scripts/bench-constructor.mjs
// ============================================================
import { performance } from 'node:perf_hooks'
import { emptyProgress } from '../shared/types'
import { constructorPools, countOfKind, goalPool, kindForType } from '../shared/phrases/constructor'
import { enumerateTemplate } from '../shared/phrases/engine'
import { ALL_WORDS } from '../shared/data/words'

const fmt = (ms) => (ms >= 100 ? Math.round(ms) + ' ms' : ms >= 10 ? ms.toFixed(1) + ' ms' : ms.toFixed(2) + ' ms')
const time = (fn) => { const t0 = performance.now(); const r = fn(); return [performance.now() - t0, r] }

const p = emptyProgress()
for (const id of ALL_WORDS.slice(0, 140).map((w) => w.id)) p.words[id] = { correct: 3, wrong: 1, knownAt: 1e12 }
const known = new Set(ALL_WORDS.slice(0, 140).map((w) => w.id))

// 1. Пересчёт пулов (каждый ответ в дрилле цели меняет known → пулы считаются заново)
const [poolsMs, pools] = time(() => constructorPools('a2', known))
console.log('constructorPools (a2, 140 слов):', fmt(poolsMs), `— statement:${pools.statement.length} question:${pools.question.length} negative:${pools.negative.length}`)

// 2. Повторный (низкоуровневые кеши тёплые — как в живой сессии после первых ответов)
const [pools2] = time(() => constructorPools('a2', known))
console.log('constructorPools повторно:', fmt(pools2))

// 3. Плитки: countOfKind на каждый шаблон пула (экран 2)
const [tilesMs] = time(() => {
  let n = 0
  for (const tpl of pools.statement) n += countOfKind(tpl, known, kindForType(tpl, 'statement') ?? 'aff')
  return n
})
console.log('countOfKind по пулу statement ×' + pools.statement.length + ':', fmt(tilesMs))

// 4. Карта целей
const playable = [...pools.statement, ...pools.question, ...pools.negative]
const [goalsMs, goals] = time(() => goalPool(playable))
console.log('goalPool (×' + playable.length + '):', fmt(goalsMs), `— целей: ${goals.length}`)

// 5. Список фраз шаблона (экран 3, страница 20)
const tpl = pools.statement[0]
const [listMs] = time(() => enumerateTemplate(tpl, known, 0, 20))
console.log('enumerateTemplate первая страница:', fmt(listMs))
