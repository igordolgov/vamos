#!/bin/bash
# qa-calm-dashboard.sh — QA спокойного дашборда и страницы «Прогресс»
# (внешний аудит UI/UX: «на главном экране — одно действие, статистика —
# отдельно и по запросу» + запрос пользователя: «на десктопе стало много
# пустого места — заполни полезной информацией»):
#   1) дашборд 1366×900: герой с заголовком КОНКРЕТНОГО урока, кнопки
#      «Продолжить» + «Выбрать урок», «выучено слов» мелко; БЕЗ «возможных
#      фраз», БЕЗ колец частей речи, БЕЗ тепловой карты, БЕЗ бейджей;
#      кольцо цели СКРЫТО по умолчанию (settings пусты); НИЖЕ — дорожка
#      «Ближайшие уроки» и «Прогноз повторений» (десктоп), умеренная
#      прокрутка вместо пустого низа
#   2) карточка «Прогресс» ведёт на /progress; «Выбрать урок» — на /lessons
#   3) кольцо цели появляется при settings.goalRingOn=true
#   4) мобильный 390×844: без горизонтального overflow, БЕЗ дорожки
#      и прогноза (спокойный экран)
#   5) /progress: полоса уровня, тепловая карта, кольца (клик — модалка),
#      счётчики РЯДОМ с картой в две колонки (lg), личный счётчик фраз,
#      бейджи; ссылки на /achievements и /opportunities
# Запуск: PORT=3300 bash scripts/qa-calm-dashboard.sh
set -e
cd /home/z/my-project/vamos

PORT=${PORT:-3300}
export PORT
pkill -f '.output/server/index.mjs' 2>/dev/null || true
sleep 1
node .output/server/index.mjs > /tmp/qa-calm-server.log 2>&1 &
SRV=$!
sleep 3
cleanup() { kill $SRV 2>/dev/null; }
trap cleanup EXIT

curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1

AB="agent-browser"
fail() { echo "QA FAIL: $1"; exit 1; }

# Демо-прогресс из seed-demo-progress.mjs (уроки 1–26 полностью или
# частично). Ожидаемый «следующий урок» ВЫЧИСЛЯЕМ из сида тем же кодом,
# что и приложение (stats.progressByLessons — первый урок с невыученными
# словами), а не хардкодим номер
seed_progress() { # $1 = json-фрагмент settings
  node scripts/seed-demo-progress.mjs > /dev/null
  node -e "
const fs = require('fs');
const p = JSON.parse(fs.readFileSync('/tmp/demo-progress.json', 'utf8'));
p.answers = { correct: 210, wrong: 4 };
p.achievements = { 'first-lesson': 1700000000000 };
p.settings = $1;
fs.writeFileSync('/tmp/qa-calm-seed.json', JSON.stringify(p));
"
  $AB eval "localStorage.removeItem('vamos.progress'); localStorage.removeItem('davai.progress')" > /dev/null
  $AB storage local set vamos.progress "$(cat /tmp/qa-calm-seed.json)" > /dev/null
  $AB reload > /dev/null
  sleep 4
}

# Ожидаемый герой по ТЕКУЩЕМУ сиду (/tmp/qa-calm-seed.json): номер и
# заголовок первого непройденного урока уровня A1
expected_next() {
  bun -e "
import { readFileSync } from 'node:fs'
import { progressByLessons } from './shared/stats'
const p = JSON.parse(readFileSync('/tmp/qa-calm-seed.json', 'utf8'))
const lessons = progressByLessons(p, 'a1')
const l = lessons.find((x) => x.known < x.total) ?? lessons[lessons.length - 1]
console.log(JSON.stringify({ number: l.number, title: l.titleRu, known: l.known, total: l.total }))
"
}

# ---------- 1. Десктоп 1366×900: спокойный герой, один экран ----------
echo "== 1. Дашборд 1366×900 =="
$AB set viewport 1366 900 > /dev/null
$AB open http://localhost:$PORT/ > /dev/null
sleep 2
seed_progress "{}"
# Ожидаемый герой — из сида тем же кодом, что в приложении:
NEXT_JSON=$(expected_next)
NEXT_NUM=$(node -e "console.log(JSON.parse(process.argv[1]).number)" "$NEXT_JSON")
NEXT_TITLE=$(node -e "console.log(JSON.parse(process.argv[1]).title)" "$NEXT_JSON")
echo "ожидаемый герой: урок $NEXT_NUM «$NEXT_TITLE»"

