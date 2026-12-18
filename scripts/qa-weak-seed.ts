// ============================================================
// scripts/qa-weak-seed.ts — демо-прогресс для qa-weak-xp.sh:
// 20 выученных слов (раздел «Слабые слова» показывается только
// при наличии выученных) + 35 слабых (wrong: 1 — одна
// неразобранная ошибка у каждого) + XP 600 для проверки
// прилёта «+N» в шапке. Печатает JSON { progress, pairs } —
// pairs (es + ru без ударений) нужны QA-боту, чтобы отвечать
// тест-выбор ВЕРНО и гасить слабые слова.
// ============================================================
import { ALL_WORDS } from '../shared/data/words'

const strip = (s: string): string =>
  (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const known: Record<string, { correct: number; wrong: number; knownAt: number }> = {}
for (const w of ALL_WORDS.slice(0, 20)) known[w.id] = { correct: 5, wrong: 0, knownAt: 1 }

const weak: Record<string, { correct: number; wrong: number }> = {}
const pairs: { es: string; ru: string; ruHint: string }[] = []
// Слабые — только «чистые» части речи (сущ./глагол/прилагательное):
// у детерминаторов и вопросительных перевод-подсказка (ruHint) вместо
// простого слова — тест-выбор задаёт промпт по ней, бот не свяжет
const posOk = (w: (typeof ALL_WORDS)[number]): boolean =>
  w.pos === 'noun' || w.pos === 'verb' || w.pos === 'adj'
for (const w of ALL_WORDS.filter(posOk).slice(0, 35)) {
  weak[w.id] = { correct: 0, wrong: 1 }
  // В davai w.ru — СТРОКА (в vamos — массив вариантов): w.ru[0] у строки
  // давал первую БУКВУ, и бот не мог сопоставить промпт RU→ES с парой
  const ru = Array.isArray(w.ru) ? (w.ru[0] ?? '') : (w.ru ?? '')
  pairs.push({
    es: w.es,
    ru: strip(ru),
    ruHint: strip(w.ruHint ?? ''),
  })
}

const day = (offset: number): string =>
  new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10)

const progress = {
  version: 1,
  words: { ...known, ...weak },
  phrases: {},
  answers: { correct: 60, wrong: 2 },
  streakDates: [day(0), day(1), day(2)],
  dayCounts: { [day(0)]: 12, [day(1)]: 20, [day(2)]: 5 },
  xp: 600,
  achievements: {},
  settings: {},
  updatedAt: Date.now(),
}

console.log(JSON.stringify({ progress, pairs }))
