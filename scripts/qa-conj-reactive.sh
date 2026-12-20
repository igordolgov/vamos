#!/bin/bash
# qa-conj-reactive.sh — QA реактивности чипов «Спряжений» (запрос
# пользователя «при выборе способа ответа и выборе времени для
# спряжения всё реактивно менялось»):
# 1) клик «Выбрать» — ТЕКУЩИЙ вопрос сразу превращается в 4 варианта,
#    глагол и местоимение не подменяются («Дальше» не требуется);
# 2) клик оси «Futuro» — та же карточка сразу показывает ось Futuro,
#    варианты пересобраны под новое время;
# 3) клик «Сказать» — микрофон появляется сразу на том же вопросе;
# 4) клик «Написать» — ввод на том же вопросе;
# 5) защита разбора: после ответа чипы НЕ подменяют карточку (разбор
#    остаётся), новый способ — со следующего вопроса.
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

$AB eval "(() => { const b = [...document.querySelectorAll('button.glass-card')].find(x => x.textContent.includes('Спряжения')); b?.click(); return b ? 'clicked' : 'NOT FOUND' })()"
sleep 2.5

# Текущий вопрос: инфинитив (h2) и местоимение (p.font-semibold)
$AB eval "(() => { const h2 = document.querySelector('h2.text-xl'); const pron = document.querySelector('p.font-semibold.text-primary'); return { infinitive: h2?.textContent.trim(), pronoun: pron?.textContent.trim(), mode: 'type' } })()" > /tmp/qa-before.json
cat /tmp/qa-before.json

echo "=== 1. ЧИП «ВЫБРАТЬ»: текущий вопрос сразу в 4 вариантах ==="
$AB eval "(() => { const c = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Выбрать'); c?.click(); return c ? 'chip clicked' : 'NO CHIP' })()"
sleep 1
$AB eval "(() => { const t = document.body.innerText; const h2 = document.querySelector('h2.text-xl'); const pron = document.querySelector('p.font-semibold.text-primary'); const opts = [...document.querySelectorAll('.grid button')]; const before = $(cat /tmp/qa-before.json | python3 -c 'import json,sys; print(json.dumps(json.load(sys.stdin)))'); return { titleChoice: t.includes('Выбери форму глагола'), optionCount: opts.length, sameVerb: h2?.textContent.trim() === before.infinitive, samePronoun: pron?.textContent.trim() === before.pronoun, hasNextVisible: [...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Дальше' && !b.classList.contains('invisible')) } })()"

echo "=== 2. ЧИП ОСИ «Futuro»: та же карточка, новое время, варианты пересобраны ==="
$AB eval "(() => { const c = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Futuro' && !x.disabled); c?.click(); return c ? 'axis clicked' : 'NO AXIS CHIP' })()"
sleep 1
$AB eval "(() => { const t = document.body.innerText; const h2 = document.querySelector('h2.text-xl'); const badge = document.querySelector('.badge.badge-sm.badge-primary'); const opts = [...document.querySelectorAll('.grid button')]; const before = $(cat /tmp/qa-before.json | python3 -c 'import json,sys; print(json.dumps(json.load(sys.stdin)))'); return { badgeFuturo: badge?.textContent.trim() === 'Futuro', sameVerb: h2?.textContent.trim() === before.infinitive, optionCount: opts.length, titleStillChoice: t.includes('Выбери форму глагола') } })()"

echo "=== 3. ЧИП «СКАЗАТЬ»: микрофон сразу на том же вопросе ==="
$AB eval "(() => { const c = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Сказать'); c?.click(); return c ? 'chip clicked' : 'NO CHIP' })()"
sleep 1
$AB eval "(() => { const t = document.body.innerText; const h2 = document.querySelector('h2.text-xl'); const before = $(cat /tmp/qa-before.json | python3 -c 'import json,sys; print(json.dumps(json.load(sys.stdin)))'); return { titleSay: t.includes('Скажи форму глагола'), micBtn: t.includes('Сказать форму'), sameVerb: h2?.textContent.trim() === before.infinitive, switchTyped: t.includes('Набрать форму') } })()"

echo "=== 4. ЧИП «НАПИСАТЬ»: ввод сразу на том же вопросе ==="
$AB eval "(() => { const c = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Написать'); c?.click(); return c ? 'chip clicked' : 'NO CHIP' })()"
sleep 1
$AB eval "(() => { const t = document.body.innerText; const h2 = document.querySelector('h2.text-xl'); const before = $(cat /tmp/qa-before.json | python3 -c 'import json,sys; print(json.dumps(json.load(sys.stdin)))'); return { titleType: t.includes('Напиши форму глагола'), hasInput: !!document.querySelector('input.input-lg'), sameVerb: h2?.textContent.trim() === before.infinitive } })()"

echo "=== 5. ЗАЩИТА РАЗБОРА: после ответа чип не подменяет карточку ==="
$AB eval "(() => { const i = document.querySelector('input.input-lg'); if (!i) return 'NO INPUT'; i.value = 'zzzwrong'; i.dispatchEvent(new Event('input')); return 'typed' })()"
$AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Проверить'); b?.click(); return 'checked' })()"
sleep 1
$AB eval "(() => { const c = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Выбрать'); c?.click(); return 'chip clicked after answer' })()"
sleep 1
$AB eval "(() => { const t = document.body.innerText; const opts = [...document.querySelectorAll('.grid button')]; return { feedbackKept: t.includes('✗'), noGridYet: opts.length === 0 } })()"
$AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Дальше'); b?.click(); return 'next' })()"
sleep 1.5
$AB eval "(() => { const t = document.body.innerText; const opts = [...document.querySelectorAll('.grid button')]; return { nextInChoice: t.includes('Выбери форму глагола'), optionCount: opts.length } })()"
echo DONE
