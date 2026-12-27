#!/bin/bash
# qa-goal-mode.sh — QA «Собери сам по цели» (план Фаза 4, генеративное ядро):
#   1) /phrases: кнопка «Собери сам по цели» на экране 1
#   2) карта целей: «Выбери цель» + карточки (цель по-русски, эталон по-испански)
#   3) дрилл цели (A1): guided-пример «Me gusta la música», банк БЕЗ отвлекающих
#      (errorless — 4 плитки), верная сборка → ✓, прогресс записан (phrases/XP)
#   4) «Дальше» на A1 — банк всё ещё errorless (guided всегда)
#   5) назад к карте целей; локаль ES: Arma tú por objetivos / Elige un objetivo
#   6) B1: первая сборка шаблона с тяжёлой осью — guided; после успеха банк
#      раскрыт — отвлекающие (семантические род/число/лицо + кураторские)
cd /home/z/my-project/vamos
PORT=3101
export PORT
node .output/server/index.mjs > /tmp/vamos-server.log 2>&1 &
SRV=$!
sleep 3
trap "kill $SRV 2>/dev/null" EXIT
curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1
AB="agent-browser"

# Ждать, пока в body появится текст (до ~12с) — рендер идёт после
# загрузки прогресса, фиксированные паузы гонят гонки
wait_text() {
  local needle="$1" tries=0
  while [ $tries -lt 24 ]; do
    if $AB eval "(() => document.body.innerText.includes('$needle'))()" 2>/dev/null | rg -q true; then
      return 0
    fi
    sleep 0.5
    tries=$((tries + 1))
  done
  return 1
}

click_btn() {
  $AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('$1')); b?.click(); return b?'clicked':'missing' })()"
}

# Ранний прогресс A1 + p-me (получатель gustar): все id существуют в словаре
SEED_A1='{"version":1,"words":{"p-yo":{"correct":3,"wrong":0,"knownAt":1},"p-tu":{"correct":3,"wrong":0,"knownAt":1},"p-usted":{"correct":3,"wrong":0,"knownAt":1},"p-el":{"correct":3,"wrong":0,"knownAt":1},"p-ella":{"correct":3,"wrong":0,"knownAt":1},"p-nosotros":{"correct":3,"wrong":0,"knownAt":1},"p-ustedes":{"correct":3,"wrong":0,"knownAt":1},"p-me":{"correct":3,"wrong":0,"knownAt":1},"v-ser":{"correct":3,"wrong":0,"knownAt":1},"v-estar":{"correct":3,"wrong":0,"knownAt":1},"v-gustar":{"correct":3,"wrong":0,"knownAt":1},"v-hablar":{"correct":3,"wrong":0,"knownAt":1},"v-comer":{"correct":3,"wrong":0,"knownAt":1},"v-tener":{"correct":3,"wrong":0,"knownAt":1},"v-hacer":{"correct":3,"wrong":0,"knownAt":1},"v-buscar":{"correct":3,"wrong":0,"knownAt":1},"v-dar":{"correct":3,"wrong":0,"knownAt":1},"n-casa":{"correct":3,"wrong":0,"knownAt":1},"n-mesa":{"correct":3,"wrong":0,"knownAt":1},"n-libro":{"correct":3,"wrong":0,"knownAt":1},"n-llave":{"correct":3,"wrong":0,"knownAt":1},"n-pan":{"correct":3,"wrong":0,"knownAt":1},"n-leche":{"correct":3,"wrong":0,"knownAt":1},"n-agua":{"correct":3,"wrong":0,"knownAt":1},"n-cafe":{"correct":3,"wrong":0,"knownAt":1},"n-escuela":{"correct":3,"wrong":0,"knownAt":1},"n-amigo":{"correct":3,"wrong":0,"knownAt":1},"n-mujer":{"correct":3,"wrong":0,"knownAt":1},"n-hombre":{"correct":3,"wrong":0,"knownAt":1},"n-perro":{"correct":3,"wrong":0,"knownAt":1},"n-gato":{"correct":3,"wrong":0,"knownAt":1},"n-musica":{"correct":3,"wrong":0,"knownAt":1},"n-carro":{"correct":3,"wrong":0,"knownAt":1},"d-el":{"correct":3,"wrong":0,"knownAt":1},"d-la":{"correct":3,"wrong":0,"knownAt":1},"d-un":{"correct":3,"wrong":0,"knownAt":1},"d-una":{"correct":3,"wrong":0,"knownAt":1},"a-cansado":{"correct":3,"wrong":0,"knownAt":1},"a-contento":{"correct":3,"wrong":0,"knownAt":1},"a-simpatico":{"correct":3,"wrong":0,"knownAt":1},"a-bueno":{"correct":3,"wrong":0,"knownAt":1},"a-grande":{"correct":3,"wrong":0,"knownAt":1},"prep-en":{"correct":3,"wrong":0,"knownAt":1},"prep-con":{"correct":3,"wrong":0,"knownAt":1}},"answers":{"correct":120,"wrong":0},"streakDates":[],"achievements":{},"settings":{}}'

