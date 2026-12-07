// Замер времени сборки индекса переводчика мыслей (подбор maxLeaves/passes)
import { buildThoughtIndex, searchThought } from '../shared/thought-search.ts'

const cfgs = [
  { maxLeaves: 96, passes: 8 },
  { maxLeaves: 120, passes: 12 },
  { maxLeaves: 144, passes: 16 },
]

for (const cfg of cfgs) {
  const t0 = performance.now()
  const index = buildThoughtIndex(cfg)
  const dt = ((performance.now() - t0) / 1000).toFixed(2)
  const t1 = performance.now()
  const hits = searchThought(index, 'я хочу воду')
  const st = ((performance.now() - t1) / 1000).toFixed(2)
  const q2t = performance.now()
  searchThought(index, 'где банк')
  const q2 = ((performance.now() - q2t) / 1000).toFixed(2)
  const q3t = performance.now()
  searchThought(index, 'хачу воду')
  const q3 = ((performance.now() - q3t) / 1000).toFixed(2)
  const uniqFam = new Set(hits.map((h) => h.family ?? '-')).size
  console.log(
    `cfg=${JSON.stringify(cfg)} phrases=${index.phrases.length} build=${dt}s ` +
      `search(хочу воду)=${st}s hits=${hits.length} uniqFam=${uniqFam} search(где банк)=${q2}s ` +
      `search(хачу воду)=${q3}s`,
  )
}
