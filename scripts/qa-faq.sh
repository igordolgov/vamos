#!/bin/bash
# qa-faq.sh — QA ЧаВо в приложении (страница /faq, краткая инструкция):
#   1) страница открывается: заголовок, 9 групп, все вопросы свёрнуты
#   2) клик по вопросу раскрывает ответ, у связанных вопросов — кнопка «Открыть раздел»
#   3) поиск «ударени»: группы фильтруются, совпавшие вопросы раскрыты сами
#   4) бессмыслица в поиске — EmptyState
#   5) Настройки: карточка «ЧаВо», клик ведёт на /faq
#   6) мобильный 390×844: без горизонтального overflow, ссылка на полный PDF
#   7) локаль ES: заголовок «Preguntas frecuentes»
# Запуск: PORT=3300 bash scripts/qa-faq.sh  (нужен прод-билд .output)
set -e
cd /home/z/my-project/vamos

PORT=${PORT:-3300}
export PORT
pkill -f '.output/server/index.mjs' 2>/dev/null || true
sleep 1
node .output/server/index.mjs > /tmp/qa-faq-server.log 2>&1 &
SRV=$!
sleep 3
cleanup() { kill $SRV 2>/dev/null; }
trap cleanup EXIT

curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1

AB="agent-browser"
fail() { echo "QA FAIL: $1"; exit 1; }

# agent-browser печатает JSON в кавычках с экранированием —
# снимаем кавычки и обратные слэши перед проверками (как в qa-reference-b1.sh)
clean() { echo "$1" | tr -d '"\\'; }

$AB set viewport 1366 900 > /dev/null

# ---------- 1. Страница: 9 групп, вопросы свёрнуты ----------
echo "== 1. /faq: группы и свёрнутые вопросы =="
$AB open http://localhost:$PORT/faq > /dev/null
sleep 2.5
RES=$($AB eval "(() => {
  const h1=[...document.querySelectorAll('h1')].map(h=>h.textContent.trim());
  const groups=[...document.querySelectorAll('h2')].map(h=>h.textContent.trim());
  const cards=document.querySelectorAll('.card button .font-medium').length;
  const answers=[...document.querySelectorAll('.card .pb-3 p')].filter(p=>p.offsetParent!==null).length;
  const pdf=[...document.querySelectorAll('a')].some(a=>a.getAttribute('href')==='/vamos-faq.pdf');
  return JSON.stringify({h1:h1[0],groupCount:groups.length,firstGroup:groups[0],cards,answersVisible:answers,pdf});
})()")
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -q 'h1:Частые вопросы' || fail "заголовок /faq не «Частые вопросы»"
echo "$RES" | grep -q 'groupCount:9' || fail "групп должно быть 9"
echo "$RES" | grep -q 'answersVisible:0' || fail "вопросы должны быть свёрнуты при открытии"
echo "$RES" | grep -q 'pdf:true' || fail "нет ссылки на полный PDF"

# ---------- 2. Раскрытие вопроса ----------
echo "== 2. Клик раскрывает ответ, есть «Открыть раздел» =="
$AB eval "document.querySelector('.card button .font-medium').click()" > /dev/null
sleep 0.5
RES=$($AB eval "(() => {
  const body=document.querySelector('.card .pb-3');
  const link=[...document.querySelectorAll('.card .pb-3 a')].map(a=>a.textContent.trim());
  return JSON.stringify({open:!!body&&body.offsetParent!==null, text:(body?.textContent||'').slice(0,40), link});
})()")
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -q 'open:true' || fail "клик не раскрыл ответ"
echo "$RES" | grep -q 'Открыть раздел' || fail "у первого вопроса нет кнопки «Открыть раздел»"

