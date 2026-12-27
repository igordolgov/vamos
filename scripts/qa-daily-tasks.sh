#!/bin/bash
# qa-daily-tasks.sh — смок «Фразы дня», карты задач и masteryGate
# (план слой B) на прод-сборке: /phrases экран 1 — карта дня, чипы
# задач с прогрессом (закрытые — галка), «Шаблон недели»; ES-локаль;
# замки masteryGate не падают, микс открывает шаблоны.
cd /home/z/my-project/vamos
PORT=3104
export PORT
node .output/server/index.mjs > /tmp/vamos-smoke5.log 2>&1 &
SRV=$!
sleep 3
trap "kill $SRV 2>/dev/null" EXIT
curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/phrases || exit 1
AB="agent-browser"

# Сид: t-pron-ser-adj 7 верных, t-pron-gustar-np 6 — задачи describe/likes закрыты
SEED='{"version":1,"words":{"p-yo":{"correct":3,"wrong":0,"knownAt":1},"p-tu":{"correct":3,"wrong":0,"knownAt":1},"p-el":{"correct":3,"wrong":0,"knownAt":1},"p-ella":{"correct":3,"wrong":0,"knownAt":1},"p-nosotros":{"correct":3,"wrong":0,"knownAt":1},"v-ser":{"correct":3,"wrong":0,"knownAt":1},"v-estar":{"correct":3,"wrong":0,"knownAt":1},"v-gustar":{"correct":3,"wrong":0,"knownAt":1},"v-hablar":{"correct":3,"wrong":0,"knownAt":1},"v-trabajar":{"correct":3,"wrong":0,"knownAt":1},"v-comer":{"correct":3,"wrong":0,"knownAt":1},"v-tener":{"correct":3,"wrong":0,"knownAt":1},"v-hacer":{"correct":3,"wrong":0,"knownAt":1},"n-casa":{"correct":3,"wrong":0,"knownAt":1},"n-mesa":{"correct":3,"wrong":0,"knownAt":1},"n-libro":{"correct":3,"wrong":0,"knownAt":1},"n-cafe":{"correct":3,"wrong":0,"knownAt":1},"n-pan":{"correct":3,"wrong":0,"knownAt":1},"n-musica":{"correct":3,"wrong":0,"knownAt":1},"d-el":{"correct":3,"wrong":0,"knownAt":1},"d-la":{"correct":3,"wrong":0,"knownAt":1},"d-un":{"correct":3,"wrong":0,"knownAt":1},"d-una":{"correct":3,"wrong":0,"knownAt":1},"a-cansado":{"correct":3,"wrong":0,"knownAt":1},"a-bueno":{"correct":3,"wrong":0,"knownAt":1},"a-contento":{"correct":3,"wrong":0,"knownAt":1}},"phrases":{"t-pron-ser-adj|0|aff":{"practiced":7,"correct":7},"t-pron-gustar-np|0|aff":{"practiced":6,"correct":6}},"answers":{"correct":60,"wrong":0},"streakDates":[],"achievements":{},"settings":{}}'

echo "=== 1. Экран 1: «Фраза дня» + карта задач ==="
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 2.5
$AB storage local set vamos.progress "$SEED" > /dev/null
$AB reload > /dev/null
sleep 2.5
$AB eval "(()=>{const h2=Array.from(document.querySelectorAll('h2')).find(h=>h.textContent.includes('Что ты уже умеешь'));if(!h2)return 'нет карты';const card=h2.closest('.card');const chips=card.querySelectorAll('.grid > *');const done=Array.from(chips).filter(c=>c.className.includes('success')).length;const day=Array.from(document.querySelectorAll('button')).map(b=>b.textContent.replace(/\\s+/g,' ').trim()).find(t=>t.startsWith('Фраза дня'));return 'чипов='+chips.length+' закрыто='+done+' | фраза дня: '+day})()"

echo "=== 2. Детерминизм: перезагрузка — фраза дня та же ==="
D1=$($AB eval "Array.from(document.querySelectorAll('button p')).map(p=>p.textContent.trim()).find(t=>t.length>5&&/^[A-ZÁÉÍÓÚÑ¿]/.test(t))")
$AB reload > /dev/null; sleep 2
D2=$($AB eval "Array.from(document.querySelectorAll('button p')).map(p=>p.textContent.trim()).find(t=>t.length>5&&/^[A-ZÁÉÍÓÚÑ¿]/.test(t))")
[ "$D1" = "$D2" ] && echo "OK: «$D1» стабильна" || echo "FAIL: «$D1» → «$D2»"

echo "=== 3. «Поделиться» — фолбэк в буфер + тост ==="
$AB click "button.btn:has-text('Поделиться')" > /dev/null 2>&1 || $AB eval "Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('Поделиться'))?.click()" > /dev/null
sleep 0.8
$AB eval "document.body.textContent.includes('скопирована') ? 'тост показан' : 'тоста нет'"

echo "=== 4. Фраза дня: клик открывает шаблон ==="
$AB eval "Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('Él hace')||b.querySelector('p'))?.click()" > /dev/null 2>&1 || true
sleep 1.2
$AB eval "document.body.textContent.includes('Все фразы шаблона') ? 'экран фразы открыт' : 'не открылся'"

echo "=== 5. Локаль ES: подписи карты и дня ==="
$AB eval "document.cookie='vamos.locale=es;path=/;max-age=31536000'; 'ok'" > /dev/null
$AB reload > /dev/null
sleep 2.5
$AB eval "['Frase del día','Lo que ya sabes decir','Compartir'].map(t=>document.body.textContent.includes(t)?t+' ✓':t+' ✗').join(' · ')"

echo "=== 6. Консоль без ошибок ==="
$AB console 2>&1 | rg -i "error" | rg -v "favicon|404" | head -3 || echo "консоль чиста"
