// Проверка качества выдачи переводчика v2: ядро выживания + полярность + опечатки
import { buildThoughtIndex, searchThought } from '../shared/thought-search.ts'

const index = buildThoughtIndex({ maxLeaves: 120, passes: 12 })
console.log('phrases:', index.phrases.length)

const queries = [
  'я хочу воду',
  'мне нужно такси',
  'нужен врач',
  'я не понимаю',
  'где туалет',
  'сколько это стоит',
  'можно счёт',
  'я ищу отель',
  'хочу есть',
  'моя мама врач',
  'говорите медленнее пожалуйста',
  'как дойти до пляжа',
  'у меня есть машина',
  'я не говорю по-испански',
]

for (const q of queries) {
  const hits = searchThought(index, q)
  const top = hits.slice(0, 3).map((h) => `[${h.kind}] ${h.es} ← ${h.ru}`).join(' | ')
  console.log(`«${q}» (${hits.length}): ${top}`)
}
