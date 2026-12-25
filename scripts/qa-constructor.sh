#!/bin/bash
# qa-constructor.sh — QA «Конструктора фраз» (ТЗ v2.0), фикса
# «меню вариантов фраз не работает интерактивно» и смены футера:
#   1) 0 выученных слов → CTA «Начать с уроков», плиток типов нет
#   2) только существительные → все плитки типов с замками (disabled)
#   3) ранний прогресс: тип → шаблон → фраза; 5 сборок — без повторов,
#      без vosotros/vos (latam-only)
#   4) фильтр варианта на вкладке «Все»: «отрицательные» → только neg
#   5) мобильный футер: Фразы вместо Уроков
#   6) локаль ES: вкладка Constructor, плитки Enunciativa/…
#   7) десктоп: меню шапки не тронуто (Уроки есть, Фраз нет)
cd /home/z/my-project/vamos
PORT=3100
export PORT
node .output/server/index.mjs > /tmp/vamos-server.log 2>&1 &
SRV=$!
sleep 3
trap "kill $SRV 2>/dev/null" EXIT
curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1
AB="agent-browser"
clean() { echo "$1" | tr -d '"\' | tr '\n' ' '; echo; }
$AB set device "iPhone 14"

# --- БЛОК 1: свежий прогресс — конструктор ждёт выученных слов ---
echo "=== 1. 0 слов: CTA «Начать с уроков» ==="
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 2.5
$AB storage local set vamos.progress '{"version":1,"words":{},"answers":{"correct":0,"wrong":0},"streakDates":[],"achievements":{},"settings":{}}' > /dev/null
$AB reload > /dev/null
sleep 3
$AB eval "(() => { const tabs=[...document.querySelectorAll('.tab')]; const b=tabs.find(x=>x.textContent.includes('Конструктор')); b?.click(); return tabs.map(t=>t.textContent.trim()).join('|') })()"
sleep 1.5
$AB eval "(() => JSON.stringify({ cta: !!([...document.querySelectorAll('a')].find(a=>a.textContent.includes('Начать с уроков'))), typeTiles: document.querySelectorAll('.grid.grid-cols-3 button').length }))()"

# --- БЛОК 2: только существительные — плитки типов под замком ---
echo "=== 2. Только существительные: все типы с замками ==="
$AB storage local set vamos.progress '{"version":1,"words":{"n-casa":{"correct":3,"wrong":0,"knownAt":1},"n-mesa":{"correct":3,"wrong":0,"knownAt":1},"n-libro":{"correct":3,"wrong":0,"knownAt":1},"n-llave":{"correct":3,"wrong":0,"knownAt":1}},"answers":{"correct":8,"wrong":0},"streakDates":[],"achievements":{},"settings":{}}' > /dev/null
$AB reload > /dev/null
sleep 3
$AB eval "(() => { const tabs=[...document.querySelectorAll('.tab')]; tabs.find(x=>x.textContent.includes('Конструктор'))?.click(); return 'ok' })()" > /dev/null
sleep 1.5
$AB eval "(() => JSON.stringify({ tiles: [...document.querySelectorAll('.grid.grid-cols-3 button')].map(b=>({ d: b.disabled, t: b.textContent.replace(/\s+/g,' ').trim().slice(0,30) })) }))()"

# --- БЛОК 3: ранний прогресс — полный сценарий + антиповторы ---
echo "=== 3. Тип → шаблон → фраза; 5 сборок без повторов и vosotros ==="
$AB storage local set vamos.progress '{"version":1,"words":{"n-casa":{"correct":3,"wrong":0,"knownAt":1},"n-libro":{"correct":3,"wrong":0,"knownAt":1},"n-pan":{"correct":3,"wrong":0,"knownAt":1},"n-leche":{"correct":3,"wrong":0,"knownAt":1},"n-agua":{"correct":3,"wrong":0,"knownAt":1},"n-mesa":{"correct":3,"wrong":0,"knownAt":1},"n-escuela":{"correct":3,"wrong":0,"knownAt":1},"n-amigo":{"correct":3,"wrong":0,"knownAt":1},"n-mujer":{"correct":3,"wrong":0,"knownAt":1},"n-hombre":{"correct":3,"wrong":0,"knownAt":1},"n-perro":{"correct":3,"wrong":0,"knownAt":1},"n-gato":{"correct":3,"wrong":0,"knownAt":1},"v-ser":{"correct":3,"wrong":0,"knownAt":1},"v-estar":{"correct":3,"wrong":0,"knownAt":1},"v-hablar":{"correct":3,"wrong":0,"knownAt":1},"v-comer":{"correct":3,"wrong":0,"knownAt":1},"v-tener":{"correct":3,"wrong":0,"knownAt":1},"v-hacer":{"correct":3,"wrong":0,"knownAt":1},"p-yo":{"correct":3,"wrong":0,"knownAt":1},"p-tu":{"correct":3,"wrong":0,"knownAt":1},"p-usted":{"correct":3,"wrong":0,"knownAt":1},"p-el":{"correct":3,"wrong":0,"knownAt":1},"p-ella":{"correct":3,"wrong":0,"knownAt":1},"p-nosotros":{"correct":3,"wrong":0,"knownAt":1},"p-ustedes":{"correct":3,"wrong":0,"knownAt":1},"d-el":{"correct":3,"wrong":0,"knownAt":1},"d-la":{"correct":3,"wrong":0,"knownAt":1},"d-un":{"correct":3,"wrong":0,"knownAt":1},"d-una":{"correct":3,"wrong":0,"knownAt":1},"a-bueno":{"correct":3,"wrong":0,"knownAt":1},"a-grande":{"correct":3,"wrong":0,"knownAt":1},"a-nuevo":{"correct":3,"wrong":0,"knownAt":1},"a-bonito":{"correct":3,"wrong":0,"knownAt":1},"a-alto":{"correct":3,"wrong":0,"knownAt":1}},"answers":{"correct":60,"wrong":0},"streakDates":[],"achievements":{},"settings":{}}' > /dev/null
$AB reload > /dev/null
sleep 3
$AB eval "(() => { const tabs=[...document.querySelectorAll('.tab')]; tabs.find(x=>x.textContent.includes('Конструктор'))?.click(); return 'ok' })()" > /dev/null
sleep 1.5
echo "--- экран 1: плитки типов с счётчиками ---"
$AB eval "(() => JSON.stringify([...document.querySelectorAll('.grid.grid-cols-3 button')].map(b=>({ d: b.disabled, t: b.textContent.replace(/\s+/g,' ').trim() }))))()"
echo "--- повествовательное → плитки шаблонов (схемы слотов + счётчики) ---"
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Повествовательное'))?.click(); return 'ok' })()" > /dev/null
sleep 2.5
$AB eval "(() => JSON.stringify({ n: document.querySelectorAll('button.card').length, sample: [...document.querySelectorAll('button.card')].slice(0,2).map(b=>b.textContent.replace(/\s+/g,' ').trim().slice(0,60)) }))()"
echo "--- выбор шаблона с максимумом фраз → фраза с ролями и переводом ---"
$AB eval "(() => { const cards=[...document.querySelectorAll('button.card')]; const best=cards.map(c=>({c,n:parseInt((c.textContent.match(/фраз: (\d+)/)||[])[1]||'0')})).sort((a,b)=>b.n-a.n)[0]; best.c.click(); return 'picked:'+best.n })()" > /dev/null
sleep 1.5
$AB eval "(() => JSON.stringify({ phrase: [...document.querySelectorAll('.card span.word-tile')].map(s=>s.textContent).join(' '), colored: [...document.querySelectorAll('.card span.word-tile')].filter(s=>s.className.includes('word-tile--')&&!s.className.includes('word-tile--none')).length, ru: [...document.querySelectorAll('.card p')].map(p=>p.textContent.trim()).slice(0,2), slots: document.querySelector('.card div')?.textContent.replace(/\s+/g,' ').trim() }))()"
echo "--- 5 нажатий «Случайная сборка»: без повторов подряд, без vosotros ---"
$AB eval "(() => { window.__seen=[]; window.__prev=null; window.__rand=()=>{ const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Случайная сборка')); b?.click(); return 'ok' }; return 'init' })()" > /dev/null
for i in 1 2 3 4 5; do
  $AB eval "(() => { [...document.querySelectorAll('button')].find(x=>x.textContent.includes('Случайная сборка'))?.click(); return 'p' })()" > /dev/null
  sleep 0.7
  $AB eval "(() => { const es=[...document.querySelectorAll('.card span.word-tile')].map(s=>s.textContent).join(' '); window.__seen.push(es); return es })()"
done
$AB eval "(() => JSON.stringify({ seen: window.__seen.length, unique: new Set(window.__seen).size, dupConsec: window.__seen.some((s,i)=>i>0&&s===window.__seen[i-1]), vos: window.__seen.some(s=>/vosotros|\bvos\b/i.test(s)), toast: !!document.querySelector('.toast, [role=\\'status\\']') }))()"

# --- БЛОК 4: фикс меню вариантов на вкладке «Все» ---
echo "=== 4. Фильтр «отрицательные» → только neg-фразы ==="
$AB eval "(() => { const tabs=[...document.querySelectorAll('.tab')]; tabs.find(x=>x.textContent.trim()==='Все')?.click(); return 'ok' })()" > /dev/null
sleep 2
$AB eval "(() => { const sel=document.querySelectorAll('select')[1]; sel.value=[...sel.options].find(o=>o.textContent.includes('отрицательные')).value; sel.dispatchEvent(new Event('change',{bubbles:true})); return sel.value })()" > /dev/null
sleep 4
$AB eval "(() => { const es=[...document.querySelectorAll('.card .font-semibold')].map(e=>e.textContent.trim()); return JSON.stringify({ n: es.length, allNeg: es.every(s=>/^No\s/i.test(s)||/\sno\s/i.test(s)), sample: es.slice(0,3) }) })()"

# --- БЛОК 5: мобильный футер — Фразы вместо Уроков ---
echo "=== 5. Мобильный футер ==="
$AB eval "(() => JSON.stringify({ footer: [...document.querySelectorAll('nav.fixed a')].map(a=>a.textContent.trim()) }))()"

# --- БЛОК 6: локаль ES (кука vamos.locale, не localStorage) ---
echo "=== 6. Локаль ES: Constructor / Enunciativa / Armar al azar ==="
$AB cookies set vamos.locale es > /dev/null
$AB reload > /dev/null
sleep 3
$AB eval "(() => JSON.stringify({ tabs: [...document.querySelectorAll('.tab')].map(t=>t.textContent.trim()) }))()"
$AB eval "(() => { [...document.querySelectorAll('.tab')].find(x=>x.textContent.includes('Constructor'))?.click(); return 'ok' })()" > /dev/null
sleep 2.5
$AB eval "(() => JSON.stringify({ types: [...document.querySelectorAll('.grid.grid-cols-3 button')].map(b=>b.textContent.replace(/\s+/g,' ').trim().slice(0,20)), cookie: (document.cookie.match(/vamos.locale=([^;]+)/)||[])[1] }))()"

# --- БЛОК 7: десктоп — шапка с «Фразами» вместо «Уроков» (их правка сохранена) ---
echo "=== 7. Десктоп 1440x900: в шапке Фразы вместо Уроков ==="
$AB set viewport 1440 900
$AB cookies set vamos.locale ru > /dev/null
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 3
$AB eval "(() => JSON.stringify({ header: [...document.querySelectorAll('header .menu a')].map(a=>a.textContent.trim()) }))()"
$AB screenshot /tmp/qa-constructor-desktop.png > /dev/null
$AB set device "iPhone 14"
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 3
$AB screenshot /tmp/qa-constructor-mobile.png > /dev/null
echo "=== ГОТОВО ==="
