#!/bin/bash
# qa-phrases-constructor.sh — QA навигации (Уроки → Фразы), фильтра
# «вариант» и конструктора фраз:
#   1) десктоп-меню: «Фразы» есть, «Уроки» нет; /lessons открывается с главной
#   2) мобильный 390×844: футер — 6 пунктов с «Фразами», без «Уроков», без overflow
#   3) фильтр «вариант» на /phrases: список реально фильтруется (отрицания)
#   4) вариант, которого нет в группе («вопросы» + «отрицательные») — EmptyState
#   5) конструктор: шаги, сборка кликами, откат, 👍 в коллекцию, «Случайная сборка»
#   6) поиск в конструкторе («ввод») фильтрует варианты
#   7) локаль ES: «Frases» в меню и конструктор переведён
# Запуск: PORT=3300 bash scripts/qa-phrases-constructor.sh  (нужен прод-билд .output)
set -e
cd /home/z/my-project/vamos

PORT=${PORT:-3300}
export PORT
pkill -f '.output/server/index.mjs' 2>/dev/null || true
sleep 1
node .output/server/index.mjs > /tmp/qa-phrases-server.log 2>&1 &
SRV=$!
sleep 3
cleanup() { kill $SRV 2>/dev/null; }
trap cleanup EXIT

curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1

AB="agent-browser"
fail() { echo "QA FAIL: $1"; exit 1; }
clean() { echo "$1" | tr -d '"\\'; }

$AB set viewport 1366 900 > /dev/null

# локаль — русская (куки могли остаться с прошлого прогона)
$AB eval "(() => { document.cookie='vamos.locale=ru; path=/; max-age=31536000'; return 'ok' })()" > /dev/null

# ---------- 1. Десктоп-меню ----------
echo "== 1. Меню: Фразы есть, Уроки нет; уроки открываются с главной =="
$AB open http://localhost:$PORT/ > /dev/null
sleep 2
RES=$($AB eval "(() => {
  const links=[...document.querySelectorAll('header a')].map(a=>({t:a.textContent.trim(),h:a.getAttribute('href')}));
  const nav=links.filter(l=>['/','/progress','/phrases','/words','/practice','/review','/reference','/lessons'].includes(l.h));
  return JSON.stringify(nav);
})()")
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -q '{t:Фразы,h:/phrases}' || fail "в меню нет «Фразы»"
echo "$RES" | grep -q '{t:Уроки,h:/lessons}' && fail "в меню остался пункт «Уроки»"
# кнопка уроков на первой странице
RES=$($AB eval "(() => {
  const a=[...document.querySelectorAll('main a')].find(x=>x.getAttribute('href')==='/lessons');
  return JSON.stringify({cta:!!a, text:a?.textContent.trim().slice(0,30)});
})()")
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -q 'cta:true' || fail "на главной нет кнопки /lessons"

# ---------- 2. Мобильный футер ----------
echo "== 2. Мобильный футер: Фразы вместо Уроков, без overflow =="
$AB set viewport 390 844 > /dev/null
$AB open http://localhost:$PORT/ > /dev/null
sleep 2
RES=$($AB eval "(() => {
  const nav=document.querySelector('nav.fixed.bottom-0');
  const items=nav?[...nav.querySelectorAll('a')].map(a=>({t:a.textContent.trim().replace(/\\\\s+/g,' '),h:a.getAttribute('href')})):[];
  const overflow=document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
  return JSON.stringify({count:items.length, items, overflow});
})()")
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -q 'count:6' || fail "в футере должно быть 6 пунктов"
echo "$RES" | grep -q '{t:Фразы,h:/phrases}' || fail "в футере нет «Фразы»"
echo "$RES" | grep -q '{t:Уроки,h:/lessons}' && fail "в футере остался пункт «Уроки»"
echo "$RES" | grep -q 'overflow:false' || fail "горизонтальный overflow на мобильном"
# переход по пункту
$AB eval "(() => { const a=[...document.querySelectorAll('nav.fixed.bottom-0 a')].find(x=>x.getAttribute('href')==='/phrases'); a.click(); return 'ok' })()" > /dev/null
sleep 2
CHECK=$($AB eval "(() => JSON.stringify({path:location.pathname, h1:document.querySelector('h1')?.textContent.trim()}))()" | tr -d '"\\')
echo "$CHECK"
echo "$CHECK" | grep -q 'path:/phrases' || fail "пункт футера не ведёт на /phrases"
$AB set viewport 1366 900 > /dev/null

