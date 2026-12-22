#!/bin/bash
# qa-pos-ring.sh — QA кликабельных колец прогресса (страница «Прогресс»,
# /progress — статистика переехала со спокойного дашборда):
# клик по кольцу открывает модалку со словами ТОЛЬКО этой части речи,
# сгруппированными по урокам; закрытие — Escape / ✕.
set -x
cd /home/z/my-project/vamos

PORT=3200
export PORT
node .output/server/index.mjs > /tmp/vamos-server.log 2>&1 &
SRV=$!
sleep 3

cleanup() { kill $SRV 2>/dev/null; }
trap cleanup EXIT

curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1

AB="agent-browser"
$AB set device "Desktop 1920x1080"

# Демо-прогресс: v-hablar выучен (2 верных), v-comer в процессе (1),
# n-casa выучено, a-bueno «Уже знал»
$AB open http://localhost:$PORT/progress > /dev/null
sleep 2
$AB storage local set vamos.progress '{"version":1,"words":{"v-hablar":{"correct":2,"wrong":0,"knownAt":1},"v-comer":{"correct":1,"wrong":0},"n-casa":{"correct":3,"wrong":0,"knownAt":2},"a-bueno":{"correct":0,"wrong":0,"star":1}},"phrases":{},"answers":{"correct":5,"wrong":0},"streakDates":[],"achievements":{},"settings":{},"updatedAt":1}' > /dev/null
$AB reload > /dev/null
sleep 4

echo "=== 1. Кольца на месте, у них role=button ==="
$AB eval "(() => { const rings=[...document.querySelectorAll('[role=button]')].filter(e=>e.querySelector('.radial-progress')); return rings.length + ' колец; labels: ' + rings.slice(0,3).map(e=>e.getAttribute('aria-label')).join(' | ') })()"

echo "=== 2. Клик по кольцу «глаголы» → модалка со словами по урокам ==="
$AB eval "(() => { const r=[...document.querySelectorAll('[role=button]')].find(e=>(e.getAttribute('aria-label')||'').includes('глаголы')); if(!r) return 'NO RING'; r.click(); return 'clicked' })()"
sleep 2
$AB eval "(() => { const m=document.querySelector('.modal'); if(!m) return 'NO MODAL'; const t=m.innerText; return JSON.stringify({header: t.slice(0,60).replace(/\\n/g,' | '), hasUrok1: t.includes('урок 1'), hasUrok4: t.includes('урок 4'), hasHablar: t.includes('hablar'), hasVycheno: t.includes('выучено'), hasVProcesse: t.includes('в процессе'), hasNovoe: t.includes('новое'), count109: t.includes('1 / 109')}) })()"

echo "=== 3. Escape закрывает ==="
$AB eval "(() => { window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'})); return 'esc' })()"
sleep 1
$AB eval "(() => document.querySelector('.modal') ? 'MODAL STILL OPEN' : 'closed')()"

echo "=== 4. Другое кольцо — существительные: своя часть речи ==="
$AB eval "(() => { const r=[...document.querySelectorAll('[role=button]')].find(e=>(e.getAttribute('aria-label')||'').includes('существительные')); if(!r) return 'NO RING'; r.click(); return 'clicked' })()"
sleep 2
$AB eval "(() => { const m=document.querySelector('.modal'); if(!m) return 'NO MODAL'; const t=m.innerText; return JSON.stringify({count: (t.match(/\\d+ \\/ \\d+/)||[])[0], hasCasa: t.includes('casa'), noHablar: !t.includes('hablar'), urok: t.includes('урок 8')}) })()"

echo "=== 5. Клик по фону закрывает ==="
$AB eval "(() => { const m=document.querySelector('.modal'); const r=m.getBoundingClientRect(); const ev=new MouseEvent('click',{bubbles:true}); Object.defineProperty(ev,'target',{value:m,enumerable:true}); m.dispatchEvent(ev); return 'bg-clicked' })()"
sleep 1
$AB eval "(() => document.querySelector('.modal') ? 'MODAL STILL OPEN' : 'closed')()"
