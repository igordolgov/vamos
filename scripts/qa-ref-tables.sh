#!/bin/bash
# qa-ref-tables.sh — QA «таблицы Справочника умещаются по ширине на
# мобильном» на прод-сборке: раскрывает темы Guía ПО ОДНОЙ (openId —
# только одна открытая тема) и меряет каждый табличный блок
# (обёртка .overflow-x-auto): scrollWidth обёртки не должен
# превышать clientWidth (нет горизонтальной прокрутки), страница
# без горизонтального overflow; скриншот и отчёт по таблицам.
# Запуск: APP=vamos REPO_DIR=/home/z/my-project/vamos PORT=3200 bash scripts/qa-ref-tables.sh
set -e
REPO_DIR=${REPO_DIR:-/home/z/my-project/vamos}
PORT=${PORT:-3200}
APP=${APP:-vamos}

cd "$REPO_DIR"

export PORT
node .output/server/index.mjs > /tmp/qa-ref-server.log 2>&1 &
SRV=$!
sleep 3
cleanup() { kill $SRV 2>/dev/null; }
trap cleanup EXIT

curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1

AB="agent-browser"

check() { python3 -c "import json;print(json.dumps(json.loads(json.loads(open('$1').read()))))" > "$1.d"; cat "$1.d"; }

# ---------- мобильный 390×844: темы по одной, замер таблиц ----------
$AB set viewport 390 844 > /dev/null
$AB open http://localhost:$PORT/reference > /dev/null
sleep 3

# сколько тем (кнопки-заголовки карточек)
$AB eval "(() => JSON.stringify({n: document.querySelectorAll('button.card-body').length}))()" > /tmp/qa-ref-count.json
check /tmp/qa-ref-count.json
N=$(python3 -c "import json;print(json.load(open('/tmp/qa-ref-count.json.d'))['n'])")
echo "тем: $N"

: > /tmp/qa-ref-all.jsonl
for i in $(seq 0 $((N - 1))); do
  # открыть тему i
  $AB eval "(() => {
    const btns = [...document.querySelectorAll('button.card-body')];
    btns[$i].click();
    return '\"ok\"';
  })()" > /dev/null
  sleep 0.7
  # замер всех обёрток таблиц в раскрытой теме
  $AB eval "(() => {
    // только ВИДИМЫЕ обёртки: контент темы рендерится дважды — инлайн
    // (мобильный) и в скрытом диалоге десктопной модалки; DaisyUI
    // прячет диалог через visibility:hidden (layout остаётся), поэтому
    // критерий видимости — computed visibility, а не offsetParent
    const vis = (w) => getComputedStyle(w).visibility === 'visible' && w.clientWidth > 0;
    const wraps = [...document.querySelectorAll('.overflow-x-auto')].filter(vis);
    const btns = [...document.querySelectorAll('button.card-body')];
    const openBtn = btns.findIndex(b => b.getAttribute('aria-expanded') !== 'false');
    const rows = wraps.map((w) => {
      const t = w.querySelector('table');
      const th = [...w.querySelectorAll('th')].map(e => e.textContent.trim()).join('|');
      const card = w.closest('.card');
      const title = card?.querySelector('h2')?.textContent?.trim() ?? '';
      return {
        head: th.slice(0, 80),
        title: title.slice(0, 40),
        wrapSW: w.scrollWidth, wrapCW: w.clientWidth,
        tblW: t ? Math.round(t.getBoundingClientRect().width) : 0,
        cols: t ? t.querySelectorAll('thead th').length : 0,
        svg: !!w.querySelector('svg'),
        vw: window.innerWidth,
      };
    });
    return JSON.stringify({ pageHov: document.documentElement.scrollWidth - document.documentElement.clientWidth, rows });
  })()" > /tmp/qa-ref-measure.json
  check /tmp/qa-ref-measure.json > /dev/null
  python3 -c "
import json
d = json.load(open('/tmp/qa-ref-measure.json.d'))
for r in d['rows']: r['topic'] = $i
open('/tmp/qa-ref-all.jsonl','a').write('\n'.join(json.dumps(r) for r in d['rows']) + ('\n' if d['rows'] else ''))
if d['pageHov'] != 0: print(f'тема $i: СТРАНИЦА overflow {d[\"pageHov\"]}px')
"
  # закрыть тему (тот же клик)
  $AB eval "(() => {
    const btns = [...document.querySelectorAll('button.card-body')];
    btns[$i].click();
    return '\"ok\"';
  })()" > /dev/null
  sleep 0.3
done

