#!/bin/bash
# qa-chest-bot.sh — сессия «Тест-выбор» (только тест-выбор):
# случайный вариант → Siguiente, очередь повторения ошибок проходится
# случайностью, до итогов с сундуком (≥6 ответов). Варианты QuizChoice
# отвечают на .click() — pointer-события нужны только плиткам сборки.
set -u
cd /home/z/my-project/vamos
AB="agent-browser"
PORT=3200
$AB open http://localhost:$PORT/practice >/dev/null; sleep 2
SEED=$(bun -e "import { ALL_WORDS } from './shared/data/words/index.ts'; const words = {}; for (const [i, w] of ALL_WORDS.entries()) if (i < 300) words[w.id] = { correct: 3, wrong: 0, knownAt: 1 }; const p = { version: 1, words, phrases: {}, answers: { correct: 60, wrong: 2 }, streakDates: ['2026-12-17'], achievements: {}, settings: {}, updatedAt: Date.now() }; console.log(JSON.stringify(p))")
$AB storage local set vamos.progress "$SEED" >/dev/null
$AB eval "localStorage.removeItem('vamos.reminderDone')" >/dev/null
$AB reload >/dev/null; sleep 3
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Тест-выбор')?.click(); return 'ok' })()" >/dev/null
sleep 2

for i in $(seq 1 260); do
  $AB eval "(() => {
    if (!document.querySelector('[role=progressbar][aria-valuemax=\"10\"]')) return 'done'
    const next=[...document.querySelectorAll('button')].find((b)=>b.textContent.trim()==='Дальше' && getComputedStyle(b).visibility==='visible' && !b.disabled)
    if (next) { next.click(); return 'next' }
    const opts=[...document.querySelectorAll('button.btn.justify-start')].filter((b)=>b.offsetParent && !b.disabled)
    if (opts.length) { opts[Math.floor(Math.random()*opts.length)].click(); return 'opt' }
    return 'wait'
  })()" >/dev/null
  sleep 0.55
  HAS=$($AB eval "(() => document.body.textContent.includes('Открыть сундук') ? 'YES' : 'no')()" 2>/dev/null)
  if [ "$HAS" = "YES" ]; then echo "chest reached at iter $i"; break; fi
done

$AB eval "(() => { const b=document.querySelector('[aria-label=\"Открыть сундук\"]'); if(!b) return 'NO CHEST BTN'; b.click(); return 'clicked' })()"
sleep 1.8
$AB eval "(() => { const o=document.querySelector('.chest--open'); return JSON.stringify({open: !!o, sparks: document.querySelectorAll('.chest-spark').length, phrase: document.querySelector('.chest-phrase')?.textContent.trim() ?? 'NO', reward: document.body.textContent.match(/(XP de bonus|×2 XP durante|Racha protegida)/)?.[0] ?? '?'}) })()"
$AB screenshot /tmp/render/davai-chest-open.png >/dev/null 2>&1
echo "shot"
