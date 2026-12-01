// sample-fixes.mjs — eyeball-выборка: pagar por / отрицание без un
import { allTemplates } from '../shared/phrases/templates.ts'
import { walkFills, templateReady } from '../shared/phrases/engine.ts'
import { ALL_WORDS } from '../shared/data/words/index.ts'

const known = new Set(ALL_WORDS.map((w) => w.id))
const show = (re, cap = 12) => {
  console.log(`\n--- ${re} ---`)
  let n = 0
  const seen = new Set()
  for (const t of allTemplates()) {
    if (!templateReady(t, known)) continue
    walkFills(t, known, (fill, kind) => {
      if (n >= cap) return
      const es = t.render(fill, kind)
      if (!es || !re.test(es)) return
      const key = es
      if (seen.has(key)) return
      seen.add(key)
      n++
      console.log(`${es}  —  ${t.ru(fill, kind)}`)
    }, { maxLeaves: 40_000 })
    if (n >= cap) return
  }
}

show(/\bpag\w+ por\b/, 14)
show(/\bno hay \b/i, 10)
show(/\bno (tengo|tienes|tiene|tenemos|tienen)\b/i, 10)
