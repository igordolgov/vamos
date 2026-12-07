// Диагностика однотипности выдачи «Переводчика мыслей»:
// для типичных запросов печатаем топ-выдачу с шаблоном и группой,
// считаем уникальные конструкции (шаблон) и уникальные глаголы.
import { buildThoughtIndex, searchThought } from '../shared/thought-search.ts'

const index = buildThoughtIndex({ maxLeaves: 120, passes: 12 })
console.log(`index phrases: ${index.phrases.length}`)

const QUERIES = [
  'я хочу воду',
  'хочу воду',
  'где банк',
  'мне нужен врач',
  'сколько стоит кофе',
  'я не понимаю',
  'как дела',
  'моя мама врач',
  'дайте пожалуйста меню',
  'я говорю по-испански',
  'у меня есть вопрос',
  'можно счёт',
]

for (const q of QUERIES) {
  const hits = searchThought(index, q)
  const uniqTpl = new Set(hits.map((h) => h.templateId)).size
  console.log(`\n=== "${q}" — ${hits.length} hits, уникальных шаблонов: ${uniqTpl}`)
  for (const [i, h] of hits.entries()) {
    console.log(
      `${String(i + 1).padStart(2)}. [${h.templateId}] (${h.kind}) ${h.es}  |  ${h.ru}`,
    )
  }
}
