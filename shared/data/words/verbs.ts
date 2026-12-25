// ============================================================
// shared/data/words/verbs.ts — глаголы в настоящем времени.
//
// Испанские формы записаны явно (защита от ошибок в неправильных
// глаголах и «эталон» для тестов).
// Порядок испанских форм: [yo, tú, usted/él/ella, nosotros, 2p*, ustedes/ellos]
// Порядок русских форм:   [я,  ты, он/она,        мы,       вы,  они]
// * слот 2p хранится для совместимости парадигмы — в курсе
//   (латиноамериканский набор лиц) не показывается и не спрашивается
// ============================================================

import type { Word } from '../../types'
import { forms, ruPast, v } from './helpers'

export const VERBS: Word[] = [
  // ===== Урок 3: ser / estar — главные глаголы =====
  v('v-ser', 'ser', ['быть (постоянный признак)'], 3, {
    forms: forms(['soy', 'eres', 'es', 'somos', 'sois', 'son']),
    // ser/ir в indefinido совпадают: fui, fuiste, fue…
    past: forms(['fui', 'fuiste', 'fue', 'fuimos', 'fuisteis', 'fueron']),
    // imperfecto ser — единственный способ «был вообще»: era, eras…
    imp: forms(['era', 'eras', 'era', 'éramos', 'erais', 'eran']),
    // futuro simple: неправильная основа совпадает с инфинитивом (ser-)
    fut: forms(['seré', 'serás', 'será', 'seremos', 'seréis', 'serán']),
    // «serás» = «будешь»: будущее ser — будущее «быть» (глосс дрилла,
    // без поля фолбэк дал бы «будешь быть»)
    ruFut: ['буду', 'будешь', 'будет', 'будем', 'будете', 'будут'],
    ruPast: ruPast('был', 'была', 'были', 'было'),
    transitive: false,
    ruInf: 'быть',
  }, { ruHint: 'Постоянные свойства: профессия, национальность, качество. yo soy, tú eres, él es…' }),

  v('v-estar', 'estar', ['быть (состояние/место)'], 3, {
    forms: forms(['estoy', 'estás', 'está', 'estamos', 'estáis', 'están']),
    past: forms(['estuve', 'estuviste', 'estuvo', 'estuvimos', 'estuvisteis', 'estuvieron']),
    // imperfecto: estaba (правильный) — «Antes yo estaba en casa»
    imp: forms(['estaba', 'estabas', 'estaba', 'estábamos', 'estabais', 'estaban']),
    // futuro: неправильная основа совпадает с инфинитивом (estar-)
    fut: forms(['estaré', 'estarás', 'estará', 'estaremos', 'estaréis', 'estarán']),
    // «estarás» = «будешь» («будешь дома»), не «будешь находиться»
    ruFut: ['буду', 'будешь', 'будет', 'будем', 'будете', 'будут'],
    ruPast: ruPast('был', 'была', 'были', 'было'),
    withPrep: ['prep-en'],
    placeAdv: true,
    ruInf: 'находиться',
  }, { ruHint: 'Местоположение и состояние: estoy en casa, estás cansado' }),

  // ===== Урок 4: базовые правильные глаголы =====
  v('v-hablar', 'hablar', ['говорить', 'разговаривать'], 4, {
    transitive: true,
    withPrep: ['prep-con', 'prep-sobre'],
    ruInf: 'говорить',
    ruForms: ['говорю', 'говоришь', 'говорит', 'говорим', 'говорите', 'говорят'],
    impT: 'habla',
    impNeg: 'hables',
    ruImp: 'говори',
    impU: 'hable',
    ruImpU: 'говорите',
    ruImpNegU: 'говорите',
  }, { ruHint: 'hablo español — говорю по-испански (язык без предлога)' }),

  v('v-comer', 'comer', ['есть'], 4, {
    transitive: true,
    objClasses: ['food', 'drink'],
    ruPast: ruPast('съел', 'съела', 'съели'),
    ruInf: 'есть',
    ruForms: ['ем', 'ешь', 'ест', 'едим', 'едите', 'едят'],
    impT: 'come',
    impNeg: 'comas',
    ruImp: 'ешь',
    impU: 'coma',
    ruImpU: 'ешьте',
    ruImpNegU: 'ешьте',
  }),

  v('v-vivir', 'vivir', ['жить'], 4, {
    withPrep: ['prep-en'],
    placeAdv: true,
    ruPast: ruPast('жил', 'жила', 'жили'),
    ruInf: 'жить',
    ruForms: ['живу', 'живёшь', 'живёт', 'живём', 'живёте', 'живут'],
  }),

  v('v-trabajar', 'trabajar', ['работать'], 4, {
    withPrep: ['prep-en', 'prep-para'],
    placeAdv: true,
    ruPast: ruPast('работал', 'работала', 'работали'),
    ruInf: 'работать',
    ruForms: ['работаю', 'работаешь', 'работает', 'работаем', 'работаете', 'работают'],
  }),

  v('v-estudiar', 'estudiar', ['учиться', 'изучать'], 4, {
    transitive: true,
    objClasses: ['language', 'abstract'],
    // без дополнения — «занимался», с дополнением — «изучал» (RU_PAST_OBJ_FORMS)
    ruPast: ruPast('занимался', 'занималась', 'занимались'),
    ruInf: 'учить',
    ruForms: ['учусь', 'учишься', 'учится', 'учимся', 'учитесь', 'учатся'],
    impT: 'estudia',
    impNeg: 'estudies',
    ruImp: 'учись',
    impU: 'estudie',
    ruImpU: 'учитесь',
    ruImpNegU: 'учитесь',
  }),

  v('v-aprender', 'aprender', ['учить (что-то), усваивать'], 4, {
    transitive: true,
    objClasses: ['language', 'abstract'],
    ruInf: 'учить',
    ruForms: ['учу', 'учишь', 'учит', 'учим', 'учите', 'учат'],
  }),

  v('v-leer', 'leer', ['читать'], 4, {
    transitive: true,
    objClasses: ['thing', 'abstract'],
    gerund: 'leyendo',
    // leí/leyó — гласная y в 3-м лице (leíste, leyó, leyeron)
    past: forms(['leí', 'leíste', 'leyó', 'leímos', 'leísteis', 'leyeron']),
    ruPast: ruPast('прочитал', 'прочитала', 'прочитали'),
    ruFut: ['прочитаю', 'прочитаешь', 'прочитает', 'прочитаем', 'прочитаете', 'прочитают'],
    ruInf: 'читать',
    ruForms: ['читаю', 'читаешь', 'читает', 'читаем', 'читаете', 'читают'],
    impT: 'lee',
    impNeg: 'leas',
    ruImp: 'читай',
    impU: 'lea',
    ruImpU: 'читайте',
    ruImpNegU: 'читайте',
  }),

  v('v-escribir', 'escribir', ['писать'], 4, {
    transitive: true,
    objClasses: ['thing', 'abstract'],
    ruPast: ruPast('написал', 'написала', 'написали'),
    ruFut: ['напишу', 'напишешь', 'напишет', 'напишем', 'напишете', 'напишут'],
    ruInf: 'писать',
    ruForms: ['пишу', 'пишешь', 'пишет', 'пишем', 'пишете', 'пишут'],
  }),

  // ===== Урок 5: ключевые неправильные глаголы =====
  v('v-tener', 'tener', ['иметь'], 5, {
    forms: forms(['tengo', 'tienes', 'tiene', 'tenemos', 'tenéis', 'tienen']),
    past: forms(['tuve', 'tuviste', 'tuvo', 'tuvimos', 'tuvisteis', 'tuvieron']),
    // futuro: tend- (d от середины: ten-er → ten-dr-é)
    fut: forms(['tendré', 'tendrás', 'tendrá', 'tendremos', 'tendréis', 'tendrán']),
    ruPast: ruPast('имел', 'имела', 'имели', 'имело'),
    transitive: true,
    objClasses: ['thing', 'food', 'drink', 'abstract'],
    ruInf: 'иметь',
    ruForms: ['имею', 'имеешь', 'имеет', 'имеем', 'имеете', 'имеют'],
  }, { ruHint: 'tener … años — возраст: tengo 20 años. В переводе: «У меня есть…»' }),

  v('v-hacer', 'hacer', ['делать'], 5, {
    forms: forms(['hago', 'haces', 'hace', 'hacemos', 'hacéis', 'hacen']),
    past: forms(['hice', 'hiciste', 'hizo', 'hicimos', 'hicisteis', 'hicieron']),
    // futuro: har- (d выпадает: hac-er → har-é)
    fut: forms(['haré', 'harás', 'hará', 'haremos', 'haréis', 'harán']),
    ruPast: ruPast('сделал', 'сделала', 'сделали', 'сделало'),
    ruFut: ['сделаю', 'сделаешь', 'сделает', 'сделаем', 'сделаете', 'сделают'],
    transitive: true,
    objClasses: ['thing', 'food', 'abstract'],
    ruInf: 'делать',
    ruForms: ['делаю', 'делаешь', 'делает', 'делаем', 'делаете', 'делают'],
    impT: 'haz',
    impNeg: 'hagas',
    ruImp: 'делай',
    impU: 'haga',
    ruImpU: 'сделайте',
    ruImpNegU: 'делайте',
  }),

  v('v-ir', 'ir', ['идти', 'ехать'], 5, {
    forms: forms(['voy', 'vas', 'va', 'vamos', 'vais', 'van']),
    // ser и ir в indefinido совпадают: fui, fue…
    past: forms(['fui', 'fuiste', 'fue', 'fuimos', 'fuisteis', 'fueron']),
    // imperfecto ir — второй неправильный: iba, ibas… («Antes yo iba a la escuela»)
    imp: forms(['iba', 'ibas', 'iba', 'íbamos', 'ibais', 'iban']),
    // futuro: основа совпадает с инфинитивом (ir-)
    fut: forms(['iré', 'irás', 'irá', 'iremos', 'iréis', 'irán']),
    ruPast: ruPast('пошёл', 'пошла', 'пошли', 'пошло'),
    withPrep: ['prep-a', 'prep-hasta'],
    gerund: 'yendo',
    ruInf: 'идти',
    ruForms: ['иду', 'идёшь', 'идёт', 'идём', 'идёте', 'идут'],
  }, { ruHint: 'ir a + место: voy a la escuela; ir a + инфинитив: voy a comer' }),

  v('v-poder', 'poder', ['мочь'], 5, {
    forms: forms(['puedo', 'puedes', 'puede', 'podemos', 'podéis', 'pueden']),
    past: forms(['pude', 'pudiste', 'pudo', 'pudimos', 'pudisteis', 'pudieron']),
    // futuro: pod- + r (pod-r-é)
    fut: forms(['podré', 'podrás', 'podrá', 'podremos', 'podréis', 'podrán']),
    ruPast: ruPast('смог', 'смогла', 'смогли', 'смогло'),
    ruFut: ['смогу', 'сможешь', 'сможет', 'сможем', 'сможете', 'смогут'],
    modal: true,
    gerund: 'pudiendo',
    ruInf: 'мочь',
    ruForms: ['могу', 'можешь', 'может', 'можем', 'можете', 'могут'],
  }, { ruHint: 'poder + инфинитив: puedo hablar' }),

  v('v-querer', 'querer', ['хотеть', 'любить'], 5, {
    forms: forms(['quiero', 'quieres', 'quiere', 'queremos', 'queréis', 'quieren']),
    past: forms(['quise', 'quisiste', 'quiso', 'quisimos', 'quisisteis', 'quisieron']),
    // futuro: quer- + r (quer-r-é)
    fut: forms(['querré', 'querrás', 'querrá', 'querremos', 'querréis', 'querrán']),
    ruPast: ruPast('хотел', 'хотела', 'хотели'),
    ruFut: ['захочу', 'захочешь', 'захочет', 'захотим', 'захотите', 'захотят'],
    modal: true,
    transitive: true,
    objClasses: ['thing', 'food', 'drink', 'abstract'],
    ruInf: 'хотеть',
    ruForms: ['хочу', 'хочешь', 'хочет', 'хотим', 'хотите', 'хотят'],
  }, { ruHint: 'querer + инфинитив: quiero comer; te quiero — я тебя люблю' }),

  v('v-saber', 'saber', ['знать'], 5, {
    forms: forms(['sé', 'sabes', 'sabe', 'sabemos', 'sabéis', 'saben']),
    past: forms(['supe', 'supiste', 'supo', 'supimos', 'supisteis', 'supieron']),
    // futuro: sab- + r (sab-r-é)
    fut: forms(['sabré', 'sabrás', 'sabrá', 'sabremos', 'sabréis', 'sabrán']),
    ruPast: ruPast('узнал', 'узнала', 'узнали'),
    ruInf: 'знать',
    ruForms: ['знаю', 'знаешь', 'знает', 'знаем', 'знаете', 'знают'],
  }),

  v('v-ver', 'ver', ['видеть'], 5, {
    forms: forms(['veo', 'ves', 've', 'vemos', 'veéis', 'ven']),
    past: forms(['vi', 'viste', 'vio', 'vimos', 'visteis', 'vieron']),
    // imperfecto ver — неправильный: veía (не «vía» — это «дорога»),
    // veías/veía/veíamos/veíais/veían (аудит фраз)
    imp: forms(['veía', 'veías', 'veía', 'veíamos', 'veíais', 'veían']),
    ruPast: ruPast('посмотрел', 'посмотрела', 'посмотрели'),
    ruFut: ['посмотрю', 'посмотришь', 'посмотрит', 'посмотрим', 'посмотрите', 'посмотрят'],
    transitive: true,
    objClasses: ['thing', 'animal'],
    ruInf: 'видеть',
    ruForms: ['вижу', 'видишь', 'видит', 'видим', 'видите', 'видят'],
  }),

  v('v-dar', 'dar', ['давать'], 5, {
    forms: forms(['doy', 'das', 'da', 'damos', 'dais', 'dan']),
    // dar в indefinido: без ударений, 1s/3s односложные (di, dio)
    past: forms(['di', 'diste', 'dio', 'dimos', 'disteis', 'dieron']),
    ruPast: ruPast('дал', 'дала', 'дали', 'дало'),
    ruFut: ['дам', 'дашь', 'даст', 'дадим', 'дадите', 'дадут'],
    transitive: true,
    objClasses: ['thing'],
    ruInf: 'давать',
    ruForms: ['даю', 'даёшь', 'даёт', 'даём', 'даёте', 'дают'],
  }),

  // ===== Урок 26: gustar — «нравиться» =====
  v('v-gustar', 'gustar', ['нравиться'], 26, {
    // Парадигма обычная: gusto, gustas… (жалоба: была «gusta» во всех лицах).
    // В употреблении gustar согласуется с ПРЕДМЕТОМ: me gusta / me gustan —
    // фразовый движок берёт 3s/3p (conjugate), карточка показывает все лица
    forms: forms(['gusto', 'gustas', 'gusta', 'gustamos', 'gustáis', 'gustan']),
    special: 'gustar',
  }, { ruHint: 'me gusta la música, me gustan los libros' }),

  // ===== Урок 27: частотные глаголы II =====
  v('v-beber', 'beber', ['пить'], 27, {
    transitive: true,
    objClasses: ['drink'],
    ruPast: ruPast('выпил', 'выпила', 'выпили'),
    ruFut: ['выпью', 'выпьешь', 'выпьет', 'выпьем', 'выпьете', 'выпьют'],
    ruInf: 'пить',
    ruForms: ['пью', 'пьёшь', 'пьёт', 'пьём', 'пьёте', 'пьют'],
  }, { esAlt: ['tomar'], ruHint: 'В Латинской Америке чаще говорят tomar' }),

  v('v-abrir', 'abrir', ['открывать'], 27, {
    transitive: true,
    objClasses: ['thing'],
    ruPast: ruPast('открыл', 'открыла', 'открыли'),
    ruFut: ['открою', 'откроешь', 'откроет', 'откроем', 'откроете', 'откроют'],
    ruInf: 'открывать',
    ruForms: ['открываю', 'открываешь', 'открывает', 'открываем', 'открываете', 'открывают'],
    impT: 'abre',
    impNeg: 'abras',
    ruImp: 'открой',
    impU: 'abra',
    ruImpU: 'откройте',
    ruImpNegU: 'открывайте',
  }),

  v('v-cerrar', 'cerrar', ['закрывать'], 27, {
    forms: forms(['cierro', 'cierras', 'cierra', 'cerramos', 'cerráis', 'cierran']),
    ruPast: ruPast('закрыл', 'закрыла', 'закрыли'),
    ruFut: ['закрою', 'закроешь', 'закроет', 'закроем', 'закроете', 'закроют'],
    transitive: true,
    objClasses: ['thing'],
    ruInf: 'закрывать',
    ruForms: ['закрываю', 'закрываешь', 'закрывает', 'закрываем', 'закрываете', 'закрывают'],
    impT: 'cierra',
    impNeg: 'cierres',
    ruImp: 'закрой',
    impU: 'cierre',
    ruImpU: 'закройте',
    ruImpNegU: 'закрывайте',
  }, { ruHint: 'e → ie: cierra la puerta' }),

  v('v-empezar', 'empezar', ['начинать'], 27, {
    forms: forms(['empiezo', 'empiezas', 'empieza', 'empezamos', 'empezáis', 'empiezan']),
    // empecé — c → qu в 1-м лице (орфографическое изменение)
    past: forms(['empecé', 'empezaste', 'empezó', 'empezamos', 'empezasteis', 'empezaron']),
    ruPast: ruPast('начал', 'начала', 'начали'),
    ruFut: ['начну', 'начнёшь', 'начнёт', 'начнём', 'начнёте', 'начнут'],
    transitive: true,
    objClasses: ['thing', 'abstract'],
    ruInf: 'начинать',
    ruForms: ['начинаю', 'начинаешь', 'начинает', 'начинаем', 'начинаете', 'начинают'],
  }),

  v('v-terminar', 'terminar', ['заканчивать'], 27, {
    transitive: true,
    objClasses: ['thing', 'abstract'],
    ruPast: ruPast('закончил', 'закончила', 'закончили'),
    ruFut: ['закончу', 'закончишь', 'закончит', 'закончим', 'закончите', 'закончат'],
    ruInf: 'заканчивать',
    ruForms: ['заканчиваю', 'заканчиваешь', 'заканчивает', 'заканчиваем', 'заканчиваете', 'заканчивают'],
  }),

  v('v-entender', 'entender', ['понимать'], 27, {
    forms: forms(['entiendo', 'entiendes', 'entiende', 'entendemos', 'entendéis', 'entienden']),
    ruPast: ruPast('понял', 'поняла', 'поняли'),
    ruInf: 'понимать',
    ruForms: ['понимаю', 'понимаешь', 'понимает', 'понимаем', 'понимаете', 'понимают'],
  }, { ruHint: 'e → ie: entiendo' }),

  v('v-recordar', 'recordar', ['помнить', 'вспоминать'], 27, {
    forms: forms(['recuerdo', 'recuerdas', 'recuerda', 'recordamos', 'recordáis', 'recuerdan']),
    transitive: true,
    objClasses: ['abstract', 'thing'],
    ruInf: 'помнить',
    ruForms: ['помню', 'помнишь', 'помнит', 'помним', 'помните', 'помнят'],
  }, { ruHint: 'o → ue: recuerdo' }),

  v('v-ayudar', 'ayudar', ['помогать'], 27, {
    transitive: true,
    ruPast: ruPast('помог', 'помогла', 'помогли'),
    ruInf: 'помогать',
    ruForms: ['помогаю', 'помогаешь', 'помогает', 'помогаем', 'помогаете', 'помогают'],
  }, { ruHint: 'Помощь человеку: ayudar a la familia — «помогаю семье» (по-русски кому?)' }),

  v('v-necesitar', 'necesitar', ['нуждаться', 'надо'], 27, {
    transitive: true,
    objClasses: ['thing', 'abstract'],
    modal: true,
    ruInf: 'нуждаться',
    ruForms: ['нуждаюсь', 'нуждаешься', 'нуждается', 'нуждаемся', 'нуждаетесь', 'нуждаются'],
  }, { ruHint: 'necesito hablar — мне нужно поговорить' }),

  v('v-buscar', 'buscar', ['искать'], 27, {
    transitive: true,
    objClasses: ['thing'],
    // busqué — c → qu в 1-м лице
    past: forms(['busqué', 'buscaste', 'buscó', 'buscamos', 'buscasteis', 'buscaron']),
    ruPast: ruPast('искал', 'искала', 'искали'),
    ruInf: 'искать',
    ruForms: ['ищу', 'ищешь', 'ищет', 'ищем', 'ищете', 'ищут'],
  }),

  v('v-esperar', 'esperar', ['ждать', 'надеяться'], 27, {
    transitive: true,
    objClasses: ['thing', 'abstract'],
    ruPast: ruPast('ждал', 'ждала', 'ждали'),
    ruInf: 'ждать',
    ruForms: ['жду', 'ждёшь', 'ждёт', 'ждём', 'ждёте', 'ждут'],
    impT: 'espera',
    impNeg: 'esperes',
    ruImp: 'жди',
    // вежливое утверждение — совершенный вид («подождите»), запрет —
    // несовершенный («не ждите»): «Не подождите» по-русски не говорят
    impU: 'espere',
    ruImpU: 'подождите',
    ruImpNegU: 'ждите',
  }),

  // ===== Урок 28: частотные глаголы III =====
  v('v-usar', 'usar', ['использовать'], 28, {
    transitive: true,
    objClasses: ['thing'],
    ruInf: 'использовать',
    ruForms: ['использую', 'используешь', 'использует', 'используем', 'используете', 'используют'],
  }),

  v('v-llevar', 'llevar', ['носить', 'везти'], 28, {
    transitive: true,
    objClasses: ['thing'],
    ruInf: 'носить',
    ruForms: ['ношу', 'носишь', 'носит', 'носим', 'носите', 'носят'],
  }),

  v('v-dejar', 'dejar', ['оставлять'], 28, {
    transitive: true,
    objClasses: ['thing'],
    ruInf: 'оставлять',
    ruForms: ['оставляю', 'оставляешь', 'оставляет', 'оставляем', 'оставляете', 'оставляют'],
  }),

  v('v-pasar', 'pasar', ['происходить', 'проходить'], 28, {
    ruInf: 'происходить',
    ruForms: ['происхожу', 'происходишь', 'происходит', 'происходим', 'происходите', 'происходят'],
    // «pasaré» = «проведу (время)/пройду» — фолбэк «буду происходить»
    // не читается; глосс дрилла — «Вы проведёте» (курс: pasar + время)
    ruFut: ['проведу', 'проведёшь', 'проведёт', 'проведём', 'проведёте', 'проведут'],
  }, { ruHint: '¿Qué pasa? — Что происходит?' }),

  v('v-creer', 'creer', ['считать (полагать)', 'верить'], 28, {
    transitive: true,
    objClasses: ['abstract'],
    gerund: 'creyendo',
    ruInf: 'считать (полагать)',
    ruForms: ['считаю', 'считаешь', 'считает', 'считаем', 'считаете', 'считают'],
  }, { ruHint: 'Считать = ПОЛАГАТЬ: Creo que sí — «Думаю (считаю), что да». Счёт — другой глагол (contar: cuenta hasta diez — считай до десяти)' }),

  v('v-pensar', 'pensar', ['думать'], 28, {
    forms: forms(['pienso', 'piensas', 'piensa', 'pensamos', 'pensáis', 'piensan']),
    withPrep: ['prep-en'],
    ruInf: 'думать',
    ruForms: ['думаю', 'думаешь', 'думает', 'думаем', 'думаете', 'думают'],
  }, { ruHint: 'pensar en la familia — думаю о семье' }),

  v('v-llegar', 'llegar', ['прибывать', 'приходить'], 28, {
    withPrep: ['prep-a'],
    // llegué — g → gu в 1-м лице
    past: forms(['llegué', 'llegaste', 'llegó', 'llegamos', 'llegasteis', 'llegaron']),
    ruPast: ruPast('приехал', 'приехала', 'приехали'),
    ruFut: ['приеду', 'приедешь', 'приедет', 'приедем', 'приедете', 'приедут'],
    ruInf: 'приезжать',
    ruForms: ['приезжаю', 'приезжаешь', 'приезжает', 'приезжаем', 'приезжаете', 'приезжают'],
  }),

  v('v-salir', 'salir', ['выходить', 'уходить'], 28, {
    forms: forms(['salgo', 'sales', 'sale', 'salimos', 'salís', 'salen']),
    // futuro: sald- + r (sal-ir → sal-dr-é)
    fut: forms(['saldré', 'saldrás', 'saldrá', 'saldremos', 'saldréis', 'saldrán']),
    withPrep: ['prep-de'],
    ruPast: ruPast('вышел', 'вышла', 'вышли', 'вышло'),
    ruInf: 'выходить',
    ruForms: ['выхожу', 'выходишь', 'выходит', 'выходим', 'выходите', 'выходят'],
  }),

  v('v-volver', 'volver', ['возвращаться'], 28, {
    forms: forms(['vuelvo', 'vuelves', 'vuelve', 'volvemos', 'volvéis', 'vuelven']),
    withPrep: ['prep-a'],
    ruPast: ruPast('вернулся', 'вернулась', 'вернулись'),
    ruInf: 'возвращаться',
    ruForms: ['возвращаюсь', 'возвращаешься', 'возвращается', 'возвращаемся', 'возвращаетесь', 'возвращаются'],
  }, { ruHint: 'o → ue: vuelvo' }),

  v('v-pagar', 'pagar', ['платить'], 28, {
    transitive: true,
    objClasses: ['thing'],
    // pagué — g → gu в 1-м лице
    past: forms(['pagué', 'pagaste', 'pagó', 'pagamos', 'pagasteis', 'pagaron']),
    ruPast: ruPast('заплатил', 'заплатила', 'заплатили'),
    ruFut: ['заплачу', 'заплатишь', 'заплатит', 'заплатим', 'заплатите', 'заплатят'],
    ruInf: 'платить',
    ruForms: ['плачу', 'платишь', 'платит', 'платим', 'платите', 'платят'],
  }),

  v('v-llamar', 'llamar', ['звонить', 'звать'], 28, {
    transitive: true,
    ruPast: ruPast('звонил', 'звонила', 'звонили'),
    ruFut: ['позвоню', 'позвонишь', 'позвонит', 'позвоним', 'позвоните', 'позвонят'],
    ruInf: 'звонить',
    ruForms: ['звоню', 'звонишь', 'звонит', 'звоним', 'звоните', 'звонят'],
    impT: 'llama',
    impNeg: 'llames',
    ruImp: 'звони',
    impU: 'llame',
    ruImpU: 'позвоните',
    ruImpNegU: 'звоните',
  }, { ruHint: 'Llamo a mi amigo — звоню другу' }),

  // ===== Урок 29: неправильные глаголы =====
  v('v-decir', 'decir', ['сказать', 'говорить'], 29, {
    forms: forms(['digo', 'dices', 'dice', 'decimos', 'decís', 'dicen']),
    // dijo, dijeron — j вместо c; без ударений
    past: forms(['dije', 'dijiste', 'dijo', 'dijimos', 'dijisteis', 'dijeron']),
    // futuro: dir- (d + инфинитив без c: dec-ir → dir-é)
    fut: forms(['diré', 'dirás', 'dirá', 'diremos', 'diréis', 'dirán']),
    ruPast: ruPast('сказал', 'сказала', 'сказали'),
    ruFut: ['скажу', 'скажешь', 'скажет', 'скажем', 'скажете', 'скажут'],
    transitive: true,
    objClasses: ['abstract'],
    gerund: 'diciendo',
    ruInf: 'сказать',
    ruForms: ['говорю', 'говоришь', 'говорит', 'говорим', 'говорите', 'говорят'],
  }),

  v('v-venir', 'venir', ['приходить', 'приезжать'], 29, {
    forms: forms(['vengo', 'vienes', 'viene', 'venimos', 'venís', 'vienen']),
    past: forms(['vine', 'viniste', 'vino', 'vinimos', 'vinisteis', 'vinieron']),
    // futuro: vend- (v + инфинитив без i: ven-ir → vend-r-é)
    fut: forms(['vendré', 'vendrás', 'vendrá', 'vendremos', 'vendréis', 'vendrán']),
    ruPast: ruPast('пришёл', 'пришла', 'пришли', 'пришло'),
    ruFut: ['приду', 'придёшь', 'придёт', 'придём', 'придёте', 'придут'],
    withPrep: ['prep-de', 'prep-a'],
    gerund: 'viniendo',
    ruInf: 'приходить',
    ruForms: ['прихожу', 'приходишь', 'приходит', 'приходим', 'приходите', 'приходят'],
    impT: 'ven',
    impNeg: 'vengas',
    ruImp: 'иди',
    ruImpNeg: 'приходи',
    impU: 'venga',
    ruImpU: 'приходите',
    ruImpNegU: 'приходите',
  }),

  v('v-poner', 'poner', ['класть', 'ставить'], 29, {
    forms: forms(['pongo', 'pones', 'pone', 'ponemos', 'ponéis', 'ponen']),
    past: forms(['puse', 'pusiste', 'puso', 'pusimos', 'pusisteis', 'pusieron']),
    // futuro: pond-r-é
    fut: forms(['pondré', 'pondrás', 'pondrá', 'pondremos', 'pondréis', 'pondrán']),
    ruPast: ruPast('положил', 'положила', 'положили'),
    transitive: true,
    objClasses: ['thing'],
    ruInf: 'класть',
    ruForms: ['кладу', 'кладёшь', 'кладёт', 'кладём', 'кладёте', 'кладут'],
    impT: 'pon',
    impNeg: 'pongas',
    ruImp: 'положи',
    impU: 'ponga',
    ruImpU: 'положите',
    ruImpNegU: 'кладите',
  }),

  v('v-dormir', 'dormir', ['спать'], 29, {
    forms: forms(['duermo', 'duermes', 'duerme', 'dormimos', 'dormís', 'duermen']),
    gerund: 'durmiendo',
    // durmió/durmieron — o → u в 3-м лице
    past: forms(['dormí', 'dormiste', 'durmió', 'dormimos', 'dormisteis', 'durmieron']),
    ruPast: ruPast('спал', 'спала', 'спали'),
    ruInf: 'спать',
    ruForms: ['сплю', 'спишь', 'спит', 'спим', 'спите', 'спят'],
    impT: 'duerme',
    impNeg: 'duermas',
    ruImp: 'спи',
    impU: 'duerma',
    ruImpU: 'спите',
    ruImpNegU: 'спите',
  }, { ruHint: 'o → ue: duermo' }),

  // ===== Урок 33: бытовые просьбы (спасательные фразы) =====
  // prender — «включать» по-латиноамерикански (в Испании чаще enciende —
  // тоже верно, понимают везде); правильный глагол -er
  v('v-prender', 'prender', ['включать'], 33, {
    ruPast: ruPast('включил', 'включила', 'включили'),
    ruFut: ['включу', 'включишь', 'включит', 'включим', 'включите', 'включат'],
    transitive: true,
    objClasses: ['thing'],
    ruInf: 'включать',
    ruForms: ['включаю', 'включаешь', 'включает', 'включаем', 'включаете', 'включают'],
    impT: 'prende',
    impNeg: 'prendas',
    ruImp: 'включи',
    impU: 'prenda',
    ruImpU: 'включите',
    ruImpNegU: 'включайте',
  }, { ruHint: 'Prende la luz — Включи свет (в Испании: enciende — то же самое)' }),

  // apagar — «выключать»; орфография: g → gu перед e (apagué)
  v('v-apagar', 'apagar', ['выключать'], 33, {
    past: forms(['apagué', 'apagaste', 'apagó', 'apagamos', 'apagasteis', 'apagaron']),
    ruPast: ruPast('выключил', 'выключила', 'выключили'),
    ruFut: ['выключу', 'выключишь', 'выключит', 'выключим', 'выключите', 'выключат'],
    transitive: true,
    objClasses: ['thing'],
    ruInf: 'выключать',
    ruForms: ['выключаю', 'выключаешь', 'выключает', 'выключаем', 'выключаете', 'выключают'],
    impT: 'apaga',
    impNeg: 'apagues',
    ruImp: 'выключи',
    impU: 'apague',
    ruImpU: 'выключите',
    ruImpNegU: 'выключайте',
  }, { ruHint: 'Apaga la luz — Выключи свет' }),

  v('v-pedir', 'pedir', ['просить', 'заказывать'], 29, {
    forms: forms(['pido', 'pides', 'pide', 'pedimos', 'pedís', 'piden']),
    transitive: true,
    objClasses: ['food', 'drink'],
    gerund: 'pidiendo',
    // pidió/pidieron — e → i в 3-м лице
    past: forms(['pedí', 'pediste', 'pidió', 'pedimos', 'pedisteis', 'pidieron']),
    ruPast: ruPast('заказал', 'заказала', 'заказали'),
    ruInf: 'заказывать',
    ruForms: ['заказываю', 'заказываешь', 'заказывает', 'заказываем', 'заказываете', 'заказывают'],
  }, { ruHint: 'e → i: pido' }),

  v('v-seguir', 'seguir', ['следовать', 'продолжать'], 29, {
    forms: forms(['sigo', 'sigues', 'sigue', 'seguimos', 'seguís', 'siguen']),
    gerund: 'siguiendo',
    // siguió/siguieron — e → i в 3-м лице
    past: forms(['seguí', 'seguiste', 'siguió', 'seguimos', 'seguisteis', 'siguieron']),
    ruPast: ruPast('продолжил', 'продолжила', 'продолжили'),
    ruInf: 'продолжать',
    ruForms: ['продолжаю', 'продолжаешь', 'продолжает', 'продолжаем', 'продолжаете', 'продолжают'],
  }),

  v('v-conocer', 'conocer', ['знать (кого-то), быть знакомым'], 29, {
    forms: forms(['conozco', 'conoces', 'conoce', 'conocemos', 'conocéis', 'conocen']),
    transitive: true,
    ruPast: ruPast('познакомился', 'познакомилась', 'познакомились'),
    ruInf: 'знать',
    ruForms: ['знаю', 'знаешь', 'знает', 'знаем', 'знаете', 'знают'],
  }, { ruHint: 'Conozco a la familia — Я знаком с семьёй' }),

  // Урок 37: цены — «¿Cuánto cuesta?». В речи почти только 3-е лицо:
  // cuesta (ед.ч.) / cuestan (мн.ч. подлежащего)
  v('v-costar', 'costar', ['стоить'], 37, {
    forms: forms(['cuesto', 'cuestas', 'cuesta', 'costamos', 'costáis', 'cuestan']),
    // costó/costaron — правильные формы (o → ue только в настоящем)
    past: forms(['costé', 'costaste', 'costó', 'costamos', 'costasteis', 'costaron']),
    ruPast: ruPast('стоил', 'стоила', 'стоили', 'стоило'),
    transitive: false,
    ruInf: 'стоить',
    ruForms: ['стою', 'стоишь', 'стоит', 'стоим', 'стоите', 'стоят'],
  }, { ruHint: 'o → ue: cuesta. «¿Cuánto cuesta?» — Сколько стоит?' }),

  // Урок 38: погода — безличные глаголы (impersonal: true): в речи
  // существует ТОЛЬКО форма 3-го лица ед.ч. (llueve — идёт дождь,
  // nieva — идёт снег). Русский тоже безличный: «идёт дождь» — лица
  // не меняются, поэтому ruForms даны от «идти» для совместимости
  // парадигмы, но не показываются и не спрашиваются (impersonal);
  // глосс единственной формы — ru3s. В шаблонах глагол личных
  // пулов не участвует
  v('v-llover', 'llover', ['идти (о дожде)'], 38, {
    forms: forms(['lluevo', 'llueves', 'llueve', 'llovemos', 'llovéis', 'llueven']),
    past: forms(['lloví', 'lloviste', 'llovió', 'llovimos', 'llovisteis', 'llovieron']),
    transitive: false,
    impersonal: true,
    ru3s: 'идёт дождь',
    ruInf: 'идти (о дожде)',
    ruForms: ['иду', 'идёшь', 'идёт', 'идём', 'идёте', 'идут'],
  }, { ruHint: 'o → ue: llueve. Безличный: только «llueve» — идёт дождь (без подлежащего)' }),

  v('v-nevar', 'nevar', ['идти (о снеге)'], 38, {
    forms: forms(['nievo', 'nievas', 'nieva', 'nevamos', 'neváis', 'nievan']),
    past: forms(['neví', 'nevaste', 'nevó', 'nevamos', 'nevasteis', 'nevaron']),
    transitive: false,
    impersonal: true,
    ru3s: 'идёт снег',
    ruInf: 'идти (о снеге)',
    ruForms: ['иду', 'идёшь', 'идёт', 'идём', 'идёте', 'идут'],
  }, { ruHint: 'e → ie: nieva. Безличный: только «nieva» — идёт снег (без подлежащего)' }),

  // ===== Урок 40 (A2): прошедшее время — действия дня =====
  v('v-caminar', 'caminar', ['гулять пешком', 'ходить'], 40, {
    ruPast: ruPast('гулял', 'гуляла', 'гуляли'),
    ruInf: 'гулять',
    ruForms: ['гуляю', 'гуляешь', 'гуляет', 'гуляем', 'гуляете', 'гуляют'],
  }, { ruHint: 'camino por el parque — гуляю по парку' }),

  v('v-descansar', 'descansar', ['отдыхать'], 40, {
    ruPast: ruPast('отдыхал', 'отдыхала', 'отдыхали'),
    ruInf: 'отдыхать',
    ruForms: ['отдыхаю', 'отдыхаешь', 'отдыхает', 'отдыхаем', 'отдыхаете', 'отдыхают'],
  }),

  // ===== Урок 41 (A2): прошедшее время — новые правильные глаголы =====
  v('v-comprar', 'comprar', ['покупать'], 41, {
    transitive: true,
    objClasses: ['thing', 'food', 'drink'],
    ruPast: ruPast('купил', 'купила', 'купили'),
    ruFut: ['куплю', 'купишь', 'купит', 'купим', 'купите', 'купят'],
    ruInf: 'покупать',
    ruForms: ['покупаю', 'покупаешь', 'покупает', 'покупаем', 'покупаете', 'покупают'],
  }),

  v('v-cocinar', 'cocinar', ['готовить'], 41, {
    transitive: true,
    objClasses: ['food', 'drink'],
    ruPast: ruPast('готовил', 'готовила', 'готовили'),
    ruFut: ['приготовлю', 'приготовишь', 'приготовит', 'приготовим', 'приготовите', 'приготовят'],
    ruInf: 'готовить',
    ruForms: ['готовлю', 'готовишь', 'готовит', 'готовим', 'готовите', 'готовят'],
  }),

  v('v-limpiar', 'limpiar', ['убирать', 'чистить'], 41, {
    transitive: true,
    objClasses: ['thing'],
    ruPast: ruPast('убрал', 'убрала', 'убрали'),
    ruInf: 'убирать',
    ruForms: ['убираю', 'убираешь', 'убирает', 'убираем', 'убираете', 'убирают'],
  }, { ruHint: 'limpio la casa — убираю дом; limpio los zapatos — чищу ботинки' }),

  v('v-bailar', 'bailar', ['танцевать'], 41, {
    ruPast: ruPast('танцевал', 'танцевала', 'танцевали'),
    ruInf: 'танцевать',
    ruForms: ['танцую', 'танцуешь', 'танцует', 'танцуем', 'танцуете', 'танцуют'],
  }),

  v('v-cantar', 'cantar', ['петь'], 41, {
    ruPast: ruPast('пел', 'пела', 'пели', 'пело'),
    ruInf: 'петь',
    ruForms: ['пою', 'поёшь', 'поёт', 'поём', 'поёте', 'поют'],
  }),

  v('v-correr', 'correr', ['бегать'], 41, {
    ruPast: ruPast('бегал', 'бегала', 'бегали'),
    ruInf: 'бегать',
    ruForms: ['бегаю', 'бегаешь', 'бегает', 'бегаем', 'бегаете', 'бегают'],
  }),

  v('v-nadar', 'nadar', ['плавать'], 41, {
    ruPast: ruPast('плавал', 'плавала', 'плавали'),
    ruInf: 'плавать',
    ruForms: ['плаваю', 'плаваешь', 'плавает', 'плаваем', 'плаваете', 'плавают'],
  }),

  v('v-ganar', 'ganar', ['выигрывать'], 41, {
    transitive: true,
    objClasses: ['thing'],
    ruPast: ruPast('выиграл', 'выиграла', 'выиграли'),
    ruFut: ['выиграю', 'выиграешь', 'выиграет', 'выиграем', 'выиграете', 'выиграют'],
    ruInf: 'выигрывать',
    ruForms: ['выигрываю', 'выигрываешь', 'выигрывает', 'выигрываем', 'выигрываете', 'выигрывают'],
  }),

  v('v-perder', 'perder', ['терять', 'проигрывать'], 41, {
    forms: forms(['pierdo', 'pierdes', 'pierde', 'perdemos', 'perdéis', 'pierden']),
    transitive: true,
    objClasses: ['thing'],
    ruPast: ruPast('потерял', 'потеряла', 'потеряли'),
    ruFut: ['потеряю', 'потеряешь', 'потеряет', 'потеряем', 'потеряете', 'потеряют'],
    ruInf: 'терять',
    ruForms: ['теряю', 'теряешь', 'теряет', 'теряем', 'теряете', 'теряют'],
  }, { ruHint: 'e → ie: pierdo. perder las llaves — потерять ключи' }),

  // ===== Урок 42 (A2): прошедшее время — неправильные глаголы =====
  v('v-jugar', 'jugar', ['играть'], 42, {
    forms: forms(['juego', 'juegas', 'juega', 'jugamos', 'jugáis', 'juegan']),
    // jugué — g → gu в 1-м лице
    past: forms(['jugué', 'jugaste', 'jugó', 'jugamos', 'jugasteis', 'jugaron']),
    ruPast: ruPast('играл', 'играла', 'играли'),
    ruInf: 'играть',
    ruForms: ['играю', 'играешь', 'играет', 'играем', 'играете', 'играют'],
  }, { ruHint: 'u → ue: juego. jugué — сыграл' }),

  v('v-traer', 'traer', ['приносить', 'приносить с собой'], 42, {
    transitive: true,
    objClasses: ['thing', 'food', 'drink'],
    // явные формы обязательны: yo — traigo (go-форма), регулярное
    // спряжение даёт «trao» — мусор (диагностика переводчика мыслей)
    forms: forms(['traigo', 'traes', 'trae', 'traemos', 'traéis', 'traen']),
    // traje/trajeron — j вместо g
    past: forms(['traje', 'trajiste', 'trajo', 'trajimos', 'trajisteis', 'trajeron']),
    ruPast: ruPast('принёс', 'принесла', 'принесли', 'принесло'),
    ruFut: ['принесу', 'принесёшь', 'принесёт', 'принесём', 'принесёте', 'принесут'],
    ruInf: 'приносить',
    ruForms: ['приношу', 'приносишь', 'приносит', 'приносим', 'приносите', 'приносят'],
  }),

  v('v-oir', 'oír', ['слышать'], 42, {
    transitive: true,
    objClasses: ['thing'],
    // явные формы обязательны: регулярное спряжение даёт «o/oen» — мусор
    // (aудит фраз: «Ustedes no oen nada»); y-формы в 3-м лице
    forms: forms(['oigo', 'oyes', 'oye', 'oímos', 'oís', 'oyen']),
    // oí/oíste/oyó — гласная y в 3-м лице
    past: forms(['oí', 'oíste', 'oyó', 'oímos', 'oísteis', 'oyeron']),
    ruPast: ruPast('слышал', 'слышала', 'слышали'),
    ruFut: ['услышу', 'услышишь', 'услышит', 'услышим', 'услышите', 'услышат'],
    ruInf: 'слышать',
    ruForms: ['слышу', 'слышишь', 'слышит', 'слышим', 'слышите', 'слышат'],
  }, { ruHint: 'oír — слышать: no oigo bien — плохо слышу' }),

  // ===== Урок 45 (A2): транспорт и поездки =====
  v('v-viajar', 'viajar', ['путешествовать', 'ездить'], 45, {
    ruPast: ruPast('путешествовал', 'путешествовала', 'путешествовали'),
    ruInf: 'путешествовать',
    ruForms: ['путешествую', 'путешествуешь', 'путешествует', 'путешествуем', 'путешествуете', 'путешествуют'],
  }),

  // ===== Урок 46 (A2): одежда =====
  v('v-probar', 'probar', ['примерять', 'пробовать'], 46, {
    forms: forms(['pruebo', 'pruebas', 'prueba', 'probamos', 'probáis', 'prueban']),
    ruPast: ruPast('примерил', 'примерила', 'примерили'),
    transitive: true,
    objClasses: ['thing'],
    ruInf: 'примерить',
    ruForms: ['примеряю', 'примеряешь', 'примеряет', 'примеряем', 'примеряете', 'примеряют'],
    // «примерю» — совершенное будущее: ruInf совершенного вида,
    // фолбэк «буду примерить» был бы неграмматичен
    ruFut: ['примерю', 'примеришь', 'примерит', 'примерим', 'примерите', 'примерят'],
  }, { ruHint: 'o → ue: pruebo. probar la camiseta — примерить футболку' }),

  // ===== Урок 48 (A2): возвратные глаголы — мой день =====
  // Спряжение: частица (me/te/se/nos/se) + форма основы (refl).
  // Явные forms обязательны: v() считает регулярные формы по инфинитиву
  // целиком («levantarse» дал бы мусор «levantarseo»)
  v('v-levantarse', 'levantarse', ['вставать', 'подниматься'], 48, {
    refl: 'levantar',
    forms: forms(['levanto', 'levantas', 'levanta', 'levantamos', 'levantáis', 'levantan']),
    ruPast: ruPast('встал', 'встала', 'встали'),
    ruInf: 'вставать',
    ruForms: ['встаю', 'встаёшь', 'встаёт', 'встаём', 'встаёте', 'встают'],
  }, { ruHint: 'me levanto — я встаю; частица me/te/se + levantar' }),

  v('v-ducharse', 'ducharse', ['мыться', 'принимать душ'], 48, {
    refl: 'duchar',
    forms: forms(['ducho', 'duchas', 'ducha', 'duchamos', 'ducháis', 'duchan']),
    ruPast: ruPast('мылся', 'мылась', 'мылись'),
    ruInf: 'мыться',
    ruForms: ['моюсь', 'моешься', 'моется', 'моемся', 'моетесь', 'моются'],
  }, { ruHint: 'me ducho — я моюсь (принимаю душ)' }),

  v('v-despertarse', 'despertarse', ['просыпаться'], 48, {
    refl: 'despertar',
    // e → ie в ударном слоге: me despierto
    forms: forms(['despierto', 'despiertas', 'despierta', 'despertamos', 'despertáis', 'despiertan']),
    ruPast: ruPast('проснулся', 'проснулась', 'проснулись'),
    ruInf: 'просыпаться',
    ruForms: ['просыпаюсь', 'просыпаешься', 'просыпается', 'просыпаемся', 'просыпаетесь', 'просыпаются'],
  }, { ruHint: 'e → ie: me despierto — я просыпаюсь' }),

  v('v-acostarse', 'acostarse', ['ложиться спать', 'ложиться'], 48, {
    refl: 'acostar',
    // o → ue в ударном слоге: me acuesto
    forms: forms(['acuesto', 'acuestas', 'acuesta', 'acostamos', 'acostáis', 'acuestan']),
    ruPast: ruPast('лёг', 'легла', 'легли', 'легло'),
    ruInf: 'ложиться',
    ruForms: ['ложусь', 'ложишься', 'ложится', 'ложимся', 'ложитесь', 'ложатся'],
  }, { ruHint: 'o → ue: me acuesto temprano — я ложусь рано' }),

  v('v-afeitarse', 'afeitarse', ['бриться'], 48, {
    refl: 'afeitar',
    forms: forms(['afeito', 'afeitas', 'afeita', 'afeitamos', 'afeitáis', 'afeitan']),
    ruPast: ruPast('побрился', 'побрилась', 'побрились'),
    ruInf: 'бриться',
    ruForms: ['бреюсь', 'бреешься', 'бреется', 'бреемся', 'бреетесь', 'бреются'],
  }),

  v('v-maquillarse', 'maquillarse', ['краситься', 'наносить макияж'], 48, {
    refl: 'maquillar',
    forms: forms(['maquillo', 'maquillas', 'maquilla', 'maquillamos', 'maquilláis', 'maquillan']),
    ruPast: ruPast('красился', 'красилась', 'красились'),
    ruInf: 'краситься',
    ruForms: ['крашусь', 'красишься', 'красится', 'красимся', 'краситесь', 'красятся'],
  }),

  // Возвратные с ЧАСТЬЮ ТЕЛА: «me cepillo los dientes» — часть тела
  // с артиклем (los), не «mis dientes»; по-русски «-ся» исчезает
  // («чищу зубы», не «чищу себе зубы»). Русские формы — переходные
  // (часть тела всегда рядом): ruForms нужны шаблону t-refl-body
  v('v-cepillarse', 'cepillarse', ['чистить зубы', 'чистить щёткой'], 48, {
    refl: 'cepillar',
    forms: forms(['cepillo', 'cepillas', 'cepilla', 'cepillamos', 'cepilláis', 'cepillan']),
    ruPast: ruPast('чистил', 'чистила', 'чистили'),
    ruInf: 'чистить зубы',
    ruForms: ['чищу', 'чистишь', 'чистит', 'чистим', 'чистите', 'чистят'],
  }, { ruHint: 'me cepillo los dientes — я чищу зубы: los dientes с артиклем, не «mis dientes»' }),

  v('v-lavarse', 'lavarse', ['мыть (руки, лицо)', 'умываться'], 48, {
    refl: 'lavar',
    forms: forms(['lavo', 'lavas', 'lava', 'lavamos', 'laváis', 'lavan']),
    ruPast: ruPast('мыл', 'мыла', 'мыли'),
    ruInf: 'мыть',
    ruForms: ['мою', 'моешь', 'моет', 'моем', 'моете', 'моют'],
  }, { ruHint: 'me lavo las manos — я мою руки: «себя» уже в частице me, по-русски не повторяем' }),
]