# коллекция 👍 с прошлых прогонов — чистим (прогресс слов не трогаем,
# иначе конструктору не из чего собирать фразы)
$AB eval "(() => { const raw=localStorage.getItem('vamos.progress'); if (raw) { const p=JSON.parse(raw); p.likedPhrases={}; p.spokenPhrases={}; localStorage.setItem('vamos.progress', JSON.stringify(p)); } return 'ok' })()" > /dev/null

# ---------- 3. Фильтр «вариант» на /phrases ----------
echo "== 3. Фильтр варианта: список реально фильтруется =="
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 3
# выбрать «отрицательные» через v-model (value + change)
$AB eval "(() => {
  const s=[...document.querySelectorAll('select')][1];
  s.value='neg';
  s.dispatchEvent(new Event('change'));
  return 'ok';
})()" > /dev/null
sleep 1.5
RES=$($AB eval "(() => {
  const sels=[...document.querySelectorAll('select')];
  const cards=[...document.querySelectorAll('.card')];
  const badges=cards.map(c=>c.querySelector('.badge')?.textContent.trim());
  const uniq=[...new Set(badges)];
  const meta=[...document.querySelectorAll('p')].map(p=>p.textContent.trim()).find(t=>t.includes('·'));
  return JSON.stringify({kind:sels[1].value, cards:cards.length, uniq, meta});
})()")
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -q 'kind:neg' || fail "вариант не выбран"
echo "$RES" | grep -q 'uniq:\[отрицательные\]' || fail "список не отфильтрован по отрицаниям"
# утвердительные
$AB eval "(() => { const s=[...document.querySelectorAll('select')][1]; s.value='aff'; s.dispatchEvent(new Event('change')); return 'ok' })()" > /dev/null
sleep 1.5
RES=$($AB eval "(() => {
  const cards=[...document.querySelectorAll('.card')];
  const uniq=[...new Set(cards.map(c=>c.querySelector('.badge')?.textContent.trim()))];
  return JSON.stringify({cards:cards.length, uniq});
})()" | tr -d '"\\')
echo "$RES"
echo "$RES" | grep -q 'uniq:\[утвердительные\]' || fail "список не отфильтрован по утверждениям"
# вопросительные
$AB eval "(() => { const s=[...document.querySelectorAll('select')][1]; s.value='yesno'; s.dispatchEvent(new Event('change')); return 'ok' })()" > /dev/null
sleep 1.5
RES=$($AB eval "(() => {
  const cards=[...document.querySelectorAll('.card')];
  const uniq=[...new Set(cards.map(c=>c.querySelector('.badge')?.textContent.trim()))];
  return JSON.stringify({cards:cards.length, uniq});
})()" | tr -d '"\\')
echo "$RES"
echo "$RES" | grep -q 'uniq:\[вопросы (да/нет)\]' || fail "список не отфильтрован по да/нет вопросам"

# ---------- 4. Вариант, которого нет в группе ----------
echo "== 4. «вопросы» + «отрицательные» = EmptyState с подсказкой =="
$AB eval "(() => {
  const g=[...document.querySelectorAll('select')][0]; g.value='вопросы'; g.dispatchEvent(new Event('change'));
  const k=[...document.querySelectorAll('select')][1]; k.value='neg'; k.dispatchEvent(new Event('change'));
  return 'ok';
})()" > /dev/null
sleep 1.5
RES=$($AB eval "(() => {
  const empty=document.body.innerText.includes('нет фраз такого варианта');
  const cards=document.querySelectorAll('.card').length;
  return JSON.stringify({empty, cards});
})()" | tr -d '"\\')
echo "$RES"
echo "$RES" | grep -q 'empty:true' || fail "нет сообщения об отсутствии варианта в группе"

