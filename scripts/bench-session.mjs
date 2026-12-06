// ============================================================
// scripts/bench-session.mjs — стоимость шага практики:
// makeExercise (× 10 упражнений) и recordAnswer/achievements.
// Запуск: bun scripts/bench-session.mjs
// ============================================================
import { performance } from 'node:perf_hooks'
import { emptyProgress } from '../shared/types'
import { makeExercise, hasPracticeMaterial } from '../shared/practice'
import { recordAnswer } from '../shared/practice'
import { evaluateAchievements } from '../shared/achievements'
import { ALL_WORDS } from '../shared/data/words'

const p = emptyProgress()
const knownIds = ALL_WORDS.slice(0, 120).map((w) => w.id)
for (const id of knownIds) p.words[id] = { correct: 3, wrong: 1, knownAt: 1e12 }
for (const id of ALL_WORDS.slice(120, 140).map((w) => w.id)) p.words[id] = { correct: 1, wrong: 2 }

console.log('hasPracticeMaterial:', hasPracticeMaterial(p))

// Сессия: 10 упражнений «выбор» + «сборка» + «микс»
for (const kind of ['choice', 'build', 'active', 'audio']) {
  const t0 = performance.now()
  let made = 0
  for (let i = 0; i < 20; i++) {
    const ex = makeExercise(kind, p, Math.random, {})
    if (ex) made++
  }
  console.log(`makeExercise ${kind.padEnd(7)} × 20:`, (performance.now() - t0).toFixed(1) + ' ms', `(${made} собрано)`)
}

// Ответ: recordAnswer + evaluateAchievements
import { starExercise } from '../shared/progress-core'
const ex = makeExercise('choice', p, Math.random, {})
if (ex) {
  const p2 = JSON.parse(JSON.stringify(p))
  const t0 = performance.now()
  recordAnswer(p2, ex, true, Date.now())
  const t1 = performance.now()
  evaluateAchievements(p2, Date.now())
  const t2 = performance.now()
  console.log('recordAnswer:', (t1 - t0).toFixed(2) + ' ms; evaluateAchievements:', (t2 - t1).toFixed(2) + ' ms')
}
