#!/bin/bash
# qa-conj-lesson.sh — QA дрилла «Спряжений» из практики по уроку
# (жалоба: в уроке 74 «Прошедшее: недавнее (perfecto)» «Спряжения»
# показывали фразы с маркерами «на этой неделе», а не he comido):
#   1) урок 74: ось Perfecto предвыбрана (не «Микс»), упражнение —
#      спряжение, сессия 10 упражнений (пул глаголов, не 2 маркера)
#   2) «Дальше» по ошибкам — ось остаётся Perfecto
#   3) урок 40: предвыбор Indefinido; урок 75 (без своей оси) — «Микс»
#   4) чип «Микс» в уроке 74: дрилл не вырождается в тест-выбор
# Запуск: PORT=3300 bash scripts/qa-conj-lesson.sh  (нужен прод-билд .output)
set -e
cd /home/z/my-project/vamos

PORT=${PORT:-3300}
export PORT
pkill -f '.output/server/index.mjs' 2>/dev/null || true
sleep 1
node .output/server/index.mjs > /tmp/qa-conjlesson-server.log 2>&1 &
SRV=$!
sleep 3
cleanup() { kill $SRV 2>/dev/null; }
trap cleanup EXIT

curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1

AB="agent-browser"
fail() { echo "QA FAIL: $1"; exit 1; }
clean() { echo "$1" | tr -d '"\\'; }

$AB set viewport 1366 900 > /dev/null

npx tsx scripts/qa-conj-seed.ts > /tmp/qa-conj-seed.json 2>/dev/null || { echo "SEED FAILED"; exit 1; }
python3 - <<'PY'
import json
d = json.load(open('/tmp/qa-conj-seed.json'))
open('/tmp/qa-conj-progress.json','w').write(json.dumps(d['progress'], ensure_ascii=False))
PY

seed() {
  $AB open "http://localhost:$PORT/practice$1" > /dev/null
  sleep 2
  $AB storage local set vamos.progress "$(cat /tmp/qa-conj-progress.json)" > /dev/null
  $AB reload > /dev/null
  sleep 3
}

start_conj() {
  $AB eval "(() => { const b = [...document.querySelectorAll('button.glass-card')].find(x => x.textContent.includes('Спряжения')); b?.click(); return b ? 'ok' : 'NOT FOUND' })()" > /dev/null
  sleep 2.5
}

selected_axis() {
  $AB eval "(() => {
    const sel = [...document.querySelectorAll('button')].filter(b => b.classList.contains('btn-primary'));
    const chips = sel.map(b => b.textContent.trim()).filter(t => ['Микс','Настоящее','Императив: ты','Императив: вы','Indefinido','Imperfecto','Futuro','Perfecto','Condicional','Запрет (no…)'].includes(t));
    return JSON.stringify(chips);
  })()"
}

# ---------- 1. Урок 74: ось Perfecto предвыбрана ----------
echo "== 1. Урок 74 → «Спряжения»: ось Perfecto =="
seed "?lesson=74"
RES=$($AB eval "document.body.innerText.includes('Закрепление урока №74')")
echo "$RES" | grep -q 'true' || fail "нет баннера «Закрепление урока №74»"
start_conj
RES=$(selected_axis); echo "выбранный чип оси: $RES"
echo "$RES" | grep -q 'Perfecto' || fail "ось Perfecto не предвыбрана"
echo "$RES" | grep -q 'Микс' && fail "остался «Микс» вместо оси урока"
# Текущее упражнение — спряжение на оси Perfecto
RES=$($AB eval "(() => ({
  badge: document.querySelector('.badge.badge-sm.badge-primary')?.textContent.trim(),
  title: document.body.innerText.includes('Напиши форму глагола'),
}))()")
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -Eq 'badge:[[:space:]]*Perfecto' || fail "бейдж оси не Perfecto"
echo "$RES" | grep -Eq 'title:[[:space:]]*true' || fail "не спряжение (нет заголовка «Напиши форму глагола»)"
# Сессия 10 упражнений: пул глаголов, а не пара маркеров (было — 6)
RES=$($AB eval "document.body.innerText.includes('осталось 10')")
echo "счётчик сессии: $RES"
echo "$RES" | grep -q 'true' || fail "счётчик не «осталось 10 упражнений» (пул считался по маркерам)"

# ---------- 2. «Дальше» — ось остаётся Perfecto ----------
echo "== 2. Два «Дальше» подряд — ось Perfecto держится =="
for i in 1 2; do
  $AB eval "(() => { const i = document.querySelector('input'); if (i) { i.value='xxx'; i.dispatchEvent(new Event('input')); } return 'ok' })()" > /dev/null
  $AB eval "(() => { const btn = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Дальше'); btn?.click(); return 'ok' })()" > /dev/null
  sleep 1.2
  RES=$(selected_axis); echo "после $i-го: $RES"
  echo "$RES" | grep -q 'Perfecto' || fail "ось слетела с Perfecto после «Дальше»"
done

# ---------- 3. Урок 40 → Indefinido; урок 75 → «Микс» ----------
echo "== 3. Урок 40 → Indefinido, урок 75 → Микс =="
seed "?lesson=40"
start_conj
RES=$(selected_axis); echo "урок 40: $RES"
echo "$RES" | grep -q 'Indefinido' || fail "ось Indefinido не предвыбрана"
seed "?lesson=75"
start_conj
RES=$(selected_axis); echo "урок 75: $RES"
echo "$RES" | grep -q 'Микс' || fail "у урока 75 (две оси) должен остаться «Микс»"

# ---------- 4. «Микс» в уроке 74: дрилл не вырождается ----------
echo "== 4. Чип «Микс» в уроке 74 — дрилл продолжает работать =="
seed "?lesson=74"
start_conj
$AB eval "(() => { const c = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Микс' && !x.disabled); c?.click(); return 'ok' })()" > /dev/null
sleep 1.2
RES=$($AB eval "(() => ({
  title: document.body.innerText.includes('Напиши форму глагола') || document.body.innerText.includes('Выбери форму глагола') || document.body.innerText.includes('Скажи форму глагола'),
  badge: document.querySelector('.badge.badge-sm.badge-primary')?.textContent.trim(),
}))()")
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -Eq 'title:[[:space:]]*true' || fail "после «Микса» упражнение перестало быть спряжением"
echo "$RES" | grep -Eq 'badge:[[:space:]]*(Настоящее|Императив: ты|Императив: вы|Indefinido|Imperfecto|Futuro|Perfecto|Condicional|Запрет)' || fail "бейдж не ось дрилла"

echo
echo "QA CONJ LESSON: все блоки зелёные"
