#!/bin/bash
# qa-weak-xp.sh — QA «слабые слова: весь список, тренировка гасит»
# + «XP в шапке, прилёт снизу» на прод-сборке (запросы пользователя):
#   1) дашборд 1366×900 и 390×844: в шапке чип «⚡ N XP» (.xp-chip),
#      горизонтального overflow нет; скриншот мобильного
#   2) «Повторение»: в разделе «Слабые слова» ВЕСЬ список из 35 seeded
#      слов (раньше — первые 10), overflow нет
#   3) /practice?pool=weak: баннер «Закрепление слабых слов (35)»;
#      сессия тест-выбор длиной 35 — ВЕСЬ список слабых (мешок без
#      возврата), без среза — раньше была 10 при пуле 30
#   4) бот отвечает ВЕРНО 35 раз (по карте seeded-пар): первый ответ
#      ловит бейдж «+5» (.xp-float), прилетевший в шапку снизу;
#      к итогам счётчик шапки = 600 + 35·5 = 775; на итогах сундук
#   5) /review после сессии: слабых ровно 0 — каждый верный ответ
#      снял слово со слабых (счётчик wrong — неразобранные ошибки:
#      один верный закрывает все, новый промах снова увеличивает)
# Запуск: APP=vamos REPO_DIR=/home/z/my-project/vamos PORT=3200 bash scripts/qa-weak-xp.sh
#         APP=davai REPO_DIR=/home/z/my-project/davai PORT=3100 bash scripts/qa-weak-xp.sh
set -e
REPO_DIR=${REPO_DIR:-/home/z/my-project/vamos}
PORT=${PORT:-3200}
APP=${APP:-vamos}
if [[ $APP == davai ]]; then
  LS_KEY=davai.progress; MIRROR_KEY=vamos.progress
  WEAK_ALERT='Refuerzo de palabras débiles (' ERR='errores:' TILE='Test de opciones'
  LEFT_RE='quedan' NEXT='Siguiente' CHEST='Abre el cofre'
else
  LS_KEY=vamos.progress; MIRROR_KEY=davai.progress
  WEAK_ALERT='Закрепление слабых слов (' ERR='ошибок:' TILE='Тест-выбор'
  LEFT_RE='осталось' NEXT='Дальше' CHEST='Открыть сундук'
fi

cd "$REPO_DIR"

fail() { echo "QA FAIL: $1"; exit 1; }

