#!/bin/bash
# qa-conj-stats.sh — QA статистики по осям «Спряжений» (запрос
# пользователя: «делаем статистику по осям (какие времена чаще
# ошибаются). И пусть потом программа предлагает исправить ошибки,
# как в разделе с исправлением слов»):
# 1) раздел «Ошибки по временам» на «Повторении»: рейтинг осей
#    (✗ всего · ✓ верных), неразобранные бейджем «ошибок: N»;
# 2) кнопка «Исправить ошибки» → /practice?pool=conj-weak (баннер);
# 3) целевая сессия «Спряжений» — оси Futuro/Indefinido (слабые),
#    разобранная Present не спрашивается;
# 4) пустая статистика — анонс раздела без кнопки.
cd /home/z/my-project/vamos
PORT=3100
export PORT
node .output/server/index.mjs > /tmp/vamos-server.log 2>&1 &
SRV=$!
sleep 3
trap "kill $SRV 2>/dev/null" EXIT
curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1
AB="agent-browser"
$AB set device "iPhone 14"

npx tsx scripts/qa-conj-seed.ts > /tmp/qa-conj-seed.json 2>/dev/null || { echo "SEED FAILED"; exit 1; }
# Сид + статистика осей: futuro — самая слабая (2 неразобранных),
# indefinido — 1, present — разобрана, imperfecto — без попыток
python3 - <<'PY'
import json
d = json.load(open('/tmp/qa-conj-seed.json'))
d['progress']['conjAxes'] = {
    'futuro':     {'correct': 3,  'wrong': 5, 'unresolved': 2},
    'indefinido': {'correct': 10, 'wrong': 3, 'unresolved': 1},
    'present':    {'correct': 40, 'wrong': 2, 'unresolved': 0},
    'imperfecto': {'correct': 0,  'wrong': 0, 'unresolved': 0},
}
open('/tmp/qa-conj-progress.json','w').write(json.dumps(d['progress'], ensure_ascii=False))
PY

$AB open http://localhost:$PORT/practice > /dev/null
sleep 2
$AB storage local set vamos.progress "$(cat /tmp/qa-conj-progress.json)" > /dev/null

echo "=== 1. РАЗДЕЛ «ОШИБКИ ПО ВРЕМЕНАМ» НА «ПОВТОРЕНИИ» ==="
$AB open http://localhost:$PORT/review > /dev/null
sleep 2.5
$AB eval "(() => { const t = document.body.innerText; return { section: t.includes('Ошибки по временам'), hint: t.includes('Какие времена из «Спряжений» даются труднее'), futuroRow: t.includes('Futuro'), indefinidoRow: t.includes('Indefinido'), presentRow: t.includes('Настоящее'), noImperfecto: !t.includes('Imperfecto'), unresolvedFuturo: t.includes('ошибок: 2'), unresolvedIndef: t.includes('ошибок: 1'), trainBtn: t.includes('Исправить ошибки') } })()"

echo "=== 2. КНОПКА «ИСПРАВИТЬ ОШИБКИ» → ЦЕЛЕВАЯ СЕССИЯ ==="
$AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Исправить ошибки')); b?.click(); return b ? 'clicked' : 'NO BUTTON' })()"
sleep 2
$AB eval "(() => { const t = document.body.innerText; return { url: location.href.includes('pool=conj-weak'), banner: t.includes('Закрепление ошибок по временам'), menuTiles: t.includes('Спряжения') } })()"

echo "=== 3. ЦЕЛЕВАЯ СЕССИЯ: СЛАБЫЕ ОСИ (FUTURO/INDEFINIDO), НЕ PRESENT ==="
$AB eval "(() => { const b = [...document.querySelectorAll('button.glass-card')].find(x => x.textContent.includes('Спряжения')); b?.click(); return b ? 'clicked' : 'NOT FOUND' })()"
sleep 2.5
$AB eval "(() => { const t = document.body.innerText; const badge = document.querySelector('.badge.badge-sm.badge-primary'); const modes = t.includes('Написать') && t.includes('Сказать') && t.includes('Выбрать'); return { isConj: modes, axisBadge: badge?.textContent.trim(), weakAxis: ['Futuro','Indefinido'].includes(badge?.textContent.trim() ?? '') } })()"
# ещё 3 вопроса — оси только слабые; отвечаем неверно, статистика осей растёт
for i in 1 2 3; do
  $AB eval "(() => { const c = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Выбрать'); c?.click(); return 'chip' })()" > /dev/null
  sleep 0.7
  $AB eval "(() => { const opts = [...document.querySelectorAll('.grid button')]; if (!opts.length) return 'NO OPTIONS'; opts[0].click(); return 'picked' })()" > /dev/null
  sleep 0.7
  $AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Дальше' && !x.classList.contains('invisible')); b?.click(); return 'next' })()" > /dev/null
  sleep 1.2
done
$AB eval "(() => { const p = JSON.parse(localStorage.getItem('vamos.progress')); return { conjAxes: p.conjAxes ? Object.fromEntries(Object.entries(p.conjAxes).map(([k,v]) => [k, v.wrong])) : null } })()"

echo "=== 4. ПУСТАЯ СТАТИСТИКА: АНОНС БЕЗ КНОПКИ ==="
$AB eval "(() => { const p = JSON.parse(localStorage.getItem('vamos.progress')); delete p.conjAxes; localStorage.setItem('vamos.progress', JSON.stringify(p)); return 'cleared' })()"
$AB open http://localhost:$PORT/review > /dev/null
sleep 2.5
$AB eval "(() => { const t = document.body.innerText; return { section: t.includes('Ошибки по временам'), emptyHint: t.includes('В «Спряжениях» пока не отвечали'), noTrainBtn: !t.includes('Исправить ошибки') } })()"
echo DONE
