import { allTemplates } from '../shared/phrases/templates'
import { enumerateTemplate, countTemplate } from '../shared/phrases/engine'
import { ALL_WORDS } from '../shared/data/words'

const ALL = new Set(ALL_WORDS.map((w) => w.id))
const ids = process.argv[2] ? process.argv[2].split(',') : ['t-past-adv-bare','t-past-estar-place','t-past-weather','t-past-ser-adj','t-past-obj','t-past-tener-noun','t-past-modal-inf','t-qw-donde-estar-past','t-qw-que-hiciste','t-compar-adj','t-compar-mejor','t-duele','t-qw-que-duele','t-transport-ir','t-qw-cuanto-costo','t-costo-num']
for (const id of ids) {
  const t = allTemplates().find((x) => x.id === id)
  const n = countTemplate(t, ALL)
  const { phrases } = enumerateTemplate(t, ALL, Math.floor(n/2), 6)
  console.log(`\n=== ${id} (${n} фраз) ===`)
  for (const p of phrases) console.log('  ', p.es, ' → ', p.ru)
}
