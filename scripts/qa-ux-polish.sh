#!/bin/bash
# qa-ux-polish.sh — QA перекомпоновки (запросы пользователя):
#   1) строка сессии практики: на мобильном 390/360 — два ряда
#      («осталось N» + счёт сверху, кнопки реакции ниже по центру),
#      без горизонтального overflow в режимах «Тест» и «Сборка»;
#      на sm+ — три элемента в одном ряду
#   2) тепловая карта ВЫШЕ колец частей речи на 390×844
#      (davai — на дашборде; vamos — на /progress, куда статистика
#      переехала со спокойного дашборда)
#   3) десктоп 1366×900: davai — карта в правой колонке рядом с целью
#      дня, один экран; vamos — спокойный дашборд (герой + карточки
#      действий + практика речи) в один экран, статистика на /progress
#   4) клавиатура: viewport-мета с interactive-widget=resizes-visual
#      (запрос пользователя — см. nuxt.config),
#      theme-color в тёмной теме — тёмный (#101419) ДО первой отрисовки,
#      фон html — тёмный
# Запуск: APP=davai REPO_DIR=/home/z/my-project/davai PORT=3100 bash scripts/qa-ux-polish.sh
set -e
REPO_DIR=${REPO_DIR:-/home/z/my-project/davai}
PORT=${PORT:-3100}
APP=${APP:-davai}
if [[ $APP == davai ]]; then
  LS_KEY=${LS_KEY:-davai.progress}; MIRROR_KEY=vamos.progress; THEME_KEY=davai.theme; DARK_THEME=davai-dark
else
  LS_KEY=${LS_KEY:-vamos.progress}; MIRROR_KEY=davai.progress; THEME_KEY=vamos.theme; DARK_THEME=vamos-dark
fi

cd "$REPO_DIR"

pkill -f '.output/server/index.mjs' 2>/dev/null || true
sleep 1
export PORT
node .output/server/index.mjs > /tmp/qa-ux-server.log 2>&1 &
SRV=$!
sleep 3
cleanup() { kill $SRV 2>/dev/null; }
trap cleanup EXIT

curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1

AB="agent-browser"

fail() { echo "QA FAIL: $1"; exit 1; }

check() { python3 -c "import json;print(json.dumps(json.loads(json.loads(open('$1').read()))))" > "$1.d"; cat "$1.d"; }

if [[ $APP == davai ]]; then
  GREETING='¡Hola! ¿Seguimos?'; RINGS='Progreso por partes del habla'
  LIKE_LABEL='Me gusta'; KNOWN='Ya lo sé'
else
  GREETING='¡Hola! Продолжим?'; RINGS='Прогресс по частям речи'
  LIKE_LABEL='Нравится'; KNOWN='Уже выучил'
fi

# Демо-прогресс: 50 выученных слов (материал практики), уровень 3
SEED=$(node -e "
const fs=require('fs');
const src=fs.readFileSync('shared/data/curriculum.ts','utf8');
const ids=[...src.matchAll(/'([a-z0-9-]+)'/g)].map(m=>m[1]).filter(s=>/^(p|v|n|a|d|qw|c|num|cstr|prep|adv|ph|conj|det)-/.test(s));
const words={};
ids.slice(0,50).forEach((id)=>{words[id]={correct:5,wrong:0,knownAt:1}});
const p={version:1,words,phrases:{},answers:{correct:60,wrong:2},streakDates:['2026-12-10','2026-12-11','2026-12-12'],dayCounts:{'2026-12-10':12,'2026-12-11':20,'2026-12-12':5},xp:600,game:{freeze:1,boost:3},achievements:{},settings:{},updatedAt:Date.now()};
console.log(JSON.stringify(p));
")

$AB open http://localhost:$PORT/ > /dev/null
sleep 2
# Тёмная тема до загрузки: инлайн-скрипт читает localStorage ДО гидратации;
# чистим и свой, и зеркальный ключ — остатки прошлых QA-запусков не должны
# подсовывать stale-состояние
$AB eval "localStorage.setItem('$THEME_KEY', '$DARK_THEME'); localStorage.removeItem('$LS_KEY'); localStorage.removeItem('$MIRROR_KEY')" > /dev/null

# Сид прогресса, перезагрузка — тема применяется инлайн-скриптом до первой отрисовки
$AB storage local set "$LS_KEY" "$SEED" > /dev/null
$AB reload > /dev/null
sleep 4

# ---------- 1. Меты клавиатуры/темы: resizes-visual (запрос пользователя) + тёмный theme-color ----------
$AB eval "(() => JSON.stringify({
  vp: document.querySelector('meta[name=viewport]').content,
  themeColor: document.querySelector('meta[name=theme-color]').content,
  htmlBg: (() => { const c=getComputedStyle(document.documentElement).backgroundColor; const m=c.match(/\\d+/g); return m ? (+m[0]+ +m[1]+ +m[2]) : 999 })(),
  theme: document.documentElement.dataset.theme,
}))()" > /tmp/qa-ux-meta.json
check /tmp/qa-ux-meta.json
python3 -c "
import json; d=json.load(open('/tmp/qa-ux-meta.json.d'))
assert 'interactive-widget=resizes-visual' in d['vp'], f\"viewport без interactive-widget=resizes-visual: {d['vp']}\"
assert d['themeColor'].lower()=='#101419', f\"theme-color в тёмной теме не тёмный: {d['themeColor']}\"
assert d['htmlBg']<150, f\"фон html светлый (rgb-сумма {d['htmlBg']})\"
assert d['theme']=='$DARK_THEME', f\"тема не тёмная: {d['theme']}\"
"

