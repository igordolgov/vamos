#!/bin/bash
# qa-lesson-test.sh — QA «зачёта по уроку» и подсказки прыжка на уровень
# (запрос пользователя: кнопка «отметить все слова урока выученными»,
# экзамен на эти слова или хотя бы предупреждение — проверяем все три):
# 1) подсказка прыжка на «Уроках»: уровень с незнакомыми словами —
#    «Вы знакомы с 0 из N слов…» + кнопка первого урока;
# 2) страница урока: кнопка «Зачёт» рядом с «Практика по уроку»;
# 3) меню зачёта /exam?lesson=41: карточка урока, счётчик неизвестных,
#    объяснение сдачи/провала; экзамены уровня A1/A2 не пропали (/exam);
# 4) сессия зачёта стартует с чистого прогресса (материал урока);
# 5) выход из сессии = попытка не записана, слова не отмечены;
# 6) «Отметить выученными без зачёта»: двухкликовая страховка —
#    после второго клика урок выучен целиком на странице урока.
cd /home/z/my-project/vamos
PORT=3102
export PORT
node .output/server/index.mjs > /tmp/vamos-server-lesson-test.log 2>&1 &
SRV=$!
sleep 3
trap "kill $SRV 2>/dev/null" EXIT
curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1
AB="agent-browser"
$AB set device "iPhone 14"

# Сид: чистый прогресс (ни одного слова), уровень A2 — урок 41 открыт
npx tsx -e "
import { emptyProgress } from '../shared/types'
const progress: any = emptyProgress()
progress.settings.level = 'a2'
progress.answers = { correct: 0, wrong: 0 }
progress.updatedAt = Date.now()
require('fs').writeFileSync('/tmp/qa-lesson-test-progress.json', JSON.stringify(progress))
" || { echo "SEED FAILED"; exit 1; }

$AB open http://localhost:$PORT/practice > /dev/null
sleep 2
$AB storage local set vamos.progress "$(cat /tmp/qa-lesson-test-progress.json)" > /dev/null

echo "=== 1. ПОДСКАЗКА ПРЫЖКА НА УРОВНЕ (A2, 0 слов) ==="
$AB open http://localhost:$PORT/lessons > /dev/null
sleep 2.5
$AB eval "(() => { const t = document.body.innerText; return { jumpHint: t.includes('Вы знакомы с 0 из'), firstBtn: t.includes('Первый урок уровня'), a2Cards: t.includes('Недавнее прошлое') || t.includes('№ 41') } })()"

echo "=== 2. КНОПКА «ЗАЧЁТ» НА СТРАНИЦЕ УРОКА 41 ==="
$AB open http://localhost:$PORT/lessons/41 > /dev/null
sleep 2.5
$AB eval "(() => { const t = document.body.innerText; const link = [...document.querySelectorAll('a')].find(a => a.href.includes('lesson=41') && a.textContent.includes('Зачёт')); return { testBtn: !!link, practice: t.includes('Практика по уроку'), knownOf: t.includes('выучено 0 из') } })()"

echo "=== 3. МЕНЮ ЗАЧЁТА /exam?lesson=41 ==="
$AB open "http://localhost:$PORT/exam?lesson=41" > /dev/null
sleep 3
$AB eval "(() => { const t = document.body.innerText; return { title: t.includes('Зачёт по уроку 41'), desc: t.includes('Незнакомых слов урока'), onPass: t.includes('Сдача (80%+): все незнакомые слова урока отметятся'), onFail: t.includes('Порог не взят — ничего не изменится'), startBtn: [...document.querySelectorAll('button')].some(b => b.textContent.includes('Начать зачёт')), skipBtn: [...document.querySelectorAll('button')].some(b => b.textContent.includes('Отметить выученными без зачёта')) } })()"

echo "=== 3b. ОБЫЧНОЕ МЕНЮ ЭКЗАМЕНОВ /exam НЕ ПРОПАЛО ==="
$AB open "http://localhost:$PORT/exam" > /dev/null
sleep 3
$AB eval "(() => { const t = document.body.innerText; return { a1Card: t.includes('Экзамен A1'), a2Card: t.includes('Экзамен A2') } })()"

echo "=== 4. СЕССИЯ ЗАЧЁТА СТАРТУЕТ (ЧИСТЫЙ ПРОГРЕСС) ==="
$AB open "http://localhost:$PORT/exam?lesson=41" > /dev/null
sleep 3
$AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Начать зачёт')); b?.click(); return b ? 'started' : 'NO BUTTON' })()"
sleep 2.5
$AB eval "(() => { const t = document.body.innerText; return { mode: t.includes('Зачёт: подсказки отключены'), question: t.includes('Вопрос 1 из 20'), hasCard: !!document.querySelector('.card') } })()"

echo "=== 5. ВЫХОД ИЗ СЕССИИ = ПОПЫТКА НЕ ЗАПИСАНА, СЛОВА НЕ ОТМЕЧЕНЫ ==="
$AB open http://localhost:$PORT/lessons/41 > /dev/null
sleep 2.5
$AB eval "(() => { const t = document.body.innerText; const badge = [...document.querySelectorAll('.badge')].some(b => b.textContent.includes('зачёт')); return { stillUnknown: t.includes('выучено 0 из'), noBadge: !badge } })()"

echo "=== 6. «ОТМЕТИТЬ БЕЗ ЗАЧЁТА»: ДВА КЛИКА ==="
$AB open "http://localhost:$PORT/exam?lesson=41" > /dev/null
sleep 3
$AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Отметить выученными без зачёта')); b?.click(); return b ? 'armed' : 'NO BUTTON' })()"
sleep 0.5
$AB eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Точно отметить?')); if (!b) return 'NOT ARMED'; b?.click(); return 'clicked-twice' })()"
sleep 2
$AB eval "(() => location.pathname)"
$AB open http://localhost:$PORT/lessons/41 > /dev/null
sleep 2.5
$AB eval "(() => { const t = document.body.innerText; return { allKnown: /выучено \d+ из \d+/.test(t) && !t.includes('выучено 0 из'), lessonTitle: t.includes('№ 41') } })()"
echo DONE
