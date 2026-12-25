#!/bin/bash
# qa-title-pills.sh — QA пилюль частей речи в названиях конструкций
# (запрос пользователя: «я бы показал части речи в виде раскрашенных
# пилюль и немного не так сокращённо (например, не "сущ.", а
# "существит."), главное чтобы всё вмещалось в одну строку»):
#   1) плитки шаблонов: названия пилюлями word-tile--* (синее
#      «существит.», янтарное «местоимение», серый пунктирный слот);
#   2) одна строка: ряд nowrap, визуальная ширина ≤ контейнера;
#   3) развёрнутые сокращения: «существит.», не «сущ.»;
#   4) экран 3: пилюли в заголовке «Все фразы шаблона»;
#   5) скриншоты мобильных плиток (390px) и десктопа.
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

# ранний прогресс (35 слов A1 — как в qa-constructor.sh)
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 2.5
$AB storage local set vamos.progress '{"version":1,"words":{"n-casa":{"correct":3,"wrong":0,"knownAt":1},"n-libro":{"correct":3,"wrong":0,"knownAt":1},"n-pan":{"correct":3,"wrong":0,"knownAt":1},"n-leche":{"correct":3,"wrong":0,"knownAt":1},"n-agua":{"correct":3,"wrong":0,"knownAt":1},"n-mesa":{"correct":3,"wrong":0,"knownAt":1},"n-escuela":{"correct":3,"wrong":0,"knownAt":1},"n-amigo":{"correct":3,"wrong":0,"knownAt":1},"n-mujer":{"correct":3,"wrong":0,"knownAt":1},"n-hombre":{"correct":3,"wrong":0,"knownAt":1},"n-perro":{"correct":3,"wrong":0,"knownAt":1},"n-gato":{"correct":3,"wrong":0,"knownAt":1},"v-ser":{"correct":3,"wrong":0,"knownAt":1},"v-estar":{"correct":3,"wrong":0,"knownAt":1},"v-hablar":{"correct":3,"wrong":0,"knownAt":1},"v-comer":{"correct":3,"wrong":0,"knownAt":1},"v-tener":{"correct":3,"wrong":0,"knownAt":1},"v-hacer":{"correct":3,"wrong":0,"knownAt":1},"p-yo":{"correct":3,"wrong":0,"knownAt":1},"p-tu":{"correct":3,"wrong":0,"knownAt":1},"p-usted":{"correct":3,"wrong":0,"knownAt":1},"p-el":{"correct":3,"wrong":0,"knownAt":1},"p-ella":{"correct":3,"wrong":0,"knownAt":1},"p-nosotros":{"correct":3,"wrong":0,"knownAt":1},"p-ustedes":{"correct":3,"wrong":0,"knownAt":1},"d-el":{"correct":3,"wrong":0,"knownAt":1},"d-la":{"correct":3,"wrong":0,"knownAt":1},"d-un":{"correct":3,"wrong":0,"knownAt":1},"d-una":{"correct":3,"wrong":0,"knownAt":1},"a-bueno":{"correct":3,"wrong":0,"knownAt":1},"a-grande":{"correct":3,"wrong":0,"knownAt":1},"a-nuevo":{"correct":3,"wrong":0,"knownAt":1},"a-bonito":{"correct":3,"wrong":0,"knownAt":1},"a-alto":{"correct":3,"wrong":0,"knownAt":1}},"answers":{"correct":60,"wrong":0},"streakDates":[],"achievements":{},"settings":{}}' > /dev/null
$AB reload > /dev/null
sleep 3
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Повествовательное'))?.click(); return 'ok' })()" > /dev/null
sleep 2.5

echo "=== 1. Плитки: пилюли word-tile--* и развёрнутые сокращения ==="
$AB eval "(() => { const cards=[...document.querySelectorAll('button.card')]; const rows=cards.map(c=>{ const box=c.querySelector('.w-full.overflow-hidden'); const pills=[...c.querySelectorAll('span.word-tile')]; return { t: c.textContent.replace(/\s+/g,' ').slice(0,80), pills: pills.map(p=>p.className.match(/word-tile--(\w+)/)?.[1]).join(','), dashed: pills.filter(p=>getComputedStyle(p).borderStyle==='dashed').length } }); return JSON.stringify({ tiles: cards.length, rows }) })()"

echo "=== 2. Одна строка: nowrap, визуальная ширина ряда ≤ контейнера ==="
$AB eval "(() => { const res=[...document.querySelectorAll('.w-full.overflow-hidden')].map(box=>{ const row=box.firstElementChild; const rw=row.getBoundingClientRect().width; const cw=box.clientWidth; return { oneLine: row.getBoundingClientRect().height < 40, nowrap: getComputedStyle(row).whiteSpace==='nowrap', fits: rw <= cw+1, scale: getComputedStyle(row).transform } }); return JSON.stringify({ boxes: res.length, allOneLine: res.every(r=>r.oneLine), allFit: res.every(r=>r.fits), sample: res.slice(0,3) }) })()"

echo "=== 3. Сокращения развёрнуты: «существит.», «местоимение», «инфинитив» ==="
$AB eval "(() => { const body=document.body.innerText; return JSON.stringify({ существит: body.includes('существит.'), местоимение: body.includes('местоимение'), инфинитив: body.includes('инфинитив'), старых_сущ: body.includes('сущ. '), старых_мест: /мест\. /.test(body) }) })()"
$AB screenshot /tmp/qa-pills-mobile.png > /dev/null

echo "=== 4. Экран 3: пилюли в «Все фразы шаблона» ==="
$AB eval "(() => { const cards=[...document.querySelectorAll('button.card')]; const best=cards.map(c=>({c,n:parseInt((c.textContent.match(/фраз: (\d+)/)||[])[1]||'0')})).sort((a,b)=>b.n-a.n)[0]; best.c.click(); return 'picked:'+best.n })()" > /dev/null
sleep 1.5
$AB eval "(() => { const head=[...document.querySelectorAll('h2')].find(h=>h.textContent.includes('Все фразы шаблона')); const wrap=head?.parentElement?.parentElement; const box=wrap?.querySelector('.w-full.overflow-hidden'); const pills=box?[...box.querySelectorAll('span.word-tile')]:[]; const row=box?.firstElementChild; return JSON.stringify({ header: !!head, pills: pills.map(p=>p.className.match(/word-tile--(\w+)/)?.[1]).join(','), fits: box ? row.getBoundingClientRect().width <= box.clientWidth+1 : false }) })()"

echo "=== 5. Десктоп 1440x900: плитки без переполнения ==="
$AB set viewport 1440 900
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 3
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Повествовательное'))?.click(); return 'ok' })()" > /dev/null
sleep 2.5
$AB eval "(() => { const res=[...document.querySelectorAll('.w-full.overflow-hidden')].map(box=>{ const row=box.firstElementChild; return row.getBoundingClientRect().width <= box.clientWidth+1 }); return JSON.stringify({ boxes: res.length, allFit: res.every(Boolean) }) })()"
$AB screenshot /tmp/qa-pills-desktop.png > /dev/null
$AB set device "iPhone 14"
echo "=== ГОТОВО ==="
