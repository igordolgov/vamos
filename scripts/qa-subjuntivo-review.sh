#!/bin/bash
# qa-subjuntivo-review.sh — QA оси subjuntivo (урок 81) в разделе
# «Ошибки по временам» на «Повторении» и в целевой сессии ?pool=conj-weak:
# 1) строка «Subjuntivo («чтобы…»)» в рейтинге осей с бейджем неразобранных;
# 2) кнопка «Исправить ошибки» ведёт в сессию, жребий оси — subjuntivo;
# 3) в самом дрилле ось открыта (чип «Subjuntivo («чтобы…»)») и форма
#    объяснения — глосс «чтобы + прошедшее» без префикса местоимения.
cd /home/z/my-project/vamos
PORT=3101
export PORT
node .output/server/index.mjs > /tmp/vamos-server-subj.log 2>&1 &
SRV=$!
sleep 3
trap "kill $SRV 2>/dev/null" EXIT
curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1
AB="agent-browser"
$AB set device "iPhone 14"

# Сид: слова до урока 85 «встречались» (уровень b1 — ось subjuntivo
# открыта гейтом 81) + статистика осей: subjuntivo — самая слабая
npx tsx -e "
import { ALL_WORDS } from '../shared/data/words'
const progress: any = {
  version: 1,
  words: {} as Record<string, { correct: number; wrong: number }>,
  phrases: {},
  answers: { correct: 10, wrong: 2 },
  streakDates: ['2026-12-18', '2026-12-19', '2026-12-20'],
  achievements: {},
  settings: { level: 'b1' },
  speech: { meter: 0, streak: 0 },
  updatedAt: Date.now(),
}
for (const w of ALL_WORDS) if (w.lesson <= 85) progress.words[w.id] = { correct: 5, wrong: 0 }
progress.conjAxes = {
  present:    { correct: 40, wrong: 2, unresolved: 0 },
  subjuntivo: { correct: 2,  wrong: 6, unresolved: 3 },
}
require('fs').writeFileSync('/tmp/qa-subj-progress.json', JSON.stringify(progress))
" || { echo "SEED FAILED"; exit 1; }

echo "=== 1. «ОШИБКИ ПО ВРЕМЕНАМ»: СТРОКА SUBJUNTIVO ==="
$AB open http://localhost:$PORT/practice > /dev/null
sleep 2
$AB storage local set vamos.progress "$(cat /tmp/qa-subj-progress.json)" > /dev/null
$AB open http://localhost:$PORT/review > /dev/null
sleep 2.5
$AB eval "(() => { const t = document.body.innerText; return { section: t.includes('Ошибки по временам'), subjRow: t.includes('Subjuntivo («чтобы…»)'), unresolvedBadge: t.includes('ошибок: 3'), trainBtn: t.includes('Исправить ошибки'), presentRow: t.includes('Настоящее') } })()"

echo "=== 2. ЦЕЛЕВАЯ СЕССИЯ ?pool=conj-weak: ОСЬ SUBJUNTIVO ==="
$AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Исправить ошибки')); b?.click(); return b ? 'clicked' : 'NO BUTTON' })()"
sleep 2
$AB eval "(() => { const b = [...document.querySelectorAll('button.glass-card')].find(x => x.textContent.includes('Спряжения')); b?.click(); return b ? 'clicked' : 'NOT FOUND' })()"
sleep 2.5
$AB eval "(() => { const t = document.body.innerText; const badge = document.querySelector('.badge.badge-sm.badge-primary'); return { isConj: t.includes('Написать') && t.includes('Сказать') && t.includes('Выбрать'), axisBadge: badge?.textContent.trim() } })()"

echo "=== 3. ГЛОСС УПРАЖНЕНИЯ: «ЧТОБЫ + ПРОШЕДШЕЕ» БЕЗ ПРЕФИКСА ==="
# До ответа карточка показывает инфинитив и лицо — объяснение видно
# после проверки: отвечаем заведомо неверно («pueda» вместо pueda-формы
# оси) и читаем строку объяснения
$AB eval "(() => { const inp = document.querySelector('input'); if (!inp) return 'NO INPUT'; const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; setter.call(inp, 'pueda'); inp.dispatchEvent(new Event('input', { bubbles: true })); return 'typed' })()"
$AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Проверить'); b?.click(); return 'checked' })()"
sleep 1.5
$AB eval "(() => { const t = document.body.innerText; const m = t.match(/чтобы [а-яё]+ [а-яё]+/); return { explanation: m ? m[0] : null, badPrefix: /ты чтобы/.test(t) } })()"
echo DONE
