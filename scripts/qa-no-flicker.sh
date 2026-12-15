#!/bin/bash
# qa-no-flicker.sh — QA «без мелькания и сдвигов в уроках практики»
# (запрос пользователя: убрать подъезд карточек anim-rise и каскад
# вариантов anim-pop — выглядели как мелькание; XP-строка не должна
# опускать карточку; обводка вариантов теста-выбора — полупрозрачная,
# как у плиток «Сборки фразы») на прод-сборке:
#   1) сессия «выбор» 390×844: ни одного .anim-rise/.anim-pop в уроке;
#      обводка вариантов rgba(107,114,128,.45) (тёмная тема — светлый серый);
#      XP-чип в DOM до первого ответа (invisible), высота строки прогресса
#      и топ карточки упражнения НЕ меняются ни при ответе, ни при «Дальше»
#   2) сессия «сборка» 390×844: плитки без каскада; при неверном ответе
#      «Дальше» стоит ровно там же, где была «Проверить», объяснение
#      ошибки — ниже кнопки (не сдвигает её)
# Запуск: APP=vamos REPO_DIR=/home/z/my-project/vamos PORT=3300 bash scripts/qa-no-flicker.sh
set -e
REPO_DIR=${REPO_DIR:-/home/z/my-project/vamos}
PORT=${PORT:-3300}
APP=${APP:-vamos}
if [[ $APP == davai ]]; then
  LS_KEY=davai.progress; MIRROR_KEY=vamos.progress
  THEME_KEY='davai.theme'; DARK='davai-dark'
  NEXT_BTN='Siguiente'; CHECK_BTN='Comprobar'
else
  LS_KEY=vamos.progress; MIRROR_KEY=davai.progress
  THEME_KEY='vamos.theme'; DARK='vamos-dark'
  NEXT_BTN='Дальше'; CHECK_BTN='Проверить'
fi

cd "$REPO_DIR"

export PORT
node .output/server/index.mjs > /tmp/qa-flicker-server.log 2>&1 &
SRV=$!
sleep 3
cleanup() { kill $SRV 2>/dev/null; }
trap cleanup EXIT

curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1

AB="agent-browser"
fail() { echo "QA FAIL: $1"; exit 1; }
# agent-browser eval возвращает JSON-СТРОКУ — двойной parse
check() { python3 -c "import json;print(json.dumps(json.loads(json.loads(open('$1').read()))))" > "$1.d"; cat "$1.d"; }
# eval с ретраем: agent-browser изредка отвечает пустотой сразу после
# open (гонка навигации) — повторяем до непустого вывода
ev() {
  local out=$1 js=$2 i
  for i in 1 2 3 4; do
    $AB eval "$js" > "$out" 2>/dev/null
    [[ -s $out ]] && return 0
    sleep 1.5
  done
  fail "eval не ответил (пустой вывод после 4 попыток)"
}
# свежий прогон: без остатков предыдущих (иначе check разберёт stale-файл)
rm -f /tmp/qa-fl-*.json /tmp/qa-fl-*.d

