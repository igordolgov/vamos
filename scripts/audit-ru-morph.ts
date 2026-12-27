// Аудит русской морфологии: все формы всех существительных словаря.
// Печатает таблицу «es | ru sg | пол | им.мн | род.ед | род.мн | дат»
// для ручной проверки исключений в ru-morph.ts.
import { ALL_WORDS } from '../shared/data/words'
import {
  ruPlural, ruGenitive, ruGenitivePlural, ruDative, ruAccusative,
} from '../shared/phrases/ru-morph'

const nouns = ALL_WORDS.filter((w) => w.pos === 'noun')
const strip = (s: string) => s.replace(/\s*\(.*\)\s*/, '')

for (const w of nouns) {
  const sg = strip(w.ru[0] ?? w.es)
  const g = w.ruGender ?? '?'
  const pl = ruPlural(w)
  const gen = ruGenitive(w)
  const genPl = ruGenitivePlural(w)
  const dat = ruDative(w)
  const acc = ruAccusative(w)
  console.log(
    `${w.id}\t${w.es}\t${sg}\t${g}\t` +
    `pl=${pl}\tgen=${gen}\tgenPl=${genPl}\tdat=${dat}\tacc=${acc}` +
    `${w.ruPluralOnly ? '\t[plOnly]' : ''}`,
  )
}
console.error(`nouns: ${nouns.length}`)
