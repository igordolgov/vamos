#!/bin/bash
# qa-fix-mistakes.sh — QA партии правок практики VAMOS (порт 3200),
# зеркало davai-скрипта (объединение с механизмом исправлений фраз):
# 1) в строке сессии — три ровные колонки (прогресс / 👍 ✎ 👎 🔊 / счёт),
#    переключатель цветных плиток из строки УБРАН (переехал в Настройки);
# 2) кнопка «Исправить фразу» (✎): диалог с двумя полями (фраза и
#    перевод) с префиллом; правка сохраняется в progress.phraseFixes
#    (механизм исправления фраз — применяется в makeExercise);
# 3) повторение ошибок в конце сессии (как в Duolingo): каждое
#    ошибенное упражнение — до верного ответа; НЕВЕРНЫЙ ответ в
#    повторении возвращает упражнение в КОНЕЦ очереди (не выбрасывает!);
# 4) настройки: тумблер «Цветные плитки» работает; карточка
#    «Исправленные фразы» появляется после правки;
# 5) тёмная тема: html/body фон тёмный (не белый), theme-color #101419;
# 6) мобильные 390 и 360: без горизонтального overflow.
set -u
cd /home/z/my-project/vamos

AB="agent-browser"
PORT=3200
BASE="http://localhost:$PORT"

if ! curl -s -o /dev/null -w '%{http_code}' $BASE/ | grep -q 200; then
  echo "server not running on $PORT — start node .output/server/index.mjs"; exit 1
fi

say() { echo; echo "=== $1 ==="; }
js() { $AB eval "$1"; }

$AB set viewport 390 844 >/dev/null
$AB open $BASE/ >/dev/null
sleep 2
SEED=$(node scripts/seed-demo-progress.mjs)
$AB storage local set vamos.progress "$SEED" >/dev/null
$AB storage local set vamos.theme vamos-light >/dev/null
$AB storage local set vamos.locale '"ru"' >/dev/null
$AB reload >/dev/null
sleep 4

say "1. Настройки: переключатель «Цветные плитки» на месте и работает"
$AB open $BASE/settings >/dev/null; sleep 2
js "(() => { const ls=[...document.querySelectorAll('label')].find(l=>l.textContent.includes('Цветные плитки')); if(!ls) return 'NO TOGGLE'; const i=ls.querySelector('input[type=checkbox]'); return JSON.stringify({toggle:true, checked:i.checked}) })()"
$AB eval "(() => { const ls=[...document.querySelectorAll('label')].find(l=>l.textContent.includes('Цветные плитки')); ls.querySelector('input').click(); return 'toggled' })()" >/dev/null
sleep 1
js "(() => { const p=JSON.parse(localStorage.getItem('vamos.progress')); return 'colorTiles после клика: ' + p.settings.colorTiles })()"
$AB eval "(() => { const ls=[...document.querySelectorAll('label')].find(l=>l.textContent.includes('Цветные плитки')); ls.querySelector('input').click(); return 'toggled back' })()" >/dev/null
sleep 1
js "(() => { const p=JSON.parse(localStorage.getItem('vamos.progress')); return 'colorTiles возвращён: ' + p.settings.colorTiles })()"

say "2. Сессия «Сборка фразы»: строка — 3 колонки, ✎ есть, переключателя цвета НЕТ"
$AB open $BASE/practice >/dev/null; sleep 3
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Сборка фразы')); b?.click(); return b?'started':'NO BTN' })()" >/dev/null
sleep 2
js "(() => { const row=document.querySelector('.grid.grid-cols-3'); if(!row) return 'NO ROW'; const kids=[...row.children]; const mids=kids[1]?.querySelectorAll('button'); return JSON.stringify({cols:kids.length, midButtons:[...mids].map(b=>b.getAttribute('aria-label')||b.textContent.trim().slice(0,12)), paletteToggleInRow: !!row.querySelector('input[type=checkbox]'), score: kids[2]?.textContent.trim(), label: kids[0]?.textContent.trim()}) })()"
js "(() => JSON.stringify({hOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, rowScroll: (()=>{const r=document.querySelector('.grid.grid-cols-3'); return r.scrollWidth - r.clientWidth})()}) )"

