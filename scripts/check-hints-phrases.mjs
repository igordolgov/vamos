// check-hints-phrases.mjs — воспроизводим жалобы пользователя (декабрь 2025):
// 1. «Мы видим (вообще) его кровать» — что значит «вообще»?
//    → маркер теперь «(вообще, не сейчас)», самообъясняющий.
// 6. «Я помню (вообще, не сейчас) его фотографию» — помнить — стативный
//    глагол, состояние не бывает «вообще, не сейчас» (в отличие от «носить»).
//    → у стативных (ver, recordar) маркера простого времени нет;
//    recordar в герундии — «вспоминаю (сейчас)» (не «помню (сейчас)»).
// 2. «Которая сумка?» предлагала только «¿Cuál es la bolsa?»
//    → в «Сборке» засчитывается и короткая «¿Cuál bolsa?» (altEs).
// 3. «На (какой-то) кухне нет кровати» / «В (какой-то) больнице нет ключа»
//    → место у hay больше не бывает с un/una; определённый (el/la) — без
//    подсказки: «На кухне нет кровати», «В больнице нет ключа».
// 4. «Они (муж.) ищут (вообще) (какой-то) чистый ботинок»
//    → «(вообще, не сейчас)»; «(муж.)» остаётся — разводит ellos/ellas.
// Плюс контроль: голый маркер «(вообще)» не встречается нигде.
import { allTemplates } from '../shared/phrases/templates.ts'
import { walkFills, templateReady } from '../shared/phrases/engine.ts'
import { buildExercise } from '../shared/practice.ts'
import { ALL_WORDS } from '../shared/data/words/index.ts'

const known = new Set(ALL_WORDS.map((w) => w.id))
const ALL = known
let fails = 0
const ok = (cond, label) => {
  console.log(`${cond ? '✓' : '✗ FAIL'} ${label}`)
  if (!cond) fails++
}

// 1) Голый маркер «(вообще)» исчез из всех фраз (только развёрнутые формы).
//    Исключение — шаблоны цены (t-qw-cuanto-cuesta / t-qw-cuanto-costo):
//    там «(вообще)» — осознанная пометка los/las «цена вообще», а не на
//    конкретные предметы (пожелание пользователя, коммит «¿Cuánto cuestan
//    unos carros?»); в ценовом вопросе она самообъясняющая.
const PRICE_TEMPLATES = new Set(['t-qw-cuanto-cuesta', 't-qw-cuanto-costo'])
let bareGeneral = 0
for (const t of allTemplates()) {
  if (!templateReady(t, ALL)) continue
  if (PRICE_TEMPLATES.has(t.id)) continue
  walkFills(t, ALL, (fill, kind) => {
    const ru = t.ru(fill, kind)
    if (/\(вообще\)/.test(ru)) {
      bareGeneral++
      if (bareGeneral <= 3) console.log('  BARE (вообще):', `[${t.id}]`, ru)
    }
  }, { maxLeaves: 300_000 })
}
ok(bareGeneral === 0, `голый «(вообще)» вне шаблонов цены: ${bareGeneral} (ожидается 0)`)

// 2) ver — стативный (восприятие): без маркера простого времени
const vdo = allTemplates().find((t) => t.id === 't-pron-v-do')
{
  const fill = {
    s: ALL_WORDS.find((w) => w.id === 'p-nosotros'),
    v: ALL_WORDS.find((w) => w.id === 'v-ver'),
    'o#noun': ALL_WORDS.find((w) => w.id === 'n-cama'),
    'o#num': 'sg', 'o#det': ALL_WORDS.find((w) => w.id === 'p-su'), 'o#adj': null,
  }
  const ru = vdo.ru(fill, 'aff')
  const es = vdo.render(fill, 'aff')
  ok(ru === 'Мы видим его кровать', `«Мы видим его кровать» без маркера — сейчас: «${ru}» (es: ${es})`)
  // recordar — стативный (состояние памяти): «Я помню…» без пометки
  const fillR = {
    s: ALL_WORDS.find((w) => w.id === 'p-yo'),
    v: ALL_WORDS.find((w) => w.id === 'v-recordar'),
    'o#noun': ALL_WORDS.find((w) => w.id === 'n-foto'),
    'o#num': 'sg', 'o#det': ALL_WORDS.find((w) => w.id === 'p-su'), 'o#adj': null,
  }
  const ruR = vdo.ru(fillR, 'aff')
  ok(ruR === 'Я помню его фотографию', `«Я помню его фотографию» без маркера — сейчас: «${ruR}»`)
  // recordar в герундии — «вспоминаю», не «помню (сейчас)»
  const ger = allTemplates().find((t) => t.id === 't-pron-estar-gerund')
  const ruG = ger.ru(fillR, 'aff')
  const esG = ger.render(fillR, 'aff')
  ok(ruG === 'Я вспоминаю (сейчас) его фотографию', `«Я вспоминаю (сейчас) его фотографию» — сейчас: «${ruG}» (es: ${esG})`)
}

