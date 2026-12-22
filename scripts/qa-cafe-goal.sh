#!/bin/bash
# qa-cafe-goal.sh — QA пунктов 4 и 9 (кафе/магазин + дневная цель):
#   1) кольцо цели на главной: N/M, подпись, зелёное при выполнении
#   2) настройка цели в настройках → localStorage.settings.dailyGoal
#   3) урок 39: слова в словаре, группа «кафе и магазин» на «Фразах»,
#      фразы Quiero/La cuenta перечисляются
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

# прогресс: выучен весь словарь + цель 20, сегодня 7 ответов
$AB open http://localhost:$PORT/ > /dev/null
sleep 2
node scripts/seed-demo-progress.mjs > /dev/null
node -e "
const fs = require('fs');
const p = JSON.parse(fs.readFileSync('/tmp/demo-progress.json', 'utf8'));
p.words['n-cuenta'] = { correct: 5, wrong: 0, knownAt: 1 };
p.words['n-menu'] = { correct: 5, wrong: 0, knownAt: 1 };
p.daily = { date: new Date().toISOString().slice(0,10), count: 7 };
// Кольцо цели по умолчанию СКРЫТО (аудит UI/UX: давление «0/20» —
// не для всех, включение в Настройках); для проверки кольца
// включаем его явно, как сделал бы пользователь
p.settings = Object.assign({}, p.settings, { goalRingOn: true });
fs.writeFileSync('/tmp/demo-progress-goal.json', JSON.stringify(p));
console.log('seed ok');
"
$AB storage local set vamos.progress "$(cat /tmp/demo-progress-goal.json)" > /dev/null
$AB reload > /dev/null
sleep 2.5

echo "=== 1. Кольцо цели на главной: 7/20, подпись «Цель дня» ==="
$AB eval "(() => { const t=document.body.innerText; const ring=document.querySelector('.radial-progress[aria-label]'); return JSON.stringify({ has7of20: t.includes('7/20'), goalLabel: t.includes('Цель дня'), notDone: t.includes('Цель дня выполнена')===false, ringAria: ring?.getAttribute('aria-label') }) })()"

echo "=== 2. Выполненная цель: 20/20 → зелёная + «выполнена» ==="
$AB eval "(() => { const p=JSON.parse(localStorage.getItem('vamos.progress')); p.daily={date:new Date().toISOString().slice(0,10),count:20}; localStorage.setItem('vamos.progress', JSON.stringify(p)); return 'set-20' })()"
$AB reload > /dev/null
sleep 2.5
$AB eval "(() => { const t=document.body.innerText; const ring=document.querySelector('.radial-progress[aria-label]'); return JSON.stringify({ done: t.includes('Цель дня выполнена'), aria: ring?.getAttribute('aria-label'), successClass: ring?.className?.includes('text-success') }) })()"

echo "=== 3. Настройки: выбор цели 50 → settings.dailyGoal=50 ==="
$AB open http://localhost:$PORT/settings > /dev/null
sleep 2
$AB eval "(() => { const t=document.body.innerText; const sel=[...document.querySelectorAll('select')].find(s=>[...s.options].some(o=>o.textContent.includes('ответ'))); if(!sel) return 'NO GOAL SELECT'; const opts=[...sel.options].map(o=>o.textContent.trim()); sel.value='50'; sel.dispatchEvent(new Event('change',{bubbles:true})); return JSON.stringify({ options: opts, hint: t.includes('засчитываются в цель') }) })()"
sleep 1
$AB eval "(() => { const p=JSON.parse(localStorage.getItem('vamos.progress')); return JSON.stringify({ dailyGoal: p.settings?.dailyGoal, synced: typeof p.settings?.dailyGoal === 'number' }) })()"

echo "=== 4. Главная после смены цели: 20/50, не выполнена ==="
$AB open http://localhost:$PORT/ > /dev/null
sleep 2
$AB eval "(() => { const t=document.body.innerText; return JSON.stringify({ has20of50: t.includes('20/50'), doneLabel: t.includes('Цель дня выполнена') }) })()"

echo "=== 5. Урок 39 в словаре: cuenta/menú через поиск ==="
$AB open http://localhost:$PORT/words > /dev/null
sleep 2
$AB eval "(() => { const s=document.querySelector('input[type=search], input[placeholder]'); const setter=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; setter.call(s,'cuenta'); s.dispatchEvent(new Event('input',{bubbles:true})); return 'typed' })()"
sleep 1.2
$AB eval "(() => { const t=document.body.innerText; return JSON.stringify({ cuenta: t.includes('cuenta'), schyot: t.includes('счёт') }) })()"

echo "=== 6. «Фразы»: группа «кафе и магазин» с фразами сценария ==="
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 2
$AB eval "(() => { const sel=[...document.querySelectorAll('select')].find(s=>[...s.options].some(o=>o.textContent.includes('кафе'))); if(!sel) return 'NO GROUP OPTION'; sel.value='кафе и магазин'; sel.dispatchEvent(new Event('change',{bubbles:true})); return 'filtered' })()"
sleep 1.5
$AB eval "(() => { const t=document.body.innerText; return JSON.stringify({ quiero: t.includes('Quiero'), tiene: t.includes('¿Tiene'), cuenta: t.includes('La cuenta, por favor'), pido: t.includes('Pido') }) })()"
