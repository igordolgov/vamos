#!/bin/bash
# qa-conj-modes.sh — QA способов ответа в «Спряжениях» (запрос
# пользователя «сделай в этом режиме выбор ответа: написать, сказать,
# выбрать») + регрессия «неверно показывает спряжение» (скриншоты:
# ser/ustedes требовал eres, estudiar/yo — estudiaste):
# 1) чипы «Написать / Сказать / Выбрать» над упражнением;
# 2) «Написать» (по умолчанию): ввод неверной формы → ✗ + каноничная;
# 3) «Выбрать»: 4 варианта, клик по неверному → пояснение («это …»),
#    клик по верному → похвала; ответ пишет статистику глагола;
# 4) «Сказать»: карточка микрофона («Сказать форму»), переключатель
#    голос ⇄ набор, запасной ввод при недоступном микрофоне;
# 5) выбор режима живёт в settings.conjMode и переживает перезагрузку.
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
PY

$AB open http://localhost:$PORT/practice > /dev/null
sleep 2
$AB storage local set vamos.progress "$(cat /tmp/qa-conj-progress.json)" > /dev/null
$AB reload > /dev/null
sleep 3

echo "=== 1. ЗАПУСК ДРИЛЛА ==="
$AB eval "(() => { const b = [...document.querySelectorAll('button.glass-card')].find(x => x.textContent.includes('Спряжения')); b?.click(); return b ? 'clicked' : 'NOT FOUND' })()"
sleep 2.5
$AB eval "(() => { const t = document.body.innerText; return { question: t.includes('Напиши форму глагола'), modeType: t.includes('Написать'), modeSay: t.includes('Сказать'), modeChoice: t.includes('Выбрать'), hasInput: !!document.querySelector('input.input-lg') } })()"

echo "=== 2. РЕЖИМ «НАПИСАТЬ»: неверная форма → каноничная ==="
$AB eval "(() => { const i = document.querySelector('input.input-lg'); if (!i) return 'NO INPUT'; i.value = 'zzzwrong'; i.dispatchEvent(new Event('input')); return 'typed' })()"
$AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Проверить'); b?.click(); return 'checked' })()"
sleep 1
$AB eval "(() => { const t = document.body.innerText; return { cross: t.includes('✗'), answerWas: t.includes('Верный ответ:'), form: (t.match(/Верный ответ:\s*\n?\s*([^\n]+)/) || [])[1] ?? '?' } })()"

echo "=== 3. РЕЖИМ «ВЫБРАТЬ»: 4 варианта + пояснение неверного ==="
$AB eval "(() => { const c = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Выбрать'); c?.click(); return c ? 'chip clicked' : 'NO CHIP' })()"
$AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Дальше'); b?.click(); return 'next' })()"
sleep 1.5
$AB eval "(() => { const t = document.body.innerText; const opts = [...document.querySelectorAll('.grid button')]; const inp = !!document.querySelector('input.input-lg'); return { question: t.includes('Выбери форму глагола'), optionCount: opts.length, noInput: !inp, hasNextHidden: !!document.querySelector('button.invisible') } })()"
# клик по первому варианту — исход проверяем по подсветке (btn-success / btn-error)
$AB eval "(() => { const opts = [...document.querySelectorAll('.grid button')]; if (!opts.length) return 'NO OPTIONS'; const first = opts[0]; first.click(); return { picked: first.textContent.trim(), total: opts.length } })()"
sleep 1
$AB eval "(() => { const btns = [...document.querySelectorAll('.grid button')]; const success = btns.some(b => b.className.includes('btn-success')); const error = btns.some(b => b.className.includes('btn-error')); const t = document.body.innerText; return { successMarked: success, errorMarked: error, note: (t.match(/это [^\n]+/) || [])[0] ?? null, answerWas: t.includes('Верный ответ:'), praise: ['¡Correcto!','¡Bravo!','¡Muy bien!','¡Exacto!','¡Perfecto!','¡Genial!'].some(p => t.includes(p)), canonicalShown: btns.some(b => b.className.includes('btn-success')) } })()"
# Дальше — второй вопрос в «выбрать»: клик по первому варианту
$AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Дальше' && !x.classList.contains('invisible')); b?.click(); return 'next' })()"
sleep 1.5
$AB eval "(() => { const opts = [...document.querySelectorAll('.grid button')]; if (!opts.length) return 'NO OPTIONS'; const first = opts[0]; first.click(); return { picked: first.textContent.trim(), total: opts.length } })()"
sleep 1
$AB eval "(() => { const t = document.body.innerText; const success = [...document.querySelectorAll('.grid button')].some(b => b.className.includes('btn-success')); return { feedback: t.includes('✓') || t.includes('✗'), successMarked: success, praiseOrNote: ['¡Correcto!','¡Bravo!','¡Muy bien!','¡Exacto!','¡Perfecto!','¡Genial!'].some(p => t.includes(p)) || t.includes('это ') } })()"

echo "=== 4. РЕЖИМ «СКАЗАТЬ»: микрофон + переключатель ==="
$AB eval "(() => { const c = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Сказать'); c?.click(); return c ? 'chip clicked' : 'NO CHIP' })()"
$AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Дальше'); b?.click(); return 'next' })()"
sleep 1.5
$AB eval "(() => { const t = document.body.innerText; return { question: t.includes('Скажи форму глагола'), micBtn: !!document.querySelector('button .animate-feedback, button') && t.includes('Сказать форму'), listening: t.includes('Слушаю…'), switchTyped: t.includes('Набрать форму') } })()"
# запасной путь: переключаемся на набор
$AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Набрать форму'); b?.click(); return b ? 'switched to typed' : 'NO SWITCH' })()"
sleep 0.5
$AB eval "(() => { const t = document.body.innerText; return { typedHint: t.includes('Набрать форму') || t.includes('Сказать голосом'), hasInput: !!document.querySelector('input.input-lg'), checkBtn: [...document.querySelectorAll('button')].some(x => x.textContent.trim() === 'Проверить') } })()"

echo "=== 5. НАСТРОЙКА ПЕРЕЖИВАЕТ ПЕРЕЗАГРУЗКУ ==="
$AB eval "(() => { const p = JSON.parse(localStorage.getItem('vamos.progress')); return { conjModeBefore: p.settings.conjMode } })()"
$AB reload > /dev/null
sleep 3
$AB eval "(() => { const p = JSON.parse(localStorage.getItem('vamos.progress')); return { conjModeAfter: p.settings.conjMode } })()"
echo DONE
