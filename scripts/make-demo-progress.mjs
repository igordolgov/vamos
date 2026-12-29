// Демо-прогресс для QA: 600 известных слов, 300 практиканных фраз,
// ошибки по осям, серия 30 дней — тяжёлый реалистичный профиль
import { ALL_WORDS } from '../shared/data/words'
import { writeFileSync } from 'node:fs'

const p = {
  version: 1,
  words: {},
  phrases: {},
  answers: { correct: 1800, wrong: 150 },
  streakDates: Array.from({ length: 30 }, (_, i) => `2026-12-${String((i % 28) + 1).padStart(2, '0')}`),
  achievements: {},
  settings: { level: 'b1' },
  xp: 9600,
  updatedAt: Date.now(),
}
for (const w of ALL_WORDS.slice(0, 600)) p.words[w.id] = { correct: 3, wrong: 1, knownAt: 1e12 }
for (const w of ALL_WORDS.slice(600, 660)) p.words[w.id] = { correct: 1, wrong: 2 }
for (let i = 0; i < 300; i++) p.phrases[`t-pron-v-do|${i}|aff`] = { practiced: 2, correct: 2, at: 1e12 }
p.errorLog = Array.from({ length: 40 }, (_, i) => ({ tpl: 't-ser-un-np', ts: 1e12 + i, kind: 'wrongArticle', tense: 'present' }))
writeFileSync('/tmp/demo-progress.json', JSON.stringify(p))
console.log('words:', Object.keys(p.words).length, 'phrases:', Object.keys(p.phrases).length, 'bytes:', JSON.stringify(p).length)
