// ============================================================
// scripts/bench-perf.mjs — замер тяжёлых функций статистики.
// Симулирует прогресс среднестатистического пользователя
// (~120 выученных слов) и меряет, сколько занимает то, что
// страницы делают при монтировании и после каждого ответа.
// Запуск: bun scripts/bench-perf.mjs
// ============================================================
import { performance } from 'node:perf_hooks'
import { emptyProgress } from '../shared/types'
import { starWord } from '../shared/progress-core'
import {
  knownSet,
  phraseStats,
  opportunities,
  opportunityFor,
  unlockKeys,
  groupOpportunity,
  progressByPos,
  progressByLessons,
} from '../shared/stats'
import { ALL_WORDS } from '../shared/data/words'

function ms(fn) {
  const t0 = performance.now()
  const r = fn()
  const t1 = performance.now()
  return { dt: t1 - t0, r }
}

function fmt(x) {
  return x >= 100 ? Math.round(x) + ' ms' : x >= 10 ? x.toFixed(1) + ' ms' : x.toFixed(2) + ' ms'
}

// Прогресс: первые 120 слов выучены через ответы, ещё 20 «в процессе»,
// 200 ключей практиканных фраз, 365 дат серии
const p = emptyProgress()
const knownIds = ALL_WORDS.slice(0, 120).map((w) => w.id)
for (const id of knownIds) p.words[id] = { correct: 3, wrong: 1, knownAt: 1e12 }
for (const id of ALL_WORDS.slice(120, 140).map((w) => w.id)) p.words[id] = { correct: 1, wrong: 2 }
for (let i = 0; i < 200; i++) p.phrases['phrase-' + i] = { practiced: 1, at: 1e12 }
p.streakDates = Array.from({ length: 365 }, (_, i) => '2026-' + String(1 + (i % 12)).padStart(2, '0') + '-' + String(1 + (i % 28)).padStart(2, '0'))

const label = (name, { dt }, extra = '') => console.log(name.padEnd(44), fmt(dt), extra)

// 0. Словарь и шаблоны (первый импорт уже случился)
const words = ALL_WORDS.length
console.log('слов в словаре:', words)

// 1. knownSet
let r
r = ms(() => knownSet(p))
label('knownSet (один вызов)', r, `(${r.r.size} слов)`)

// 2. phraseStats — холодный (без кеша модуля: новый ключ множества)
r = ms(() => phraseStats(p))
label('phraseStats (холодный подсчёт)', r, `(${r.r.known} / ${r.r.total})`)

// 3. opportunities — «Возможности» и дашборд
r = ms(() => opportunities(p, 30))
label('opportunities(limit 30)', r, `(${r.r.length} шт.)`)

// 4. opportunityFor × 60 — страница «Слова» при монтировании
const sample = ALL_WORDS.slice(120, 180)
r = ms(() => sample.map((w) => opportunityFor(p, w.id)))
label('opportunityFor × 60 (страница Слова)', r)

// 5. Тот же вызов ПОСЛЕ звезды-слова (прогресс пересоздаётся — кеш промахивается)
const p2 = JSON.parse(JSON.stringify(p))
starWord(p2, ALL_WORDS[180].id, Date.now())
r = ms(() => sample.map((w) => opportunityFor(p2, w.id)))
label('opportunityFor × 60 после звезды', r)

// 6. unlockKeys — страницы «Возможности» и «Фразы»
r = ms(() => unlockKeys(p, 4))
label('unlockKeys(limit 4)', r, `(${r.r.length} шт.)`)

// 7. groupOpportunity × 11 — страница «Возможности» (по каждой части речи)
r = ms(() => {
  const posSet = new Map()
  for (const w of ALL_WORDS) {
    const arr = posSet.get(w.pos) ?? []
    arr.push(w)
    posSet.set(w.pos, arr)
  }
  let total = 0
  for (const [, ws] of posSet) total += groupOpportunity(p, ws)
  return total
})
label('groupOpportunity × ~11 (Возможности)', r)

// 8. progressByPos + progressByLessons — дашборд/уроки
r = ms(() => progressByPos(p))
label('progressByPos', r, `(${r.r.length} шт.)`)
r = ms(() => progressByLessons(p, 'a1'))
label('progressByLessons', r, `(${r.r.length} шт.)`)

// 9. Клонирование + сериализация прогресса (каждый ответ/звезда)
r = ms(() => JSON.parse(JSON.stringify(p)))
label('глубокий клон прогресса (каждый ответ)', r, `(${(JSON.stringify(p).length / 1024).toFixed(0)} KB JSON)`)

console.log('\nОценка для телефона: умножить на ~3–5 (медленный CPU, Safari/Chrome mobile).')
