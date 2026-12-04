// check-early-batch.mjs — регрессия раннего батча «странных фраз»:
// «Его семья не хочет мало времени», «Твоя девочка хочет мало времени?»,
// «Почему ты понимаешь?», «Есть мало жизни», «Вы (мн. ч.) всегда идёте?»,
// «Вы (мн. ч.) не понимаете вместе.»
import { allTemplates } from '../shared/phrases/templates.ts'
import { walkFills, templateReady } from '../shared/phrases/engine.ts'
import { ALL_WORDS } from '../shared/data/words/index.ts'

const ALL = new Set(ALL_WORDS.map((w) => w.id))
const BAD = [
  /не хочет мало времени/,
  /хочет мало времени/,
  /Почему ты понимаешь/,
  /Есть мало жизни/,
  /(всегда идёте|не понимаете вместе)/,
]
const hits = []
for (const t of allTemplates()) {
  if (!templateReady(t, ALL)) continue
  walkFills(t, ALL, (fill, kind) => {
    const ru = t.ru(fill, kind)
    if (BAD.some((re) => re.test(ru))) hits.push(`[${t.id}/${kind}] ${ru} ⇄ ${t.render(fill, kind)}`)
  }, { maxLeaves: 300_000 })
}
if (hits.length) {
  console.log('НАЙДЕНЫ СТАРЫЕ ФРАЗЫ:')
  for (const h of hits.slice(0, 10)) console.log(' ', h)
  process.exit(1)
}
console.log('✓ Все 6 фраз раннего батча не генерируются')