say "3. Диалог «Исправить фразу» (✎): два поля с префиллом, правка в phraseFixes"
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='Исправить фразу'); b?.click(); return b?'opened':'NO FIX BTN' })()" >/dev/null
sleep 1
js "(() => { const m=document.querySelector('.modal.modal-open'); if(!m) return 'NO MODAL'; const box=m.querySelector('.modal-box'); const inputs=[...box.querySelectorAll('input')]; return JSON.stringify({title: box.querySelector('h3')?.textContent, labels: [...box.querySelectorAll('.label-text')].map(l=>l.textContent), prefilled: inputs.map(i=>i.value), buttons: [...box.querySelectorAll('button')].map(b=>b.textContent.trim())}) })()"
$AB eval "(() => { const m=document.querySelector('.modal.modal-open'); const inputs=[...m.querySelectorAll('input')]; inputs[0].value=inputs[0].value+' (правка)'; inputs[0].dispatchEvent(new Event('input',{bubbles:true})); return 'typed' })()" >/dev/null
$AB eval "(() => { const m=document.querySelector('.modal.modal-open'); [...m.querySelectorAll('button')].find(b=>b.textContent.includes('Сохранить исправление')).click(); return 'saved' })()" >/dev/null
sleep 1.5
js "(() => { const p=JSON.parse(localStorage.getItem('vamos.progress')); const f=p.phraseFixes||{}; return JSON.stringify({fixKeys: Object.keys(f), firstFix: Object.values(f)[0]?.fixedEs || '', toast: document.body.innerText.match(/Готово[^\"]*/)?.[0] || 'no-toast', modalClosed: !document.querySelector('.modal-open')}) })()"

say "3b. Настройки: карточка «Исправленные фразы» появилась"
$AB open $BASE/settings >/dev/null; sleep 2
js "(() => { const t=document.body.innerText; const card=t.includes('Исправленные фразы'); const rollback=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Вернуть')); return JSON.stringify({card, rollbackBtn: !!rollback}) })()"

say "4. Основной прогон: 10 СЧЁТНЫХ упражнений с намеренными ошибками"
$AB open $BASE/practice >/dev/null; sleep 3
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Сборка фразы')); b?.click(); return 'started' })()" >/dev/null
sleep 2
for i in 1 2 3 4 5 6 7 8 9 10; do
  $AB eval "(() => { const pool=[...document.querySelectorAll('button.word-tile')].filter(b=>!b.disabled); if(!pool.length) return 'no-tiles'; pool[pool.length-1].click(); return 'picked' })()" >/dev/null
  $AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Проверить'); b?.click(); return 'checked' })()" >/dev/null
  sleep 0.8
  $AB eval "(() => { const ok=document.body.innerText.includes('¡Correcto!'); const ans=[...document.querySelectorAll('p')].find(p=>p.textContent.includes('Верный ответ'))?.nextElementSibling?.textContent || ''; const hint=document.querySelector('.text-center h2')?.textContent||''; window.__qa = window.__qa||[]; window.__qa.push({ok, ans, hint}); return 'rec' })()" >/dev/null
  $AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Дальше'); if(!b) return 'MISSING'; b.click(); return 'next' })()" >/dev/null
  sleep 0.6
done
js "(() => { const row=document.querySelector('.grid.grid-cols-3'); return JSON.stringify({recorded: (window.__qa||[]).length, wrong: (window.__qa||[]).filter(q=>!q.ok).length, label: row?.children[0]?.textContent, score: row?.children[2]?.textContent}) })()"