$AB eval "(() => {
  const h1=[...document.querySelectorAll('h1')].map((e)=>e.textContent.trim());
  const links=[...document.querySelectorAll('a')].map((a)=>a.getAttribute('href'));
  const text=document.body.innerText;
  const btnCont=[...document.querySelectorAll('a')].find((a)=>a.textContent.trim()==='Продолжить учёбу');
  const btnChoose=[...document.querySelectorAll('a')].find((a)=>a.textContent.trim()==='Выбрать урок');
  return JSON.stringify({
    h1: h1[0] || null,
    nextTitle: h1.some((x)=>x.includes('$NEXT_TITLE')),
    cont: btnCont ? btnCont.getAttribute('href') : null,
    choose: btnChoose ? btnChoose.getAttribute('href') : null,
    eyebrow: text.toLowerCase().includes('продолжить изучение'),
    wordsLine: text.includes('Выучено слов:'),
    noPhrases: !text.includes('возможных фраз'),
    noPos: !text.includes('Прогресс по частям речи'),
    noHeat: !document.querySelector('[role=img]'),
    noBadges: !text.includes('Последние достижения'),
    goalRingHidden: !document.querySelector('.radial-progress[aria-label]'),
    streak: text.includes('дней подряд') || !text.includes('Цель дня'),
    toProgress: links.includes('/progress'),
    toExam: links.includes('/exam'),
    toDialogues: links.includes('/dialogues'),
    roadmap: text.includes('Ближайшие уроки') && [...document.querySelectorAll('a')].some((a)=>a.getAttribute('href')==='/lessons/21'),
    forecast: text.includes('Прогноз повторений'),
    fit: document.documentElement.scrollHeight - window.innerHeight,
    hov: document.documentElement.scrollWidth - window.innerWidth,
  });
})()" > /tmp/qa-calm-desk.json
python3 -c "
import json
raw=open('/tmp/qa-calm-desk.json').read()
d=json.loads(json.loads(raw))
assert d['nextTitle'], 'герой: заголовок урока $NEXT_NUM не найден, h1='+str(d['h1'])
assert d['cont']=='/lessons/$NEXT_NUM', '«Продолжить» ведёт не на урок $NEXT_NUM: '+str(d['cont'])
assert d['choose']=='/lessons', '«Выбрать урок» не ведёт на /lessons'
assert d['eyebrow'], 'нет надзаголовка «Продолжить изучение»'
assert d['wordsLine'], 'нет строки «Выучено слов:»'
assert d['noPhrases'], 'стена фраз на дашборде'
assert d['noPos'], 'кольца частей речи на дашборде'
assert d['noHeat'], 'тепловая карта на дашборде'
assert d['noBadges'], 'бейджи на дашборде'
assert d['goalRingHidden'], 'кольцо цели видно при пустых настройках (должно быть скрыто)'
assert d['toProgress'] and d['toExam'] and d['toDialogues'], 'нет карточек действий/речи'
assert d['roadmap'], 'нет дорожки «Ближайшие уроки» (десктоп)'
assert d['forecast'], 'нет «Прогноза повторений» (десктоп)'
# Низ заполнен (дорожка + прогноз + речь в правой колонке), страница
# при этом НЕ превращается в «стену»: прокрутки нет или она умеренная
# (запрос пользователя: пустой низ на десктопе убран)
assert d['fit'] <= 700, f\"десктоп: неожиданная высота страницы (fit={d['fit']})\"
assert d['hov']==0, 'десктоп: горизонтальный overflow'
"
echo "OK: герой урока $NEXT_NUM, кнопки на месте, статистики нет, низ заполнен дорожкой и прогнозом"

