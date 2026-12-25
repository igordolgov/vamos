#!/bin/bash
# qa-reference-b1.sh — QA Справочника B1 (правила и шпаргалки, уроки 81–120):
#   1) вкладка B1 существует, для пользователя a1 — DISABLED (темы не видны)
#   2) settings.level='b1': вкладка B1 активна, клик — 13 тем B1
#      (subjuntivo ×6, si/aunque/opinion, косвенная речь ×2, пассив se)
#   3) тема открывается в модалке: таблицы 5 лиц, БЕЗ vosotros (habléis),
#      подсказка «урок N», примеры двуязычны
#   4) поиск находит B1-тему по испанскому заголовку
# Запуск: PORT=3300 bash scripts/qa-reference-b1.sh
set -e
cd /home/z/my-project/vamos

PORT=${PORT:-3300}
export PORT
pkill -f '.output/server/index.mjs' 2>/dev/null || true
sleep 1
node .output/server/index.mjs > /tmp/qa-refb1-server.log 2>&1 &
SRV=$!
sleep 3
cleanup() { kill $SRV 2>/dev/null; }
trap cleanup EXIT

curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1

AB="agent-browser"
fail() { echo "QA FAIL: $1"; exit 1; }

seed_progress() { # $1 = json-фрагмент settings
  node scripts/seed-demo-progress.mjs > /dev/null
  node -e "
const fs = require('fs');
const p = JSON.parse(fs.readFileSync('/tmp/demo-progress.json', 'utf8'));
p.answers = { correct: 210, wrong: 4 };
p.settings = $1;
fs.writeFileSync('/tmp/qa-refb1-seed.json', JSON.stringify(p));
"
  $AB eval "localStorage.removeItem('vamos.progress'); localStorage.removeItem('davai.progress')" > /dev/null
  $AB storage local set vamos.progress "$(cat /tmp/qa-refb1-seed.json)" > /dev/null
  $AB reload > /dev/null
  sleep 3
}

$AB set viewport 1366 900 > /dev/null

# ---------- 1. Пользователь A1: вкладка B1 disabled, тем B1 нет ----------
echo "== 1. A1: вкладка B1 заблокирована =="
$AB open http://localhost:$PORT/reference > /dev/null
sleep 2.5
seed_progress "{}"
RES=$($AB eval "(() => {
  const btns=[...document.querySelectorAll('.join .btn')].map(b=>({t:b.textContent.trim(),dis:b.disabled}));
  const badges=[...document.querySelectorAll('.card .badge')].map(b=>b.textContent.trim());
  return JSON.stringify({
    tabs: btns.map(b=>b.t),
    b1Disabled: btns.find(b=>b.t==='B1')?.dis ?? null,
    noB1Topics: !badges.includes('B1'),
    a1Visible: badges.includes('A1'),
  });
})()")
echo "$RES"; RES=$(echo "$RES" | tr -d '\"\\\\')
echo "$RES" | grep -q 'b1Disabled:true' || fail "вкладка B1 не заблокирована для A1: $RES"
echo "$RES" | grep -q 'noB1Topics:true' || fail "темы B1 видны пользователю A1: $RES"
echo "$RES" | grep -q 'a1Visible:true' || fail "темы A1 не видны: $RES"
echo "OK: A1 не видит B1"

# ---------- 2. Пользователь B1: 13 тем, вкладка активна ----------
echo "== 2. B1: вкладка активна, 13 тем =="
seed_progress '{"level":"b1"}'
RES=$($AB eval "(() => {
  const b1=[...document.querySelectorAll('.join .btn')].find(b=>b.textContent.trim()==='B1');
  if(!b1 || b1.disabled) return JSON.stringify({err:'B1 не активна'});
  b1.click();
  return 'clicked';
})()")
echo "$RES"; RES=$(echo "$RES" | tr -d '"\\'); [ "$RES" = "clicked" ] || fail "клик B1: $RES"
sleep 1
RES=$($AB eval "(() => {
  const cards=[...document.querySelectorAll('.card')].filter(c=>c.querySelector('.badge')?.textContent.trim()==='B1');
  const titles=cards.map(c=>c.querySelector('.card-title')?.textContent.trim());
  return JSON.stringify({count:cards.length,titles:titles.slice(0,20)});
})()")
echo "$RES"; RES=$(echo "$RES" | tr -d '\"\\\\')
echo "$RES" | grep -q 'count:13' || fail "тем B1 не 13: $RES"
echo "$RES" | grep -q 'Subjuntivo: как образуется' || fail "нет subjuntivo: $RES"
echo "$RES" | grep -q 'Se vende: пассив' || fail "нет пассива: $RES"
echo "$RES" | grep -q 'Косвенные вопросы' || fail "нет косвенных вопросов: $RES"
echo "OK: 13 тем B1"

