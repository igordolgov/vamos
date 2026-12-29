#!/bin/bash
# qa-clicks-perf.sh — замер задержек НАЖАТИЙ в прод-сборке (запрос
# пользователя: «проверь программу на тормоза при нажатии на кнопки,
# панели»). Лаг = performance.now() от клика до второй rAF (после
# отрисовки). iPhone 14, тяжёлый демо-прогресс (660 слов/300 фраз).
# Помощник пере-инъектируется после КАЖДОЙ навигации (open сбрасывает JS).
set -e
cd /home/z/my-project/vamos

PORT=3107
export PORT
node .output/server/index.mjs > /tmp/vamos-perf-server.log 2>&1 &
SRV=$!
sleep 3
cleanup() { kill $SRV 2>/dev/null; }
trap cleanup EXIT

curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1

AB="agent-browser"
$AB set device "iPhone 14"

HELPER='window.__clickLag = (sel, attr) => { let b; if (attr) b = [...document.querySelectorAll(attr)].find(x => (x.getAttribute("aria-label")||"").includes(sel)); else b = [...document.querySelectorAll("button,label")].find(x => x.textContent.trim().includes(sel)); if (!b) return "no-btn: " + sel; window.__t0 = performance.now(); b.click(); requestAnimationFrame(() => requestAnimationFrame(() => { window.__lag = performance.now() - window.__t0; window.__done = true })); return "clicked: " + (b.textContent.trim() || b.getAttribute("aria-label")).slice(0, 30) }'
GETLAG='window.__done === true ? Math.round(window.__lag) + " ms" : "pending"'
RESET='window.__done = false'
INJECT='() => { $AB eval "$HELPER" > /dev/null; $AB eval "$RESET" > /dev/null; }'

$AB open http://localhost:$PORT/practice > /dev/null
sleep 2
$AB storage local set vamos.progress "$(cat /tmp/demo-progress.json)" > /dev/null
$AB reload > /dev/null
sleep 3.5
$AB eval "$HELPER" > /dev/null

echo "=== 1. Старт сессии (плитка «Тест-выбор», ленивый движок) ==="
$AB eval "$RESET" > /dev/null
$AB eval "window.__clickLag('Тест-выбор')"
sleep 2.5
$AB eval "$GETLAG"

echo "=== 2. Три ответа подряд: 1-й (холодный) → 2-й → 3-й ==="
for i in 1 2 3; do
  $AB eval "$RESET" > /dev/null
  $AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.className.includes('btn-outline') && x.closest('.card')); if(!b) return 'no-opt'; window.__t0=performance.now(); b.click(); requestAnimationFrame(()=>requestAnimationFrame(()=>{window.__lag=performance.now()-window.__t0;window.__done=true})); return 'answer ' + ($i) })()"
  sleep 0.8
  $AB eval "$GETLAG"
  $AB eval "$RESET" > /dev/null
  $AB eval "window.__clickLag('Дальше')"
  sleep 0.8
  $AB eval "$GETLAG"
done

echo "=== 3. Переключатель потока «Слова по шагам» (label+input) ==="
$AB eval "$RESET" > /dev/null
$AB eval "window.__clickLag('Слова по шагам')"
sleep 0.5
$AB eval "$GETLAG"

echo "=== 4. Конструктор: «Собери сам по цели» ==="
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 3
$AB eval "$HELPER" > /dev/null
$AB eval "$RESET" > /dev/null
$AB eval "window.__clickLag('Собери сам')"
sleep 1.2
$AB eval "$GETLAG"

echo "=== 5. Дашборд: кольцо частей речи → модалка (ленивый чанк) ==="
$AB open http://localhost:$PORT/ > /dev/null
sleep 3
$AB eval "$HELPER" > /dev/null
$AB eval "$RESET" > /dev/null
$AB eval "window.__clickLag('Слова части речи', '[aria-label]')"
sleep 2
$AB eval "$GETLAG"

echo "=== 6. Переключение темы (aria set.theme) ==="
$AB eval "$RESET" > /dev/null
$AB eval "window.__clickLag('Тема', '[aria-label]')"
sleep 0.5
$AB eval "$GETLAG"

echo "=== 7. Справочник: раскрытие темы «Алфавит» ==="
$AB open http://localhost:$PORT/reference > /dev/null
sleep 2.5
$AB eval "$HELPER" > /dev/null
$AB eval "$RESET" > /dev/null
$AB eval "window.__clickLag('Алфавит')"
sleep 1.5
$AB eval "$GETLAG"

echo "=== done ==="
