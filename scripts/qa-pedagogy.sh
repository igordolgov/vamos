#!/bin/bash
# qa-pedagogy.sh — QA педагогических полей (запрос «Педагогическая
# психология: что улучшить в schema.ts и templates.ts»):
#   1) экран 2: фильтр по функции («Все функции» + функции CEFR) вместо
#      грамматической группы; фильтр работает (сужает плитки);
#   2) worked example: первое открытие шаблона = каноничная фраза
#      (Es un libro из guidedDefaults), «Случайная сборка» дальше — вариации;
#   3) контрастивная карточка «Разница с русским» + кнопки «Сравнить»
#      с пилюлями парного шаблона;
#   4) worked-пример не повторяется в одной сессии: после первой сборки
#      — случайные фразы.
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

# ранний прогресс (35 слов A1)
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 2.5
$AB storage local set vamos.progress '{"version":1,"words":{"n-casa":{"correct":3,"wrong":0,"knownAt":1},"n-libro":{"correct":3,"wrong":0,"knownAt":1},"n-pan":{"correct":3,"wrong":0,"knownAt":1},"n-leche":{"correct":3,"wrong":0,"knownAt":1},"n-agua":{"correct":3,"wrong":0,"knownAt":1},"n-mesa":{"correct":3,"wrong":0,"knownAt":1},"n-escuela":{"correct":3,"wrong":0,"knownAt":1},"n-amigo":{"correct":3,"wrong":0,"knownAt":1},"n-mujer":{"correct":3,"wrong":0,"knownAt":1},"n-hombre":{"correct":3,"wrong":0,"knownAt":1},"n-perro":{"correct":3,"wrong":0,"knownAt":1},"n-gato":{"correct":3,"wrong":0,"knownAt":1},"v-ser":{"correct":3,"wrong":0,"knownAt":1},"v-estar":{"correct":3,"wrong":0,"knownAt":1},"v-hablar":{"correct":3,"wrong":0,"knownAt":1},"v-comer":{"correct":3,"wrong":0,"knownAt":1},"v-tener":{"correct":3,"wrong":0,"knownAt":1},"v-hacer":{"correct":3,"wrong":0,"knownAt":1},"p-yo":{"correct":3,"wrong":0,"knownAt":1},"p-tu":{"correct":3,"wrong":0,"knownAt":1},"p-usted":{"correct":3,"wrong":0,"knownAt":1},"p-el":{"correct":3,"wrong":0,"knownAt":1},"p-ella":{"correct":3,"wrong":0,"knownAt":1},"p-nosotros":{"correct":3,"wrong":0,"knownAt":1},"p-ustedes":{"correct":3,"wrong":0,"knownAt":1},"d-el":{"correct":3,"wrong":0,"knownAt":1},"d-la":{"correct":3,"wrong":0,"knownAt":1},"d-un":{"correct":3,"wrong":0,"knownAt":1},"d-una":{"correct":3,"wrong":0,"knownAt":1},"a-bueno":{"correct":3,"wrong":0,"knownAt":1},"a-grande":{"correct":3,"wrong":0,"knownAt":1},"a-nuevo":{"correct":3,"wrong":0,"knownAt":1},"a-bonito":{"correct":3,"wrong":0,"knownAt":1},"a-alto":{"correct":3,"wrong":0,"knownAt":1}},"answers":{"correct":60,"wrong":0},"streakDates":[],"achievements":{},"settings":{}}' > /dev/null
$AB reload > /dev/null
sleep 3
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Повествовательное'))?.click(); return 'ok' })()" > /dev/null
sleep 2.5

echo "=== 1. Фильтр по функции вместо грамматической группы ==="
$AB eval "(() => { const sel=document.querySelector('select'); if(!sel) return 'NO SELECT'; const opts=[...sel.options].map(o=>o.textContent.trim()); return JSON.stringify({ first: opts[0], count: opts.length, sample: opts.slice(1, 6) }) })()"
$AB eval "(() => { const sel=document.querySelector('select'); const before=document.querySelectorAll('button.card').length; sel.value=[...sel.options].find(o=>o.textContent.includes('описать'))?.value ?? 'all'; sel.dispatchEvent(new Event('change')); return 'tiles_before:'+before })()" > /dev/null
sleep 1.2
$AB eval "(() => JSON.stringify({ tiles_filtered: document.querySelectorAll('button.card').length }))()"

echo "=== 2. Worked example: первая фраза — Es un libro ==="
$AB eval "(() => { sel.value='all'; sel.dispatchEvent(new Event('change')); return 'reset' })()" > /dev/null
sleep 1
$AB eval "(() => { const cards=[...document.querySelectorAll('button.card')]; const t=cards.find(c=>c.textContent.includes('ser + un/una')); (t??cards[0]).click(); return 'picked' })()" > /dev/null
sleep 1.5
$AB eval "(() => { const es=[...document.querySelectorAll('.card span.word-tile')].map(s=>s.textContent).join(' '); return JSON.stringify({ firstPhrase: es }) })()"
echo "--- «Случайная сборка» — дальше случайные (fading) ---"
for i in 1 2 3; do
  $AB eval "(() => { [...document.querySelectorAll('button')].find(x=>x.textContent.includes('Случайная сборка'))?.click(); return 'p' })()" > /dev/null
  sleep 0.7
  $AB eval "(() => [...document.querySelectorAll('.card span.word-tile')].map(s=>s.textContent).join(' '))()"
done

echo "=== 3. Контрастная карточка «Разница с русским» + «Сравнить» ==="
$AB eval "(() => { [...document.querySelectorAll('button')].find(x=>x.textContent.includes('Другой шаблон'))?.click(); return 'back' })()" > /dev/null
sleep 1.5
$AB eval "(() => { const t=[...document.querySelectorAll('button.card')].find(c=>c.textContent.includes('местоимение + estar + en + место')); if(!t) return 'NO TILE'; t.click(); return 'picked' })()" > /dev/null
sleep 1.5
$AB eval "(() => { const cards=[...document.querySelectorAll('.card')]; const cc=cards.find(c=>c.textContent.includes('Разница с русским')); const btn=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Сравнить:')); return JSON.stringify({ contrastCard: !!cc, note: cc?.textContent.replace(/\s+/g,' ').slice(0,140), compareBtn: !!btn, btnPills: btn ? [...btn.querySelectorAll('span.word-tile')].map(p=>p.textContent).join(' ') : null }) })()"
$AB screenshot /tmp/qa-contrast.png > /dev/null

echo "=== 4. Кнопка «Сравнить» переключает шаблон ==="
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Сравнить:'))?.click(); return 'clicked' })()" > /dev/null
sleep 1.5
$AB eval "(() => JSON.stringify({ phrase: [...document.querySelectorAll('.card span.word-tile')].map(s=>s.textContent).join(' '), nowNote: [...document.querySelectorAll('.card')].some(c=>c.textContent.includes('происхождение')) }))()"
echo "=== ГОТОВО ==="