echo "=== 1. Экран 1: кнопка «Собери сам по цели» ==="
$AB open http://localhost:$PORT/phrases > /dev/null
# Явная локаль ru: cookie живёт между запусками (прошлый прогон мог
# закончить в es — тогда ру-проверки ложно падают)
$AB eval "document.cookie='vamos.locale=ru; path=/'" > /dev/null
sleep 2
$AB storage local set vamos.progress "$SEED_A1" > /dev/null
$AB reload > /dev/null
wait_text "Микс шаблонов" || echo "!! экран 1 не прогрузился"
$AB eval "(() => { const t=document.body.innerText; return JSON.stringify({ goalBtn: t.includes('Собери сам по цели'), goalSub: t.includes('Цель по-русски'), mix: t.includes('Микс шаблонов') }) })()"

echo "=== 2. Карта целей: «Выбери цель» + карточки ==="
click_btn "Собери сам по цели" > /dev/null
wait_text "Выбери цель" || echo "!! карта целей не открылась"
$AB eval "(() => { const t=document.body.innerText; const cards=[...document.querySelectorAll('button.card')]; return JSON.stringify({ cardN: cards.length, gustar: t.includes('Сказать, что тебе нравится'), gustarEs: t.includes('Me gusta la música'), tener: t.includes('Сказать, что у тебя есть'), todos: t.includes('Сказать, что ты делаешь') }) })()"

echo "=== 3. Дрилл цели (A1): guided-пример, банк errorless ==="
$AB eval "(() => { const b=[...document.querySelectorAll('button.card')].find(x=>x.textContent.includes('Сказать, что тебе нравится')); b?.click(); return 'ok' })()" > /dev/null
wait_text "Мне нравится музыка" || echo "!! дрилл не открылся"
$AB eval "(() => { const t=document.body.innerText; const pool=[...document.querySelectorAll('button.word-tile')].map(b=>b.textContent.trim()); return JSON.stringify({ goalBadge: t.includes('Цель'), frase1: t.includes('Фраза 1'), pool, poolN: pool.length, errorless: pool.length===4 }) })()"

echo "=== 4. Верная сборка «me gusta la música»: ✓, прогресс записан ==="
$AB eval "(() => { const order=['me','gusta','la','música']; (async () => { for (const w of order) { const b=[...document.querySelectorAll('button.word-tile')].find(x=>x.textContent.trim()===w); b?.click(); await new Promise(r=>setTimeout(r,120)); } })(); return 'picking' })()" > /dev/null
sleep 1.5
$AB eval "(() => { [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Проверить')?.click(); return 'checked' })()" > /dev/null
sleep 2
$AB eval "(() => { const t=document.body.innerText; const p=JSON.parse(localStorage['vamos.progress']); const key=Object.keys(p.phrases||{}).find(k=>k.startsWith('t-pron-gustar-np')); return JSON.stringify({ ok: t.includes('✓'), next: [...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='Дальше'), phraseRecorded: !!key, correct: key? p.phrases[key].correct : 0, xp: p.xp||0 }) })()"

