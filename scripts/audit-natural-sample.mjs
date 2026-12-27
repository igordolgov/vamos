// Аудит естественности: перечисление фраз всех шаблонов.
// Малые шаблоны — целиком (enumerateTemplate с лимитом), большие —
// случайная выборка (фикс. сид, воспроизводимо).
import { allTemplates } from '../shared/phrases/templates.ts'
import { countTemplate, enumerateTemplate, sampleFill } from '../shared/phrases/engine.ts'
import { ALL_WORDS } from '../shared/data/words/index.ts'
import { writeFileSync } from 'node:fs'

const ALL = new Set(ALL_WORDS.map((w) => w.id))
const MAX_PER_TPL = Number(process.argv[2] ?? 120)
// Фильтр групп (argv[3]): список групп через запятую — аудиторский прогон
// одного среза корпуса (naturalness-разметка); без аргумента — все шаблоны
const GROUPS = process.argv[3] ? process.argv[3].split(',') : null
let seed = 20261205
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }

const out = []
let totalLines = 0
for (const t of allTemplates()) {
  if (GROUPS && !GROUPS.includes(t.group)) continue
  const n = countTemplate(t, ALL)
  if (n === 0) continue
  const lines = []
  const seen = new Set()
  if (n <= MAX_PER_TPL) {
    // целиком: все заливки × все варианты (limit с запасом)
    const { phrases } = enumerateTemplate(t, ALL, 0, n * t.variants.length + 10)
    for (const p of phrases) {
      const key = p.ru + '|' + p.es
      if (!seen.has(key)) { seen.add(key); lines.push(`${t.id}\t${p.kind ?? '?'}\t${p.es}\t→\t${p.ru}`) }
    }
  } else {
    let tries = 0
    while (seen.size < MAX_PER_TPL && tries++ < MAX_PER_TPL * 40) {
      const fill = sampleFill(t, ALL, rand)
      if (!fill) continue
      const kind = t.variants[Math.floor(rand() * t.variants.length)]
      const es = t.render(fill, kind), ru = t.ru(fill, kind)
      const key = ru + '|' + es
      if (!seen.has(key)) { seen.add(key); lines.push(`${t.id}\t${kind}\t${es}\t→\t${ru}`) }
    }
  }
  totalLines += lines.length
  out.push(`### ${t.id} (${n}${n > MAX_PER_TPL ? `, выборка ${lines.length}` : ' — целиком'})`)
  out.push(...lines)
}
writeFileSync('/tmp/vamos-audit-sample.txt', out.join('\n') + '\n')
console.log('фраз:', totalLines, 'шаблонов:', allTemplates().length)
