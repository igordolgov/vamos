// Быстрая проверка целевых подсказок на живых данных словаря
import { targetedHint } from '../../shared/phrases/diff-hint'

const cases: Array<[string, string[], string[]]> = [
  ['скриншот 76: prefieren → preferirán',
    ['ustedes', 'prefieren', 'ese', 'boniato', 'esta', 'noche'],
    ['Ustedes', 'preferirán', 'ese', 'boniato', 'esta', 'noche']],
  ['tengo → tuve',
    ['tengo', 'un', 'problema'],
    ['tuve', 'un', 'problema']],
  ['trabajaba → trabajó',
    ['trabajaba', 'en', 'un', 'café'],
    ['trabajó', 'en', 'un', 'café']],
  ['podré → podría',
    ['podré', 'venir'],
    ['podría', 'venir']],
  ['espere → espera',
    ['espere', 'aquí'],
    ['espera', 'aquí']],
  ['preferirán → preferirás (лицо в будущем)',
    ['preferirán', 'viajar'],
    ['preferirás', 'viajar']],
  ['comiendo → comer (герундий vs инфинитив)',
    ['quiero', 'comiendo'],
    ['quiero', 'comer']],
  ['лишняя форма iré',
    ['tengo', 'que', 'ir', 'mañana', 'iré'],
    ['tengo', 'que', 'ir', 'mañana']],
  ['пропущен глагол iré',
    ['mañana', 'al', 'cine'],
    ['mañana', 'iré', 'al', 'cine']],
  ['son → es (старое: согласование)',
    ['son'],
    ['es']],
  ['he → hay? старое: пропущен глагол come',
    ['la', 'mujer', 'pan'],
    ['la', 'mujer', 'come', 'pan']],
]

for (const [name, built, answer] of cases) {
  console.log(`\n== ${name}`)
  console.log(targetedHint(built, answer) ?? '(null — общий tip)')
}
