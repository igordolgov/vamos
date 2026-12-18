#!/bin/bash
# qa-xp-float.sh — QA траектории «+N» XP в шапке на прод-сборке
# (запрос пользователя: «нужно чтобы новые очки опыта прилетали
# в хедер снизу»): сэмплер rAF до ответа записывает положение
# .xp-float относительно .xp-chip каждый кадр; после ответа
# проверяем: (1) «+N» РОДИЛСЯ ЗА НИЖНИМ КРАЕМ ШАПКИ (dy ≥ 30px
# при видимости), (2) НИ ОДНОГО кадра выше чипа (dy ≥ -1),
# (3) В КОНЦЕ прилип к числу (dy ≈ 0) — впитался, не улетел вверх.
# Запуск: APP=davai PORT=3100 bash scripts/qa-xp-float.sh
set -u
APP=${APP:-davai}
if [ "$APP" = "vamos" ]; then DIR=/home/z/my-project/vamos; PORT=${PORT:-3200}; else DIR=/home/z/my-project/davai; PORT=${PORT:-3100}; fi
LS_KEY="${APP}.progress"
cd "$DIR"

if ! curl -s -o /dev/null -w '%{http_code}' "http://localhost:$PORT/" 2>/dev/null | grep -q 200; then
  setsid nohup env PORT=$PORT node .output/server/index.mjs > "/tmp/$APP-server.log" 2>&1 < /dev/null &
  for i in $(seq 1 30); do sleep 1; curl -s -o /dev/null -w '%{http_code}' "http://localhost:$PORT/" 2>/dev/null | grep -q 200 && break; done
fi
echo "server: $(curl -s -o /dev/null -w '%{http_code}' http://localhost:$PORT/)"
AB="agent-browser"
$AB set viewport 390 844 >/dev/null
$AB open "http://localhost:$PORT/practice" >/dev/null
sleep 2
SEED=$(node "scripts/seed-$APP.mjs" 2>/dev/null || node scripts/seed-davai.mjs)
# Уже существующий пользователь: счёт > 0 — иначе ПЕРВЫЙ ответ в жизни
# читается часами как «загрузка страницы» (watch инициализируется) и
# анимации по дизайну нет
SEED=$(printf '%s' "$SEED" | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>{const p=JSON.parse(d);p.xp=342;console.log(JSON.stringify(p))})")
$AB storage local set "$LS_KEY" "$SEED" >/dev/null
$AB storage local set "${APP}.theme" "$APP-light" >/dev/null
$AB reload >/dev/null
sleep 3

# XP до ответа
XP0=$($AB eval "(() => { const p=JSON.parse(localStorage.getItem('$LS_KEY')); return p.xp ?? 0 })()")
echo "xp до ответа: $XP0"

# Сессия «Test de opciones» — только тест-выбор (плитки сборки не
# отвечают на синтетический .click(), варианты отвечают)
$AB eval "(() => { const b=[...document.querySelectorAll('button, a')].find(x=>/opciones/i.test(x.textContent)); if(!b) return 'NO BTN'; b.click(); return 'started' })()"
sleep 4

# Сэмплер: каждый кадр пишет dy (верх «+N» минус верх чипа) и opacity
$AB eval "(() => {
  window.__s=[]; const t0=performance.now();
  (function loop(){
    const f=document.querySelector('.xp-float'); const c=document.querySelector('.xp-chip');
    if (f && c) {
      const r=f.getBoundingClientRect(); const cr=c.getBoundingClientRect();
      window.__s.push({t: Math.round(performance.now()-t0), dy: Math.round(r.top-cr.top), op: +(+getComputedStyle(f).opacity).toFixed(2)});
    }
    requestAnimationFrame(loop);
  })();
  return 'sampler installed'
})()"

# Ответить: клик по варианту теста (кнопки вариантов лежат в
# .justify-start-строке; «Ya lo sé»/✎ идут раньше в DOM и не варианты)
$AB eval "(() => { const opts=[...document.querySelectorAll('button')].filter(b=>!b.disabled&&b.className.includes('justify-start')); if(!opts.length) return 'NO OPT'; opts[0].click(); return 'answered: '+opts[0].textContent.trim().slice(0,12) })()"
sleep 1.5

SAMPLES=$($AB eval "(() => JSON.stringify(window.__s.slice(0, 80)))()")
echo "samples: $(echo "$SAMPLES" | head -c 400)"

python3 - "$SAMPLES" <<'EOF'
import json, sys
raw = sys.argv[1]
s = json.loads(json.loads(raw))
vis = [x for x in s if x['op'] >= 0.5]
assert s, 'FAIL: сэмплов нет — «+N» не появился'
assert len(vis) >= 3, f'FAIL: видимых кадров мало ({len(vis)}): {s[:6]}'
top = max(x['dy'] for x in vis)
low = min(x['dy'] for x in vis)
end = vis[-1]['dy']
print(f'кадров: {len(s)}, видимых: {len(vis)}; старт dy={top}px, минимум dy={low}px, финал dy={end}px')
assert top >= 30, f'FAIL: «+N» родился недостаточно низко (max dy={top}px, надо ≥30 — за нижним краем шапки)'
assert low >= -1, f'FAIL: «+N» побывал ВЫШЕ чипа (min dy={low}px) — вылет из счётчика'
assert -2 <= end <= 3, f'FAIL: в конце «+N» не прилип к числу (dy={end}px)'
assert vis[-1]['op'] < 0.95, f'FAIL: в конце «+N» не растворился (op={vis[-1]["op"]})'
print('QA XP-FLOAT: PASS — «+N» рождается под шапкой, летит вверх и впитывается в счёт, выше чипа не поднимается')
EOF
