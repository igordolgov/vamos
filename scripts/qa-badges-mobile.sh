#!/bin/bash
# qa-badges-mobile.sh — QA правок:
#   1) бейджи достижений: 6 видимых на мобильном (390×844, 360×740),
#      12 на десктопе (1366×900); лишние прячет CSS, а не v-if;
#      сетка 2 колонки (мобила) / 3 (sm+ и lg+); без горизонтального overflow
#      (vamos: бейджи живут на /progress — статистика переехала
#      со спокойного дашборда)
#   2) строка «И ты уже можешь сказать: N»:
#      davai — у выучившего ВСЕ слова после heavy-чанка элемент
#      удалён из DOM (v-if); vamos — на новом спокойном дашборде
#      строки НЕТ вовсе (фразы целиком на /progress), а на /progress
#      личный счётчик виден при любом непустом прогрессе
#   3) (только vamos) в шапке нет переключателя языка — select
#      остался только на странице Настроек
# Запуск: APP=vamos REPO_DIR=/home/z/my-project/vamos PORT=3100 bash scripts/qa-badges-mobile.sh
set -e
REPO_DIR=${REPO_DIR:-/home/z/my-project/vamos}
PORT=${PORT:-3100}
APP=${APP:-vamos}
if [[ $APP == davai ]]; then
  LS_KEY=${LS_KEY:-davai.progress}; BADGES_URL=/
else
  LS_KEY=${LS_KEY:-vamos.progress}; BADGES_URL=/progress
fi

cd "$REPO_DIR"

export PORT
node .output/server/index.mjs > /tmp/qa-badges-server.log 2>&1 &
SRV=$!
sleep 3
cleanup() { kill $SRV 2>/dev/null; }
trap cleanup EXIT

curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1

AB="agent-browser"

fail() { echo "QA FAIL: $1"; exit 1; }