# Демо-прогресс: 50 слов из curriculum (материал практики)
SEED=$(node -e "
const fs=require('fs');
const src=fs.readFileSync('shared/data/curriculum.ts','utf8');
const ids=[...src.matchAll(/'([a-z0-9-]+)'/g)].map(m=>m[1]).filter(s=>/^(p|v|n|a|d|qw|c|num|cstr|prep|adv|ph|conj|det)-/.test(s));
const words={};
ids.slice(0,50).forEach((id)=>{words[id]={correct:5,wrong:0,knownAt:1}});
const p={version:1,words,phrases:{},answers:{correct:60,wrong:2},streakDates:['2026-12-10','2026-12-11','2026-12-12'],dayCounts:{'2026-12-10':12,'2026-12-11':20,'2026-12-12':5},xp:600,game:{freeze:1,boost:3},achievements:{},settings:{},updatedAt:Date.now()};
console.log(JSON.stringify(p));
")

# ---------- 1. Сессия «выбор»: анимации, обводка, стабильность раскладки ----------
$AB set viewport 390 844 > /dev/null
$AB open http://localhost:$PORT/practice > /dev/null
sleep 3
# чистый старт: свой и зеркальный ключ под ноль, светлая тема, потом сид
$AB eval "localStorage.clear(); localStorage.setItem('$THEME_KEY','vamos-light'); localStorage.setItem('$THEME_KEY'.replace('vamos','davai'),'davai-light')" > /dev/null
$AB storage local set "$LS_KEY" "$SEED" > /dev/null
$AB reload > /dev/null
sleep 4
$AB eval "(() => { const btn=document.querySelector('button.glass-card'); if(!btn) return 'NO BUTTON'; btn.click(); return 'started' })()" > /dev/null
sleep 2

# 1a. Без анимаций в уроке + полупрозрачная обводка вариантов (светлая тема)
ev /tmp/qa-fl-1.json "(() => {
  const rise = document.querySelectorAll('.anim-rise').length;
  const pop = document.querySelectorAll('.anim-pop').length;
  const opts = [...document.querySelectorAll('button.btn.justify-start')];
  const borders = [...new Set(opts.map((b) => getComputedStyle(b).borderColor))];
  // строка прогресса + XP-чип: чип существует, но невидим до первого ответа
  const row = document.querySelector('[role=progressbar]').parentElement;
  const chip = [...row.querySelectorAll('p')].find((p) => /\+\d+ XP/.test(p.textContent));
  return JSON.stringify({
    rise, pop, opts: opts.length, borders,
    chipInDom: !!chip,
    chipHidden: chip ? getComputedStyle(chip).visibility : null,
    rowH: Math.round(row.getBoundingClientRect().height),
    cardTop: Math.round(document.querySelector('.card').getBoundingClientRect().top),
  });
})()"
check /tmp/qa-fl-1.json
python3 -c "
import json; d=json.load(open('/tmp/qa-fl-1.json.d'))
assert d['rise']==0 and d['pop']==0, f\"урок: остались анимации rise={d['rise']} pop={d['pop']}\"
assert d['opts']==4, f\"выбор: 4 варианта, а есть {d['opts']}\"
assert d['borders']==['rgba(107, 114, 128, 0.45)'], f\"выбор: обводка не полупрозрачный серый: {d['borders']}\"
assert d['chipInDom'] and d['chipHidden']=='hidden', 'XP-чип должен быть в DOM и невидим до первого ответа'
"

# 1b. Ответ: высота строки и топ карточки без изменений; чип виден
ev /tmp/qa-fl-fire.json "(() => { const b=document.querySelector('button.btn.justify-start'); b.click(); return 'ok' })()"
sleep 1.2
ev /tmp/qa-fl-2.json "(() => {
  const row = document.querySelector('[role=progressbar]').parentElement;
  const chip = [...row.querySelectorAll('p')].find((p) => /\+\d+ XP/.test(p.textContent));
  return JSON.stringify({
    rowH: Math.round(row.getBoundingClientRect().height),
    chipVisible: chip ? getComputedStyle(chip).visibility : null,
    chipText: chip ? chip.textContent.trim() : null,
    cardTop: Math.round(document.querySelector('.card').getBoundingClientRect().top),
  });
})()"
check /tmp/qa-fl-2.json
python3 -c "
import json; a=json.load(open('/tmp/qa-fl-1.json.d')); b=json.load(open('/tmp/qa-fl-2.json.d'))
assert b['rowH']==a['rowH'], f\"XP-строка сдвинулась по высоте: {a['rowH']} → {b['rowH']}\"
assert b['cardTop']==a['cardTop'], f\"карточка сдвинулась при ответе: {a['cardTop']} → {b['cardTop']}\"
assert b['chipVisible']=='visible' and b['chipText'], 'XP-чип не стал виден после ответа'
"

# 1c. «Дальше» → новое упражнение: карточка на том же месте, чип на месте
ev /tmp/qa-fl-fire.json "(() => { const n=[...document.querySelectorAll('button')].find((b)=>b.textContent.trim()==='$NEXT_BTN'); n.click(); return 'ok' })()"
sleep 1.2
ev /tmp/qa-fl-3.json "(() => {
  const row = document.querySelector('[role=progressbar]').parentElement;
  const chip = [...row.querySelectorAll('p')].find((p) => /\+\d+ XP/.test(p.textContent));
  return JSON.stringify({
    rowH: Math.round(row.getBoundingClientRect().height),
    cardTop: Math.round(document.querySelector('.card').getBoundingClientRect().top),
    chipText: chip ? chip.textContent.trim() : null,
  });
})()"
check /tmp/qa-fl-3.json
python3 -c "
import json; a=json.load(open('/tmp/qa-fl-1.json.d')); c=json.load(open('/tmp/qa-fl-3.json.d'))
assert c['rowH']==a['rowH'], f\"строка прогресса изменилась при «Дальше»: {a['rowH']} → {c['rowH']}\"
assert c['cardTop']==a['cardTop'], f\"карточка сместилась при «Дальше»: {a['cardTop']} → {c['cardTop']}\"
assert c['chipText'], 'XP-чип пропал после «Дальше»'
"

