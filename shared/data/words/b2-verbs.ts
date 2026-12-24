// ============================================================
// shared/data/words/b2-verbs.ts — глаголы уровня B2 (уроки 121–160).
//
// Грамматика B2 (condicional compuesto, futuro perfecto,
// pluscuamperfecto de subjuntivo, se accidental, se dice que)
// учится на haber + причастие и на глаголах прошлых уровней;
// здесь — новая лексика с полными испанскими и русскими
// парадигмами. Орфографические изменения в indefinido
// (criticar → critiqué, negociar → negocié, proteger → protegió)
// и сильные формы (reducir → reduje, freír → frió) хранятся явно.
// ============================================================

import type { Word } from '../../types'
import { v, forms, ruPast } from './helpers'

export const B2_VERBS: Word[] = [
  // --- Урок 127: глагол + предлог I ---
  v('v-depender', 'depender', ['зависеть'], 127, {
    transitive: false,
    withPrep: ['prep-de'],
    ruInf: 'зависеть',
    ruForms: ['завислю', 'зависишь', 'зависит', 'зависим', 'зависите', 'зависят'],
    ruPast: ruPast('зависел', 'зависела', 'зависели'),
  }, { ruHint: 'Depende de ti — Это зависит от тебя (всегда с de)' }),

  v('v-confiar', 'confiar', ['доверять'], 127, {
    transitive: false,
    withPrep: ['prep-en'],
    ruInf: 'доверять',
    ruForms: ['доверяю', 'доверяешь', 'доверяет', 'доверяем', 'доверяете', 'доверяют'],
    ruPast: ruPast('доверял', 'доверяла', 'доверяли'),
  }, { ruHint: 'Confío en ti — Я тебе доверяю (всегда с en); Confío en mi amigo' }),

  v('v-recurrir', 'recurrir', ['обращаться (за помощью)'], 127, {
    transitive: false,
    withPrep: ['prep-a'],
    ruInf: 'обращаться',
    ruForms: ['обращаюсь', 'обращаешься', 'обращается', 'обращаемся', 'обращаетесь', 'обращаются'],
    ruPast: ruPast('обратился', 'обратилась', 'обратились'),
  }, { ruHint: 'Recurro a mi familia — Обращаюсь к семье (за помощью) — всегда с a' }),

  // --- Урок 128: глагол + предлог II ---
  v('v-ocuparse', 'ocuparse', ['заниматься (чем-то)'], 128, {
    refl: 'ocupar',
    transitive: false,
    withPrep: ['prep-de'],
    ruInf: 'заниматься',
    ruForms: ['занимаюсь', 'занимаешься', 'занимается', 'занимаемся', 'занимаетесь', 'занимаются'],
    ruPast: ruPast('занимался', 'занималась', 'занимались'),
  }, { ruHint: 'Me ocupo de los niños — Я занимаюсь детьми; también: estoy ocupado — я занят' }),

  v('v-casarse', 'casarse', ['жениться', 'выходить замуж'], 128, {
    refl: 'casar',
    transitive: false,
    withPrep: ['prep-con'],
    ruInf: 'жениться',
    ruForms: ['женюсь', 'женишься', 'женится', 'женимся', 'женитесь', 'женятся'],
    ruPast: ruPast('женился', 'вышла замуж', 'женились', 'вышло замуж'),
  }, { ruHint: 'Se casa con María — Он женится на Марии (всегда с con)' }),

  v('v-sonar', 'soñar', ['мечтать', 'видеть сны'], 128, {
    transitive: false,
    withPrep: ['prep-con'],
    ruInf: 'мечтать',
    ruForms: ['мечтаю', 'мечтаешь', 'мечтает', 'мечтаем', 'мечтаете', 'мечтают'],
    ruPast: ruPast('мечтал', 'мечтала', 'мечтали'),
  }, { ruHint: 'Sueño con viajar — Мечтаю путешествовать (soñar con); Soñé contigo — Ты мне приснился' }),

  // --- Урок 131: карьера ---
  v('v-reunirse', 'reunirse', ['собираться', 'встречаться'], 131, {
    refl: 'reunir',
    transitive: false,
    ruInf: 'собираться',
    ruForms: ['собираюсь', 'собираешься', 'собирается', 'собираемся', 'собираетесь', 'собираются'],
    ruPast: ruPast('собрался', 'собралась', 'собрались'),
  }, { ruHint: 'La familia se reúne en diciembre — Семья собирается в декабре' }),
  v('v-dimitir', 'dimitir', ['увольняться (по своему решению)'], 131, {
    transitive: false,
    ruInf: 'уволиться',
    ruForms: ['ухожу', 'уходишь', 'уходит', 'уходим', 'уходите', 'уходят'],
    past: forms(['dimití', 'dimitiste', 'dimitió', 'dimitimos', 'dimitisteis', 'dimitieron']),
    ruPast: ruPast('подал в отставку', 'подала в отставку', 'подали в отставку'),
  }, { ruHint: 'Dimitió del puesto — Он ушел с должности сам (i→í: dimitió); renunciar (урок 93) — синоним' }),

  // --- Урок 132: бизнес ---
  v('v-negociar', 'negociar', ['торговаться', 'вести переговоры'], 132, {
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'вести переговоры',
    ruForms: ['веду переговоры', 'ведёшь переговоры', 'ведёт переговоры', 'ведём переговоры', 'ведёте переговоры', 'ведут переговоры'],
    past: forms(['negocié', 'negociaste', 'negoció', 'negociamos', 'negociasteis', 'negociaron']),
    ruPast: ruPast('обговорил', 'обговорила', 'обговорили'),
  }, { ruHint: 'Negociamos el precio — Мы обговариваем цену; negocié — с ударением на «é»' }),

  // --- Урок 133: деньги ---
  v('v-prestar', 'prestar', ['давать взаймы', 'одалживать'], 133, {
    transitive: true,
    objClasses: ['thing'],
    ruInf: 'давать взаймы',
    ruForms: ['даю взаймы', 'даёшь взаймы', 'даёт взаймы', 'даём взаймы', 'даёте взаймы', 'дают взаймы'],
    ruPast: ruPast('дал взаймы', 'дала взаймы', 'дали взаймы'),
    ruFut: ['дам взаймы', 'дашь взаймы', 'даст взаймы', 'дадим взаймы', 'дадите взаймы', 'дадут взаймы'],
  }, { ruHint: 'Presto mi carro — Я даю машину взаймы; la biblioteca presta libros — библиотека выдаёт книги' }),

  // --- Урок 134: происшествия ---
  v('v-robar', 'robar', ['красть', 'грабить'], 134, {
    transitive: true,
    objClasses: ['thing', 'place', 'person', 'family'],
    ruInf: 'красть',
    ruForms: ['краду', 'крадёшь', 'крадёт', 'крадём', 'крадёте', 'крадут'],
    ruPast: ruPast('украл', 'украла', 'украли'),
    ruFut: ['украду', 'украдёшь', 'украдёт', 'украдём', 'украдёте', 'украдут'],
  }, { ruHint: 'Robaron mi teléfono — У меня украли телефон; robar un banco — ограбить банк' }),

  v('v-arrestar', 'arrestar', ['арестовывать'], 134, {
    transitive: true,
    objClasses: ['person', 'family'],
    ruInf: 'арестовывать',
    ruForms: ['арестовываю', 'арестовываешь', 'арестовывает', 'арестовываем', 'арестовываете', 'арестовывают'],
    ruPast: ruPast('арестовал', 'арестовала', 'арестовали'),
  }),

  v('v-escapar', 'escapar', ['убегать', 'сбегать'], 134, {
    transitive: false,
    ruInf: 'убегать',
    ruForms: ['убегаю', 'убегаешь', 'убегает', 'убегаем', 'убегаете', 'убегают'],
    ruPast: ruPast('убежал', 'убежала', 'убежали'),
  }, { ruHint: 'El ladrón escapó — Вор сбежал; escapar de la cárcel — сбежать из тюрьмы' }),

  // --- Урок 135: политика ---
  v('v-gobernar', 'gobernar', ['управлять', 'править'], 135, {
    forms: forms(['gobierno', 'gobiernas', 'gobierna', 'gobernamos', 'gobernáis', 'gobiernan']),
    transitive: true,
    objClasses: ['place'],
    ruInf: 'управлять',
    ruForms: ['управляю', 'управляешь', 'управляет', 'управляем', 'управляете', 'управляют'],
    ruPast: ruPast('управлял', 'управляла', 'управляли'),
  }, { ruHint: 'El presidente gobierna el país — Президент управляет страной; boot-глагол: gobierna' }),

  // --- Урок 136: экология ---
  v('v-contaminar', 'contaminar', ['загрязнять'], 136, {
    transitive: true,
    objClasses: ['place', 'drink'],
    ruInf: 'загрязнять',
    ruForms: ['загрязняю', 'загрязняешь', 'загрязняет', 'загрязняем', 'загрязняете', 'загрязняют'],
    ruPast: ruPast('загрязнил', 'загрязнила', 'загрязнили'),
  }, { ruHint: 'Las fábricas contaminan el agua — Заводы загрязняют воду' }),

  v('v-proteger', 'proteger', ['защищать'], 136, {
    forms: forms(['protejo', 'proteges', 'protege', 'protegemos', 'protegéis', 'protegen']),
    past: forms(['protegi', 'protegiste', 'protegió', 'protegimos', 'protegisteis', 'protegieron']),
    transitive: true,
    objClasses: ['person', 'family', 'animal', 'place'],
    ruInf: 'защищать',
    ruForms: ['защищаю', 'защищаешь', 'защищает', 'защищаем', 'защищаете', 'защищают'],
    ruPast: ruPast('защитил', 'защитила', 'защитили'),
  }, { ruHint: 'Protejo la naturaleza — Я защищаю природу (yo protejo); protegí — g→j перед i' }),

  // --- Урок 137: образование ---
  v('v-aprobar', 'aprobar', ['сдавать (экзамен)', 'одобрять'], 137, {
    forms: forms(['apruebo', 'apruebas', 'aprueba', 'aprobamos', 'aprobáis', 'aprueban']),
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'сдать',
    ruForms: ['сдаю', 'сдаёшь', 'сдаёт', 'сдаём', 'сдаёте', 'сдают'],
    ruPast: ruPast('сдал', 'сдала', 'сдали'),
    ruFut: ['сдам', 'сдашь', 'сдаст', 'сдадим', 'сдадите', 'сдадут'],
  }, { ruHint: 'Aprobé el examen — Я сдал экзамен; aprobar una ley — одобрить закон; boot: aprueba' }),

  v('v-suspender', 'suspender', ['заваливать (экзамен)', 'отменять'], 137, {
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'завалить',
    ruForms: ['заваливаю', 'заваливаешь', 'заваливает', 'заваливаем', 'заваливаете', 'заваливают'],
    ruPast: ruPast('завалил', 'завалила', 'завалили'),
  }, { ruHint: 'Suspender el examen — завалить экзамен; suspender el vuelo — отменить рейс' }),

  // --- Урок 138: технологии ---
  v('v-descargar', 'descargar', ['скачивать'], 138, {
    transitive: true,
    objClasses: ['thing', 'abstract'],
    ruInf: 'скачивать',
    ruForms: ['скачиваю', 'скачиваешь', 'скачивает', 'скачиваем', 'скачиваете', 'скачивают'],
    ruPast: ruPast('скачал', 'скачала', 'скачали'),
  }, { ruHint: 'Descargo la aplicación — Я скачиваю приложение' }),

  v('v-actualizar', 'actualizar', ['обновлять'], 138, {
    transitive: true,
    objClasses: ['thing', 'abstract'],
    ruInf: 'обновлять',
    ruForms: ['обновляю', 'обновляешь', 'обновляет', 'обновляем', 'обновляете', 'обновляют'],
    ruPast: ruPast('обновил', 'обновила', 'обновили'),
  }, { ruHint: 'Actualizo la aplicación — Я обновляю приложение; c→z: actualicé' }),

  v('v-copiar', 'copiar', ['копировать', 'списывать'], 138, {
    transitive: true,
    objClasses: ['thing', 'abstract'],
    ruInf: 'копировать',
    ruForms: ['копирую', 'копируешь', 'копирует', 'копируем', 'копируете', 'копируют'],
    ruPast: ruPast('скопировал', 'скопировала', 'скопировали'),
  }),

  // --- Урок 139: искусство ---
  v('v-actuar', 'actuar', ['выступать', 'действовать'], 139, {
    transitive: false,
    ruInf: 'выступать',
    ruForms: ['выступаю', 'выступаешь', 'выступает', 'выступаем', 'выступаете', 'выступают'],
    ruPast: ruPast('выступил', 'выступила', 'выступили'),
  }, { ruHint: 'La banda actúa hoy — Группа выступает сегодня; actuar en el escenario' }),

  // --- Урок 140: спорт ---
  v('v-entrenar', 'entrenar', ['тренировать(ся)'], 140, {
    transitive: true,
    objClasses: ['person', 'family'],
    ruInf: 'тренировать',
    ruForms: ['тренирую', 'тренируешь', 'тренирует', 'тренируем', 'тренируете', 'тренируют'],
    ruPast: ruPast('тренировал', 'тренировала', 'тренировали'),
  }, { ruHint: 'Entreno todos los días — Я тренируюсь каждый день; el entrenador — тренер' }),

  // --- Урок 141: готовка ---
  v('v-freir', 'freír', ['жарить'], 141, {
    forms: forms(['frío', 'fríes', 'fríe', 'freímos', 'freís', 'fríen']),
    past: forms(['frió', 'freíste', 'frió', 'freímos', 'freísteis', 'frieron']),
    transitive: true,
    objClasses: ['food'],
    ruInf: 'жарить',
    ruForms: ['жарю', 'жаришь', 'жарит', 'жарим', 'жарите', 'жарят'],
    ruPast: ruPast('пожарил', 'пожарила', 'пожарили'),
  }, { ruHint: 'Frío huevo — Я жарю яйцо; ударная í: frío/fríe, но freímos; причастие freído' }),

  // --- Урок 142: закон ---
  v('v-condenar', 'condenar', ['осуждать', 'приговаривать'], 142, {
    transitive: true,
    objClasses: ['person', 'family'],
    ruInf: 'приговаривать',
    ruForms: ['приговариваю', 'приговариваешь', 'приговаривает', 'приговариваем', 'приговариваете', 'приговаривают'],
    ruPast: ruPast('приговорил', 'приговорила', 'приговорили'),
  }, { ruHint: 'El juez lo condenó — Судья его приговорил; condenar a cinco años — приговорить к пяти годам' }),

  // --- Урок 143: переезд ---
  v('v-residir', 'residir', ['проживать', 'жить (официально)'], 143, {
    transitive: false,
    ruInf: 'проживать',
    ruForms: ['проживаю', 'проживаешь', 'проживает', 'проживаем', 'проживаете', 'проживают'],
    ruPast: ruPast('проживал', 'проживала', 'проживали'),
  }, { ruHint: 'Resido en La Habana — Проживаю в Гаване (официально); residencia — вид на жительство' }),

  // --- Урок 144: глаголы B2 I: оценка и аргументация ---
  v('v-criticar', 'criticar', ['критиковать'], 144, {
    transitive: true,
    objClasses: ['abstract', 'person', 'family'],
    ruInf: 'критиковать',
    ruForms: ['критикую', 'критикуешь', 'критикует', 'критикуем', 'критикуете', 'критикуют'],
    past: forms(['critiqué', 'criticaste', 'criticó', 'criticamos', 'criticasteis', 'criticaron']),
    ruPast: ruPast('критикнул', 'критикнула', 'критикнули'),
  }, { ruHint: 'Criticó mi decisión — Он раскритиковал моё решение; critiqué — c→qu перед é' }),

  v('v-defender', 'defender', ['отстаивать', 'защищать'], 144, {
    forms: forms(['defiendo', 'defiendes', 'defiende', 'defendemos', 'defendéis', 'defienden']),
    transitive: true,
    objClasses: ['person', 'family', 'abstract'],
    ruInf: 'отстаивать',
    ruForms: ['отстаиваю', 'отстаиваешь', 'отстаивает', 'отстаиваем', 'отстаиваете', 'отстаивают'],
    ruPast: ruPast('отстоял', 'отстояла', 'отстояли'),
  }, { ruHint: 'Defiendo mi opinión — Я отстаиваю своё мнение; boot: defiende' }),

  v('v-reconocer', 'reconocer', ['признавать (и узнавать)'], 144, {
    forms: forms(['reconozco', 'reconoces', 'reconoce', 'reconocemos', 'reconocéis', 'reconocen']),
    transitive: true,
    objClasses: ['abstract', 'person'],
    ruInf: 'признавать',
    ruForms: ['признаю', 'признаёшь', 'признаёт', 'признаём', 'признаёте', 'признают'],
    ruPast: ruPast('признал', 'признала', 'признали'),
  }, { ruHint: 'Reconozco mi error — Я признаю свою ошибку; también: reconozco su voz — узнаю голос' }),

  v('v-advertir', 'advertir', ['предупреждать'], 144, {
    forms: forms(['advierto', 'adviertes', 'advierte', 'advertimos', 'advertís', 'advierten']),
    past: forms(['advertí', 'advertiste', 'advirtió', 'advertimos', 'advertisteis', 'advirtieron']),
    transitive: true,
    objClasses: ['person', 'family'],
    ruInf: 'предупреждать',
    ruForms: ['предупреждаю', 'предупреждаешь', 'предупреждает', 'предупреждаем', 'предупреждаете', 'предупреждают'],
    ruPast: ruPast('предупредил', 'предупредила', 'предупредили'),
  }, { ruHint: 'Te advierto del peligro — Предупреждаю тебя об опасности; boot: advierte, advirtió' }),

  v('v-observar', 'observar', ['наблюдать'], 144, {
    transitive: true,
    objClasses: ['person', 'animal', 'thing', 'place'],
    ruInf: 'наблюдать',
    ruForms: ['наблюдаю', 'наблюдаешь', 'наблюдает', 'наблюдаем', 'наблюдаете', 'наблюдают'],
    ruPast: ruPast('наблюдал', 'наблюдала', 'наблюдали'),
  }),

  // --- Урок 145: глаголы B2 II: изменения и события ---
  v('v-reducir', 'reducir', ['сокращать', 'уменьшать'], 145, {
    forms: forms(['reduzco', 'reduces', 'reduce', 'reducimos', 'reducís', 'reducen']),
    past: forms(['reduje', 'redujiste', 'redujo', 'redujimos', 'redujisteis', 'redujeron']),
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'сокращать',
    ruForms: ['сокращаю', 'сокращаешь', 'сокращает', 'сокращаем', 'сокращаете', 'сокращают'],
    ruPast: ruPast('сократил', 'сократила', 'сократили'),
  }, { ruHint: 'Reduzco el gasto — Я сокращаю расходы; сильное прошедшее: reduje' }),

  v('v-mejorar', 'mejorar', ['улучшать(ся)'], 145, {
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'улучшать',
    ruForms: ['улучшаю', 'улучшаешь', 'улучшает', 'улучшаем', 'улучшаете', 'улучшают'],
    ruPast: ruPast('улучшил', 'улучшила', 'улучшили'),
  }, { ruHint: 'El servicio mejoró — Сервис улучшился; mejorar la salud — улучшать здоровье' }),

  v('v-empeorar', 'empeorar', ['ухудшать(ся)'], 145, {
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'ухудшать',
    ruForms: ['ухудшаю', 'ухудшаешь', 'ухудшает', 'ухудшаем', 'ухудшаете', 'ухудшают'],
    ruPast: ruPast('ухудшил', 'ухудшила', 'ухудшили'),
  }, { ruHint: 'La situación empeora — Ситуация ухудшается; antónimo: mejorar' }),

  v('v-ocurrir', 'ocurrir', ['случаться', 'происходить'], 145, {
    transitive: false,
    ruInf: 'происходить',
    ruForms: ['происходит', 'происходит', 'происходит', 'происходят', 'происходят', 'происходят'],
    ruPast: ruPast('произошёл', 'произошла', 'произошли'),
  }, { ruHint: '¿Qué ocurre? — Что происходит?; безлично чаще, чем о людях' }),

  v('v-surgir', 'surgir', ['возникать'], 145, {
    forms: forms(['surjo', 'surges', 'surge', 'surgimos', 'surgís', 'surgen']),
    transitive: false,
    ruInf: 'возникать',
    ruForms: ['возникаю', 'возникаешь', 'возникает', 'возникаем', 'возникаете', 'возникают'],
    ruPast: ruPast('возник', 'возникла', 'возникли'),
  }, { ruHint: 'Surgió un problema — Возникла проблема (yo surjo)' }),
]
