#!/bin/bash
# qa-conj.sh — QA новых фич (Conjugato + Полиглот):
# 1) меню практики: плитка «Спряжения» + переключатель «Автопереход»;
# 2) дрилл: чипы осей, карточка «Напиши форму глагола», ось меняется
#    чипом к следующему вопросу, ввод неверной формы → ✗ + каноничная;
# 3) автопереход: верный ответ в тест-выборе сам ведёт к следующему.
cd /home/z/my-project/vamos
PORT=3100
export PORT
node .output/server/index.mjs > /tmp/vamos-server.log 2>&1 &
SRV=$!
sleep 3
trap "kill $SRV 2>/dev/null" EXIT
curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1
AB="agent-browser"
$AB set device "iPhone 14"

npx tsx scripts/qa-conj-seed.ts > /tmp/qa-conj-seed.json 2>/dev/null || { echo "SEED FAILED"; exit 1; }
python3 - <<'PY'
import json
d = json.load(open('/tmp/qa-conj-seed.json'))
open('/tmp/qa-conj-progress.json','w').write(json.dumps(d['progress'], ensure_ascii=False))
open('/tmp/qa-conj-map.json','w').write(json.dumps(d['map'], ensure_ascii=False))
PY

$AB open http://localhost:$PORT/practice > /dev/null
sleep 2
$AB storage local set vamos.progress "$(cat /tmp/qa-conj-progress.json)" > /dev/null
$AB reload > /dev/null
sleep 3

echo "=== 1. МЕНЮ: плитка Спряжения + автопереход ==="
$AB eval "(() => { const t = document.body.innerText; return { conj: t.includes('Спряжения'), autoNext: t.includes('Автопереход при верном ответе'), tiles: document.querySelectorAll('.glass-card').length } })()"

echo "=== 2. ДРИЛЛ: запуск ==="
$AB eval "(() => { const b = [...document.querySelectorAll('button.glass-card')].find(x => x.textContent.includes('Спряжения')); b?.click(); return b ? 'clicked' : 'NOT FOUND' })()"
sleep 2.5
$AB eval "(() => { const t = document.body.innerText; return { chips: t.includes('Микс') && t.includes('Indefinido'), question: t.includes('Напиши форму глагола'), irrFilter: t.includes('Только неправильные') } })()"

echo "=== 3. ДРИЛЛ: неверный ответ → каноничная форма ==="
$AB eval "(() => { const i = document.querySelector('input.input-lg'); if (!i) return 'NO INPUT'; i.value = 'zzzwrong'; i.dispatchEvent(new Event('input')); return 'typed' })()"
$AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Проверить'); b?.click(); return 'checked' })()"
sleep 1
$AB eval "(() => { const t = document.body.innerText; return { cross: t.includes('✗'), canonical: t.includes('Верный ответ:'), form: (t.match(/Верный ответ:\s*\n?\s*([^\n]+)/) || [])[1] ?? '?' } })()"

echo "=== 4. ДРИЛЛ: чип оси Futuro → следующий вопрос будущего ==="
$AB eval "(() => { const c = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Futuro'); c?.click(); return c ? 'chip clicked' : 'NO CHIP' })()"
$AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Дальше'); b?.click(); return 'next' })()"
sleep 1.5
$AB eval "(() => { const badge = [...document.querySelectorAll('.badge')].map(x => x.textContent.trim()); return { axisBadge: badge, hasInput: !!document.querySelector('input.input-lg') } })()"

echo "=== 5. АВТОПЕРЕХОД: верный ответ ведёт дальше сам ==="
$AB open http://localhost:$PORT/practice > /dev/null
sleep 2
$AB eval "(() => { const p = JSON.parse(localStorage.getItem('vamos.progress')); p.settings.autoNext = true; localStorage.setItem('vamos.progress', JSON.stringify(p)); return 'autoNext on' })()"
$AB reload > /dev/null
sleep 3
$AB eval "(() => { const b = [...document.querySelectorAll('button.glass-card')].find(x => x.textContent.includes('Тест-выбор') || x.textContent.includes('choice')); if (!b) return 'NO TILE'; b.click(); return 'session started' })()"
sleep 2.5
# карта es→ru: клик по варианту, совпадающему с переводом вопроса
cp /tmp/qa-conj-map.json /tmp/qa-map-inject.json
$AB eval "window.__qaMap = $(cat /tmp/qa-map-inject.json); 'map loaded'"
$AB eval "(() => {
  const norm = (s) => s.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/[✓✗]/g, '').replace(/\\s+/g, ' ').trim()
  const text = norm(document.body.innerText)
  const buttons = [...document.querySelectorAll('.card button')]
  const opts = buttons.map(b => norm(b.textContent))
  // промпт ES→RU: вопрос — испанское слово из карты; верный вариант — его русский перевод
  for (const m of window.__qaMap) {
    const ruN = norm(m.ru)
    if (text.includes(norm(m.es)) && opts.some(o => o === ruN || o.startsWith(ruN))) {
      const b = buttons.find(x => norm(x.textContent) === ruN || norm(x.textContent).startsWith(ruN))
      b?.click(); return 'answered correct: ' + m.es + ' → ' + m.ru
    }
  }
  return 'NO MATCH; opts=' + opts.slice(0,6).join('|')
})()"
sleep 0.7
$AB eval "(() => ({ feedbackNow: !!document.querySelector('.animate-feedback') }))()"
sleep 1.6
$AB eval "(() => ({ feedbackAfterDelay: !!document.querySelector('.animate-feedback'), sessionAlive: document.body.innerText.includes('осталось') }))()"
echo DONE
