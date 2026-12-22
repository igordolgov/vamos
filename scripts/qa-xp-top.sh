#!/bin/bash
# qa-xp-top.sh — QA «XP и уровень — наверх, на мобильных помещается в
# первый экран» на прод-сборке:
#   1) дашборд 1366×900: полоса уровня в герое (GameCard с её дублем
#      уехал на /progress — спокойный дашборд), без прокрутки и overflow
#   2) дашборд 390×844 и 360×740: полоса уровня+XP — первой строкой героя,
#      виден уровень, накопленный XP и остаток до следующего уровня,
#      дублей нет, горизонтального overflow нет; скриншот
#   3) сессия практики 390×844: XP-счётчик у полосы прогресса растёт с
#      ответами; на итогах «+N XP» и сундук
# Запуск: APP=vamos REPO_DIR=/home/z/my-project/vamos PORT=3200 bash scripts/qa-xp-top.sh
set -e
REPO_DIR=${REPO_DIR:-/home/z/my-project/vamos}
PORT=${PORT:-3200}
APP=${APP:-vamos}
# Ключ прогресса — свой у каждого приложения (зеркальная копия davai);
# чужой ключ MIRROR_KEY чистим перед сидом — остатки прошлых QA-запусков
# зеркала не должны подсовывать stale-состояние (баг: дефолт davai.progress
# в копии для vamos — сид уходил не в тот ключ, полоса уровня не находилась)
if [[ $APP == davai ]]; then
  LS_KEY=${LS_KEY:-davai.progress}; MIRROR_KEY=vamos.progress
else
  LS_KEY=${LS_KEY:-vamos.progress}; MIRROR_KEY=davai.progress
fi

cd "$REPO_DIR"

export PORT
node .output/server/index.mjs > /tmp/qa-xp-server.log 2>&1 &
SRV=$!
sleep 3
cleanup() { kill $SRV 2>/dev/null; }
trap cleanup EXIT

curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1

AB="agent-browser"

fail() { echo "QA FAIL: $1"; exit 1; }

# agent-browser eval возвращает JSON-СТРОКУ («{\"a\":1}\") — двойной parse:
# файл.d — разобранный словарь для проверок и лога
check() { python3 -c "import json;print(json.dumps(json.loads(json.loads(open('$1').read()))))" > "$1.d"; cat "$1.d"; }

if [[ $APP == davai ]]; then
  LEVEL='Nivel 3'; NEXT_BTN='Siguiente'; CHEST='Abre el cofre'
else
  LEVEL='Уровень 3'; NEXT_BTN='Дальше'; CHEST='Открыть сундук'
fi

# Демо-прогресс: 50 выученных слов из curriculum (материал практики),
# уровень 3 (600 XP), занятия в тепловой карте
SEED=$(node -e "
const fs=require('fs');
const src=fs.readFileSync('shared/data/curriculum.ts','utf8');
const ids=[...src.matchAll(/'([a-z0-9-]+)'/g)].map(m=>m[1]).filter(s=>/^(p|v|n|a|d|qw|c|num|cstr|prep|adv|ph|conj|det)-/.test(s));
const words={};
ids.slice(0,50).forEach((id)=>{words[id]={correct:5,wrong:0,knownAt:1}});
const p={version:1,words,phrases:{},answers:{correct:60,wrong:2},streakDates:['2026-12-10','2026-12-11','2026-12-12'],dayCounts:{'2026-12-10':12,'2026-12-11':20,'2026-12-12':5},xp:600,game:{freeze:1,boost:3},achievements:{},settings:{},updatedAt:Date.now()};
console.log(JSON.stringify(p));
")

# ---------- 1. Десктоп 1366×900: strip скрыт, уровень в GameCard ----------
$AB set viewport 1366 900 > /dev/null
$AB open http://localhost:$PORT/ > /dev/null
sleep 2
# чистый старт: и свой, и зеркальный ключ под ноль, потом сид
$AB eval "localStorage.removeItem('$LS_KEY'); localStorage.removeItem('$MIRROR_KEY')" > /dev/null
$AB storage local set "$LS_KEY" "$SEED" > /dev/null
$AB reload > /dev/null
sleep 4

$AB eval "(() => {
  const leaf = (txt) => [...document.querySelectorAll('span')].filter(
    (e) => e.textContent.trim() === txt && e.offsetParent !== null).length;
  const fit = document.documentElement.scrollHeight - window.innerHeight;
  const hov = document.documentElement.scrollWidth - window.innerWidth;
  return JSON.stringify({ levelVisible: leaf('$LEVEL'), xpTotalVisible: leaf('600 XP'), fit, hov });
})()" > /tmp/qa-xp-desktop.json
check /tmp/qa-xp-desktop.json
python3 -c "
import json; d=json.load(open('/tmp/qa-xp-desktop.json.d'))
assert d['levelVisible']==1, f\"десктоп: уровень виден {d['levelVisible']} раз вместо 1\"
assert d['xpTotalVisible']==1, 'десктоп: XP-полоса героя не видна (strip теперь показывается и на десктопе)'
assert d['hov']==0, 'десктоп: горизонтальный overflow'
assert d['fit']<=0, f\"десктоп: дашборд не умещается (fit={d['fit']})\"
"

