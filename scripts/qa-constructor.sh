#!/bin/bash
# qa-constructor.sh — QA «Конструктора» после объединения вкладок
# (запрос пользователя: «вернём вкладку Уроки в меню (как было).
# А Фразы перенесём в Практику. Причём, объединим первые две вкладки
# в одну и уберём вкладку "Мои" … и назовём это "Конструктор"»):
#   1) 0 выученных слов → CTA «Начать с уроков» + ключи, вкладок нет
#   2) только существительные → все плитки типов с замками (disabled)
#   3) ранний прогресс: тип → шаблон (фильтр группы) → фраза; под фразой
#      «Все фразы шаблона» с пагинацией; 5 сборок — уникальные, без
#      повторов подряд, без vosotros/vos (latam-only)
#   4) Практика: ссылка «Конструктор» ведёт на /phrases;
#      мобильный футер: Уроки (Фраз в меню больше нет)
#   5) локаль ES: Constructor / Enunciativa / Todas las frases…
#   6) десктоп 1440×900: в шапке Уроки, Фраз нет; без overflow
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
echo "=== 1. 0 слов: CTA «Начать с уроков» + ключи; вкладок нет ==="
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 2.5
$AB storage local set vamos.progress '{"version":1,"words":{},"answers":{"correct":0,"wrong":0},"streakDates":[],"achievements":{},"settings":{}}' > /dev/null
$AB reload > /dev/null
sleep 3
$AB eval "(() => JSON.stringify({ title: document.querySelector('h1')?.textContent.trim(), tabs: document.querySelectorAll('.tabs .tab').length, cta: !!([...document.querySelectorAll('a')].find(a=>a.textContent.includes('Начать с уроков'))), keys: document.body.innerText.includes('Как открыть фразы'), typeTiles: document.querySelectorAll('.grid.grid-cols-3 button').length }))()"

# --- БЛОК 2: только существительные — плитки типов под замком ---
echo "=== 2. Только существительные: все типы с замками ==="
$AB storage local set vamos.progress '{"version":1,"words":{"n-casa":{"correct":3,"wrong":0,"knownAt":1},"n-mesa":{"correct":3,"wrong":0,"knownAt":1},"n-libro":{"correct":3,"wrong":0,"knownAt":1},"n-llave":{"correct":3,"wrong":0,"knownAt":1}},"answers":{"correct":8,"wrong":0},"streakDates":[],"achievements":{},"settings":{}}' > /dev/null
$AB reload > /dev/null
sleep 3
$AB eval "(() => JSON.stringify({ tiles: [...document.querySelectorAll('.grid.grid-cols-3 button')].map(b=>({ d: b.disabled, t: b.textContent.replace(/\s+/g,' ').trim().slice(0,30) })) }))()"

