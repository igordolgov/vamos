// scripts/make-seed-lesson40.mjs — сид для QA фильтров «Фраз»:
// все слова уроков 1–40 выучены (по 5 верных) — ser/noun-фразы,
// спасательные фразы (33+) и кафе/магазин (39+) собираются.
import { ALL_WORDS } from '../shared/data/words/index.ts'
import { writeFileSync } from 'node:fs'

const words = {}
for (const w of ALL_WORDS.filter((w) => w.lesson <= 40)) {
  words[w.id] = { correct: 5, wrong: 0, knownAt: 1 }
}
const p = {
  version: 1,
  words,
  phrases: {},
  answers: { correct: 400, wrong: 5 },
  streakDates: [],
  achievements: {},
  // Уровень A2: здоровье/кафе-шаблоны (уроки 39–44) видны — иначе
  // активный шаблон фильтруется порогом уровня и фильтры «Фраз»
  // не дают положительного результата
  settings: { level: 'a2' },
  updatedAt: 1,
}
writeFileSync('/tmp/qa-ped-l40.json', JSON.stringify(p))
console.log('seed words:', Object.keys(words).length)
