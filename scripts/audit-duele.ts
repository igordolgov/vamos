// Проверка шаблона «me duele + часть тела»: все русские переводы всех
// фраз (440) — для ручного просмотра падежных форм.
import { allTemplates } from '../shared/phrases/templates'
import { enumerateTemplate } from '../shared/phrases/engine'
import { ALL_WORDS } from '../shared/data/words'

const known = new Set(ALL_WORDS.map((w) => w.id))
const t = allTemplates().find((x) => x.id === 't-duele')
if (!t) throw new Error('t-duele не найден')
const { phrases, total } = enumerateTemplate(t, known, 0, 10000)
console.error(`total: ${total}`)
for (const p of phrases) console.log(`${p.es}\t${p.ru}`)
