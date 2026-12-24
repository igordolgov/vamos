// ============================================================
// shared/data/words/b1-verbs.ts — глаголы уровня B1 (уроки 81–120).
//
// Грамматика B1 (subjuntivo, условные фразы, косвенная речь)
// учится на глаголах прошлых уроков; subjunctive формы
// нерегулярных глаголов хранятся в es.ts (SUBJ_IRREGULAR,
// SUBJ_IMP), у правильных вычисляются по форме «yo»
// (es.subjunctiveOf). Здесь — новая лексика с полными
// испанскими и русскими парадигмами.
//
// Все глаголы автоматически попадают в пулы движка фраз
// (CONJUGATED_VERBS — по ruForms, TRANSITIVE_VERBS — по
// transitive + objClasses); возвратные (refl) живут в своих
// возвратных шаблонах.
// ============================================================

import type { Word } from '../../types'
import { v, forms, regularForms, ruPast } from './helpers'

/**
 * Глаголы B1. Комментарий у каждого — употребление и ловушки.
 * past/fut хранятся только там, где формы не вычисляются
 * (см. es.pastOf / es.futureOf): орфографические изменения
 * (cruzar → crucé, publicar → publiqué), чередование корня
 * (conseguir → consiguió), сильное прошедшее (proponer → propuse).
 */