# ---------- 2. Тепловая карта выше колец (мобильный 390×844) ----------
# davai — карта и кольца на дашборде; vamos — они живут на /progress
# (спокойный дашборд), там и проверяем их взаимное расположение
if [[ $APP == davai ]]; then QA_STAT_URL=/; else QA_STAT_URL=/progress; fi
$AB set viewport 390 844 > /dev/null
$AB open http://localhost:$PORT$QA_STAT_URL > /dev/null
sleep 4
$AB eval "(() => {
  const heat=document.querySelector('[role=img]');
  const rings=[...document.querySelectorAll('h2')].find((e)=>e.textContent.trim()==='$RINGS');
  const r=(e)=>e?Math.round(e.getBoundingClientRect().top):-1;
  return JSON.stringify({
    heat: !!heat, rings: !!rings,
    heatTop: r(heat), ringsTop: r(rings),
    hov: document.documentElement.scrollWidth - window.innerWidth,
  });
})()" > /tmp/qa-ux-dash-mob.json
check /tmp/qa-ux-dash-mob.json
python3 -c "
import json; d=json.load(open('/tmp/qa-ux-dash-mob.json.d'))
assert d['heat'] and d['rings'], 'мобильный: нет тепловой карты/колец'
assert d['heatTop'] < d['ringsTop'] - 40, f\"мобильный: карта НЕ выше колец (heat={d['heatTop']}, rings={d['ringsTop']})\"
assert d['hov']==0, 'мобильный: горизонтальный overflow'
"
$AB screenshot /tmp/qa-ux-dash-mob-$APP.png > /dev/null

