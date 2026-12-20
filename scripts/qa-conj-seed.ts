// ============================================================
// scripts/qa-conj-seed.ts — демо-прогресс для qa-conj.sh:
// все слова до урока 80 «встречались» (дрилл «Спряжения»
// открыт целиком: оси 4…80, уровень a2) + карта es↔ru для
// QA-бота — отвечать тест-выбор ВЕРНО (проверка автоперехода).
// Печатает JSON { progress, map: [{ es, ru }] }.
// ============================================================
import { ALL_WORDS } from '../shared/data/words'

const strip = (s: string): string =>
  (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const progress = {
  version: 1,
  words: {} as Record<string, { correct: number; wrong: number }>,
  phrases: {},
  answers: { correct: 10, wrong: 2 },
  streakDates: ['2026-12-18', '2026-12-19', '2026-12-20'],
  achievements: {},
  settings: { level: 'a2' },
  speech: { meter: 0, streak: 0 },
  updatedAt: Date.now(),
}

for (const w of ALL_WORDS) {
  if (w.lesson <= 80) progress.words[w.id] = { correct: 5, wrong: 0 }
}

const map: Array<{ es: string; ru: string; ruPl: string[] }> = []
for (const w of ALL_WORDS) {
  if (w.lesson > 80) continue // карта для верных ответов тест-выбора: весь засеянный пул
  map.push({
    es: w.es,
    ru: Array.isArray(w.ru) ? (w.ru[0] ?? '') : (w.ru ?? ''),
    ruPl: Array.isArray(w.ru) ? w.ru.map((x) => strip(x.toLowerCase())) : [],
  })
}

console.log(JSON.stringify({ progress, map: map.map((m) => ({ es: m.es, ru: strip(m.ru.toLowerCase()), ruPl: m.ruPl })) }))