// 3) «Которая сумка?» — короткая форма в altAnswers «Сборки»
{
  const fill = {
    'o#noun': ALL_WORDS.find((w) => w.id === 'n-bolsa'),
    'o#num': 'sg', 'o#det': ALL_WORDS.find((w) => w.id === 'd-la'), 'o#adj': null,
  }
  const ru = vdo ? null : null
  const t = allTemplates().find((x) => x.id === 't-qw-cual-es')
  console.log('  cuál ru:', t.ru(fill, 'qw'), ' ⇄ ', t.render(fill, 'qw'))
  const ex = buildExercise(fill, 't-qw-cual-es', 'qw', Math.random, 99, known)
  const alts = ex.altAnswers ?? []
  ok(t.ru(fill, 'qw') === 'Которая сумка?', `промпт «Которая сумка?» — сейчас: «${t.ru(fill, 'qw')}»`)
  ok(alts.includes('cuál bolsa'), `alt «cuál bolsa» принят в Сборке (altAnswers: ${JSON.stringify(alts)})`)
  ok(ex.answerTiles.join(' ').toLowerCase() === 'cuál es la bolsa', `каноничный ответ «cuál es la bolsa» из тех же плиток: ${ex.answerTiles.join(' ')}`)
}

// 4) hay: место больше не с un/una; примеры пользователя
const hayPlace = allTemplates().find((t) => t.id === 't-hay-place')
{
  const fill = {
    's#noun': ALL_WORDS.find((w) => w.id === 'n-cama'), 's#num': 'sg',
    's#det': ALL_WORDS.find((w) => w.id === 'd-una'), 's#adj': null,
    'o#noun': ALL_WORDS.find((w) => w.id === 'n-cocina'), 'o#num': 'sg',
    'o#det': ALL_WORDS.find((w) => w.id === 'd-la'), 'o#adj': null,
  }
  ok(hayPlace.render(fill, 'neg') === 'No hay cama en la cocina', `es: «${hayPlace.render(fill, 'neg')}»`)
  ok(hayPlace.ru(fill, 'neg') === 'На кухне нет кровати', `ru: «${hayPlace.ru(fill, 'neg')}» (без подсказки — el/la)`)
}
{
  const fill = {
    's#noun': ALL_WORDS.find((w) => w.id === 'n-llave'), 's#num': 'sg',
    's#det': ALL_WORDS.find((w) => w.id === 'd-una'), 's#adj': null,
    'o#noun': ALL_WORDS.find((w) => w.id === 'n-hospital'), 'o#num': 'sg',
    'o#det': ALL_WORDS.find((w) => w.id === 'd-el'), 'o#adj': null,
  }
  ok(hayPlace.render(fill, 'neg') === 'No hay llave en el hospital', `es: «${hayPlace.render(fill, 'neg')}»`)
  ok(hayPlace.ru(fill, 'neg') === 'В больнице нет ключа', `ru: «${hayPlace.ru(fill, 'neg')}» (без подсказки — el/la)`)
}
let indefPlace = 0
walkFills(hayPlace, ALL, (fill, kind) => {
  const es = hayPlace.render(fill, kind)
  if (/\ben (un|una|unos|unas)\b/.test(es)) {
    indefPlace++
    if (indefPlace <= 3) console.log('  INDEF-PLACE:', `[${kind}]`, es, '—', hayPlace.ru(fill, kind))
  }
}, { maxLeaves: 200_000 })
ok(indefPlace === 0, `«hay … en un/una …»: ${indefPlace} (ожидается 0)`)

// 6) Стативные (ver, recordar) нигде не получают «(вообще, не сейчас)»
let stativeMarked = 0
const STATIVE_RE = /(вид(?:у|ишь|ит|им|ите|ят)|помн(?:ю|ишь|ит|им|ите|ят))\s\(вообще/
for (const t of allTemplates()) {
  if (!templateReady(t, ALL)) continue
  walkFills(t, ALL, (fill, kind) => {
    const ru = t.ru(fill, kind)
    if (STATIVE_RE.test(ru)) {
      stativeMarked++
      if (stativeMarked <= 3) console.log('  STATIVE-MARKED:', `[${t.id}]`, ru)
    }
  }, { maxLeaves: 300_000 })
}
ok(stativeMarked === 0, `стативные с «(вообще, не сейчас)»: ${stativeMarked} (ожидается 0)`)

// 5) пример пользователя целиком: «Они (муж.) ищут …» (искать — действие,
//    маркер у действий остаётся; жалоба «вообще» была про само слово)
{
  const fill = {
    s: ALL_WORDS.find((w) => w.id === 'p-ellos'),
    v: ALL_WORDS.find((w) => w.id === 'v-buscar'),
    'o#noun': ALL_WORDS.find((w) => w.id === 'n-zapato'),
    'o#num': 'sg', 'o#det': ALL_WORDS.find((w) => w.id === 'd-un'),
    'o#adj': ALL_WORDS.find((w) => w.id === 'a-limpio'),
  }
  const ru = vdo.ru(fill, 'aff')
  console.log('  пример: «' + ru + '» ⇄ «' + vdo.render(fill, 'aff') + '»')
  ok(ru.includes('(вообще, не сейчас)'), 'маркер времени у действия развёрнут')
  ok(ru.includes('(муж.)'), '«(муж.)» сохранён — разводит ellos/ellas')
}

console.log(fails === 0 ? '\nВСЕ ПРОВЕРКИ ПРОЙДЕНЫ' : `\nПРОВАЛЕНО: ${fails}`)
process.exit(fails === 0 ? 0 : 1)