# ---------- 3. Десктоп 1366×900 ----------
# davai: карта в правой колонке рядом с целью дня, один экран.
# vamos: спокойный дашборд — герой, строка карточек действий и практика
# речи в один экран; карта/кольца проверяются на /progress
$AB set viewport 1366 900 > /dev/null
if [[ $APP == davai ]]; then
$AB reload > /dev/null
sleep 4
$AB eval "(() => {
  const heat=document.querySelector('[role=img]');
  const card=heat ? heat.closest('section') : null;
  const greet=[...document.querySelectorAll('h1')].find((e)=>e.textContent.includes('$GREETING'));
  const hero=greet ? greet.closest('section') : null;
  const rings=[...document.querySelectorAll('h2')].find((e)=>e.textContent.trim()==='$RINGS');
  const hr=hero?hero.getBoundingClientRect():null;
  const cr=card?card.getBoundingClientRect():null;
  return JSON.stringify({
    ok: !!card && !!hero && !!rings,
    heroRight: hr?Math.round(hr.right):-1,
    cardLeft: cr?Math.round(cr.left):-1,
    cardTop: cr?Math.round(cr.top):-1,
    heroTop: hr?Math.round(hr.top):-1,
    ringsTop: rings?Math.round(rings.getBoundingClientRect().top):-1,
    fit: document.documentElement.scrollHeight - window.innerHeight,
    hov: document.documentElement.scrollWidth - window.innerWidth,
  });
})()" > /tmp/qa-ux-dash-desk.json
check /tmp/qa-ux-dash-desk.json
python3 -c "
import json; d=json.load(open('/tmp/qa-ux-dash-desk.json.d'))
assert d['ok'], 'десктоп: не нашлись герой/карта/кольца'
assert d['cardLeft'] >= d['heroRight'] - 4, f\"десктоп: карта не справа от героя ({d['cardLeft']} <= {d['heroRight']})\"
assert abs(d['cardTop'] - d['heroTop']) < 80, 'десктоп: карта не в ряду героя (не рядом с целью дня)'
assert d['cardTop'] < d['ringsTop'], 'десктоп: карта ниже колец'
assert d['fit']<=0, f\"десктоп: дашборд не умещается (fit={d['fit']})\"
assert d['hov']==0, 'десктоп: горизонтальный overflow'
"
else
# Спокойный дашборд: герой + карточки действий + практика речи,
# без «стены фраз», колец и тепловой карты — всё в один экран
$AB open http://localhost:$PORT/ > /dev/null
sleep 4
$AB eval "(() => JSON.stringify({
  hero: !!document.querySelector('.hero'),
  exam: [...document.querySelectorAll('a')].some((a)=>a.getAttribute('href')==='/exam'),
  progress: [...document.querySelectorAll('a')].some((a)=>a.getAttribute('href')==='/progress'),
  dialogues: [...document.querySelectorAll('a')].some((a)=>a.getAttribute('href')==='/dialogues'),
  noPhrasesWall: !document.body.innerText.includes('возможных фраз'),
  noPosRings: ![...document.querySelectorAll('h2')].some((e)=>e.textContent.trim()==='$RINGS'),
  fit: document.documentElement.scrollHeight - window.innerHeight,
  hov: document.documentElement.scrollWidth - window.innerWidth
}))()" > /tmp/qa-ux-dash-desk.json
check /tmp/qa-ux-dash-desk.json
python3 -c "
import json; d=json.load(open('/tmp/qa-ux-dash-desk.json.d'))
assert d['hero'], 'десктоп: нет героя'
assert d['exam'] and d['progress'] and d['dialogues'], 'десктоп: нет карточек действий/прогресса/речи'
assert d['noPhrasesWall'], 'десктоп: стена фраз вернулась на дашборд'
assert d['noPosRings'], 'десктоп: кольца частей речи вернулись на дашборд'
assert d['fit']<=0, f\"десктоп: дашборд не умещается (fit={d['fit']})\"
assert d['hov']==0, 'десктоп: горизонтальный overflow'
"
# Статистика на /progress: карта и кольца на месте, без overflow
$AB open http://localhost:$PORT/progress > /dev/null
sleep 4
$AB eval "(() => JSON.stringify({
  heat: !!document.querySelector('[role=img]'),
  rings: [...document.querySelectorAll('h2')].some((e)=>e.textContent.trim()==='$RINGS'),
  hov: document.documentElement.scrollWidth - window.innerWidth
}))()" > /tmp/qa-ux-prog-desk.json
check /tmp/qa-ux-prog-desk.json
python3 -c "
import json; d=json.load(open('/tmp/qa-ux-prog-desk.json.d'))
assert d['heat'] and d['rings'], 'progress: нет тепловой карты/колец'
assert d['hov']==0, 'progress: горизонтальный overflow'
"
fi
$AB screenshot /tmp/qa-ux-dash-desk-$APP.png > /dev/null

# ---------- 4. Сессия «Тест» 390×844: два ряда, без overflow ----------
session_row() {
  $AB eval "(() => {
    const left=[...document.querySelectorAll('p')].find((e)=>e.offsetParent && ($LEFT_RE).test(e.textContent));
    const score=[...document.querySelectorAll('p')].find((e)=>e.offsetParent && e.textContent.includes('✓') && e.textContent.includes('✗'));
    const known=[...document.querySelectorAll('button')].find((e)=>e.offsetParent && e.textContent.includes('$KNOWN'));
    const like=[...document.querySelectorAll('button')].find((e)=>e.offsetParent && e.getAttribute('aria-label')==='$LIKE_LABEL');
    const btnWrap=(known||like)?(known||like).parentElement:null;
    const r=(e)=>{const b=e.getBoundingClientRect();return {t:Math.round(b.top),l:Math.round(b.left),rt:Math.round(b.right),w:Math.round(b.width)}};
    const btns=btnWrap?[...btnWrap.querySelectorAll('button')].filter((b)=>b.offsetParent).map(r):[];
    return JSON.stringify({
      left: left?r(left):null, score: score?r(score):null,
      wrap: btnWrap?r(btnWrap):null, btns,
      hov: document.documentElement.scrollWidth - window.innerWidth,
    });
  })()" > /tmp/qa-ux-row.json
  check /tmp/qa-ux-row.json
  python3 - "$MODE" <<'PYEOF'
import json,sys
d=json.load(open('/tmp/qa-ux-row.json.d'))
mode=sys.argv[1]
assert d['left'] and d['score'] and d['wrap'], f'{mode}: не нашлись элементы строки сессии'
same_row = abs(d['left']['t']-d['score']['t'])<=6
below = d['wrap']['t'] > d['left']['t']+10
assert same_row, f"{mode}: «осталось N» и счёт не в одном ряду ({d['left']['t']} vs {d['score']['t']})"
assert below, f"{mode}: кнопки не во втором ряду (left={d['left']['t']}, wrap={d['wrap']['t']})"
assert d['wrap']['w'] <= 391, f"{mode}: ряд кнопок шире экрана ({d['wrap']['w']}px)"
for b in d['btns']:
    assert b['l'] >= -1 and b['rt'] <= 391, f"{mode}: кнопка вылезает за экран ({b})"