# Сид прогресса: ACH=сколько достижений открыто, KNOWN=сколько слов
# уровня выучено ('all' — все слова уровня A1; именно из них считается
# phraseStatsOfLevel). Выученные: correct:5 + knownAt.
# Ids берём из настоящих модулей через bun (regex по исходникам
# неточен: словарь собирается программно в shared/data/words/)
gen_seed() {
  SEED=$(SEED_KNOWN=${SEED_KNOWN:-all} SEED_ACH=${SEED_ACH:-12} bun -e "
import { wordsOfLevel } from './shared/stats'
import { ACHIEVEMENTS } from './shared/achievements'
const ids = [...wordsOfLevel('a1')]
const KNOWN = process.env.SEED_KNOWN === 'all' ? ids.length : parseInt(process.env.SEED_KNOWN)
const ACH = parseInt(process.env.SEED_ACH)
const words = {}
ids.slice(0, KNOWN).forEach((id) => { words[id] = { correct: 5, wrong: 0, knownAt: 1 } })
const achievements = {}
ACHIEVEMENTS.slice(0, ACH).forEach((a, i) => { achievements[a.id] = 1700000000000 + i })
console.log(JSON.stringify({ version: 1, words, answers: { correct: KNOWN >= ids.length ? 300 : 60, wrong: 2 }, achievements, settings: {}, updatedAt: Date.now() }))
")
}

seed_and_reload() {
  gen_seed
  $AB eval "localStorage.removeItem('$LS_KEY')" > /dev/null
  $AB storage local set "$LS_KEY" "$SEED" > /dev/null
  $AB reload > /dev/null
  sleep 5
}

BADGES_VISIBLE='(()=>{const g=[...document.querySelectorAll(".grid.grid-cols-2")].find(x=>x.closest("section")&&x.closest("section").querySelector("a[href=\"/achievements\"]"));return g?[...g.children].filter(c=>c.offsetParent!==null).length:-1})()'
BADGES_COLS='(()=>{const g=[...document.querySelectorAll(".grid.grid-cols-2")].find(x=>x.closest("section")&&x.closest("section").querySelector("a[href=\"/achievements\"]"));return g?getComputedStyle(g).gridTemplateColumns.split(" ").length:-1})()'
# Строка личного счётчика на старом/зеркальном дашборде (внутри .hero)
PHRASES_P='(()=>{const p=document.querySelector(".hero p.font-semibold.text-secondary");if(!p)return"absent";return p.offsetParent!==null&&!p.classList.contains("invisible")?"visible":"hidden"})()'
# Личный счётчик на /progress (без .hero — секции героя там нет)
PHRASES_PROG='(()=>{const p=document.querySelector("p.font-semibold.text-secondary");if(!p)return"absent";return p.offsetParent!==null&&!p.classList.contains("invisible")?"visible":"hidden"})()'
OVERFLOW='document.documentElement.scrollWidth - document.documentElement.clientWidth'

# ---------- 1. Десктоп 1366×900: 12 бейджей в 3 колонки ----------
echo "== Десктоп 1366×900 (все слова выучены) =="
$AB set viewport 1366 900 > /dev/null
$AB open http://localhost:$PORT$BADGES_URL > /dev/null
sleep 2
SEED_KNOWN=all SEED_ACH=12 seed_and_reload
C=$($AB eval "$BADGES_VISIBLE")
[[ "$C" == "12" ]] || fail "десктоп: видимых бейджей $C, ожидалось 12"
K=$($AB eval "$BADGES_COLS")
[[ "$K" == "3" ]] || fail "десктоп: колонок в сетке бейджей $K, ожидалось 3"
if [[ $APP == davai ]]; then
  P=$($AB eval "$PHRASES_P"); P=${P//\"/}
  [[ "$P" == "absent" ]] || fail "десктоп: строка счётчика фраз \"$P\", ожидалось absent (все слова выучены, heavy загружен)"
else
  # vamos: фразы уехали на /progress — на дашборде строки нет вовсе
  $AB open http://localhost:$PORT/ > /dev/null; sleep 3
  P=$($AB eval "$PHRASES_P"); P=${P//\"/}
  [[ "$P" == "absent" ]] || fail "новый дашборд: строка счётчика фраз \"$P\", ожидалось absent (фразы — на /progress)"
  $AB open http://localhost:$PORT$BADGES_URL > /dev/null; sleep 3
fi
echo "OK: бейджей 12, колонок 3, счётчик фраз на месте по дизайну страницы"

# ---------- 2. Мобильный 390×844: 6 бейджей, строка удалена ----------
echo "== Мобильный 390×844 (все слова выучены) =="
$AB set viewport 390 844 > /dev/null
$AB open http://localhost:$PORT$BADGES_URL > /dev/null
sleep 5
C=$($AB eval "$BADGES_VISIBLE")
[[ "$C" == "6" ]] || fail "мобильный: видимых бейджей $C, ожидалось 6"
if [[ $APP == davai ]]; then
  P=$($AB eval "$PHRASES_P"); P=${P//\"/}
  [[ "$P" == "absent" ]] || fail "мобильный: строка счётчика фраз \"$P\", ожидалось absent"
fi
O=$($AB eval "$OVERFLOW")
[[ "$O" -le 1 ]] || fail "мобильный 390: горизонтальный overflow ${O}px"
echo "OK: бейджей 6, overflow ${O}px"

# ---------- 3. Мобильный 360×740: без overflow ----------
echo "== Мобильный 360×740 =="
$AB set viewport 360 740 > /dev/null
$AB reload > /dev/null
sleep 4
O=$($AB eval "$OVERFLOW")
[[ "$O" -le 1 ]] || fail "мобильный 360: горизонтальный overflow ${O}px"
echo "OK: overflow ${O}px"

# ---------- 4. Частично выученный: счётчик фраз виден ----------
echo "== Мобильный 390×844 (40 слов выучено) =="
$AB set viewport 390 844 > /dev/null
SEED_KNOWN=40 SEED_ACH=12 seed_and_reload
if [[ $APP == davai ]]; then
  P=$($AB eval "$PHRASES_P"); P=${P//\"/}
else
  # vamos: на /progress счётчик «можешь сказать N» виден при любом
  # непустом прогрессе (и при частичном, и при полном — это страница
  # статистики, строка не дублирует достижение, а информирует)
  P=$($AB eval "$PHRASES_PROG"); P=${P//\"/}
fi
[[ "$P" == "visible" ]] || fail "частичный прогресс: строка счётчика \"$P\", ожидалось visible"
C=$($AB eval "$BADGES_VISIBLE")
[[ "$C" == "6" ]] || fail "частичный прогресс: бейджей $C, ожидалось 6"
echo "OK: строка счётчика видна, бейджей 6"

# ---------- 5. (vamos) Шапка без переключателя языка ----------
if [[ $APP != davai ]]; then
  echo "== Шапка и Настройки (vamos) =="
  $AB reload > /dev/null
  sleep 3
  H=$($AB eval "document.querySelectorAll('header select').length")
  [[ "$H" == "0" ]] || fail "в шапке $H select(-ов), ожидалось 0 (переключатель языка убран)"
  $AB open http://localhost:$PORT/settings > /dev/null
  sleep 3
  S=$($AB eval "!!document.querySelector('select option[value=\"es\"]')"); S=${S//\"/}
  [[ "$S" == "true" ]] || fail "в Настройках нет select-а языка (option es)"
  echo "OK: шапка без переключателя языка, в Настройках select остался"
fi

echo "ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ"
