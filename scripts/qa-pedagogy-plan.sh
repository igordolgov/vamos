#!/bin/bash
# qa-pedagogy-plan.sh — QA фаз 1–3 сводного плана (педагогика):
#   1) /phrases экран 1: «Шаблон недели» (детерминированный) + «Микс шаблонов»
#   2) микс: плитка → фраза; кнопка «Микс шаблонов» на экране фразы
#      меняет шаблоны (последовательность названий конструкций)
#   3) экран 2: точки уровней на плитках (48 точек на 16 плитках)
#   4) /practice «Сборка фразы»: первая ошибка — «попробуй ещё раз», эталон
#      не раскрыт, счётчик ✗ уже вырос (честная статистика); вторая
#      ошибка → эталон раскрыт
#   5) локаль ES: Mezcla de plantillas / Plantilla de la semana
#   6) ситуация: select скрыт, когда в пуле меньше двух ситуаций
cd /home/z/my-project/vamos
PORT=3101
export PORT
node .output/server/index.mjs > /tmp/vamos-server.log 2>&1 &
SRV=$!
sleep 3
trap "kill $SRV 2>/dev/null" EXIT
curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1
AB="agent-browser"
clean() { echo "$1" | tr -d "\"'\\\\" | tr '\n' ' '; echo; }

# Ранний прогресс A1 (все id существуют в словаре; n-carro, не n-coche!)
SEED='{"version":1,"words":{"p-yo":{"correct":3,"wrong":0,"knownAt":1},"p-tu":{"correct":3,"wrong":0,"knownAt":1},"p-usted":{"correct":3,"wrong":0,"knownAt":1},"p-el":{"correct":3,"wrong":0,"knownAt":1},"p-ella":{"correct":3,"wrong":0,"knownAt":1},"p-nosotros":{"correct":3,"wrong":0,"knownAt":1},"p-ustedes":{"correct":3,"wrong":0,"knownAt":1},"v-ser":{"correct":3,"wrong":0,"knownAt":1},"v-estar":{"correct":3,"wrong":0,"knownAt":1},"v-gustar":{"correct":3,"wrong":0,"knownAt":1},"v-hablar":{"correct":3,"wrong":0,"knownAt":1},"v-comer":{"correct":3,"wrong":0,"knownAt":1},"v-tener":{"correct":3,"wrong":0,"knownAt":1},"v-hacer":{"correct":3,"wrong":0,"knownAt":1},"v-buscar":{"correct":3,"wrong":0,"knownAt":1},"v-dar":{"correct":3,"wrong":0,"knownAt":1},"n-casa":{"correct":3,"wrong":0,"knownAt":1},"n-mesa":{"correct":3,"wrong":0,"knownAt":1},"n-libro":{"correct":3,"wrong":0,"knownAt":1},"n-llave":{"correct":3,"wrong":0,"knownAt":1},"n-pan":{"correct":3,"wrong":0,"knownAt":1},"n-leche":{"correct":3,"wrong":0,"knownAt":1},"n-agua":{"correct":3,"wrong":0,"knownAt":1},"n-cafe":{"correct":3,"wrong":0,"knownAt":1},"n-escuela":{"correct":3,"wrong":0,"knownAt":1},"n-amigo":{"correct":3,"wrong":0,"knownAt":1},"n-mujer":{"correct":3,"wrong":0,"knownAt":1},"n-hombre":{"correct":3,"wrong":0,"knownAt":1},"n-perro":{"correct":3,"wrong":0,"knownAt":1},"n-gato":{"correct":3,"wrong":0,"knownAt":1},"n-musica":{"correct":3,"wrong":0,"knownAt":1},"n-carro":{"correct":3,"wrong":0,"knownAt":1},"d-el":{"correct":3,"wrong":0,"knownAt":1},"d-la":{"correct":3,"wrong":0,"knownAt":1},"d-un":{"correct":3,"wrong":0,"knownAt":1},"d-una":{"correct":3,"wrong":0,"knownAt":1},"a-cansado":{"correct":3,"wrong":0,"knownAt":1},"a-contento":{"correct":3,"wrong":0,"knownAt":1},"a-simpatico":{"correct":3,"wrong":0,"knownAt":1},"a-bueno":{"correct":3,"wrong":0,"knownAt":1},"a-grande":{"correct":3,"wrong":0,"knownAt":1},"prep-en":{"correct":3,"wrong":0,"knownAt":1},"prep-con":{"correct":3,"wrong":0,"knownAt":1}},"answers":{"correct":120,"wrong":0},"streakDates":[],"achievements":{},"settings":{}}'

echo "=== 1. Экран 1: «Шаблон недели» + «Микс шаблонов» ==="
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 2.5
$AB storage local set vamos.progress "$SEED" > /dev/null
$AB reload > /dev/null
sleep 3
$AB eval "(() => { const t=document.body.innerText; return JSON.stringify({ week: t.includes('Шаблон недели'), mix: t.includes('Микс шаблонов'), mixSub: t.includes('Случайный шаблон') }) })()"