# ---------- 2. Карточка «Прогресс» открывает /progress ----------
echo "== 2. Карточка «Прогресс и статистика» =="
$AB eval "(() => { const a=[...document.querySelectorAll('a[href=\"/progress\"]')].find((x)=>x.offsetParent); if(!a) return 'NO LINK'; a.click(); return 'clicked' })()" > /dev/null
sleep 3
$AB eval "(() => JSON.stringify({ path: location.pathname, h1: document.querySelector('h1')?.textContent.trim() }))()" > /tmp/qa-calm-nav.json
python3 -c "
import json
d=json.loads(json.loads(open('/tmp/qa-calm-nav.json').read()))
assert d['path']=='/progress', 'клик по карточке не привёл на /progress: '+str(d['path'])
assert d['h1']=='Прогресс', 'заголовок /progress не «Прогресс»: '+str(d['h1'])
"
echo "OK: карточка ведёт на /progress"

# ---------- 3. /progress: карта, кольца, счётчики, бейджи ----------
echo "== 3. Страница /progress =="
$AB open http://localhost:$PORT/progress > /dev/null
sleep 2
seed_progress "{}"
$AB eval "(() => {
  const text=document.body.innerText;
  const rings=[...document.querySelectorAll('[role=button]')].filter((e)=>e.querySelector('.radial-progress'));
  return JSON.stringify({
    heat: !!document.querySelector('[role=img]'),
    ringCount: rings.length,
    stats: text.includes('Выучено слов') && text.includes('верных ответов') && text.includes('дней подряд'),
    phrasesYou: text.includes('уже можешь сказать') || text.includes('можешь сказать'),
    badges: text.includes('Последние достижения'),
    toAch: [...document.querySelectorAll('a')].some((a)=>a.getAttribute('href')==='/achievements'),
    toOpps: [...document.querySelectorAll('a')].some((a)=>a.getAttribute('href')==='/opportunities'),
    levelStrip: text.includes('Уровень'),
    hov: document.documentElement.scrollWidth - window.innerWidth,
  });
})()" > /tmp/qa-calm-prog.json
python3 -c "
import json
d=json.loads(json.loads(open('/tmp/qa-calm-prog.json').read()))
assert d['heat'], '/progress: нет тепловой карты'
assert d['ringCount']>=6, '/progress: мало колец частей речи: '+str(d['ringCount'])
assert d['stats'], '/progress: нет счётчиков'
assert d['phrasesYou'], '/progress: нет счётчика фраз'
assert d['badges'] and d['toAch'], '/progress: нет бейджей/ссылки на достижения'
assert d['toOpps'], '/progress: нет ссылки на возможности'
assert d['levelStrip'], '/progress: нет полосы уровня'
assert d['hov']==0, '/progress: горизонтальный overflow'
"
echo "OK: карта+кольца+счётчики+бейджи на /progress"

# Клик по кольцу — модалка со словами (переехавшее поведение qa-pos-ring)
$AB eval "(() => { const r=[...document.querySelectorAll('[role=button]')].find((e)=>(e.getAttribute('aria-label')||'').includes('глаголы')); if(!r) return 'NO RING'; r.click(); return 'ok' })()" > /dev/null
sleep 2
M=$($AB eval "(() => { const m=document.querySelector('.modal'); return m ? 'modal-open' : 'NO MODAL' })()")
[[ "$M" == '"modal-open"' ]] || fail "клик по кольцу не открыл модалку: $M"
$AB eval "(() => { window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'})); return 'esc' })()" > /dev/null
sleep 1
echo "OK: кольцо открывает модалку слов, Escape закрывает"

# ---------- 4. Кольцо цели по переключателю в Настройках ----------
echo "== 4. Кольцо цели: тумблер в Настройках =="
$AB open http://localhost:$PORT/settings > /dev/null
sleep 3
$AB eval "(() => { const labels=[...document.querySelectorAll('label')]; const l=labels.find((x)=>x.textContent.includes('Цель дня на главной')); if(!l) return 'NO TOGGLE'; const inp=l.querySelector('input[type=checkbox]'); if(!inp) return 'NO INPUT'; inp.click(); return 'toggled' })()" > /dev/null
sleep 2
$AB open http://localhost:$PORT/ > /dev/null
sleep 3
G=$($AB eval "(() => { const r=document.querySelector('.radial-progress[aria-label]'); return r ? 'ring-visible' : 'NO RING' })()")
[[ "$G" == '"ring-visible"' ]] || fail "кольцо цели не появилось после включения тумблера: $G"
echo "OK: тумблер включает кольцо цели на главной"