# ---------- 0. Статика: бейдж прилёта XP собран в CSS ----------
rg -l "xp-float" .output/public/_nuxt/*.css > /dev/null || fail "xp-float отсутствует в собранном CSS"

# ---------- Сид: 20 выученных + 35 слабых + 600 XP ----------
bun scripts/qa-weak-seed.ts > /tmp/qa-weak-seed.json
python3 - <<'PY'
import json
d = json.load(open('/tmp/qa-weak-seed.json'))
json.dump(d['progress'], open('/tmp/qa-weak-progress.json', 'w'), ensure_ascii=False)
json.dump(d['pairs'], open('/tmp/qa-weak-pairs.json', 'w'), ensure_ascii=False)
n_weak = sum(1 for w in d['progress']['words'].values() if w.get('wrong') and not w.get('knownAt'))
assert n_weak == 35, f'сид: слабых {n_weak} вместо 35'
PY

export PORT
node .output/server/index.mjs > /tmp/qa-weak-server.log 2>&1 &
SRV=$!
sleep 3
cleanup() { kill $SRV 2>/dev/null; }
trap cleanup EXIT
curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1

AB="agent-browser"
SEED=$(cat /tmp/qa-weak-progress.json)

# agent-browser eval возвращает JSON-СТРОКУ — двойной parse
check() { python3 -c "import json;print(json.dumps(json.loads(json.loads(open('$1').read()))))" > "$1.d"; cat "$1.d"; }

$AB set viewport 1366 900 > /dev/null
$AB open http://localhost:$PORT/ > /dev/null
sleep 2
# Чистка service worker и кешей origin: порт мог обслуживать ДРУГОЕ
# приложение в прошлой сессии — PWA-сервисник отдаёт устаревший шелл
# из кеша, и QA проверяет чужую сборку (наблюдено: davai на 3100
# получал кеш vamos). После снятия регистрации reload идёт в сеть
$AB eval "(async () => {
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    for (const r of regs) await r.unregister();
    const keys = await caches.keys();
    for (const k of keys) await caches.delete(k);
    localStorage.clear(); sessionStorage.clear();
    return JSON.stringify({ sw: regs.length, caches: keys.length });
  } catch (e) { return JSON.stringify({ err: String(e) }); }
})()" > /tmp/qa-weak-swclean.json
cat /tmp/qa-weak-swclean.json
# Второй заход: reload может ещё раз получить шелл от доживающего
# сервисника (unregister не отстёгивает его мгновенно) — снимаем
# повторную регистрацию тоже, теперь страница точно из сети
$AB reload > /dev/null
sleep 2
$AB eval "(async () => {
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    for (const r of regs) await r.unregister();
    const keys = await caches.keys();
    for (const k of keys) await caches.delete(k);
    localStorage.clear(); sessionStorage.clear();
    return JSON.stringify({ sw: regs.length, caches: keys.length });
  } catch (e) { return JSON.stringify({ err: String(e) }); }
})()" > /tmp/qa-weak-swclean2.json
cat /tmp/qa-weak-swclean2.json
$AB eval "localStorage.removeItem('$LS_KEY'); localStorage.removeItem('$MIRROR_KEY')" > /dev/null
$AB storage local set "$LS_KEY" "$SEED" > /dev/null
$AB reload > /dev/null
sleep 4
# ---------- 1. Десктоп: счётчик XP в шапке ----------
$AB eval "(() => {
  const c = document.querySelector('.xp-num');
  return JSON.stringify({
    present: !!c, text: c ? c.textContent.trim() : '',
    hov: document.documentElement.scrollWidth - window.innerWidth,
  });
})()" > /tmp/qa-weak-desktop.json
check /tmp/qa-weak-desktop.json
python3 -c "
import json; d=json.load(open('/tmp/qa-weak-desktop.json.d'))
assert d['present'], 'десктоп: счётчика XP в шапке нет'
assert d['text']=='600', f\"десктоп: в шапке «{d['text']}» вместо «600»\"
assert d['hov']==0, 'десктоп: горизонтальный overflow'
"

# ---------- 2. Мобильный 390×844: счётчик в шапке, без overflow ----------
$AB set viewport 390 844 > /dev/null
$AB reload > /dev/null
sleep 3
$AB eval "(() => {
  const c = document.querySelector('.xp-num');
  const r = c ? c.getBoundingClientRect() : null;
  return JSON.stringify({
    present: !!c, text: c ? c.textContent.trim() : '',
    top: r ? Math.round(r.top) : -1,
    hov: document.documentElement.scrollWidth - window.innerWidth,
  });
})()" > /tmp/qa-weak-mobile.json
check /tmp/qa-weak-mobile.json
python3 -c "
import json; d=json.load(open('/tmp/qa-weak-mobile.json.d'))
assert d['present'] and d['text']=='600', 'мобильный: счётчика XP в шапке нет'
assert 0 <= d['top'] <= 120, f\"мобильный: счётчик не в шапке (top={d['top']})\"
assert d['hov']==0, 'мобильный: горизонтальный overflow'
"
$AB screenshot /tmp/qa-weak-header-$APP.png > /dev/null

# ---------- 3. «Повторение»: весь список слабых (35) ----------
$AB open http://localhost:$PORT/review > /dev/null
sleep 3
$AB eval "(() => {
  const badges = [...document.querySelectorAll('span')].filter(
    (e) => e.offsetParent !== null && e.textContent.trim().startsWith('$ERR'));
  const c = document.querySelector('.xp-num');
  const btn = [...document.querySelectorAll('button')].some(
    (e) => e.offsetParent !== null && /Потренировать|Practicar/.test(e.textContent));
  return JSON.stringify({
    weak: badges.length, xp: c ? c.textContent.trim() : '', trainBtn: btn,
    hov: document.documentElement.scrollWidth - window.innerWidth,
  });
})()" > /tmp/qa-weak-review.json
check /tmp/qa-weak-review.json
python3 -c "
import json; d=json.load(open('/tmp/qa-weak-review.json.d'))
assert d['weak']==35, f\"до сессии: слабых {d['weak']} вместо 35 (весь список)\"
assert d['xp']=='600', 'повторение: счётчик XP в шапке пропал'
assert d['trainBtn'], 'повторение: кнопки тренировки слабых нет'
assert d['hov']==0, 'повторение: горизонтальный overflow'
"
$AB screenshot /tmp/qa-weak-review-$APP.png > /dev/null

# ---------- 4. /practice?pool=weak: баннер (35), сессия 35 ----------
$AB open "http://localhost:$PORT/practice?pool=weak" > /dev/null
sleep 4
$AB eval "(() => {
  const alert = [...document.querySelectorAll('.alert span')].find(
    (e) => e.offsetParent !== null && e.textContent.includes('$WEAK_ALERT'));
  return JSON.stringify({ alert: alert ? alert.textContent.trim() : '' });
})()" > /tmp/qa-weak-alert.json
check /tmp/qa-weak-alert.json
python3 -c "
import json; d=json.load(open('/tmp/qa-weak-alert.json.d'))
assert '(35)' in d['alert'], f\"баннер слабых: «{d['alert']}» без (35)\"
"

# Тест-выбор: сессия только из choice-упражнений (детерминированный бот)
$AB eval "(() => {
  const tile = [...document.querySelectorAll('button.glass-card')].find(
    (e) => e.textContent.includes('$TILE'));
  if (!tile) return JSON.stringify({ started: false });
  tile.click();
  return JSON.stringify({ started: true });
})()" > /tmp/qa-weak-start.json
check /tmp/qa-weak-start.json
python3 -c "
import json; d=json.load(open('/tmp/qa-weak-start.json.d'))
assert d['started'], 'плитки тест-выбора не нашлось'
"
sleep 2
$AB eval "(() => {
  const bar = document.querySelector('[role=\"progressbar\"]');
  const left = [...document.querySelectorAll('p,span')].find(
    (e) => e.offsetParent !== null && e.textContent.includes('$LEFT_RE'));
  return JSON.stringify({
    max: bar ? bar.getAttribute('aria-valuemax') : '',
    left: left ? left.textContent.trim() : '',
  });
})()" > /tmp/qa-weak-len.json
check /tmp/qa-weak-len.json
python3 -c "
import json; d=json.load(open('/tmp/qa-weak-len.json.d'))
assert d['max']=='35', f\"длина сессии слабых {d['max']} вместо 35 (весь список слабых)\"
assert '35' in d['left'], f\"счётчик остатка: «{d['left']}» без 35\"
"

# ---------- 5. Драйвер: 35 верных ответов + ловля «+N» в шапке ----------
python3 - <<'PY'
import json
pairs = json.load(open('/tmp/qa-weak-pairs.json'))
open('/tmp/qa-weak-pairs-inline.json', 'w').write(json.dumps(pairs, ensure_ascii=False))
PY
# JS бота: промпт es→ru или ru→es, точное совпадение пары, клик по верному варианту
cat > /tmp/qa-weak-answer.js <<'JS'
(() => {
  const P = __PAIRS__;
  const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/\s+/g, ' ').trim();
  const esQ = [...document.querySelectorAll('h2')].find(
    (e) => e.offsetParent !== null && e.classList.contains('text-primary'));
  const ruQ = [...document.querySelectorAll('p')].find(
    (e) => e.offsetParent !== null && e.classList.contains('text-2xl'));
  const btns = [...document.querySelectorAll('button.btn')].filter(
    (b) => b.offsetParent !== null && b.closest('.grid'));
  let how = 'none', clicked = false, prompt = '';
  if (esQ) {
    prompt = norm(esQ.textContent);
    const es = prompt;
    const pair = P.find((p) => norm(p.es) === es) || P.find((p) => es.includes(norm(p.es)));
    if (pair) {
      const t = btns.find((b) => norm(b.textContent) === norm(pair.ru)) ||
        btns.find((b) => norm(b.textContent).includes(norm(pair.ru)));
      if (t) { t.click(); how = 'es-ru'; clicked = true; }
    }
  } else if (ruQ) {
    prompt = norm(ruQ.textContent);
    const ru = prompt;
    const pair = P.find((p) => norm(p.ru) === ru || (p.ruHint && norm(p.ruHint) === ru)) ||
      P.find((p) => ru.includes(norm(p.ru)));
    if (pair) {
      const t = btns.find((b) => norm(b.textContent).includes(norm(pair.es)));
      if (t) { t.click(); how = 'ru-es'; clicked = true; }
    }
  }
  if (!clicked && btns[0]) { btns[0].click(); how = 'fallback'; }
  return JSON.stringify({ how, prompt: prompt.slice(0, 30), btns: btns.length });
})()
JS
python3 - <<'PY'
pairs = open('/tmp/qa-weak-pairs-inline.json').read()
js = open('/tmp/qa-weak-answer.js').read()
open('/tmp/qa-weak-answer.js', 'w').write(js.replace('__PAIRS__', pairs))
PY

cat > /tmp/qa-weak-next.js <<'JS'
(() => {
  const next = [...document.querySelectorAll('button')].find(
    (e) => e.offsetParent !== null && e.textContent.includes('__NEXT__'));
  if (next) { next.click(); return JSON.stringify({ next: true }); }
  return JSON.stringify({ next: false });
})()
JS
python3 -c "
js = open('/tmp/qa-weak-next.js').read().replace('__NEXT__', '$NEXT')
open('/tmp/qa-weak-next.js', 'w').write(js)
"

chips_seen=0
fallbacks=0
for i in $(seq 1 35); do
  $AB eval "$(cat /tmp/qa-weak-answer.js)" > /tmp/qa-weak-step.json
  check /tmp/qa-weak-step.json > /dev/null
  how=$(python3 -c "import json;print(json.load(open('/tmp/qa-weak-step.json.d'))['how'])")
  if [[ $how == fallback || $how == none ]]; then
    fallbacks=$((fallbacks+1))
    echo "iter $i: how=$how $(cat /tmp/qa-weak-step.json.d)"
  fi
  # Первый-второй ответ: бейдж «+N» прилетает в шапку снизу
  if [[ $i -le 2 ]]; then
    $AB eval "(() => {
      const g = [...document.querySelectorAll('.xp-float')].map((e) => e.textContent.trim());
      const c = document.querySelector('.xp-num');
      return JSON.stringify({ gains: g, xp: c ? c.textContent.trim() : '' });
    })()" > /tmp/qa-weak-chip.json
    check /tmp/qa-weak-chip.json > /dev/null
    n=$(python3 -c "import json;d=json.load(open('/tmp/qa-weak-chip.json.d'));print(len(d['gains']))")
    if [[ $n -gt 0 ]]; then chips_seen=$((chips_seen+1)); fi
    if [[ $i == 1 ]]; then
      echo "after answer 1: $(cat /tmp/qa-weak-chip.json.d)"
      $AB screenshot /tmp/qa-weak-chip-$APP.png > /dev/null
    fi
  fi
  $AB eval "$(cat /tmp/qa-weak-next.js)" > /dev/null
  sleep 0.4
done
[[ $fallbacks == 0 ]] || fail "бот ответил наугад $fallbacks раз (ожидались только верные по карте)"
[[ $chips_seen -ge 1 ]] || fail "бейдж «+N» ни разу не пойман в шапке (2 попытки)"

# ---------- 6. Итоги: сундук + счётчик шапки 725 ----------
sleep 1.5
$AB eval "(() => {
  const chest = [...document.querySelectorAll('button')].some(
    (e) => e.offsetParent !== null && e.textContent.includes('$CHEST'));
  const c = document.querySelector('.xp-num');
  return JSON.stringify({ chest, xp: c ? c.textContent.trim() : '' });
})()" > /tmp/qa-weak-result.json
check /tmp/qa-weak-result.json
python3 -c "
import json; d=json.load(open('/tmp/qa-weak-result.json.d'))
assert d['chest'], 'итогов с сундуком не видно'
assert d['xp']=='775', f\"шапка после сессии: «{d['xp']}» вместо 775 (600 + 35×5)\"
"
$AB screenshot /tmp/qa-weak-result-$APP.png > /dev/null

# ---------- 7. /review: слабых 0 (все 35 сняты верными ответами) ----------
$AB open http://localhost:$PORT/review > /dev/null
sleep 3
$AB eval "(() => {
  const badges = [...document.querySelectorAll('span')].filter(
    (e) => e.offsetParent !== null && e.textContent.trim().startsWith('$ERR'));
  return JSON.stringify({ weak: badges.length });
})()" > /tmp/qa-weak-after.json
check /tmp/qa-weak-after.json
python3 -c "
import json; d=json.load(open('/tmp/qa-weak-after.json.d'))
assert d['weak']==0, f\"после сессии: слабых {d['weak']} вместо 0 (все 35 сняты верными ответами)\"
"

echo "QA WEAK+XP ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ ($APP): шапка с XP, прилёт «+N», весь список 35, сессия 35, после — 0"