# ---------- 2. Мобильный 390×844: полоса первой строкой ----------
$AB set viewport 390 844 > /dev/null
$AB reload > /dev/null
sleep 3
$AB eval "(() => {
  const leafSpan = (txt) => [...document.querySelectorAll('span')].find(
    (e) => e.textContent.trim() === txt && e.offsetParent !== null);
  const lvl = leafSpan('$LEVEL');
  const xp = leafSpan('600 XP');
  const left = [...document.querySelectorAll('p')].find(
    (e) => e.textContent.includes('600 XP') && e.offsetParent !== null);
  const r = lvl ? lvl.getBoundingClientRect() : null;
  return JSON.stringify({
    level: !!lvl, xpTotal: !!xp, left: !!left,
    top: r ? Math.round(r.top) : -1,
    hov: document.documentElement.scrollWidth - window.innerWidth,
    levelCount: [...document.querySelectorAll('span')].filter(
      (e) => e.textContent.trim() === '$LEVEL' && e.offsetParent !== null).length,
  });
})()" > /tmp/qa-xp-mobile.json
check /tmp/qa-xp-mobile.json
python3 -c "
import json; d=json.load(open('/tmp/qa-xp-mobile.json.d'))
assert d['level'] and d['xpTotal'] and d['left'], 'мобильный: не хватает уровня/XP/остатка в первой строке'
assert d['levelCount']==1, f\"мобильный: дубль уровня ({d['levelCount']})\"
assert 0 <= d['top'] < 300, f\"мобильный: полоса не наверху (top={d['top']})\"
assert d['hov']==0, 'мобильный: горизонтальный overflow'
"
$AB screenshot /tmp/qa-xp-mobile-$APP.png > /dev/null

# Узкий экран 360×740: тот же первый экран без переполнения
$AB set viewport 360 740 > /dev/null
$AB reload > /dev/null
sleep 3
$AB eval "(() => {
  const lvl = [...document.querySelectorAll('span')].some(
    (e) => e.textContent.trim() === '$LEVEL' && e.offsetParent !== null);
  return JSON.stringify({ level: lvl, hov: document.documentElement.scrollWidth - window.innerWidth });
})()" > /tmp/qa-xp-narrow.json
check /tmp/qa-xp-narrow.json
python3 -c "
import json; d=json.load(open('/tmp/qa-xp-narrow.json.d'))
assert d['level'] and d['hov']==0, '360px: нет полосы или есть горизонтальный overflow'
"

