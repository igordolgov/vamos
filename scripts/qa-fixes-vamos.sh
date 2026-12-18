#!/bin/bash
# qa-fixes-vamos.sh — проверка правок пользователя на прод-сборке:
# (1) viewport resizes-visual (футер остаётся за клавиатурой);
# (2) XP-чип: «+N» прилетает снизу (анимация xp-float + remount по floatSeq);
# (3) сундук: пояснение награды (.chest-hint) под карточкой;
# (4) «У Вас (мн. ч.)» — пометка мн.ч. в промптах с ustedes (через практику
#     не детерминировано — проверяется юнит-тестом, тут только сборка ключа).
set -u
AB="agent-browser"
PORT=3200
mkdir -p /tmp/render

$AB open http://localhost:$PORT/practice >/dev/null; sleep 2
SEED=$(bun -e "import { ALL_WORDS } from './shared/data/words/index.ts'; const words = {}; for (const [i, w] of ALL_WORDS.entries()) if (i < 300) words[w.id] = { correct: 3, wrong: 0, knownAt: 1 }; const p = { version: 1, words, phrases: {}, answers: { correct: 60, wrong: 2 }, streakDates: ['2026-12-17'], achievements: {}, settings: {}, updatedAt: Date.now() }; console.log(JSON.stringify(p))")
$AB storage local set vamos.progress "$SEED" >/dev/null
$AB reload >/dev/null; sleep 3

echo "=== (1) viewport meta ==="
$AB eval "JSON.stringify({vp: document.querySelector('meta[name=viewport]')?.content ?? 'NONE'})"

echo "=== (2) XP-чип и анимация +N ==="
$AB eval "(() => {
  const chip = document.querySelector('.xp-chip')
  const num = document.querySelector('.xp-num')
  return JSON.stringify({ chip: !!chip, xp: num?.textContent.trim() })
})()"
# растим XP напрямую через стор: пишем больше XP в localStorage и перезагружаем
# (анимация отслеживает РОСТ при живой странице — эмулируем ответом практики),
# поэтому проверяем keyframes и классы на живом чипе после роста:
$AB eval "(() => {
  const p = JSON.parse(localStorage.getItem('vamos.progress'))
  p.xp = (p.xp ?? 0) + 7
  localStorage.setItem('vamos.progress', JSON.stringify(p))
  return 'seeded +7'
})()"
$AB eval "location.reload()" >/dev/null
sleep 3
# РОСТ без перезагрузки: дергаем хранилище через экспортируемый стор нельзя из консоли —
# вместо этого входим в практику и отвечаем на упражнение; но надежнее проверить саму
# анимацию CSS-правилами сборки:
$AB eval "(() => {
  let found = { kf: false, fromBelow: false }
  for (const sheet of document.styleSheets) {
    let rules; try { rules = sheet.cssRules } catch { continue }
    for (const r of rules) {
      // vue scoped: имя keyframes получает суффикс хеша (xp-float-e41799fb)
      if (r.type === CSSRule.KEYFRAMES_RULE && r.name.startsWith('xp-float')) {
        found.kf = true
        const first = r.cssRules[0]?.style?.transform ?? ''
        found.fromBelow = first.includes('38px')
      }
    }
  }
  return JSON.stringify(found)
})()"

echo "=== (3) сундук: пояснение под наградой ==="
$AB eval "(() => { [...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Тест-выбор')?.click(); return 'ok' })()"
sleep 2
for i in $(seq 1 260); do
  $AB eval "(() => {
    if (!document.querySelector('[role=progressbar][aria-valuemax=\"10\"]')) return 'done'
    const next=[...document.querySelectorAll('button')].find((b)=>b.textContent.trim()==='Дальше' && getComputedStyle(b).visibility==='visible' && !b.disabled)
    if (next) { next.click(); return 'next' }
    const opts=[...document.querySelectorAll('button.btn.justify-start')].filter((b)=>b.offsetParent && !b.disabled)
    if (opts.length) { opts[Math.floor(Math.random()*opts.length)].click(); return 'opt' }
    return 'wait'
  })()" >/dev/null
  sleep 0.5
  HAS=$($AB eval "(() => document.body.textContent.includes('Открыть сундук') ? 'YES' : 'no')()" 2>/dev/null)
  if [ "$HAS" = "YES" ]; then echo "chest reached at iter $i"; break; fi
done
$AB eval "(() => { const b=document.querySelector('[aria-label=\"Открыть сундук\"]'); if(!b) return 'NO CHEST BTN'; b.click(); return 'clicked' })()"
sleep 1.8
$AB eval "(() => {
  const hint = document.querySelector('.chest-hint')
  const phrase = document.querySelector('.chest-phrase')
  const reward = document.body.textContent.match(/(бонус сундука|×2 XP на|Заморозка серии)/)?.[0] ?? '?'
  return JSON.stringify({
    reward,
    hint: hint?.textContent.trim() ?? 'NO HINT',
    hintBelowReward: hint ? hint.previousElementSibling?.classList.contains('chest-wrap') || !!hint.closest('.chest-wrap') : false,
    phrase: phrase?.textContent.trim().slice(0, 40) ?? 'NO'
  })
})()"
$AB screenshot /tmp/render/vamos-chest-hint.png >/dev/null 2>&1
echo "done"