export const B1_VERBS: Word[] = [
  // --- Урок 92: мнение и обсуждение ---
  v('v-parecer', 'parecer', ['казаться'], 92, {
    forms: forms(['parezco', 'pareces', 'parece', 'parecemos', 'parecéis', 'parecen']),
    transitive: false,
    ruInf: 'казаться',
    ruForms: ['кажусь', 'кажешься', 'кажется', 'кажемся', 'кажетесь', 'кажутся'],
    ruPast: ruPast('казался', 'казалась', 'казались'),
  }, { ruHint: '¿Qué te parece? — Как тебе кажется?; безлично: Me parece bien — Мне кажется (это) хорошо' }),

  v('v-discutir', 'discutir', ['обсуждать', 'спорить'], 92, {
    transitive: true,
    objClasses: ['abstract', 'thing'],
    ruInf: 'обсуждать',
    ruForms: ['обсуждаю', 'обсуждаешь', 'обсуждает', 'обсуждаем', 'обсуждаете', 'обсуждают'],
    ruPast: ruPast('обсудил', 'обсудила', 'обсудили'),
    ruFut: ['обсужу', 'обсудишь', 'обсудит', 'обсудим', 'обсудите', 'обсудят'],
  }, { ruHint: 'Discutimos el precio — Мы обсуждаем цену; по-испански discutir чаще «обсуждать», чем «ссориться»' }),

  // --- Урок 93: работа ---
  v('v-contratar', 'contratar', ['нанимать'], 93, {
    transitive: true,
    objClasses: ['person'],
    ruInf: 'нанимать',
    ruForms: ['нанимаю', 'нанимаешь', 'нанимает', 'нанимаем', 'нанимаете', 'нанимают'],
    ruPast: ruPast('нанял', 'наняла', 'наняли'),
    ruFut: ['найму', 'наймёшь', 'наймёт', 'наймём', 'наймёте', 'наймут'],
  }),

  v('v-despedir', 'despedir', ['увольнять'], 93, {
    forms: forms(['despido', 'despides', 'despide', 'despedimos', 'despedís', 'despiden']),
    past: forms(['despedí', 'despediste', 'despidió', 'despedimos', 'despedisteis', 'despidieron']),
    transitive: true,
    objClasses: ['person', 'family'],
    ruInf: 'увольнять',
    ruForms: ['увольняю', 'увольняешь', 'увольняет', 'увольняем', 'увольняете', 'увольняют'],
    ruPast: ruPast('уволил', 'уволила', 'уволили'),
    ruFut: ['уволю', 'уволишь', 'уволит', 'уволим', 'уволите', 'уволят'],
  }),

  v('v-renunciar', 'renunciar', ['увольняться (по своему желанию)'], 93, {
    transitive: false,
    ruInf: 'уволиться',
    ruForms: ['увольняюсь', 'увольняешься', 'увольняется', 'увольняемся', 'увольняетесь', 'увольняются'],
    ruPast: ruPast('уволился', 'уволилась', 'уволились'),
  }, { ruHint: 'Renunció al puesto — Он уволился с должности (сам); despedir — уволить кого-то' }),

  // --- Урок 94: квартира ---
  v('v-mudarse', 'mudarse', ['переезжать'], 94, {
    refl: 'mudar',
    placeAdv: true,
    dirAdv: true,
    ruInf: 'переезжать',
    ruForms: ['переезжаю', 'переезжаешь', 'переезжает', 'переезжаем', 'переезжаете', 'переезжают'],
    ruPast: ruPast('переехал', 'переехала', 'переехали'),
    ruFut: ['перееду', 'переедешь', 'переедет', 'переедем', 'переедете', 'переедут'],
  }, { ruHint: 'Me mudo en mayo — Я переезжаю в мае; mudanza — переезд' }),

  // --- Урок 95: деньги ---
  v('v-ahorrar', 'ahorrar', ['копить', 'экономить'], 95, {
    transitive: true,
    objClasses: ['thing', 'abstract'],
    ruInf: 'копить',
    ruForms: ['коплю', 'копишь', 'копит', 'копим', 'копите', 'копят'],
    ruPast: ruPast('копил', 'копила', 'копили'),
    ruFut: ['накоплю', 'накопишь', 'накопит', 'накопим', 'накопите', 'накопят'],
  }, { ruHint: 'ahorrar dinero — копить деньги; ahorro — экономия, накопления' }),

  v('v-invertir', 'invertir', ['вкладывать', 'вложить'], 95, {
    forms: forms(['invierto', 'inviertes', 'invierte', 'invertimos', 'invertís', 'invierten']),
    past: forms(['invertí', 'invertiste', 'invirtió', 'invertimos', 'invertisteis', 'invirtieron']),
    transitive: true,
    objClasses: ['thing', 'abstract'],
    ruInf: 'вкладывать',
    ruForms: ['вкладываю', 'вкладываешь', 'вкладывает', 'вкладываем', 'вкладываете', 'вкладывают'],
    ruPast: ruPast('вложил', 'вложила', 'вложили'),
    ruFut: ['вложу', 'вложишь', 'вложит', 'вложим', 'вложите', 'вложат'],
  }, { ruHint: 'Invertir en algo — вкладывать во что-то (деньги, время)' }),

  // --- Урок 96: услуги и ремонты ---
  v('v-arreglar', 'arreglar', ['починить', 'наладить'], 96, {
    transitive: true,
    objClasses: ['thing'],
    ruInf: 'починить',
    ruForms: ['чиню', 'чинишь', 'чинит', 'чиним', 'чините', 'чинят'],
    ruPast: ruPast('починил', 'починила', 'починили'),
    ruFut: ['починю', 'починишь', 'починит', 'починим', 'почините', 'починят'],
  }, { ruHint: '¿Puedes arreglar la nevera? — Можешь починить холодильник?' }),

  v('v-quejarse', 'quejarse', ['жаловаться'], 96, {
    refl: 'quejar',
    ruInf: 'жаловаться',
    ruForms: ['жалуюсь', 'жалуешься', 'жалуется', 'жалуемся', 'жалуетесь', 'жалуются'],
    ruPast: ruPast('жаловался', 'жаловалась', 'жаловались'),
  }, { ruHint: 'Quejarse DE algo — жаловаться НА что-то: Me quejo del ruido — Я жалуюсь на шум' }),

  // --- Урок 97: клиника ---
  v('v-recetar', 'recetar', ['выписать (рецепт)', 'назначить'], 97, {
    transitive: true,
    objClasses: ['thing', 'abstract'],
    ruInf: 'выписывать',
    ruForms: ['выписываю', 'выписываешь', 'выписывает', 'выписываем', 'выписываете', 'выписывают'],
    ruPast: ruPast('выписал', 'выписала', 'выписали'),
    ruFut: ['выпишу', 'выпишешь', 'выпишет', 'выпишем', 'выпишете', 'выпишут'],
  }, { ruHint: 'El médico me recetó una medicina — Врач выписал мне лекарство' }),

  v('v-curarse', 'curarse', ['вылечиться', 'поправляться'], 97, {
    refl: 'curar',
    ruInf: 'вылечиться',
    ruForms: ['вылечиваюсь', 'вылечиваешься', 'вылечивается', 'вылечиваемся', 'вылечиваетесь', 'вылечиваются'],
    ruPast: ruPast('вылечился', 'вылечилась', 'вылечились'),
  }, { ruHint: 'Ya me curé — Я уже вылечился; curar — лечить (кого-то)' }),

  // --- Урок 98: путешествия ---
  v('v-reservar', 'reservar', ['бронировать'], 98, {
    transitive: true,
    objClasses: ['thing', 'abstract', 'place'],
    ruInf: 'бронировать',
    ruForms: ['бронирую', 'бронируешь', 'бронирует', 'бронируем', 'бронируете', 'бронируют'],
    ruPast: ruPast('забронировал', 'забронировала', 'забронировали'),
    ruFut: ['забронирую', 'забронируешь', 'забронирует', 'забронируем', 'забронируете', 'забронируют'],
  }, { ruHint: 'reservar una mesa / un vuelo — бронировать столик / рейс' }),

  v('v-cruzar', 'cruzar', ['пересекать', 'переходить'], 98, {
    transitive: true,
    objClasses: ['place', 'thing'],
    past: forms(['crucé', 'cruzaste', 'cruzó', 'cruzamos', 'cruzasteis', 'cruzaron']),
    ruInf: 'пересекать',
    ruForms: ['пересекаю', 'пересекаешь', 'пересекает', 'пересекаем', 'пересекаете', 'пересекают'],
    ruPast: ruPast('пересёк', 'пересекла', 'пересекли'),
    ruFut: ['пересеку', 'пересечёшь', 'пересечёт', 'пересечём', 'пересечёте', 'пересекут'],
  }, { ruHint: 'cruzar la calle — переходить улицу; la frontera — границу; c → qu в прошлом: crucé' }),

  // --- Урок 100: автомобиль ---
  v('v-chocar', 'chocar', ['столкнуться', 'врезаться'], 100, {
    withPrep: ['con'],
    ruInf: 'столкнуться',
    ruForms: ['сталкиваюсь', 'сталкиваешься', 'сталкивается', 'сталкиваемся', 'сталкиваетесь', 'сталкиваются'],
    past: forms(['choqué', 'chocaste', 'chocó', 'chocamos', 'chocasteis', 'chocaron']),
    ruPast: ruPast('столкнулся', 'столкнулась', 'столкнулись'),
  }, { ruHint: 'Chocó con el carro — Он столкнулся с машиной; chocar contra la pared — врезаться в стену' }),

  v('v-estacionar', 'estacionar', ['парковаться'], 100, {
    placeAdv: true,
    ruInf: 'парковаться',
    ruForms: ['паркуюсь', 'паркуешься', 'паркуется', 'паркуемся', 'паркуетесь', 'паркуются'],
    ruPast: ruPast('припарковался', 'припарковалась', 'припарковались'),
  }, { esAlt: ['parquear'], ruHint: 'В Латинской Америке часто говорят parquear: No puedes parquear aquí' }),

  // --- Урок 102: отношения ---
  v('v-bloquear', 'bloquear', ['заблокировать', 'блокировать'], 102, {
    transitive: true,
    objClasses: ['person', 'thing'],
    ruInf: 'блокировать',
    ruForms: ['блокирую', 'блокируешь', 'блокирует', 'блокируем', 'блокируете', 'блокируют'],
    ruPast: ruPast('заблокировал', 'заблокировала', 'заблокировали'),
    ruFut: ['заблокирую', 'заблокируешь', 'заблокирует', 'заблокируем', 'заблокируете', 'заблокируют'],
  }, { ruHint: 'Bloqueé su número — Я заблокировал его номер (в телефоне)' }),

  v('v-enviar', 'enviar', ['отправить', 'послать'], 102, {
    forms: forms(['envío', 'envías', 'envía', 'enviamos', 'enváis', 'envían']),
    transitive: true,
    objClasses: ['thing', 'abstract'],
    ruInf: 'отправлять',
    ruForms: ['отправляю', 'отправляешь', 'отправляет', 'отправляем', 'отправляете', 'отправляют'],
    ruPast: ruPast('отправил', 'отправила', 'отправили'),
    ruFut: ['отправлю', 'отправишь', 'отправит', 'отправим', 'отправите', 'отправят'],
  }, { ruHint: 'enviar un mensaje / una carta — отправить сообщение / письмо; ударение: envío — я отправляю' }),

  // --- Урок 104: глаголы чувств ---
  v('v-extranar', 'extrañar', ['скучать (по кому-то)'], 104, {
    transitive: true,
    objClasses: ['family', 'person'],
    ruInf: 'скучать',
    ruForms: ['скучаю', 'скучаешь', 'скучает', 'скучаем', 'скучаете', 'скучают'],
    ruPast: ruPast('скучал', 'скучала', 'скучали'),
  }, { ruHint: 'Extraño a mi familia — Я скучаю по семье; Латинская Америка; в Испании — echar de menos' }),

  v('v-preocuparse', 'preocuparse', ['беспокоиться', 'переживать'], 104, {
    refl: 'preocupar',
    ruInf: 'беспокоиться',
    ruForms: ['беспокоюсь', 'беспокоишься', 'беспокоится', 'беспокоимся', 'беспокоитесь', 'беспокоятся'],
    ruPast: ruPast('беспокоился', 'беспокоилась', 'беспокоились'),
  }, { ruHint: 'Me preocupa el examen — Меня беспокоит экзамен (без «-se» — «беспокоить кого-то»)' }),

  v('v-enfadarse', 'enfadarse', ['злиться', 'сердиться'], 104, {
    refl: 'enfadar',
    ruInf: 'злиться',
    ruForms: ['злюсь', 'злишься', 'злится', 'злимся', 'злитесь', 'злятся'],
    ruPast: ruPast('разозлился', 'разозлилась', 'разозлились'),
  }, { ruHint: 'No te enojes — Не сердись (в Лат. Ам. чаще enojarse — урок 62: enojado)' }),

  v('v-enamorarse', 'enamorarse', ['влюбиться'], 104, {
    refl: 'enamorar',
    ruInf: 'влюбиться',
    ruForms: ['влюбляюсь', 'влюбляешься', 'влюбляется', 'влюбляемся', 'влюбляетесь', 'влюбляются'],
    ruPast: ruPast('влюбился', 'влюбилась', 'влюбились'),
    ruFut: ['влюблюсь', 'влюбишься', 'влюбится', 'влюбимся', 'влюбитесь', 'влюбятся'],
  }, { ruHint: 'Se enamoraron — Они влюбились; enamorado — влюблённый (урок 62)' }),

  v('v-divertirse', 'divertirse', ['веселиться'], 104, {
    refl: 'divertir',
    forms: forms(['divierto', 'diviertes', 'divierte', 'divertimos', 'divertís', 'divierten']),
    ruInf: 'веселиться',
    ruForms: ['веселюсь', 'веселишься', 'веселится', 'веселимся', 'веселитесь', 'веселятся'],
    ruPast: ruPast('веселился', 'веселилась', 'веселились'),
  }, { ruHint: '¡Diviértete! — Веселись!; чередование как в querer: divierto — divertimos' }),

  v('v-atreverse', 'atreverse', ['осмелиться', 'рискнуть'], 104, {
    refl: 'atrever',
    ruInf: 'осмелиться',
    ruForms: ['осмеливаюсь', 'осмеливаешься', 'осмеливается', 'осмеливаемся', 'осмеливаетесь', 'осмеливаются'],
    ruPast: ruPast('осмелился', 'осмелилась', 'осмелились'),
  }, { ruHint: 'Atreverse A + инфинитив: No me atrevo a preguntar — Не осмеливаюсь спросить' }),

  // --- Урок 105: успех и риск ---
  v('v-lograr', 'lograr', ['добиться', 'суметь'], 105, {
    transitive: false,
    ruInf: 'добиваться',
    ruForms: ['добиваюсь', 'добиваешься', 'добивается', 'добиваемся', 'добиваетесь', 'добиваются'],
    ruPast: ruPast('добился', 'добилась', 'добились'),
    ruFut: ['добьюсь', 'добьёшься', 'добьётся', 'добьёмся', 'добьётесь', 'добьются'],
  }, { ruHint: 'Logró su meta — Он достиг своей цели; conseguir — достать/добывать (урок 109)' }),

  v('v-fracasar', 'fracasar', ['провалиться', 'потерпеть неудачу'], 105, {
    transitive: false,
    ruInf: 'провалиться',
    ruForms: ['проваливаюсь', 'проваливаешься', 'проваливается', 'проваливаемся', 'проваливаетесь', 'проваливаются'],
    ruPast: ruPast('провалился', 'провалилась', 'провалились'),
  }, { ruHint: 'El proyecto fracasó — Проект провалился; éxito — успех, fracaso — неудача' }),

  v('v-arriesgar', 'arriesgar', ['рисковать'], 105, {
    transitive: true,
    objClasses: ['thing', 'abstract'],
    past: forms(['arriesgué', 'arriesgaste', 'arriesgó', 'arriesgamos', 'arriesgasteis', 'arriesgaron']),
    ruInf: 'рисковать',
    ruForms: ['рискую', 'рискуешь', 'рискует', 'рискуем', 'рискуете', 'рискуют'],
    ruPast: ruPast('рискнул', 'рискнула', 'рискнули'),
    ruFut: ['рискну', 'рискнёшь', 'рискнёт', 'рискнём', 'рискнёте', 'рискнут'],
  }, { ruHint: 'No arriesgues tu trabajo — Не рискуй работой; g → gu в прошлом: arriesgué' }),

  // --- Урок 106: правила и документы ---
  v('v-firmar', 'firmar', ['подписать', 'подписывать'], 106, {
    transitive: true,
    objClasses: ['thing', 'abstract'],
    ruInf: 'подписывать',
    ruForms: ['подписываю', 'подписываешь', 'подписывает', 'подписываем', 'подписываете', 'подписывают'],
    ruPast: ruPast('подписал', 'подписала', 'подписали'),
    ruFut: ['подпишу', 'подпишешь', 'подпишет', 'подпишем', 'подпишете', 'подпишут'],
  }, { ruHint: 'Firma aquí, por favor — Подпишите здесь, пожалуйста' }),

  v('v-solicitar', 'solicitar', ['подавать заявку', 'запрашивать'], 106, {
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'запрашивать',
    ruForms: ['запрашиваю', 'запрашиваешь', 'запрашивает', 'запрашиваем', 'запрашиваете', 'запрашивают'],
    ruPast: ruPast('запросил', 'запросила', 'запросили'),
    ruFut: ['запрошу', 'запросишь', 'запросит', 'запросим', 'запросите', 'запросят'],
  }, { ruHint: 'Solicitó la visa — Он подал документы на визу; официальный стиль' }),

  v('v-tramitar', 'tramitar', ['оформлять'], 106, {
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'оформлять',
    ruForms: ['оформляю', 'оформляешь', 'оформляет', 'оформляем', 'оформляете', 'оформляют'],
    ruPast: ruPast('оформил', 'оформила', 'оформили'),
    ruFut: ['оформлю', 'оформишь', 'оформит', 'оформим', 'оформите', 'оформят'],
  }, { ruHint: 'tramitar un pasaporte — оформить паспорт; бюрократическое слово Лат. Ам.' }),

  v('v-exigir', 'exigir', ['требовать'], 106, {
    forms: forms(['exijo', 'exiges', 'exige', 'exigimos', 'exigís', 'exigen']),
    transitive: true,
    objClasses: ['abstract', 'thing'],
    ruInf: 'требовать',
    ruForms: ['требую', 'требуешь', 'требует', 'требуем', 'требуете', 'требуют'],
    ruPast: ruPast('потребовал', 'потребовала', 'потребовали'),
  }, { ruHint: 'g → j: exijo — я требую' }),

  v('v-prohibir', 'prohibir', ['запрещать'], 106, {
    forms: forms(['prohíbo', 'prohíbes', 'prohíbe', 'prohibimos', 'prohibís', 'prohíben']),
    transitive: true,
    objClasses: ['abstract', 'thing'],
    ruInf: 'запрещать',
    ruForms: ['запрещаю', 'запрещаешь', 'запрещает', 'запрещаем', 'запрещаете', 'запрещают'],
    ruPast: ruPast('запретил', 'запретила', 'запретили'),
    ruFut: ['запрещу', 'запретишь', 'запретит', 'запретим', 'запретите', 'запретят'],
  }, { ruHint: 'Prohibido fumar — Курить запрещено; ударение: prohíbo — я запрещаю' }),

  // --- Урок 107: новости и медиа ---
  v('v-anunciar', 'anunciar', ['объявлять', 'объявить'], 107, {
    transitive: true,
    objClasses: ['abstract', 'thing'],
    ruInf: 'объявлять',
    ruForms: ['объявляю', 'объявляешь', 'объявляет', 'объявляем', 'объявляете', 'объявляют'],
    ruPast: ruPast('объявил', 'объявила', 'объявили'),
    ruFut: ['объявлю', 'объявишь', 'объявит', 'объявим', 'объявите', 'объявят'],
  }),

  v('v-publicar', 'publicar', ['публиковать', 'опубликовать'], 107, {
    transitive: true,
    objClasses: ['thing', 'abstract'],
    past: forms(['publiqué', 'publicaste', 'publicó', 'publicamos', 'publicasteis', 'publicaron']),
    ruInf: 'публиковать',
    ruForms: ['публикую', 'публикуешь', 'публикует', 'публикуем', 'публикуете', 'публикуют'],
    ruPast: ruPast('опубликовал', 'опубликовала', 'опубликовали'),
    ruFut: ['опубликую', 'опубликуешь', 'опубликует', 'опубликуем', 'опубликуете', 'опубликуют'],
  }, { ruHint: 'Publicó una foto — Он опубликовал фото; c → qu в прошлом: publiqué' }),

  // --- Урок 108: общество ---
  v('v-reciclar', 'reciclar', ['перерабатывать', 'сортировать (мусор)'], 108, {
    transitive: true,
    objClasses: ['thing'],
    ruInf: 'перерабатывать',
    ruForms: ['перерабатываю', 'перерабатываешь', 'перерабатывает', 'перерабатываем', 'перерабатываете', 'перерабатывают'],
    ruPast: ruPast('переработал', 'переработала', 'переработали'),
  }, { ruHint: 'Reciclamos la basura — Мы сортируем мусор' }),

  v('v-votar', 'votar', ['голосовать'], 108, {
    transitive: false,
    ruInf: 'голосовать',
    ruForms: ['голосую', 'голосуешь', 'голосует', 'голосуем', 'голосуете', 'голосуют'],
    ruPast: ruPast('проголосовал', 'проголосовала', 'проголосовали'),
  }),

  // --- Урок 109: глаголы B1 I ---
  v('v-conseguir', 'conseguir', ['достать', 'добывать'], 109, {
    forms: forms(['consigo', 'consigues', 'consigue', 'conseguimos', 'conseguís', 'consiguen']),
    past: forms(['conseguí', 'conseguiste', 'consiguió', 'conseguimos', 'conseguisteis', 'consiguieron']),
    transitive: true,
    objClasses: ['thing', 'abstract'],
    ruInf: 'доставать',
    ruForms: ['достаю', 'достаёшь', 'достаёт', 'достаём', 'достаёте', 'достают'],
    ruPast: ruPast('достал', 'достала', 'достали'),
    ruFut: ['достану', 'достанешь', 'достанет', 'достанем', 'достанете', 'достанут'],
  }, { ruHint: 'Conseguí el boleto — Я достал билет; e → i: consigo — consiguió' }),

  v('v-elegir', 'elegir', ['выбирать'], 109, {
    forms: forms(['elijo', 'eliges', 'elige', 'elegimos', 'elegís', 'eligen']),
    past: forms(['elegí', 'elegiste', 'eligió', 'elegimos', 'elegisteis', 'eligieron']),
    transitive: true,
    objClasses: ['thing', 'abstract', 'person'],
    ruInf: 'выбирать',
    ruForms: ['выбираю', 'выбираешь', 'выбирает', 'выбираем', 'выбираете', 'выбирают'],
    ruPast: ruPast('выбрал', 'выбрала', 'выбрали'),
    ruFut: ['выберу', 'выберешь', 'выберет', 'выберем', 'выберете', 'выберут'],
  }, { ruHint: 'Elige tú — Выбирай ты; e → i: elijo — eligió' }),

  v('v-resolver', 'resolver', ['решать (находить решение)'], 109, {
    forms: forms(['resuelvo', 'resuelves', 'resuelve', 'resolvemos', 'resolvéis', 'resuelven']),
    transitive: true,
    objClasses: ['abstract', 'thing'],
    ruInf: 'решать',
    ruForms: ['решаю', 'решаешь', 'решает', 'решаем', 'решаете', 'решают'],
    ruPast: ruPast('решил', 'решила', 'решили'),
    ruFut: ['решу', 'решишь', 'решит', 'решим', 'решите', 'решат'],
  }, { ruHint: 'Resolvimos el problema — Мы решили проблему; о → ue: resuelvo; причастие resuelto' }),

  v('v-proponer', 'proponer', ['предлагать (план)', 'предложить'], 109, {
    forms: forms(['propongo', 'propones', 'propone', 'proponemos', 'proponéis', 'proponen']),
    past: forms(['propuse', 'propusiste', 'propuso', 'propusimos', 'propusisteis', 'propusieron']),
    fut: forms(['propondré', 'propondrás', 'propondrá', 'propondremos', 'propondréis', 'propondrán']),
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'предлагать',
    ruForms: ['предлагаю', 'предлагаешь', 'предлагает', 'предлагаем', 'предлагаете', 'предлагают'],
    ruPast: ruPast('предложил', 'предложила', 'предложили'),
    ruFut: ['предложу', 'предложишь', 'предложит', 'предложим', 'предложите', 'предложат'],
    gerund: 'proponiendo',
  }, { ruHint: 'Спрягается как poner: propongo — propuse — propondré; ofrecer — предлагать (услугу, помощь)' }),

  v('v-decidir', 'decidir', ['решить (принять решение)'], 109, {
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'решиться',
    ruForms: ['решаюсь', 'решаешься', 'решается', 'решаемся', 'решаетесь', 'решаются'],
    ruPast: ruPast('решил', 'решила', 'решили'),
    ruFut: ['решусь', 'решишься', 'решится', 'решимся', 'решитесь', 'решатся'],
  }, { ruHint: 'Decidí irme — Я решил уйти; resolver — решать (задачу), decidir — решаться (на что-то)' }),

  v('v-apoyar', 'apoyar', ['поддерживать'], 109, {
    transitive: true,
    objClasses: ['person', 'family', 'abstract'],
    ruInf: 'поддерживать',
    ruForms: ['поддерживаю', 'поддерживаешь', 'поддерживает', 'поддерживаем', 'поддерживаете', 'поддерживают'],
    ruPast: ruPast('поддержал', 'поддержала', 'поддержали'),
    ruFut: ['поддержу', 'поддержишь', 'поддержит', 'поддержим', 'поддержите', 'поддержат'],
  }, { ruHint: 'Te apoyo — Я тебя поддерживаю' }),

  v('v-aceptar', 'aceptar', ['соглашаться', 'принять'], 109, {
    transitive: true,
    objClasses: ['thing', 'abstract', 'person'],
    ruInf: 'принять',
    ruForms: ['принимаю', 'принимаешь', 'принимает', 'принимаем', 'принимаете', 'принимают'],
    ruPast: ruPast('принял', 'приняла', 'приняли'),
    ruFut: ['приму', 'примешь', 'примет', 'примем', 'примете', 'примут'],
  }, { ruHint: 'Aceptar la oferta — Принять (согласиться на) предложение; tomar — принимать (лекарство)' }),

  v('v-rechazar', 'rechazar', ['отклонять', 'отказываться (от)'], 109, {
    transitive: true,
    objClasses: ['thing', 'abstract', 'person'],
    ruInf: 'отклонять',
    ruForms: ['отклоняю', 'отклоняешь', 'отклоняет', 'отклоняем', 'отклоняете', 'отклоняют'],
    ruPast: ruPast('отклонил', 'отклонила', 'отклонили'),
    ruFut: ['отклоню', 'отклонишь', 'отклонит', 'отклоним', 'отклоните', 'отклонят'],
  }, { ruHint: 'Rechazó la oferta — Он отклонил предложение' }),

  // --- Урок 110: глаголы B1 II ---
  v('v-evitar', 'evitar', ['избегать'], 110, {
    transitive: true,
    objClasses: ['thing', 'abstract', 'person'],
    ruInf: 'избегать',
    ruForms: ['избегаю', 'избегаешь', 'избегает', 'избегаем', 'избегаете', 'избегают'],
    ruPast: ruPast('избегал', 'избегала', 'избегали'),
    ruFut: ['избегу', 'избежишь', 'избежит', 'избежим', 'избежите', 'избегут'],
  }),

  v('v-lamentar', 'lamentar', ['сожалеть'], 110, {
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'сожалеть',
    ruForms: ['сожалею', 'сожалеешь', 'сожалеет', 'сожалеем', 'сожалеете', 'сожалеют'],
    ruPast: ruPast('сожалел', 'сожалела', 'сожалели'),
  }, { ruHint: 'Lamento mucho tu pérdida — Мне очень жаль твою потерю; официально-вежливо' }),

  v('v-negar', 'negar', ['отрицать'], 110, {
    forms: forms(['niego', 'niegas', 'niega', 'negamos', 'negáis', 'niegan']),
    past: forms(['negué', 'negaste', 'negó', 'negamos', 'negasteis', 'negaron']),
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'отрицать',
    ruForms: ['отрицаю', 'отрицаешь', 'отрицает', 'отрицаем', 'отрицаете', 'отрицают'],
    ruPast: ruPast('отрицал', 'отрицала', 'отрицали'),
  }, { ruHint: 'Lo niego — Я это отрицаю; g → gu в прошлом: negué' }),

  v('v-admitir', 'admitir', ['признавать', 'допускать'], 110, {
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'признавать',
    ruForms: ['признаю', 'признаёшь', 'признаёт', 'признаём', 'признаёте', 'признают'],
    ruPast: ruPast('признал', 'признала', 'признали'),
  }, { ruHint: 'Admitió su error — Он признал свою ошибку' }),

  v('v-prometer', 'prometer', ['обещать'], 110, {
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'обещать',
    ruForms: ['обещаю', 'обещаешь', 'обещает', 'обещаем', 'обещаете', 'обещают'],
    ruPast: ruPast('обещал', 'обещала', 'обещали'),
    ruFut: ['пообещаю', 'пообещаешь', 'пообещает', 'пообещаем', 'пообещаете', 'пообещают'],
  }, { ruHint: 'Te prometo que sí — Обещаю тебе, что да' }),

  v('v-insistir', 'insistir', ['настаивать'], 110, {
    transitive: false,
    ruInf: 'настаивать',
    ruForms: ['настаиваю', 'настаиваешь', 'настаивает', 'настаиваем', 'настаиваете', 'настаивают'],
    ruPast: ruPast('настаивал', 'настаивала', 'настаивали'),
  }, { ruHint: 'Insistió en pagar — Он настоял на том, чтобы заплатить' }),

  v('v-sugerir', 'sugerir', ['подсказывать', 'предлагать (совет)'], 110, {
    forms: forms(['sugiero', 'sugieres', 'sugiere', 'sugerimos', 'sugerís', 'sugieren']),
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'подсказывать',
    ruForms: ['подсказываю', 'подсказываешь', 'подсказывает', 'подсказываем', 'подсказываете', 'подсказывают'],
    ruPast: ruPast('подсказал', 'подсказала', 'подсказали'),
  }, { ruHint: 'e → ue → u: sugiero, sugerimos, sugiramos (subjuntivo)' }),

  v('v-recomendar', 'recomendar', ['рекомендовать'], 110, {
    forms: forms(['recomiendo', 'recomiendas', 'recomienda', 'recomendamos', 'recomendáis', 'recomiendan']),
    transitive: true,
    objClasses: ['thing', 'abstract', 'person'],
    ruInf: 'рекомендовать',
    ruForms: ['рекомендую', 'рекомендуешь', 'рекомендует', 'рекомендуем', 'рекомендуете', 'рекомендуют'],
    ruPast: ruPast('рекомендовал', 'рекомендовала', 'рекомендовали'),
  }, { ruHint: 'Te recomiendo este libro — Рекомендую тебе эту книгу; чередование как в recordar' }),

  // --- Урок 111: глаголы речи ---
  v('v-mencionar', 'mencionar', ['упоминать'], 111, {
    transitive: true,
    objClasses: ['abstract', 'thing', 'person'],
    ruInf: 'упоминать',
    ruForms: ['упоминаю', 'упоминаешь', 'упоминает', 'упоминаем', 'упоминаете', 'упоминают'],
    ruPast: ruPast('упомянул', 'упомянула', 'упомянули'),
    ruFut: ['упомяну', 'упомянешь', 'упомянет', 'упомянем', 'упомянете', 'упомянут'],
  }),

  v('v-explicar', 'explicar', ['объяснять'], 111, {
    transitive: true,
    objClasses: ['abstract'],
    past: forms(['expliqué', 'explicaste', 'explicó', 'explicamos', 'explicasteis', 'explicaron']),
    ruInf: 'объяснять',
    ruForms: ['объясняю', 'объясняешь', 'объясняет', 'объясняем', 'объясняете', 'объясняют'],
    ruPast: ruPast('объяснил', 'объяснила', 'объяснили'),
    ruFut: ['объясню', 'объяснишь', 'объяснит', 'объясним', 'объясните', 'объяснят'],
  }, { ruHint: 'Explícame otra vez — Объясни мне ещё раз; c → qu в прошлом: expliqué' }),

  v('v-traducir', 'traducir', ['переводить'], 111, {
    forms: forms(['traduzco', 'traduces', 'traduce', 'traducimos', 'traducís', 'traducen']),
    past: forms(['traduje', 'tradujiste', 'tradujo', 'tradujimos', 'tradujisteis', 'tradujeron']),
    transitive: true,
    objClasses: ['language', 'abstract'],
    ruInf: 'переводить',
    ruForms: ['перевожу', 'переводишь', 'переводит', 'переводим', 'переводите', 'переводят'],
    ruPast: ruPast('перевёл', 'перевела', 'перевели'),
    ruFut: ['переведу', 'переведёшь', 'переведёт', 'переведём', 'переведёте', 'переведут'],
  }, { ruHint: 'Спрягается как decir: traduzco — tradujo — traduciré' }),

  v('v-conversar', 'conversar', ['беседовать', 'разговаривать'], 111, {
    withPrep: ['con'],
    ruInf: 'беседовать',
    ruForms: ['беседую', 'беседуешь', 'беседует', 'беседуем', 'беседуете', 'беседуют'],
    ruPast: ruPast('беседовал', 'беседовала', 'беседовали'),
  }),

  v('v-charlar', 'charlar', ['болтать', 'поболтать'], 111, {
    transitive: false,
    ruInf: 'болтать',
    ruForms: ['болтаю', 'болтаешь', 'болтает', 'болтаем', 'болтаете', 'болтают'],
    ruPast: ruPast('болтал', 'болтала', 'болтали'),
  }, { ruHint: 'Charlamos un rato — Мы поболтали немного' }),

  v('v-asegurar', 'asegurar', ['утверждать', 'заверять'], 111, {
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'утверждать',
    ruForms: ['заверяю', 'заверяешь', 'заверяет', 'заверяем', 'заверяете', 'заверяют'],
    ruPast: ruPast('заверил', 'заверила', 'заверили'),
  }, { ruHint: 'Aseguró que estaba bien — Он заверил, что всё в порядке; также «закрепить, застраховать»' }),

  v('v-confirmar', 'confirmar', ['подтверждать', 'подтвердить'], 111, {
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'подтверждать',
    ruForms: ['подтверждаю', 'подтверждаешь', 'подтверждает', 'подтверждаем', 'подтверждаете', 'подтверждают'],
    ruPast: ruPast('подтвердил', 'подтвердила', 'подтвердили'),
    ruFut: ['подтвержу', 'подтвердишь', 'подтвердит', 'подтвердим', 'подтвердите', 'подтвердят'],
  }, { ruHint: 'Confirmo la reserva — Я подтверждаю бронь' }),
]
