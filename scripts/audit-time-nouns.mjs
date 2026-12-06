// audit-time-nouns.mjs — брутфорс по всем шаблонам: где временные
// существительные (час/момент/месяц/минута/неделя/год/день/ночь/утро/время)
// стоят в позиции «нравится/есть-в-месте» — воспроизводит жалобы
// «Ему не нравится мой час», «В твоей ванной есть время»,
// «Тебе не нравится мой момент», «Мне нравятся его месяцы».
// ВАЖНО: в JS \w не матчит кириллицу — только [а-яё]
import { allTemplates } from '../shared/phrases/templates.ts'
import { walkFills, templateReady } from '../shared/phrases/engine.ts'
import { ALL_WORDS } from '../shared/data/words/index.ts'

const known = new Set(ALL_WORDS.map((w) => w.id))

const END = '(\\s|\\?|\\.|!|$|\\()'
const TIME = '(часа?|момент[а-яё]*|месяц[а-яё]*|минут[а-яё]*|недел[а-яё]*|год[а-яё]*|день|дни|ночь|ночи|утро|время)'
const POSS = '(мой|твой|его|её|наш|ваш|их|тот самый|те самые|какой-то|какая-то|какое-то)'
const CHECKS = [
  { id: 'gustar-time', re: new RegExp(`нрав[а-яё]*\\s+${POSS}?\\s*${TIME}${END}`), label: 'нравиться + время' },
  { id: 'hay-time-place', re: new RegExp(`[Вв]о? [а-яё]+[а-яё ]* (есть|нет) ${POSS}?\\s*${TIME}${END}`), label: 'hay + время в месте' },
  { id: 'hay-time', re: new RegExp(`[Нн]а?есть? ${POSS}?\\s*${TIME}${END}`), label: 'hay + календарное (не время)' },
]

const hits = new Map()
let total = 0
for (const t of allTemplates()) {
  if (!templateReady(t, known)) continue
  walkFills(t, known, (fill, kind) => {
    const ru = t.ru(fill, kind)
    const es = t.render(fill, kind)
    if (!ru) return
    total++
    for (const c of CHECKS) {
      if (c.re.test(ru)) {
        if (!hits.has(c.id)) hits.set(c.id, [])
        const arr = hits.get(c.id)
        if (arr.length < 12) arr.push(`[${t.id}/${kind}] ${ru}   ⇄   ${es}`)
      }
    }
  }, { maxLeaves: 400_000 })
}

console.log('всего фраз просмотрено:', total)
let bad = 0
for (const c of CHECKS) {
  const arr = hits.get(c.id) ?? []
  bad += arr.length
  console.log(`\n=== ${c.id} (${c.label}): ${arr.length}${arr.length >= 12 ? '+' : ''} ===`)
  for (const line of arr) console.log(' ', line)
}
process.exit(bad > 0 ? 1 : 0)