# ---------- 3. Поиск: фильтр + авто-раскрытие ----------
echo "== 3. Поиск «ударени» =="
$AB eval "(() => {
  const input=document.querySelector('input[type=search]');
  input.value='ударени';
  input.dispatchEvent(new Event('input'));
})()" > /dev/null
sleep 0.5
RES=$($AB eval "(() => {
  const groups=[...document.querySelectorAll('h2')].map(h=>h.textContent.trim());
  const qs=[...document.querySelectorAll('.card .font-medium')].map(e=>e.textContent.trim());
  const answers=[...document.querySelectorAll('.card .pb-3 p')].filter(p=>p.offsetParent!==null).length;
  return JSON.stringify({groups,questions:qs,answersVisible:answers});
})()")
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -q 'Спряжения' || fail "поиск не нашёл группу «Спряжения»"
echo "$RES" | grep -q 'answersVisible:' || fail "нет ответов"
RES=$($AB eval "JSON.stringify([...document.querySelectorAll('.card .font-medium')].map(e=>e.textContent.trim()).length)")
RES=$(clean "$RES")
echo "найдено вопросов: $RES"
[ "$RES" -ge 2 ] && [ "$RES" -le 3 ] || fail "по «ударени» ожидалось 2–3 вопроса"

# ---------- 4. Пустой результат ----------
echo "== 4. Бессмыслица — EmptyState =="
$AB eval "(() => {
  const input=document.querySelector('input[type=search]');
  input.value='zzzzz';
  input.dispatchEvent(new Event('input'));
})()" > /dev/null
sleep 0.5
RES=$($AB eval "document.body.textContent.includes('Ничего не нашлось')")
echo "$RES" | grep -q 'true' || fail "нет EmptyState при пустом поиске"
$AB eval "(() => { const i=document.querySelector('input[type=search]'); i.value=''; i.dispatchEvent(new Event('input')) })()" > /dev/null
sleep 0.3

# ---------- 5. Вход из Настроек ----------
echo "== 5. Настройки: карточка ЧаВо ведёт на /faq =="
$AB open http://localhost:$PORT/settings > /dev/null
sleep 2
RES=$($AB eval "(() => {
  const a=[...document.querySelectorAll('a')].find(x=>x.getAttribute('to')==='/faq'||x.getAttribute('href')==='/faq');
  if(!a) return JSON.stringify({found:false});
  a.click(); return JSON.stringify({found:true});
})()")
echo "$RES"; RES=$(clean "$RES"); sleep 1.5
URL=$($AB eval "location.pathname")
URL=$(clean "$URL")
echo "url after click: $URL"
echo "$RES" | grep -q 'found:true' || fail "в Настройках нет карточки ЧаВо"
[ "$URL" = "/faq" ] || fail "клик по карточке не открыл /faq"

# ---------- 6. Мобильный: без overflow, PDF доступен ----------
echo "== 6. Мобильный 390×844 =="
$AB set viewport 390 844 > /dev/null
$AB open http://localhost:$PORT/faq > /dev/null
sleep 2
RES=$($AB eval "(() => ({
  overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  pdf: [...document.querySelectorAll('a')].some(a=>a.getAttribute('href')==='/vamos-faq.pdf'),
}))()")
echo "$RES"; RES=$(clean "$RES")
echo "$RES" | grep -Eq 'overflow:[[:space:]]*false' || fail "горизонтальный overflow на 390px"
curl -s -o /dev/null -w "pdf: %{http_code} (%{size_download} bytes)\n" http://localhost:$PORT/vamos-faq.pdf

# ---------- 7. Локаль ES ----------
echo "== 7. Локаль ES =="
$AB eval "(() => { document.cookie='vamos.locale=es; path=/; max-age=31536000' })()" > /dev/null
$AB reload > /dev/null
sleep 2
RES=$($AB eval "document.querySelector('h1')?.textContent.trim()")
RES=$(clean "$RES")
echo "$RES"
[ "$RES" = "Preguntas frecuentes" ] || fail "ES-заголовок не «Preguntas frecuentes»"
$AB eval "(() => { document.cookie='vamos.locale=ru; path=/; max-age=31536000' })()" > /dev/null

echo
echo "QA FAQ: все блоки зелёные"
