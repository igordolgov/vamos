#!/bin/bash
# qa-swipe-import-weather.sh — QA трёх фич (коммит af0bf39):
#   1) карточки SRS: свайп влево = «Знаю», вправо = «Учить ещё»
#      (плюс подпись-подсказка, кнопки в порядке свайпа, клавиши ← →)
#   2) настройки: блок «Импорт и экспорт прогресса» (кнопки, диалог)
#   3) урок 38 «Погода»: слова в словаре, фразы в практике урока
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

# --- прогресс: слова известны + 4 карточки SRS с истёкшим сроком ---
$AB open http://localhost:$PORT/review > /dev/null
sleep 2
$AB storage local set vamos.progress '{"version":1,"words":{"n-casa":{"correct":3,"wrong":0,"knownAt":1},"n-perro":{"correct":3,"wrong":0,"knownAt":1},"n-gato":{"correct":3,"wrong":0,"knownAt":1},"n-libro":{"correct":3,"wrong":0,"knownAt":1}},"answers":{"correct":12,"wrong":0},"srs":{"n-casa":{"box":1,"due":1700000000000},"n-perro":{"box":1,"due":1700000000001},"n-gato":{"box":1,"due":1700000000002},"n-libro":{"box":1,"due":1700000000003}},"streakDates":[],"achievements":{},"settings":{}}' > /dev/null
$AB reload > /dev/null
sleep 2.5

echo "=== 1. Меню повторения: 4 карточки к сроку ==="
$AB eval "(() => { const t=document.body.innerText; return JSON.stringify({ badge: /4\\s+карт/.test(t) || t.includes('карточки'), startBtn: !!([...document.querySelectorAll('button')].find(b=>b.textContent.includes('Повторить'))) }) })()"

echo "=== 2. Старт сессии → лицо карточки ==="
$AB eval "[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Повторить'))?.click(); 'started'"
sleep 1.5
$AB eval "(() => { const t=document.body.innerText; return JSON.stringify({ face: t.includes('Как это по-испански?'), flip: t.includes('Нажмите на карточку') }) })()"

echo "=== 3. Переворот (клик) → оборот + подсказка свайпа ==="
$AB eval "document.querySelector('[role=\"button\"]')?.click(); 'flipped'"
sleep 1
$AB eval "(() => { const t=document.body.innerText; return JSON.stringify({ es: t.includes('casa'), ru: t.includes('дом'), know: t.includes('Знаю'), learn: t.includes('Учить ещё'), swipeHint: t.includes('Свайп: влево — «Знаю»') }) })()"

echo "=== 4. Порядок кнопок: «Знаю» слева, «Учить ещё» справа ==="
$AB eval "(() => { const btns=[...document.querySelectorAll('button')].filter(b=>b.textContent.includes('Знаю')||b.textContent.includes('Учить ещё')); const r=btns.map(b=>({t:b.textContent.trim(),x:Math.round(b.getBoundingClientRect().x)})); r.sort((a,b)=>a.x-b.x); return JSON.stringify(r.map(r=>r.t)) })()"

echo "=== 5. Свайп ВПРАВО = «Учить ещё» (rate(false): счётчик ошибок в сессии растёт) ==="
$AB eval "(() => { const card=document.querySelector('.touch-pan-y'); const r=card.getBoundingClientRect(); const y=r.top+r.height/2; const pd=new PointerEvent('pointerdown',{pointerId:9,clientX:r.left+200,clientY:y,bubbles:true}); card.dispatchEvent(pd); const mv=new PointerEvent('pointermove',{pointerId:9,clientX:r.left+200+150,clientY:y,bubbles:true}); card.dispatchEvent(mv); const up=new PointerEvent('pointerup',{pointerId:9,clientX:r.left+200+150,clientY:y,bubbles:true}); card.dispatchEvent(up); return 'swiped-right' })()"
sleep 0.6
$AB eval "(() => { const t=document.body.innerText; return JSON.stringify({ progress: (t.match(/\\d+\\s+из\\s+5/)||[])[0]||t.match(/\\d+ из \\d+/)?.[0], stillSameCard: t.includes('casa') }) })()"

