#!/bin/bash
# qa-gray-menu.sh — QA правок «какое-то меню» и серых плиток:
#   1) подсказка артикля согласуется с РУССКИМ родом: un menú → «(какое-то) меню»
#      (юнит-тест cafe.spec.ts; здесь — визуальная проверка плиток)
#   2) плитки собранной фразы без ролевой окраски — серые (.word-tile--plain),
#      а не терракотовый btn-primary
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

# --- прогресс: известные слова ранних уроков + прилагательные ---
$AB open http://localhost:$PORT/practice > /dev/null
sleep 2
$AB storage local set vamos.progress '{"version":1,"words":{"n-casa":{"correct":3,"wrong":0,"knownAt":1},"n-libro":{"correct":3,"wrong":0,"knownAt":1},"n-pan":{"correct":3,"wrong":0,"knownAt":1},"n-leche":{"correct":3,"wrong":0,"knownAt":1},"n-agua":{"correct":3,"wrong":0,"knownAt":1},"n-mesa":{"correct":3,"wrong":0,"knownAt":1},"n-escuela":{"correct":3,"wrong":0,"knownAt":1},"n-amigo":{"correct":3,"wrong":0,"knownAt":1},"n-mujer":{"correct":3,"wrong":0,"knownAt":1},"n-hombre":{"correct":3,"wrong":0,"knownAt":1},"n-perro":{"correct":3,"wrong":0,"knownAt":1},"n-gato":{"correct":3,"wrong":0,"knownAt":1},"v-ser":{"correct":3,"wrong":0,"knownAt":1},"v-estar":{"correct":3,"wrong":0,"knownAt":1},"v-hablar":{"correct":3,"wrong":0,"knownAt":1},"v-comer":{"correct":3,"wrong":0,"knownAt":1},"v-tener":{"correct":3,"wrong":0,"knownAt":1},"v-hacer":{"correct":3,"wrong":0,"knownAt":1},"p-yo":{"correct":3,"wrong":0,"knownAt":1},"p-tu":{"correct":3,"wrong":0,"knownAt":1},"p-usted":{"correct":3,"wrong":0,"knownAt":1},"p-el":{"correct":3,"wrong":0,"knownAt":1},"p-ella":{"correct":3,"wrong":0,"knownAt":1},"d-el":{"correct":3,"wrong":0,"knownAt":1},"d-la":{"correct":3,"wrong":0,"knownAt":1},"d-un":{"correct":3,"wrong":0,"knownAt":1},"d-una":{"correct":3,"wrong":0,"knownAt":1},"a-bueno":{"correct":3,"wrong":0,"knownAt":1},"a-grande":{"correct":3,"wrong":0,"knownAt":1},"a-nuevo":{"correct":3,"wrong":0,"knownAt":1},"a-bonito":{"correct":3,"wrong":0,"knownAt":1},"a-alto":{"correct":3,"wrong":0,"knownAt":1}},"answers":{"correct":50,"wrong":0},"streakDates":[],"achievements":{},"settings":{}}' > /dev/null

echo "=== 1. Сборка фразы: пул плиток на месте ==="
$AB open "http://localhost:$PORT/practice" > /dev/null
sleep 3
$AB eval "[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Сборка фразы'))?.click(); 'build-started'"
sleep 2.5
$AB eval "(() => { const pool=[...document.querySelectorAll('button.word-tile')].filter(b=>!b.closest('[aria-label=\"Собранная фраза\"]')&&b.offsetParent); return JSON.stringify({ pool: pool.map(b=>b.textContent.trim()) }) })()"

echo "=== 2. Клик по прилагательному (если есть) → плитка во фразе СЕРАЯ ==="
$AB eval "(() => { const pool=[...document.querySelectorAll('button.word-tile')].filter(b=>!b.closest('[aria-label=\"Собранная фраза\"]')&&b.offsetParent); const adj=pool.find(b=>/grande|buen|nuevo|bonit|alto/i.test(b.textContent))||pool[0]; if(!adj) return 'NO_POOL'; const txt=adj.textContent.trim(); adj.click(); return 'clicked:'+txt })()"
sleep 0.8
$AB eval "(() => { const built=document.querySelector('[aria-label=\"Собранная фраза\"] button.word-tile'); if(!built) return 'NO_BUILT'; const cs=getComputedStyle(built); return JSON.stringify({ cls: built.className.split(' ').filter(c=>c.startsWith('word-tile--')), bg: cs.backgroundColor, color: cs.color }) })()"

echo "=== 3. Терракотового btn-primary среди собранных плиток нет ==="
$AB eval "(() => { const built=[...document.querySelectorAll('[aria-label=\"Собранная фраза\"] button.word-tile')]; const terracotta=built.filter(b=>{const c=getComputedStyle(b).backgroundColor; return /rgb\((19[0-9]|2[0-2][0-9]),\s*(7[0-9]|9[0-9]|1[0-2][0-9]),\s*(4[0-9]|5[0-9]|6[0-9])\)/.test(c)}); return JSON.stringify({ count: built.length, terracotta: terracotta.length }) })()"

echo "=== 4. Второе упражнение: ещё раз (шанс на другую роль/адъектив) ==="
$AB open "http://localhost:$PORT/practice" > /dev/null
sleep 2.5
$AB eval "[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Сборка фразы'))?.click(); 'build-started'"
sleep 2.5
$AB eval "(() => { const pool=[...document.querySelectorAll('button.word-tile')].filter(b=>!b.closest('[aria-label=\"Собранная фраза\"]')&&b.offsetParent); const adj=pool.find(b=>/grande|buen|nuevo|bonit|alto/i.test(b.textContent))||pool[0]; if(!adj) return 'NO_POOL'; adj.click(); return 'clicked:'+adj.textContent.trim() })()"
sleep 0.8
$AB eval "(() => { const built=document.querySelector('[aria-label=\"Собранная фраза\"] button.word-tile'); if(!built) return 'NO_BUILT'; const cs=getComputedStyle(built); return JSON.stringify({ cls: built.className.split(' ').filter(c=>c.startsWith('word-tile--')), bg: cs.backgroundColor, color: cs.color }) })()"

echo "=== 5. Скриншот для визуальной проверки ==="
$AB screenshot /tmp/build-gray.png && echo "screenshot saved"