echo "=== 5. «Дальше» на A1: банк всё ещё errorless (guided всегда) ==="
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Дальше')?.click(); return 'ok' })()" > /dev/null
sleep 2
$AB eval "(() => { const t=document.body.innerText; const pool=[...document.querySelectorAll('button.word-tile')].map(b=>b.textContent.trim()); return JSON.stringify({ frase2: t.includes('Фраза 2'), poolN: pool.length, errorless: pool.length<=4 }) })()"

echo "=== 6. Назад к карте целей ==="
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')==='←')?.click(); return 'ok' })()" > /dev/null
wait_text "Выбери цель" || echo "!! назад не сработал"
$AB eval "(() => JSON.stringify({ backToGoals: document.body.innerText.includes('Выбери цель') }))()"

echo "=== 7. B1: tener — первая сборка guided (тяжёлая ось), после успеха — отвлекающие ==="
SEED_B1=$(echo "$SEED_A1" | sed 's/"settings":{}/"settings":{"level":"b1"}/')
$AB eval "document.cookie='vamos.locale=ru; path=/'" > /dev/null
$AB storage local set vamos.progress "$SEED_B1" > /dev/null
$AB reload > /dev/null
wait_text "Собери сам по цели" || echo "!! экран 1 (b1) не прогрузился"
click_btn "Собери сам по цели" > /dev/null
wait_text "Выбери цель" || echo "!! карта целей (b1) не открылась"
$AB eval "(() => { const b=[...document.querySelectorAll('button.card')].find(x=>x.textContent.includes('Сказать, что у тебя есть')); b?.click(); return 'ok' })()" > /dev/null
wait_text "У меня есть ключ" || echo "!! дрилл tener не открылся"
$AB eval "(() => { const t=document.body.innerText; const pool=[...document.querySelectorAll('button.word-tile')].map(b=>b.textContent.trim()); return JSON.stringify({ frase1: t.includes('Фраза 1'), poolN: pool.length, guided: pool.length===4 }) })()"
$AB eval "(() => { const order=['yo','tengo','una','llave']; (async () => { for (const w of order) { const b=[...document.querySelectorAll('button.word-tile')].find(x=>x.textContent.trim()===w); b?.click(); await new Promise(r=>setTimeout(r,120)); } })(); return 'picking' })()" > /dev/null
sleep 1.5
$AB eval "(() => { [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Проверить')?.click(); return 'checked' })()" > /dev/null
sleep 2
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Дальше')?.click(); return 'ok' })()" > /dev/null
sleep 2
$AB eval "(() => { const t=document.body.innerText; const pool=[...document.querySelectorAll('button.word-tile')].map(b=>b.textContent.trim()); return JSON.stringify({ frase2: t.includes('Фраза 2'), poolN: pool.length, revealed: pool.length>4 }) })()"

echo "=== 8. Локаль ES: цели по-испански ==="
$AB eval "document.cookie='vamos.locale=es; path=/'" > /dev/null
$AB reload > /dev/null
wait_text "Arma tú por objetivos" || echo "!! es-локаль не применилась"
$AB eval "(() => JSON.stringify({ goalBtn: document.body.innerText.includes('Arma tú por objetivos') }))()"
click_btn "Arma tú por objetivos" > /dev/null
wait_text "Elige un objetivo" || echo "!! карта целей (es) не открылась"
$AB eval "(() => { const t=document.body.innerText; return JSON.stringify({ pick: t.includes('Elige un objetivo'), goalsEs: t.includes('Dime qué te gusta')||t.includes('gusta')||t.includes('Objetivo') }) })()"
$AB eval "document.cookie='vamos.locale=ru; path=/'" > /dev/null

echo "=== ГОТОВО ==="