# ---------- 3. Сессия практики 390×844: XP-счётчик и итоги ----------
$AB set viewport 390 844 > /dev/null
$AB open "http://localhost:$PORT/practice" > /dev/null
sleep 4
$AB eval "(() => { const btn=document.querySelector('button.glass-card'); if(!btn) return 'NO BUTTON'; btn.click(); return 'started' })()"
sleep 2
# XP-счётчик скрыт до первого ответа…
$AB eval "(() => JSON.stringify({ chipBefore: /\+\d+ XP/.test(document.body.innerText) }))()" > /tmp/qa-xp-s1.json
check /tmp/qa-xp-s1.json
python3 -c "
import json; d=json.load(open('/tmp/qa-xp-s1.json.d'))
assert d['chipBefore']==False, 'сессия: счётчик XP виден до первого ответа'
"
# …и появляется после первого ответа
$AB eval "(() => { const b=document.querySelector('button.btn.justify-start'); if(!b) return 'NO OPTION'; b.click(); return 'answered' })()"
sleep 1.5
$AB eval "(() => {
  const chip=document.body.innerText.match(/\+\d+ XP/);
  return JSON.stringify({ chip: chip ? chip[0] : null });
})()" > /tmp/qa-xp-s2.json
check /tmp/qa-xp-s2.json
python3 -c "
import json,re; d=json.load(open('/tmp/qa-xp-s2.json.d'))
assert d['chip'], 'сессия: после ответа нет счётчика XP'
assert 1 <= int(re.match(r'\+(\d+)', d['chip']).group(1)) <= 10, 'сессия: странный XP за ответ'
"
# «Дальше»: полоса сдвигается, счётчик XP остаётся рядом с ней
$AB eval "(() => { const next=[...document.querySelectorAll('button')].find((b)=>b.textContent.trim()==='$NEXT_BTN'); if(!next) return 'NO NEXT'; next.click(); return 'next' })()" > /dev/null
sleep 1.5
$AB eval "(() => {
  const bar=document.querySelector('[role=progressbar][aria-valuemax=\"10\"]');
  const chip=document.body.innerText.match(/\+\d+ XP/);
  return JSON.stringify({ chip: chip ? chip[0] : null, valuenow: bar && bar.getAttribute('aria-valuenow') });
})()" > /tmp/qa-xp-s2b.json
check /tmp/qa-xp-s2b.json
python3 -c "
import json,re; d=json.load(open('/tmp/qa-xp-s2b.json.d'))
assert d['chip'], 'сессия: после «Дальше» счётчик XP пропал'
assert d['valuenow']=='1', f\"сессия: полоса не сдвинулась (valuenow={d['valuenow']})\"
"

# Пройти сессию до конца: вариант → «Дальше» (на упражнение — два клика)
for i in $(seq 1 120); do
  $AB eval "(() => {
    const bar=document.querySelector('[role=progressbar][aria-valuemax=\"10\"]');
    if (!bar) return 'done' // итоги: сессия закончилась
    const next=[...document.querySelectorAll('button')].find((b)=>b.textContent.trim()==='$NEXT_BTN' && getComputedStyle(b).visibility==='visible' && !b.disabled);
    if (next) { next.click(); return 'next' }
    // Случайный вариант из активных: в очереди повторения ошибок
    // упражнения возвращаются с теми же вариантами — клик всегда
    // по ПЕРВОМУ (заведомо неверному в исходной попытке) вёл к
    // бесконечному циклу; случайный выбор рано или поздно верен
    const opts=[...document.querySelectorAll('button.btn.justify-start')].filter((b)=>b.offsetParent && !b.disabled);
    if (opts.length) { opts[Math.floor(Math.random()*opts.length)].click(); return 'opt' }
    return 'wait'
  })()" > /dev/null
  sleep 0.7
done
sleep 1
$AB eval "(() => {
  const t=document.body.innerText;
  return JSON.stringify({
    sessionOver: !document.querySelector('[role=progressbar][aria-valuemax=\"10\"]'),
    xpEarned: (t.match(/\+\d+ XP/)||[])[0] || null,
    chest: t.includes('$CHEST'),
  });
})()" > /tmp/qa-xp-s3.json
check /tmp/qa-xp-s3.json
python3 -c "
import json,re; d=json.load(open('/tmp/qa-xp-s3.json.d'))
assert d['sessionOver'], 'итоги: сессия не дошла до конца за 120 итераций'
assert d['xpEarned'], 'итоги: нет «+N XP»'
assert 10 <= int(re.match(r'\+(\d+)', d['xpEarned']).group(1)) <= 150, 'итоги: XP за 10 ответов не в диапазоне'
assert d['chest'], 'итоги: сундука нет'
"
$AB screenshot /tmp/qa-xp-result-$APP.png > /dev/null

echo "=== QA XP-TOP ($APP): ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ ==="