# --- БЛОК 3: ранний прогресс — полный сценарий + антиповторы + список ---
echo "=== 3. Тип → шаблон → фраза; «Все фразы шаблона»; 5 сборок ==="
$AB storage local set vamos.progress '{"version":1,"words":{"n-casa":{"correct":3,"wrong":0,"knownAt":1},"n-libro":{"correct":3,"wrong":0,"knownAt":1},"n-pan":{"correct":3,"wrong":0,"knownAt":1},"n-leche":{"correct":3,"wrong":0,"knownAt":1},"n-agua":{"correct":3,"wrong":0,"knownAt":1},"n-mesa":{"correct":3,"wrong":0,"knownAt":1},"n-escuela":{"correct":3,"wrong":0,"knownAt":1},"n-amigo":{"correct":3,"wrong":0,"knownAt":1},"n-mujer":{"correct":3,"wrong":0,"knownAt":1},"n-hombre":{"correct":3,"wrong":0,"knownAt":1},"n-perro":{"correct":3,"wrong":0,"knownAt":1},"n-gato":{"correct":3,"wrong":0,"knownAt":1},"v-ser":{"correct":3,"wrong":0,"knownAt":1},"v-estar":{"correct":3,"wrong":0,"knownAt":1},"v-hablar":{"correct":3,"wrong":0,"knownAt":1},"v-comer":{"correct":3,"wrong":0,"knownAt":1},"v-tener":{"correct":3,"wrong":0,"knownAt":1},"v-hacer":{"correct":3,"wrong":0,"knownAt":1},"p-yo":{"correct":3,"wrong":0,"knownAt":1},"p-tu":{"correct":3,"wrong":0,"knownAt":1},"p-usted":{"correct":3,"wrong":0,"knownAt":1},"p-el":{"correct":3,"wrong":0,"knownAt":1},"p-ella":{"correct":3,"wrong":0,"knownAt":1},"p-nosotros":{"correct":3,"wrong":0,"knownAt":1},"p-ustedes":{"correct":3,"wrong":0,"knownAt":1},"d-el":{"correct":3,"wrong":0,"knownAt":1},"d-la":{"correct":3,"wrong":0,"knownAt":1},"d-un":{"correct":3,"wrong":0,"knownAt":1},"d-una":{"correct":3,"wrong":0,"knownAt":1},"a-bueno":{"correct":3,"wrong":0,"knownAt":1},"a-grande":{"correct":3,"wrong":0,"knownAt":1},"a-nuevo":{"correct":3,"wrong":0,"knownAt":1},"a-bonito":{"correct":3,"wrong":0,"knownAt":1},"a-alto":{"correct":3,"wrong":0,"knownAt":1}},"answers":{"correct":60,"wrong":0},"streakDates":[],"achievements":{},"settings":{}}' > /dev/null
$AB reload > /dev/null
sleep 3
echo "--- экран 1: плитки типов с счётчиками ---"
$AB eval "(() => JSON.stringify([...document.querySelectorAll('.grid.grid-cols-3 button')].map(b=>({ d: b.disabled, t: b.textContent.replace(/\s+/g,' ').trim() }))))()"
echo "--- повествовательное → плитки шаблонов + фильтр группы ---"
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Повествовательное'))?.click(); return 'ok' })()" > /dev/null
sleep 2.5
$AB eval "(() => JSON.stringify({ tiles: document.querySelectorAll('button.card').length, groupFilter: !!document.querySelector('select'), groups: [...(document.querySelectorAll('select')[0]?.options ?? [])].slice(0,4).map(o=>o.textContent.trim()) }))()"
echo "--- выбор шаблона с максимумом фраз → фраза + «Все фразы шаблона» ---"
$AB eval "(() => { const cards=[...document.querySelectorAll('button.card')]; const best=cards.map(c=>({c,n:parseInt((c.textContent.match(/фраз: (\d+)/)||[])[1]||'0')})).sort((a,b)=>b.n-a.n)[0]; best.c.click(); return 'picked:'+best.n })()" > /dev/null
sleep 1.5
$AB eval "(() => JSON.stringify({ phrase: [...document.querySelectorAll('.card span.word-tile')].map(s=>s.textContent).join(' '), colored: [...document.querySelectorAll('.card span.word-tile')].filter(s=>s.className.includes('word-tile--')&&!s.className.includes('word-tile--none')).length, allPhrases: document.body.innerText.includes('Все фразы шаблона'), rows: document.querySelectorAll('.card .font-semibold.text-primary').length, paginated: !!document.querySelector('.join') }))()"
echo "--- 5 нажатий «Случайная сборка»: уникальные, без повторов подряд ---"
$AB eval "(() => { window.__seen=[]; return 'init' })()" > /dev/null
for i in 1 2 3 4 5; do
  $AB eval "(() => { [...document.querySelectorAll('button')].find(x=>x.textContent.includes('Случайная сборка'))?.click(); return 'p' })()" > /dev/null
  sleep 0.7
  $AB eval "(() => { const es=[...document.querySelectorAll('.card span.word-tile')].map(s=>s.textContent).join(' '); window.__seen.push(es); return es })()"
done
$AB eval "(() => JSON.stringify({ seen: window.__seen.length, unique: new Set(window.__seen).size, dupConsec: window.__seen.some((s,i)=>i>0&&s===window.__seen[i-1]), vos: window.__seen.some(s=>/vosotros|\bvos\b/i.test(s)) }))()"

# --- БЛОК 4: вход из Практики + мобильный футер ---
echo "=== 4. Практика → «Конструктор»; футер с Уроками ==="
$AB open http://localhost:$PORT/practice > /dev/null
sleep 3
$AB eval "(() => { const a=[...document.querySelectorAll('a')].find(x=>x.getAttribute('href')==='/phrases'&&x.textContent.includes('Конструктор')); if(!a) return 'NO LINK'; a.click(); return 'clicked' })()"
sleep 2.5
$AB get url
$AB eval "(() => JSON.stringify({ title: document.querySelector('h1')?.textContent.trim(), typeTiles: document.querySelectorAll('.grid.grid-cols-3 button').length, tabs: document.querySelectorAll('.tabs .tab').length, footer: [...document.querySelectorAll('nav.fixed a')].map(a=>a.textContent.trim()) }))()"

# --- БЛОК 5: локаль ES (кука vamos.locale) ---
echo "=== 5. Локаль ES: Constructor / Enunciativa / Todas las frases ==="
$AB cookies set vamos.locale es > /dev/null
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 3
$AB eval "(() => JSON.stringify({ title: document.querySelector('h1')?.textContent.trim(), tabs: document.querySelectorAll('.tabs .tab').length, types: [...document.querySelectorAll('.grid.grid-cols-3 button')].map(b=>b.textContent.replace(/\s+/g,' ').trim().slice(0,20)), cookie: (document.cookie.match(/vamos.locale=([^;]+)/)||[])[1] }))()"

# --- БЛОК 6: десктоп — шапка с Уроками, без Фраз; без overflow ---
echo "=== 6. Десктоп 1440x900: Уроки в шапке, Фраз нет ==="
$AB set viewport 1440 900
$AB cookies set vamos.locale ru > /dev/null
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 3
$AB eval "(() => JSON.stringify({ header: [...document.querySelectorAll('header .menu a')].map(a=>a.textContent.trim()), fit: document.documentElement.scrollWidth <= window.innerWidth }))()"
$AB screenshot /tmp/qa-constructor-desktop.png > /dev/null
$AB set device "iPhone 14"
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 3
$AB eval "(() => JSON.stringify({ fit: document.documentElement.scrollWidth <= window.innerWidth }))()"
$AB screenshot /tmp/qa-constructor-mobile.png > /dev/null
echo "=== ГОТОВО ==="