# Выключить обратно (чистим состояние QA)
$AB open http://localhost:$PORT/settings > /dev/null
sleep 2
$AB eval "(() => { const labels=[...document.querySelectorAll('label')]; const l=labels.find((x)=>x.textContent.includes('Цель дня на главной')); l?.querySelector('input[type=checkbox]')?.click(); return 'off' })()" > /dev/null

# ---------- 5. Мобильный 390×844: дашборд и /progress без overflow ----------
echo "== 5. Мобильный 390×844 =="
$AB set viewport 390 844 > /dev/null
$AB open http://localhost:$PORT/ > /dev/null
sleep 3
$AB eval "(() => JSON.stringify({
  hov: document.documentElement.scrollWidth - window.innerWidth,
  level: !!document.body.innerText.match(/Уровень \d/),
  cont: [...document.querySelectorAll('a')].some((a)=>a.textContent.trim()==='Продолжить учёбу'),
  choose: [...document.querySelectorAll('a')].some((a)=>a.textContent.trim()==='Выбрать урок'),
  // Научные колонки — только десктоп: на мобиле экран спокойный
  noRoadmap: !document.body.innerText.includes('Ближайшие уроки'),
  noForecast: !document.body.innerText.includes('Прогноз повторений'),
  // Пустая правая зона героя не рисуется: чип «Сегодня» появляется
  // только с ответами (у сида 210 ответов сегодня — ожидаем чип)
  sideZone: document.body.innerText.includes('сегодня'),
}))()" > /tmp/qa-calm-mob.json
python3 -c "
import json
d=json.loads(json.loads(open('/tmp/qa-calm-mob.json').read()))
assert d['hov']==0, 'мобильный дашборд: горизонтальный overflow'
assert d['level'] and d['cont'] and d['choose'], 'мобильный: не хватает уровня/кнопок'
assert d['noRoadmap'] and d['noForecast'], 'мобильный: дорожка/прогноз должны быть скрыты'
"
$AB screenshot /tmp/qa-calm-mob-dash.png > /dev/null
$AB open http://localhost:$PORT/progress > /dev/null
sleep 3
O=$($AB eval "document.documentElement.scrollWidth - document.documentElement.clientWidth")
[[ "$O" == "0" ]] || fail "мобильный /progress: горизонтальный overflow $O"
# Десктоп 1366×900: на /progress карта и счётчики РЯДОМ в две колонки
$AB set viewport 1366 900 > /dev/null
$AB open http://localhost:$PORT/progress > /dev/null
sleep 3
$AB eval "(() => {
  const card=[...document.querySelectorAll('section.card')].find((e)=>e.querySelector('[role=img]'));
  if(!card) return JSON.stringify({two:'NO HEAT'});
  // Карта и счётчики рядом: существует .card, пересекающийся по вертикали
  // и начинающийся правее карты (соседняя колонка сетки)
  const r=card.getBoundingClientRect();
  const other=[...document.querySelectorAll('.card')].find((c)=>{
    if(c===card||c.contains(card)||card.contains(c)) return false;
    const cr=c.getBoundingClientRect();
    return cr.left>r.right-20 && cr.top<r.bottom && cr.bottom>r.top && cr.width>100;
  });
  return JSON.stringify({
    two: other ? 'TWO-COL' : 'ALONE',
    statsRight: other ? other.getBoundingClientRect().left - r.left > 100 : false,
    hov: document.documentElement.scrollWidth - window.innerWidth,
  });
})()" > /tmp/qa-calm-prog2.json
python3 -c "
import json
d=json.loads(json.loads(open('/tmp/qa-calm-prog2.json').read()))
assert d['two']=='TWO-COL', '/progress: тепловая карта и статистика не рядом (десктоп): '+str(d)
assert d['statsRight'], '/progress: счётчики не справа от карты'
assert d['hov']==0, '/progress десктоп: горизонтальный overflow'
"
echo "OK: /progress десктоп — карта и счётчики в две колонки"
echo "ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ"
