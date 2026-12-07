// Пересчёт кумулятивных счётов для README-таблицы (после каждого урока)
import { allTemplates } from '../shared/phrases/templates.ts'
import { countTemplate } from '../shared/phrases/engine.ts'
import { ALL_WORDS } from '../shared/data/words/index.ts'

const rows = [1, 2, 3, 4, 6, 8, 9, 10, 26, 33, 34, 35, 36, 37, 38, 39]
const templates = allTemplates()
let prev = 0
for (const n of rows) {
  const known = new Set(ALL_WORDS.filter((w) => w.lesson <= n).map((w) => w.id))
  let total = 0
  for (const t of templates) total += countTemplate(t, known)
  console.log(`| ${n} | ${known.size} | ${total.toLocaleString('ru-RU')} |  (Δ +${(total - prev).toLocaleString('ru-RU')})`)
  prev = total
}