# ---------- 3. Тема subjuntivo: модалка, таблицы, без vosotros ----------
echo "== 3. Модалка ref-subjuntivo =="
RES=$($AB eval "(() => {
  const card=[...document.querySelectorAll('.card')].find(c=>c.querySelector('.card-title')?.textContent.includes('как образуется'));
  if(!card) return JSON.stringify({err:'нет карточки'});
  const btn=card.querySelector('.card-body');
  btn.click();
  return 'clicked';
})()")
echo "$RES"; RES=$(echo "$RES" | tr -d '"\\'); [ "$RES" = "clicked" ] || fail "клик темы: $RES"
sleep 1.5
RES=$($AB eval "(() => {
  const dlg=document.querySelector('dialog.modal');
  if(!dlg || !dlg.open) return JSON.stringify({err:'модалка не открылась'});
  const txt=dlg.innerText;
  const rows=[...dlg.querySelectorAll('table tr')].length;
  return JSON.stringify({
    open:true, rows,
    hasSea: txt.includes('sea'),
    hasHaya: txt.includes('haya'),
    hasTenga: txt.includes('tenga'),
    noVosotros: !txt.includes('vosotros') && !txt.includes('habléis') && !txt.includes('comáis'),
    hasYoRule: txt.includes('yo'),
    hasOjala: txt.includes('Ojalá llueva'),
    lessonHint: txt.includes('урок') && (txt.match(/урок\\s*81/)||[]).length>0,
    hasRu: txt.includes('Надеюсь, ты придёшь'),
  });
})()")
echo "$RES"; RES=$(echo "$RES" | tr -d '\"\\\\')
echo "$RES" | grep -q 'noVosotros:true' || fail "vosotros просочился: $RES"
echo "$RES" | grep -q 'hasSea:true' || fail "нет таблицы особых: $RES"
echo "$RES" | grep -q 'hasOjala:true' || fail "нет Ojalá: $RES"
echo "$RES" | grep -q 'hasRu:true' || fail "нет русского перевода: $RES"
echo "$RES" | grep -q 'lessonHint:true' || fail "нет подсказки урока 81: $RES"
echo "OK: модалка subjuntivo корректна"
$AB eval "(() => { const d=document.querySelector('dialog.modal'); if(d?.open) { d.close(); } return 'closed' })()" > /dev/null

# ---------- 4. Поиск находит B1-тему по испанскому ----------
echo "== 4. Поиск «pasiva» =="
RES=$($AB eval "(() => {
  const input=document.querySelector('input[type=search]');
  const setter=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
  setter.call(input,'pasiva');
  input.dispatchEvent(new Event('input',{bubbles:true}));
  return 'typed';
})()")
sleep 1
RES=$($AB eval "(() => {
  const cards=[...document.querySelectorAll('.card')];
  const titles=cards.map(c=>c.querySelector('.card-title')?.textContent.trim());
  return JSON.stringify({count:cards.length,titles});
})()")
echo "$RES"; RES=$(echo "$RES" | tr -d '\"\\\\')
echo "$RES" | grep -q 'Se vende: пассив' || fail "поиск «pasiva» не нашёл пассив: $RES"
echo "OK: поиск работает по titleEs"

# ---------- 5. Мобильный: тема раскрывается инлайн без overflow ----------
echo "== 5. Мобильный 390×844 =="
$AB set viewport 390 844 > /dev/null
$AB eval "(() => { const input=document.querySelector('input[type=search]'); const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(input,''); input.dispatchEvent(new Event('input',{bubbles:true})); return 'cleared' })()" > /dev/null
sleep 1
RES=$($AB eval "(() => {
  const card=[...document.querySelectorAll('.card')].find(c=>c.querySelector('.card-title')?.textContent.includes('Si tuviera'));
  if(!card) return JSON.stringify({err:'нет Si tuviera'});
  card.querySelector('.card-body').click();
  return 'clicked';
})()")
sleep 1
RES=$($AB eval "(() => {
  const txt=document.body.innerText;
  return JSON.stringify({
    inlineOpen: txt.includes('Si tuviera tiempo, viajaría'),
    hasFormula: txt.includes('imperfecto de subjuntivo → condicional'),
    hov: document.documentElement.scrollWidth - window.innerWidth,
  });
})()")
echo "$RES"; RES=$(echo "$RES" | tr -d '\"\\\\')
echo "$RES" | grep -q 'inlineOpen:true' || fail "инлайн-раскрытие не работает: $RES"
echo "$RES" | grep -q 'hov:0' || fail "горизонтальный overflow: $RES"
echo "OK: мобильный инлайн без overflow"

echo ""
echo "=== ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ ==="
