#!/bin/bash
# qa-phrases-build.sh — QA Конструктора (/phrases, объединённая страница:
# тип → шаблон → фраза + «Собери сам по цели») и кэша индекса
# Переводчика мыслей:
#   1) /phrases — «Конструктор» рендерится, шаг «тип предложения» виден
#   2) Переводчик мыслей: первый вход — поиск отвечает; повторный вход —
#      индекс готов мгновенно (синглтон-кэш, без пересборки)
# Запуск: PORT=3101 bash scripts/qa-phrases-build.sh
set -e
cd /home/z/my-project/vamos

PORT=${PORT:-3101}
AB="agent-browser"
fail() { echo "QA FAIL: $1"; exit 1; }

$AB set viewport 1366 900 > /dev/null
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 2.5

seed_progress() {
  node scripts/seed-demo-progress.mjs > /dev/null
  node -e "
const fs = require('fs');
const p = JSON.parse(fs.readFileSync('/tmp/demo-progress.json', 'utf8'));
p.settings = { level: 'b1' };
fs.writeFileSync('/tmp/qa-build-seed.json', JSON.stringify(p));
"
  $AB eval "localStorage.removeItem('vamos.progress')" > /dev/null
  $AB storage local set vamos.progress "$(cat /tmp/qa-build-seed.json)" > /dev/null
  $AB reload > /dev/null
  sleep 3
}

echo "== 1. Конструктор: экран типа предложения =="
seed_progress
RES=$($AB eval "(() => {
  const h1 = document.querySelector('h1');
  const btns = [...document.querySelectorAll('.card button, .card .glass-card')].length;
  return JSON.stringify({
    title: h1 ? h1.textContent.trim() : null,
    hasChoice: btns > 0,
  });
})()" | tr -d '"\\')
echo "$RES"
echo "$RES" | rg -q "title:Конструктор" || fail "заголовок не «Конструктор»: $RES"
echo "$RES" | rg -q "hasChoice:true" || fail "экран выбора пуст: $RES"

echo "== 2. Переводчик: повторный вход — мгновенный индекс =="
$AB open http://localhost:$PORT/thoughts > /dev/null
sleep 2
$AB eval "(() => {
  const input = document.querySelector('input[type=text], input:not([type])');
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(input, 'я хочу воду');
  input.dispatchEvent(new Event('input', { bubbles: true }));
  return 'ok';
})()" > /dev/null
sleep 3
R1=$($AB eval "document.body.textContent.includes('Готовлю') ? 'WAIT' : (document.body.textContent.includes('Quiero') || document.body.textContent.includes('agua') ? 'HITS' : 'EMPTY')" | tr -d '"')
echo "первый вход: $R1"
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 2
$AB open http://localhost:$PORT/thoughts > /dev/null
sleep 1.5
$AB eval "(() => {
  const input = document.querySelector('input[type=text], input:not([type])');
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(input, 'где банк');
  input.dispatchEvent(new Event('input', { bubbles: true }));
  return 'ok';
})()" > /dev/null
sleep 2
R2=$($AB eval "document.body.textContent.includes('Готовлю') ? 'WAIT-REBUILD' : 'READY-INSTANT'" | tr -d '"')
echo "повторный вход: $R2"
[ "$R2" = "READY-INSTANT" ] || fail "кэш индекса не работает: $R2"

echo "QA OK"
