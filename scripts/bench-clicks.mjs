// ============================================================
// scripts/bench-clicks.mjs — стоимость путей НАЖАТИЙ (запрос
// пользователя: «проверь программу на тормоза при нажатии на
// кнопки, панели»): каждый замер — то, что выполняется в
// обработчике клика/ответа. Запуск: bun scripts/bench-clicks.mjs
// ============================================================
import { performance } from 'node:perf_hooks'
import { emptyProgress } from '../shared/types'
import { makeExercise, hasPracticeMaterial } from '../shared/practice'
import { recordAnswer } from '../shared/practice'
import { evaluateAchievements, achievementContext } from '../shared/achievements'
import { phraseStats } from '../shared/stats'
import { ALL_WORDS } from '../shared/data/words'

const fmt = (ms) => (ms >= 100 ? Math.round(ms) + ' ms' : ms >= 10 ? ms.toFixed(1) + ' ms' : ms.toFixed(2) + ' ms')
const time = (fn) => { const t0 = performance.now(); const r = fn(); return [performance.now() - t0, r] }

// Прогресс пользователя ~урока 40: 140 известных, 30 в процессе,
// 100 практиканных фраз (SM-2), 30 дней серии
const p = emptyProgress()
for (const id of ALL_WORDS.slice(0, 140).map((w) => w.id)) p.words[id] = { correct: 3, wrong: 1, knownAt: 1e12 }
for (const id of ALL_WORDS.slice(140, 170).map((w) => w.id)) p.words[id] = { correct: 1, wrong: 2 }
for (let i = 0; i < 100; i++) p.phrases['phrase-' + i] = { practiced: 2, correct: 2, at: 1e12 }
p.streakDates = Array.from({ length: 30 }, (_, i) => '2026-12-' + String((i % 28) + 1).padStart(2, '0'))

console.log('слов в словаре:', ALL_WORDS.length, '| известных:', Object.values(p.words).filter(w => w.knownAt).length)

// 1. ГЕНЕРАЦИЯ упражнений (клик «Дальше»)
for (const kind of ['choice', 'build', 'active', 'audio']) {
  const [dt] = time(() => { for (let i = 0; i < 20; i++) makeExercise(kind, p, Math.random, {}) })
  console.log(`makeExercise ${kind.padEnd(8)} × 20:`, fmt(dt), `(${fmt(dt / 20)}/упражн.)`)
}
// фразы к повторению: фильтр всех шаблонов countTemplate на КАЖДЫЙ вызов
{
  const pr = JSON.parse(JSON.stringify(p))
  pr.phraseReviews = {}
  let n = 0
  for (let i = 0; i < 20; i++) {
    const ex = makeExercise('build', pr, Math.random, {})
    if (ex) { pr.phraseReviews[ex.phraseKey] = { nextReview: Date.now() - 1000, ease: 2.5, reps: 1, lapses: 0 }; n++ }
  }
  const [dt] = time(() => { for (let i = 0; i < 20; i++) makeExercise('build', pr, Math.random, { phraseReview: true }) })
  console.log(`makeExercise phraseReview × 20:`, fmt(dt), `(${fmt(dt / 20)}/упражн., ${n} ключей)`)
}

// 2. ОТВЕТ (клик «Проверить» → applyAnswer)
const ex = makeExercise('choice', p, Math.random, {})
{
  const [clone] = time(() => JSON.parse(JSON.stringify(p)))
  console.log('JSON-клон прогресса (на каждый ответ):', fmt(clone))
  const p2 = JSON.parse(JSON.stringify(p))
  const [ra] = time(() => recordAnswer(p2, ex, true, Date.now()))
  console.log('recordAnswer:', fmt(ra))
  // контекст достижений с ТЁПЛЫМ кешем phraseStats (обычный ответ)
  let warm = 0
  achievementContext(p2); warm = 0
  const [ctxWarm] = time(() => { for (let i = 0; i < 5; i++) achievementContext(p2) })
  console.log('achievementContext (тёплый кеш) × 5:', fmt(ctxWarm), `(${fmt(ctxWarm / 5)}/вызов)`)
  const [ach] = time(() => evaluateAchievements(p2, Date.now()))
  console.log('evaluateAchievements (тёплый):', fmt(ach))
  // промах кеша: новое выученное слово меняет состав известных
  const p3 = JSON.parse(JSON.stringify(p))
  const newWord = ALL_WORDS[170]
  p3.words[newWord.id] = { correct: 2, wrong: 0 }
  const [miss] = time(() => achievementContext(p3))
  console.log('achievementContext (новое слово — промах кеша phraseStats):', fmt(miss))
}