# ---------- 5. Конструктор ----------
echo "== 5. Конструктор: сборка кликами, откат, 👍, случайная сборка =="
$AB eval "(() => { [...document.querySelectorAll('.tab')].find(b=>b.textContent.trim().startsWith('Конструктор')).click(); return 'ok' })()" > /dev/null
sleep 1.5
RES=$($AB eval "(() => {
  const steps=[...document.querySelectorAll('.badge')].map(b=>b.textContent.trim()).find(t=>/\\d+ \\/ \\d+/.test(t));
  const input=!!document.querySelector('input[type=search]');
  const opts=document.querySelectorAll('button.btn-outline').length;
  return JSON.stringify({steps, input, opts});
})()" | tr -d '"\\')
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -q 'input:true' || fail "нет поля поиска в конструкторе"
echo "$RES" | grep -qE 'opts:[1-9]' || fail "нет вариантов на первом шаге"
# собрать фразу первыми вариантами: один клик на вызов (Vue рендерит
# между вызовами; внутри одного eval DOM не обновляется)
click_until_done() {
  for i in $(seq 1 12); do
    DONE=$($AB eval "(() => JSON.stringify({done:document.body.innerText.includes('Фраза собрана')}))()" | tr -d '"\\')
    echo "$DONE" | grep -q 'done:true' && return 0
    $AB eval "(() => { const b=[...document.querySelectorAll('button.btn-outline')].find(x=>x.querySelector('span.font-semibold')); if (!b) return 'none'; b.click(); return 'ok' })()" > /dev/null
    sleep 0.6
  done
  return 1
}
click_until_done || fail "фраза не собралась кликами"
RES=$($AB eval "(() => {
  const es=document.querySelector('p.text-xl')?.textContent.trim();
  return JSON.stringify({done:document.body.innerText.includes('Фраза собрана'), es});
})()" | tr -d '"\\')
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -q 'done:true' || fail "фраза не собралась кликами"
echo "$RES" | grep -qE 'es:.+' || fail "результат пуст"
# откат первого шага (клик по чипу с ×)
$AB eval "(() => { const chip=[...document.querySelectorAll('button.btn-xs')].find(b=>b.textContent.includes('×')); if(!chip) return 'нет чипа'; chip.click(); return 'ok' })()" > /dev/null
sleep 1
RES=$($AB eval "(() => JSON.stringify({done:document.body.innerText.includes('Фраза собрана'), opts:document.querySelectorAll('button.btn-outline').length}))()" | tr -d '"\\')
echo "$RES"
echo "$RES" | grep -q 'done:false' || fail "откат шага не сработал"
echo "$RES" | grep -qE 'opts:[1-9]' || fail "после отката нет вариантов"
# выбрать шаблон с видами фраз (t-pron-tener-noun) через v-model select
$AB eval "(() => {
  const s=document.querySelector('select');
  if (!s) return 'нет select';
  s.value='t-pron-tener-noun';
  s.dispatchEvent(new Event('change'));
  return 'ok';
})()" > /dev/null
sleep 1
click_until_done || fail "t-pron-tener-noun не собралась кликами"
# переключить вид фразы: «отрицательные»
$AB eval "(() => {
  const kindBtn=[...document.querySelectorAll('.join button')].find(b=>b.textContent.trim()==='отрицательные');
  if (kindBtn) kindBtn.click();
  return 'ok';
})()" > /dev/null
sleep 0.8
RES=$($AB eval "(() => {
  const es=document.querySelector('p.text-xl')?.textContent.trim()||'';
  return JSON.stringify({neg:es.includes(' no '), es});
})()" | tr -d '"\\')
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -q 'neg:true' || fail "переключение вида фразы не меняет результат"
# лайк
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('В коллекцию')); b.click(); return 'ok' })()" > /dev/null
sleep 0.8
RES=$($AB eval "(() => JSON.stringify({liked:document.body.innerText.includes('В коллекции')}))()" | tr -d '"\\')
echo "$RES"
echo "$RES" | grep -q 'liked:true' || fail "лайк не сработал"
# случайная сборка
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Случайная сборка')); b.click(); return 'ok' })()" > /dev/null
sleep 1.5
RES=$($AB eval "(() => {
  const es=document.querySelector('p.text-xl')?.textContent.trim()||'';
  const chips=document.querySelectorAll('.card .btn-xs').length;
  return JSON.stringify({es, chips});
})()" | tr -d '"\\')
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -qE 'es:.+' || fail "случайная сборка не дала фразу"
# счётчик коллекции на вкладке «Мои»
$AB eval "(() => { [...document.querySelectorAll('.tab')].find(b=>b.textContent.trim().startsWith('Мои')).click(); return 'ok' })()" > /dev/null
sleep 1.5
RES=$($AB eval "(() => JSON.stringify({badge:document.querySelector('.tab.badge-secondary, .badge-secondary')?.textContent.trim(), cards:document.querySelectorAll('.card').length}))()" | tr -d '"\\')
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -q 'badge:1' || fail "лайкнутая фраза не видна в «Моих» (badge)"
echo "$RES" | grep -qE 'cards:[1-9]' || fail "коллекция пуста"