say "5. Повторение ошибок: баннер, НЕВЕРНЫЙ ответ возвращается в конец, верные до конца"
sleep 1
js "(() => { const row=document.querySelector('.grid.grid-cols-3'); return JSON.stringify({modeMistakes: !!document.body.innerText.includes('Повторяем фразы'), label: row?.children[0]?.textContent, banner: [...document.querySelectorAll('.alert')].map(a=>a.textContent.trim()).find(t=>t.includes('Повторяем'))?.slice(0,60) || 'no-banner', modalOpen: !!document.querySelector('.modal-open')}) })()"
# Диалог ✎ в повторении: открывается с префиллом, «Отмена» закрывает —
# упражнение остаётся в очереди (правка не выбрасывает его)
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='Исправить фразу'); b?.click(); return b?'fix-opened':'no-fix' })()" >/dev/null
sleep 0.8
js "(() => { const m=document.querySelector('.modal.modal-open'); if(!m) return 'no-modal'; const inputs=[...m.querySelectorAll('input')]; const prefilled=inputs.every(i=>i.value.length>0); [...m.querySelectorAll('button')].find(b=>b.textContent.includes('Отмена')).click(); return JSON.stringify({prefilled, cancelled: true}) })()"
sleep 0.5
# НЕВЕРНЫЙ ответ в повторении: упражнение должно вернуться в КОНЕЦ
# очереди (счётчик «Ошибок осталось» НЕ уменьшается)
LBL_BEFORE=$($AB eval "(() => { return document.querySelector('.grid.grid-cols-3')?.children[0]?.textContent || 'no' })()")
$AB eval "(() => { const pool=[...document.querySelectorAll('button.word-tile')].filter(b=>!b.disabled); pool[pool.length-1].click(); return 'picked' })()" >/dev/null
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Проверить'); b?.click(); return 'checked' })()" >/dev/null
sleep 0.8
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Дальше'); if(!b) return 'MISSING'; b.click(); return 'next' })()" >/dev/null
sleep 1
js "(() => { const row=document.querySelector('.grid.grid-cols-3'); return JSON.stringify({labelBefore: '$LBL_BEFORE', labelAfterWrong: row?.children[0]?.textContent, stillMistakes: document.body.innerText.includes('Повторяем фразы')}) })()"
# Остальные ошибки: собрать ВЕРНУЮ фразу из записанных данных.
# Одинаковые подсказки могут иметь разные ответы — держим список кандидатов
$AB eval "(() => { window.__qaList = (window.__qa||[]).filter(q=>!q.ok); return window.__qaList.length + ' ошибок в списке' })()"
for i in $(seq 1 20); do
  INQUEUE=$($AB eval "(() => { if (document.body.innerText.includes('Повторяем фразы')) return 'yes'; return 'no' })()")
  echo "step $i: in-queue=$INQUEUE"
  echo "$INQUEUE" | grep -q yes || break
  R=$($AB eval "(() => {
    const norm = (s) => s.toLowerCase().replace(/[\\u0301]/g,'').replace(/[.,!?¿¡«»]/g,'').trim();
    const hint = document.querySelector('.text-center h2')?.textContent || '';
    const cands = (window.__qaList||[]).filter(q=>q.hint===hint).map(q=>q.ans);
    if (!cands.length) return 'NO-CAND:'+hint;
    const pool = [...document.querySelectorAll('button.word-tile')].filter(b=>!b.disabled);
    for (const ans of cands) {
      const words = ans.split(/\\s+/);
      const usedIdx = new Set();
      let ok = true;
      for (const w of words) {
        let idx = pool.findIndex((b,i)=>!usedIdx.has(i)&&b.textContent.trim()===w);
        if (idx<0) idx = pool.findIndex((b,i)=>!usedIdx.has(i)&&norm(b.textContent)===norm(w));
        if (idx<0) { ok=false; break; }
        usedIdx.add(idx);
      }
      if (ok) { for (const i of usedIdx) pool[i].click(); return 'assembled:'+ans; }
    }
    return 'NO-FIT:'+cands.join(' / ');
  })()")
  echo "  assemble: $R"
  case "$R" in NO-CAND*|NO-FIT*) echo "ABORT: не смог собрать"; break ;; esac
  $AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Проверить'); b?.click(); return 'checked' })()" >/dev/null
  sleep 0.8
  $AB eval "(() => { const ok=document.body.innerText.includes('¡Correcto!'); const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Дальше'); if(!b) return 'MISSING-NEXT'; b.click(); return ok?'correct':'wrong-again' })()"
  sleep 0.6
done
sleep 1
js "(() => { if (document.body.innerText.includes('Повторяем фразы')) return 'FAIL: очередь не пуста'; const t=document.body.innerText; return JSON.stringify({resultShown: t.includes('Сессия завершена')||t.includes('верных ответов'), bodyHead: t.slice(0,200).replace(/\n/g,' | ')}) })()"

say "6. Тёмная тема: html/body фон тёмный, theme-color #101419"
$AB storage local set vamos.theme vamos-dark >/dev/null
$AB reload >/dev/null; sleep 3
js "(() => { const h=getComputedStyle(document.documentElement).backgroundColor; const b=getComputedStyle(document.body).backgroundColor; const meta=document.querySelector('meta[name=theme-color]')?.content; return JSON.stringify({htmlBg:h, bodyBg:b, themeColor:meta, darkOk: h!=='rgb(255, 255, 255)' && b!=='rgb(255, 255, 255)'}) })()"
$AB set viewport 360 740 >/dev/null
$AB open $BASE/practice >/dev/null; sleep 3
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Сборка фразы')); b?.click(); return 'started' })()" >/dev/null
sleep 2
js "(() => { const row=document.querySelector('.grid.grid-cols-3'); const fix=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='Исправить фразу'); const fr=fix?.getBoundingClientRect(); return JSON.stringify({vw:360, hOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, rowOverflow: row? row.scrollWidth - row.clientWidth : 'no-row', fixVisible: fr? (fr.width>0 && fr.x>=0 && fr.right<=360) : false}) })()"
$AB storage local set vamos.theme vamos-light >/dev/null
echo; echo done