assert d['hov']==0, f"{mode}: горизонтальный overflow ({d['hov']})"
print(f"{mode}: тексты в ряду 1 (t={d['left']['t']}), кнопки в ряду 2 (t={d['wrap']['t']}), кнопок {len(d['btns'])}, hov=0")
PYEOF
}

LEFT_RE="/quedan \\d+|queda 1|осталось/"
MODE='test-choice'
$AB set viewport 390 844 > /dev/null
$AB open "http://localhost:$PORT/practice" > /dev/null
sleep 4
$AB eval "(() => { const b=[...document.querySelectorAll('button.glass-card')][0]; if(!b) return 'NO BUTTON'; b.click(); return 'started' })()" > /dev/null
sleep 2
session_row
$AB screenshot /tmp/qa-ux-choice-mob-$APP.png > /dev/null

# ---------- 5. Сессия «Сборка» 390×844: три кнопки реакции по центру ----------
MODE='build'
$AB eval "(() => { const m=document.querySelectorAll('.modal-backdrop'); if(m.length) m[m.length-1].click(); return 'back' })()" > /dev/null
sleep 1
$AB open "http://localhost:$PORT/practice" > /dev/null
sleep 3
$AB eval "(() => { const b=[...document.querySelectorAll('button.glass-card')][1]; if(!b) return 'NO BUTTON'; b.click(); return 'started' })()" > /dev/null
sleep 2
session_row
$AB screenshot /tmp/qa-ux-build-mob-$APP.png > /dev/null

# ---------- 6. Узкий экран 360×740: та же разводка без overflow ----------
MODE='build-360'
$AB set viewport 360 740 > /dev/null
$AB reload > /dev/null
sleep 2
# после reload сессия сброшена (?mode остаётся, но состояние потеряно — меню);
# кликаем по «Сборке» снова
$AB eval "(() => { const b=[...document.querySelectorAll('button.glass-card')][1]; if(!b) return 'NO BUTTON'; b.click(); return 'started' })()" > /dev/null
sleep 2
session_row

# ---------- 7. Десктоп 1024×768: строка сессии в один ряд (sm+ сетка) ----------
MODE='desktop-row'
$AB set viewport 1024 768 > /dev/null
$AB reload > /dev/null
sleep 2
$AB eval "(() => { const b=[...document.querySelectorAll('button.glass-card')][0]; if(!b) return 'NO BUTTON'; b.click(); return 'started' })()" > /dev/null
sleep 2
$AB eval "(() => {
  const left=[...document.querySelectorAll('p')].find((e)=>e.offsetParent && ($LEFT_RE).test(e.textContent));
  const score=[...document.querySelectorAll('p')].find((e)=>e.offsetParent && e.textContent.includes('✓') && e.textContent.includes('✗'));
  const known=[...document.querySelectorAll('button')].find((e)=>e.offsetParent && e.textContent.includes('$KNOWN'));
  const like=[...document.querySelectorAll('button')].find((e)=>e.offsetParent && e.getAttribute('aria-label')==='$LIKE_LABEL');
  const btnWrap=(known||like)?(known||like).parentElement:null;
  const r=(e)=>Math.round(e.getBoundingClientRect().top);
  const w=(e)=>Math.round(e.getBoundingClientRect().width);
  return JSON.stringify({
    leftTop: left?r(left):-1, scoreTop: score?r(score):-1, wrapTop: btnWrap?r(btnWrap):-1,
    leftW: left?w(left):0, wrapW: btnWrap?w(btnWrap):0,
    hov: document.documentElement.scrollWidth - window.innerWidth,
  });
})()" > /tmp/qa-ux-row-desk.json
check /tmp/qa-ux-row-desk.json
python3 -c "
import json; d=json.load(open('/tmp/qa-ux-row-desk.json.d'))
assert d['leftTop']>=0 and d['scoreTop']>=0 and d['wrapTop']>=0, 'десктоп: строка сессии не найдена'
assert abs(d['leftTop']-d['scoreTop'])<=6 and abs(d['leftTop']-d['wrapTop'])<=6, 'десктоп: три элемента не в одном ряду'
assert d['wrapW'] > 100, 'десктоп: центральная колонка слишком узка'
assert d['hov']==0, 'десктоп: горизонтальный overflow'
"

echo "=== QA UX-POLISH ($APP): ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ ==="