# ---------- 6. Поиск в конструкторе ----------
echo "== 6. Поиск («ввод») фильтрует варианты =="
# чистое открытие: конструктор на шаге 1 (поле поиска гарантированно есть)
$AB open http://localhost:$PORT/phrases > /dev/null
sleep 2.5
$AB eval "(() => { [...document.querySelectorAll('.tab')].find(b=>b.textContent.trim().startsWith('Конструктор')).click(); return 'ok' })()" > /dev/null
sleep 1.5
$AB eval "(() => { const i=document.querySelector('input[type=search]'); if(!i) return 'нет input'; const st=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; st.call(i,'qqqqz'); i.dispatchEvent(new Event('input')); return 'ok' })()" > /dev/null
sleep 0.8
RES2=$($AB eval "(() => JSON.stringify({nomatch:document.body.innerText.includes('Совпадений нет'), opts:document.querySelectorAll('button.btn-outline').length}))()" | tr -d '"\\')
echo "$RES2"; RES2=$(clean "$RES2")
echo "$RES2" | grep -q 'nomatch:true' || fail "бессмыслица в поиске не даёт «Совпадений нет»"
# «телефон» без диакритики: тяжёлый шаблон t-pron-v-do — фаза слова →
# ищем глагол «buscar» поиском, затем в его деталях ищем «telefon»
$AB eval "(() => { const s=document.querySelector('select'); s.value='t-pron-v-do'; s.dispatchEvent(new Event('change')); return 'ok' })()" > /dev/null
sleep 1
# подлежащее — первый вариант
$AB eval "(() => { const b=[...document.querySelectorAll('button.btn-outline')].find(x=>x.querySelector('span.font-semibold')); if(!b) return 'none'; b.click(); return 'ok' })()" > /dev/null
sleep 0.6
# глагол «buscar» — через поиск («ввод»)
$AB eval "(() => { const i=document.querySelector('input[type=search]'); if(!i) return 'нет input'; const st=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; st.call(i,'buscar'); i.dispatchEvent(new Event('input')); return 'ok' })()" > /dev/null
sleep 0.8
RES=$($AB eval "(() => {
  const opts=[...document.querySelectorAll('button.btn-outline span.font-semibold')].map(s=>s.textContent.trim());
  return JSON.stringify({n:opts.length, opts:opts.slice(0,3)});
})()" | tr -d '"\\')
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -qE 'n:[1-9]' || fail "поиск «buscar» в фазе глагола ничего не нашёл"
$AB eval "(() => { const b=[...document.querySelectorAll('button.btn-outline')].find(x=>x.querySelector('span.font-semibold')?.textContent.includes('buscar')); if(!b) return 'none'; b.click(); return 'ok' })()" > /dev/null
sleep 0.8
# «teléfono» без диакритики в деталях «buscar»
$AB eval "(() => { const i=document.querySelector('input[type=search]'); if(!i) return 'нет input'; const st=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; st.call(i,'telefon'); i.dispatchEvent(new Event('input')); return 'ok' })()" > /dev/null
sleep 0.8
RES=$($AB eval "(() => {
  const opts=[...document.querySelectorAll('button.btn-outline span.font-semibold')].map(s=>s.textContent.trim());
  return JSON.stringify({n:opts.length, hasTelefono:opts.some(o=>o.toLowerCase().includes('teléfono')), opts:opts.slice(0,3)});
})()" | tr -d '"\\')
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -q 'hasTelefono:true' || fail "поиск без диакритики не находит «teléfono»"

# ---------- 7. Локаль ES ----------
echo "== 7. Локаль ES: Frases в меню, конструктор переведён =="
$AB eval "(() => { document.cookie='vamos.locale=es; path=/; max-age=31536000'; return 'ok' })()" > /dev/null
$AB open "http://localhost:$PORT/phrases" > /dev/null
sleep 2.5
$AB eval "(() => { [...document.querySelectorAll('.tab')].find(b=>b.textContent.trim().startsWith('Constructor')).click(); return 'ok' })()" > /dev/null
sleep 1.5
RES=$($AB eval "(() => {
  const menu=[...document.querySelectorAll('header a')].some(a=>a.textContent.trim()==='Frases');
  const intro=document.body.innerText;
  const es=intro.includes('Arma la frase') || intro.includes('laboratorio');
  const step=!!document.querySelector('input[type=search]');
  return JSON.stringify({menu, es, step});
})()" | tr -d '"\\')
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -q 'menu:true' || fail "в ES-меню нет Frases"
echo "$RES" | grep -q 'es:true' || fail "конструктор не переведён на ES"
echo "$RES" | grep -q 'step:true' || fail "ES-конструктор не открылся (нет поля поиска)"
# вернуть русскую локаль
$AB eval "(() => { document.cookie='vamos.locale=ru; path=/; max-age=31536000'; return 'ok' })()" > /dev/null

echo
echo "ALL QA PASSED (7/7)"