echo "=== 6. Следующая карточка: свайп ВЛЕВО = «Знаю» ==="
$AB eval "document.querySelector('[role=\"button\"]')?.click(); 'flipped'"
sleep 0.8
$AB eval "(() => { const card=document.querySelector('.touch-pan-y'); const r=card.getBoundingClientRect(); const y=r.top+r.height/2; card.dispatchEvent(new PointerEvent('pointerdown',{pointerId:9,clientX:r.left+250,clientY:y,bubbles:true})); card.dispatchEvent(new PointerEvent('pointermove',{pointerId:9,clientX:r.left+250-150,clientY:y,bubbles:true})); card.dispatchEvent(new PointerEvent('pointerup',{pointerId:9,clientX:r.left+250-150,clientY:y,bubbles:true})); return 'swiped-left' })()"
sleep 0.6
$AB eval "(() => { const t=document.body.innerText; return JSON.stringify({ progress: t.match(/\\d+ из \\d+/)?.[0] }) })()"

echo "=== 7. Клавиша → тоже оценка (стрелка вправо = Учить ещё) ==="
$AB eval "document.querySelector('[role=\"button\"]')?.click(); 'flipped'"
sleep 0.8
$AB eval "(() => { const card=document.querySelector('.touch-pan-y'); card.focus(); card.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})); return 'arrow-right' })()"
sleep 0.6
$AB eval "(() => ({ progress: document.body.innerText.match(/\\d+ из \\d+/)?.[0] }))"

echo "=== 8. Настройки: блок импорта/экспорта ==="
$AB open http://localhost:$PORT/settings > /dev/null
sleep 2
$AB eval "(() => { const t=document.body.innerText; const btns=[...document.querySelectorAll('button')].map(b=>b.textContent.trim()); return JSON.stringify({ title: t.includes('Импорт и экспорт прогресса'), export: btns.includes('⬇️ Экспорт'), import: btns.includes('⬆️ Импорт'), fileInput: !!document.querySelector('input[type=file]'), hint: t.includes('Импорт заменяет текущий прогресс') }) })()"

echo "=== 9. Настройки: битый файл → тост об ошибке (без замены прогресса) ==="
$AB eval "(() => { const input=document.querySelector('input[type=file]'); const dt=new DataTransfer(); dt.items.add(new File(['{не json'], 'bad.json', {type:'application/json'})); input.files=dt.files; input.dispatchEvent(new Event('change',{bubbles:true})); return 'file-set' })()"
sleep 1
$AB eval "(() => JSON.stringify({ toast: document.body.innerText.includes('не похож на прогресс'), confirmShown: document.body.innerText.includes('Заменить текущий прогресс') }))"

echo "=== 10. Настройки: валидный файл → подтверждение → импорт, тост успех ==="
$AB eval "(() => { const src=localStorage.getItem('vamos.progress'); const good=JSON.stringify({version:1,words:{'n-sol':{correct:9,wrong:2,knownAt:555}},answers:{correct:99,wrong:3},srs:{},streakDates:['2026-11-27'],achievements:{},settings:{fontSize:'l'}}); const input=document.querySelector('input[type=file]'); const dt=new DataTransfer(); dt.items.add(new File([good], 'vamos-progress-2026-11-28.json', {type:'application/json'})); input.files=dt.files; input.dispatchEvent(new Event('change',{bubbles:true})); return 'file-set' })()"
sleep 1
$AB eval "(() => { const t=document.body.innerText; if(!t.includes('vamos-progress-2026-11-28.json')) return 'NO CONFIRM'; const yes=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Да'); yes?.click(); return 'confirmed' })()"
sleep 1
$AB eval "(() => { const p=JSON.parse(localStorage.getItem('vamos.progress')); return JSON.stringify({ toast: document.body.innerText.includes('Прогресс восстановлен'), solKnownAt: p.words['n-sol']?.knownAt, fontSize: p.settings?.fontSize }) })()"

echo "=== 11. Урок 38 «Погода»: слова в словаре ==="
$AB open http://localhost:$PORT/words > /dev/null
sleep 2
$AB eval "(() => { const t=document.body.innerText; return JSON.stringify({ clima: t.includes('clima'), frio: t.includes('frío'), llueve: t.includes('llover'), nublado: t.includes('nublado'), lesson38: t.includes('Погода') }) })()"

echo "=== 12. Практика урока 38: фразы погоды в сборке ==="
$AB open "http://localhost:$PORT/practice?lesson=38" > /dev/null
sleep 2.5
$AB eval "(() => { const t=document.body.innerText; return JSON.stringify({ text: t.slice(0, 300).replace(/\\n+/g,' | ') }) })()"