echo "=== 2. Неделя детерминирована (та же после перезагрузки) ==="
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Шаблон недели')); return b ? b.textContent.replace(/\s+/g,' ').trim() : 'none' })()"
$AB reload > /dev/null
sleep 2.5
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Шаблон недели')); return b ? b.textContent.replace(/\s+/g,' ').trim() : 'none' })()"

echo "=== 3. Микс с плитки: экран фразы + кнопки ==="
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Микс шаблонов'))?.click(); return 'ok' })()" > /dev/null
sleep 2
$AB eval "(() => JSON.stringify({ phraseScreen: document.body.innerText.includes('Все фразы шаблона'), mixBtns: [...document.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Микс шаблонов').length, slots: document.body.innerText.includes('Кто') || document.body.innerText.includes('Действие') || document.body.innerText.includes('Фраза') }))()"

echo "=== 4. 7 нажатий «Микс шаблонов»: названия конструкций (≤2 подряд одинаковых) ==="
capture() {
  $AB eval "(() => { const h=[...document.querySelectorAll('h2')].find(x=>x.textContent.includes('Все фразы шаблона')); const tt=h?.parentElement?.nextElementSibling; return tt? tt.textContent.replace(/\s+/g,' ') : 'none' })()" > /tmp/tpl-$1.txt
  $AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Микс шаблонов')?.click(); return 'mix' })()" > /dev/null
  sleep 1.6
}
for i in 0 1 2 3 4 5 6; do capture $i; done
python3 - <<'PY'
import re, glob
seq = []
for f in sorted(glob.glob('/tmp/tpl-*.txt')):
    raw = open(f).read().strip()
    m = re.search(r'"(.*)"', raw)
    seq.append((m.group(1) if m else raw).strip())
seq = [s for s in seq if s and s != 'none']
runs, run = ([], 1)
for i in range(1, len(seq)):
    run = run + 1 if seq[i] == seq[i-1] else 1
    runs.append(run)
print('SEQ:', seq)
print('MAX_RUN:', max(runs) if runs else 0, '(допустимо ≤ 2: окно из 2 подряд исключается)')
PY

echo "=== 5. Экран 2: точки уровней (по 3 на плитку) + select ситуации ==="
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='←')?.click(); return 'ok' })()" > /dev/null
sleep 1.5
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='←')?.click(); return 'ok' })()" > /dev/null
sleep 1.5
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Повествовательное'))?.click(); return 'ok' })()" > /dev/null
sleep 2
$AB eval "(() => JSON.stringify({ tiles: document.querySelectorAll('button.card').length, selects: document.querySelectorAll('select').length, dots: document.querySelectorAll('.rounded-full.inline-block').length }))()"

echo "=== 6. Практика: сборка → первая ошибка = «попробуй ещё раз» (✗ уже записан) ==="
$AB open http://localhost:$PORT/practice > /dev/null
sleep 2.5
$AB eval "(() => { const b=[...document.querySelectorAll('button,a')].find(x=>x.textContent.includes('Сборка фразы')); b?.click(); return 'ok' })()" > /dev/null
sleep 3
$AB eval "(() => { const pool=[...document.querySelectorAll('button.word-tile')].filter(b=>!b.disabled); pool.slice().reverse().forEach(b=>b.click()); return JSON.stringify({ pool: pool.length }) })()"
sleep 1.2
$AB eval "(() => { const before=document.body.innerText.match(/(\d+)\s*✗/); window.__wrongBefore=before?before[1]:'0'; [...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Проверить')?.click(); return 'checked' })()" > /dev/null
sleep 1.2
$AB eval "(() => { const t=document.body.innerText; const after=t.match(/(\d+)\s*✗/); return JSON.stringify({ retry: t.includes('попробуй ещё раз'), revealed: t.includes('Верный ответ:'), redZone: document.querySelector('[aria-label=\"Собранная фраза\"]')?.className.includes('border-error') ?? false, wrongBefore: window.__wrongBefore, wrongAfter: after?after[1]:'?', tiles: document.querySelectorAll('[data-pos]').length }) })()"

echo "=== 7. Вторая ошибка: эталон раскрывается, повторный ✗ НЕ начисляется ==="
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Проверить')?.click(); return 'checked2' })()" > /dev/null
sleep 1.2
$AB eval "(() => { const t=document.body.innerText; const w=t.match(/(\d+)\s*✗/); return JSON.stringify({ revealed: t.includes('Верный ответ:'), stillRetry: t.includes('попробуй ещё раз'), wrong: w?w[1]:'?' }) })()"

echo "=== 8. Локаль ES: микс и неделя по-испански (cookie vamos.locale) ==="
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 2
$AB eval "(() => { document.cookie='vamos.locale=es; path=/; max-age=31536000'; return document.cookie })()" > /dev/null
$AB reload > /dev/null
sleep 2.5
$AB eval "(() => { const t=document.body.innerText; return JSON.stringify({ mixEs: t.includes('Mezcla de plantillas'), weekEs: t.includes('Plantilla de la semana') }) })()"

echo "=== QA done ==="