# 1d. Тёмная тема: обводка — светлый серый той же альфы
ev /tmp/qa-fl-fire.json "document.documentElement.dataset.theme='$DARK'"
sleep 0.5
ev /tmp/qa-fl-4.json "(() => {
  const opts = [...document.querySelectorAll('button.btn.justify-start')];
  return JSON.stringify([...new Set(opts.map((b) => getComputedStyle(b).borderColor))]);
})()"
check /tmp/qa-fl-4.json
python3 -c "
import json; d=json.load(open('/tmp/qa-fl-4.json.d'))
assert d==['rgba(148, 163, 184, 0.4)'], f\"тёмная тема: обводка не светлый серый: {d}\"
"
$AB screenshot /tmp/qa-flicker-choice-$APP.png > /dev/null

# ---------- 2. Сессия «сборка»: плитки без каскада, «Дальше» не сдвигается ----------
$AB open http://localhost:$PORT/practice > /dev/null
sleep 4
ev /tmp/qa-fl-b0.json "(() => {
  const btns=document.querySelectorAll('button.glass-card');
  if (btns.length < 2) return JSON.stringify({started: false});
  btns[1].click();
  return JSON.stringify({started: true});
})()"
check /tmp/qa-fl-b0.json
grep -q '"started": true' /tmp/qa-fl-b0.json.d || fail "сессия сборки не стартовала"
sleep 2

# 2a. Плитки пула без anim-pop; «Проверить» на своём месте
ev /tmp/qa-fl-b1.json "(() => {
  const pop = document.querySelectorAll('.anim-pop').length;
  const tiles = document.querySelectorAll('button.word-tile');
  const check = [...document.querySelectorAll('button')].find((b) => b.textContent.trim()==='$CHECK_BTN');
  return JSON.stringify({
    pop, tiles: tiles.length,
    checkTop: check ? Math.round(check.getBoundingClientRect().top) : null,
  });
})()"
check /tmp/qa-fl-b1.json
python3 -c "
import json; d=json.load(open('/tmp/qa-fl-b1.json.d'))
assert d['pop']==0, f\"сборка: каскад остался ({d['pop']})\"
assert d['tiles']>=3, f\"сборка: мало плиток ({d['tiles']})\"
assert d['checkTop'] is not None, 'кнопка «$CHECK_BTN» не найдена'
"

# 2b. Собрать в заведомо неверном порядке (плитки по индексу 0,1,2) и проверить:
# топ «Дальше» = топ «Проверить»; объяснение — НИЖЕ кнопки
ev /tmp/qa-fl-fire.json "(() => {
  const tiles = [...document.querySelectorAll('button.word-tile')].filter((b) => !b.classList.contains('invisible'));
  tiles[0].click(); tiles[1].click(); tiles[2].click();
  return 'picked ' + tiles.length;
})()"
sleep 0.8
ev /tmp/qa-fl-fire.json "(() => {
  const check = [...document.querySelectorAll('button')].find((b) => b.textContent.trim()==='$CHECK_BTN');
  if (!check) return 'NO CHECK';
  check.click();
  return 'checked';
})()"
sleep 1.2
ev /tmp/qa-fl-b2.json "(() => {
  const next = [...document.querySelectorAll('button')].find((b) => b.textContent.trim()==='$NEXT_BTN');
  // блок объяснения ошибки — закруглённая плашка с фоном warning
  const tip = document.querySelector('.card-body > .w-full .rounded-xl');
  return JSON.stringify({
    nextTop: next ? Math.round(next.getBoundingClientRect().top) : null,
    tipInDom: !!tip,
    tipBelowButton: tip && next ? Math.round(tip.getBoundingClientRect().top) >= Math.round(next.getBoundingClientRect().bottom) : null,
  });
})()"
check /tmp/qa-fl-b2.json
python3 -c "
import json; a=json.load(open('/tmp/qa-fl-b1.json.d')); b=json.load(open('/tmp/qa-fl-b2.json.d'))
assert b['nextTop']==a['checkTop'], f\"«Дальше» сдвинулась: «$CHECK_BTN»={a['checkTop']} → «$NEXT_BTN»={b['nextTop']}\"
assert b['tipInDom'], 'объяснение ошибки не появилось (вероятно порядок оказался верным — повторить запуск)'
assert b['tipBelowButton'], 'объяснение ошибки НЕ ниже кнопки — сдвинет её'
"
$AB screenshot /tmp/qa-flicker-build-$APP.png > /dev/null

echo "=== QA NO-FLICKER ($APP): ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ ==="