# сводка: таблицы с горизонтальной прокруткой / не заполняющие ширину
# контейнера (контейнер таблицы — сама обёртка .overflow-x-auto)
python3 -c "
import json, sys
rows = [json.loads(l) for l in open('/tmp/qa-ref-all.jsonl')]
# шкала TimeLine (svg с min-width 500px) скроллится ПО ДИЗАЙНУ —
# не таблица и не регрессия, из проверки исключается
bad = [r for r in rows if r['wrapSW'] > r['wrapCW'] + 1 and not r.get('svg')]
narrow = [r for r in rows if r['tblW'] < r['wrapCW'] - 2 and not r.get('svg')]
ntl = len([r for r in rows if r.get('svg')])
print(f'всего таблиц: {len(rows)} (шкал времени — скролл по дизайну: {ntl})')
print(f'с горизонтальной прокруткой: {len(bad)}')
for r in bad: print(f\"  [{r['cols']} кол] {r['title']} / {r['head']} — контент {r['wrapSW']}px > контейнер {r['wrapCW']}px (vw={r['vw']})\")
print(f'не заполняют ширину (>2px зазор): {len(narrow)}')
for r in narrow: print(f\"  [{r['cols']} кол] {r['title']} / {r['head']} — таблица {r['tblW']}px / контейнер {r['wrapCW']}px (vw={r['vw']})\")
"

# скриншот: раскрыть первую тему с таблицей (наглядность отчёта) —
# индекс берём из собранных замеров (клик и рендер асинхронны,
# проверка в том же eval не годится)
TOPIC=$(python3 -c "
import json
rows = [json.loads(l) for l in open('/tmp/qa-ref-all.jsonl')]
print(rows[0]['topic'] if rows else 0)
")
$AB eval "(() => {
  const btns = [...document.querySelectorAll('button.card-body')];
  btns[$TOPIC].click();
  return '\"ok\"';
})()" > /dev/null
sleep 1
$AB screenshot /tmp/qa-ref-tables-$APP.png > /dev/null
$AB eval "(() => {
  const btns = [...document.querySelectorAll('button.card-body')];
  btns[$TOPIC].click();
  return '\"ok\"';
})()" > /dev/null

# ---------- десктоп 1366×900: страница без переполнения + модалка ----------
$AB set viewport 1366 900 > /dev/null
$AB reload > /dev/null
sleep 3
# pageHov измеряем ДО открытия модалки: её скролл-лок (html
# overflow:hidden) искажает scrollWidth/clientWidth — артефакт,
# не реальный переполнение
$AB eval "(() => {
  const d = document.documentElement;
  return JSON.stringify({ pageHov: d.scrollWidth - d.clientWidth });
})()" > /tmp/qa-ref-desktop-page.json
# открыть первую тему, у которой в модалке есть таблицы (темы-буквы
# без таблиц пропускаем); язык-независимо, без хардкода названий
for i in $(seq 0 $((N - 1))); do
  $AB eval "(() => {
    const btns = [...document.querySelectorAll('button.card-body')];
    btns[$i].click();
    return '\"ok\"';
  })()" > /dev/null
  sleep 0.8
  FOUND=$($AB eval "(() => {
    const vis = (w) => getComputedStyle(w).visibility === 'visible' && w.clientWidth > 0;
    const wraps = [...document.querySelectorAll('.overflow-x-auto')].filter(vis);
    return JSON.stringify({ n: wraps.length, modal: !!document.querySelector('dialog[open]') });
  })()" | python3 -c "import json,sys; d=json.loads(json.loads(sys.stdin.read())); print('yes' if d['n']>0 and d['modal'] else 'no')")
  if [[ $FOUND == yes ]]; then
    $AB eval "(() => {
      const vis = (w) => getComputedStyle(w).visibility === 'visible' && w.clientWidth > 0;
      const wraps = [...document.querySelectorAll('.overflow-x-auto')].filter(vis);
      return JSON.stringify({
        modalOpen: !!document.querySelector('dialog[open]'),
        tables: wraps.length,
        bad: wraps.filter(w => w.scrollWidth > w.clientWidth + 1).length,
      });
    })()" > /tmp/qa-ref-desktop.json
    break
  fi
  # закрыть тему без таблиц и попробовать следующую
  $AB eval "(() => {
    const btns = [...document.querySelectorAll('button.card-body')];
    btns[$i].click();
    return '\"ok\"';
  })()" > /dev/null
  sleep 0.4
done
check /tmp/qa-ref-desktop-page.json
check /tmp/qa-ref-desktop.json
python3 -c "
import json
page = json.load(open('/tmp/qa-ref-desktop-page.json.d'))
d = json.load(open('/tmp/qa-ref-desktop.json.d'))
assert page['pageHov'] == 0, f\"десктоп: горизонтальный overflow {page['pageHov']}px\"
assert d['modalOpen'], 'десктоп: модалка темы не открылась'
assert d['tables'] > 0, 'десктоп: темы с таблицами не найдены'
assert d['bad'] == 0, f\"десктоп: таблиц с прокруткой в модалке {d['bad']}\"
print(f\"QA REF-TABLES: десктоп без переполнений (модалка, таблиц: {d['tables']})\")
"

echo "=== QA REF-TABLES ($APP): замер завершён ==="
