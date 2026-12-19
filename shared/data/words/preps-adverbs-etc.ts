// ============================================================
// shared/data/words/preps-adverbs-etc.ts
// Предлоги, наречия, вопросительные слова, союзы, числительные,
// конструкции (hay, ir a + инфинитив...).
// ============================================================

import type { Word } from '../../types'
import { adv, conj, cstr, num, prep, qw } from './helpers'

/** Предлоги (уроки 17–18). nounClasses — с чем предлог образует фразы */
export const PREPOSITIONS: Word[] = [
  // a — только направление к МЕСТУ: «voy a la escuela», «llego al trabajo».
  // С лицами личное «a» строят шаблоны PERSON_VERBS («veo a mi madre»);
  // «llego al padre» → «приезжаю папу» — не говорят (жалоба пользователя)
  prep('prep-a', 'a', ['в (куда?)', 'к', 'на'], 17, ['place']),
  prep('prep-de', 'de', ['из', 'от', 'с (обозначает принадлежность)'], 17, ['place', 'thing', 'food', 'drink', 'abstract', 'family', 'person']),
  prep('prep-en', 'en', ['в (где?)', 'на'], 17, ['place']),
  prep('prep-con', 'con', ['с', 'со'], 17, ['person', 'family', 'animal', 'thing']),
  prep('prep-para', 'para', ['для', 'чтобы'], 17, ['place', 'person', 'family', 'abstract']),
  prep('prep-por', 'por', ['по', 'через', 'за'], 17, ['place', 'abstract']),
  prep('prep-sin', 'sin', ['без'], 17, ['thing', 'food', 'drink', 'abstract']),
  prep('prep-sobre', 'sobre', ['о', 'на (поверхности)'], 17, ['abstract', 'thing']),
  prep('prep-entre', 'entre', ['между'], 17, ['place']),
  prep('prep-desde', 'desde', ['от', 'с (начало пути)'], 17, ['place']),
  prep('prep-hasta', 'hasta', ['до', 'до (конца пути)'], 17, ['place']),
  prep('prep-antes-de', 'antes de', ['до (чего-то), перед'], 18, ['abstract', 'thing', 'food']),
  prep('prep-despues-de', 'después de', ['после'], 18, ['abstract', 'thing', 'food']),
  prep('prep-cerca-de', 'cerca de', ['около', 'рядом с'], 18, ['place']),
  prep('prep-lejos-de', 'lejos de', ['далеко от'], 18, ['place']),
]

/** Наречия (уроки 19–20) */
export const ADVERBS: Word[] = [
  adv('adv-no', 'no', ['не', 'нет'], 3, { preVerb: true }, {
    ruHint: 'Отрицание ставится ПЕРЕД глаголом: No hablo español',
  }),
  adv('adv-aqui', 'aquí', ['здесь'], 19, { place: true }),
  adv('adv-alli', 'allí', ['там'], 19, { place: true }),
  adv('adv-ahora', 'ahora', ['сейчас'], 19, { preVerb: true }),
  adv('adv-hoy', 'hoy', ['сегодня'], 19, {}),
  adv('adv-manana', 'mañana', ['завтра'], 19, {}),
  adv('adv-ayer', 'ayer', ['вчера'], 19, {}),
  adv('adv-siempre', 'siempre', ['всегда'], 19, { preVerb: true }),
  adv('adv-nunca', 'nunca', ['никогда'], 19, { preVerb: true }, {
    ruHint: 'В испанском двойное отрицание: Nunca hablo ruso',
  }),
  adv('adv-tambien', 'también', ['тоже', 'также'], 19, { preVerb: true }),
  adv('adv-tampoco', 'tampoco', ['тоже не'], 19, { preVerb: true }, {
    ruHint: 'No hablo inglés y tú tampoco — я не говорю по-английски и ты тоже',
  }),
  adv('adv-muy', 'muy', ['очень'], 19, {}),
  adv('adv-bien', 'bien', ['хорошо'], 19, {}),
  adv('adv-mal', 'mal', ['плохо'], 19, {}),
  adv('adv-ya', 'ya', ['уже'], 20, { preVerb: true }),
  adv('adv-todavia', 'todavía', ['ещё', 'всё ещё'], 20, { preVerb: true }),
  adv('adv-casi', 'casi', ['почти'], 20, { preVerb: true }),
  adv('adv-apenas', 'apenas', ['едва', 'чуть-чуть'], 20, { preVerb: true }),
  adv('adv-juntos', 'juntos', ['вместе'], 20, {}),
  adv('adv-despacio', 'despacio', ['медленно'], 20, {}),
  adv('adv-rapido', 'rápido', ['быстро'], 20, {}),
  adv('adv-temprano', 'temprano', ['рано'], 20, {}),
  adv('adv-tarde', 'tarde', ['поздно'], 20, {}),
  adv('adv-mas', 'más', ['больше', 'более'], 20, {}),

  // --- A2, урок 43: сравнения (менее; més-que в шаблоне сравнения) ---
  adv('adv-menos', 'menos', ['меньше', 'менее'], 43, {}),

  // --- A2, урок 40: маркеры прошедшего времени (Pretérito indefinido).
  // Многословные испанские формы — одна плитка: «la semana pasada»
  // двигается как одно слово. ТОЛЬКО в шаблонах прошедшего времени:
  // в наречные оси настоящего времени не входят
  adv('adv-anoche', 'anoche', ['вчера ночью', 'вчера вечером'], 40, {}, {
    ruHint: 'Anoche trabajé — Вчера ночью я работал',
  }),
  adv('adv-semana-pasada', 'la semana pasada', ['на прошлой неделе'], 40, {}, {
    ruHint: 'La semana pasada descansé — На прошлой неделе я отдыхал',
  }),
  adv('adv-mes-pasado', 'el mes pasado', ['в прошлом месяце'], 40, {}),
  adv('adv-ano-pasado', 'el año pasado', ['в прошлом году'], 40, {}),

  // --- A2, урок 74 (P4): маркеры perfecto compuesto — недавнее
  // прошлое («сегодня», «уже», «на этой неделе», «сегодня утром»).
  // ТОЛЬКО в шаблонах перфекта: в наречные оси не входят
  adv('adv-esta-semana', 'esta semana', ['на этой неделе'], 74, {}, {
    ruHint: 'Esta semana he trabajado mucho — На этой неделе я много работал',
  }),
  adv('adv-esta-manana', 'esta mañana', ['сегодня утром'], 74, {}, {
    ruHint: 'Esta mañana he comido temprano — Сегодня утром я поел рано',
  }),

  // --- A2, волна 7 (урок 80): «три прошедших» — выбор времени по
  // маркеру. el otro día — маркер indefinido (отрезок закрыт, но
  // недавно — как ayer, la semana pasada); todavía no — маркер
  // перфекта-отрицания («результата до сих пор нет» — он живёт в
  // своём шаблоне «Todavía no he comido»: в общую ось маркеров
  // не входит, утверждение «Todavía he comido» не говорят)
  adv('adv-otro-dia', 'el otro día', ['на днях'], 80, {}, {
    ruHint: 'El otro día trabajé — На днях я работал',
  }),
  adv('adv-todavia-no', 'todavía no', ['ещё не'], 80, { preVerb: true }, {
    ruHint: 'Todavía no he comido — Я ещё не ел',
  }),

  // --- A2, урок 48: части дня (возвратные глаголы, мой день).
  // Многословные — одна плитка, ТОЛЬКО в шаблонах дня:
  // в общие наречные оси настоящего времени не входят
  adv('adv-por-manana', 'por la mañana', ['утром'], 48, {}, {
    ruHint: 'Me ducho por la mañana — Я моюсь по утрам (утром)',
  }),
  adv('adv-por-tarde', 'por la tarde', ['днём', 'вечером (до темноты)'], 48, {}, {
    ruHint: 'por la tarde — после обеда, до ~20:00',
  }),
  adv('adv-por-noche', 'por la noche', ['вечером', 'ночью'], 48, {}, {
    ruHint: 'por la noche — после ужина, вечером/ночью',
  }),

  // --- A2, урок 49: маркеры Pretérito imperfecto — привычное, повторявшееся.
  // Противопоставление маркеров: «вчера» → trabajé (indefinido),
  // «раньше/обычно/каждый день» → trabajaba (imperfecto)
  adv('adv-antes', 'antes', ['раньше', 'прежде'], 49, {}, {
    ruHint: 'Antes yo trabajaba en una escuela — Раньше я работал в школе',
  }),
  adv('adv-normalmente', 'normalmente', ['обычно'], 49, {}),
  adv('adv-todos-los-dias', 'todos los días', ['каждый день'], 49, {}),

  // --- A2, урок 50: маркеры Futuro simple — планы.
  // «Завтра» (adv-manana) уже есть в A1, поэтому гейт шаблона — esta noche
  adv('adv-esta-noche', 'esta noche', ['сегодня вечером'], 50, {}, {
    ruHint: 'Esta noche comeré pizza — Сегодня вечером я съем пиццу',
  }),
  adv('adv-pronto', 'pronto', ['скоро'], 50, {}),

  // --- A2, урок 75: маркер контраста двух прошедших. de niño —
  // классический маркер imperfecto («в детстве» = длилось/повторялось):
  // De niño yo jugaba — В детстве я играл. ТОЛЬКО в оси imperfecto —
  // в наречные оси настоящего не входит
  adv('adv-de-nino', 'de niño', ['в детстве'], 75, {}, {
    ruHint: 'De niño yo jugaba en la calle — В детстве я играл на улице',
  }),
]

/** Вопросительные слова (урок 21) */
export const QUESTIONS: Word[] = [
  qw('qw-que', 'qué', ['что', 'какой'], 21),
  qw('qw-quien', 'quién', ['кто'], 21, { esAlt: ['quiénes'] }),
  qw('qw-donde', 'dónde', ['где', 'куда'], 21),
  qw('qw-como', 'cómo', ['как'], 21),
  qw('qw-cuando', 'cuándo', ['когда'], 21),
  qw('qw-por-que', 'por qué', ['почему'], 21),
  qw('qw-cuanto', 'cuánto', ['сколько'], 21, {
    adj: { m: 'cuánto', f: 'cuánta', mp: 'cuántos', fp: 'cuántas' },
  }),
  qw('qw-cual', 'cuál', ['который', 'какой (из)'], 21, { esAlt: ['cuáles'] }),
]

/** Союзы (урок 22) */
export const CONJUNCTIONS: Word[] = [
  conj('c-y', 'y', ['и'], 22, { esAlt: ['e'], ruHint: 'Перед словами на i-/hi- меняется на «e»: español e inglés' }),
  conj('c-o', 'o', ['или'], 22, { esAlt: ['u'], ruHint: 'Перед словами на o-/ho- меняется на «u»' }),
  conj('c-pero', 'pero', ['но'], 22),
  conj('c-porque', 'porque', ['потому что'], 22),
  conj('c-si', 'si', ['если'], 22),
  conj('c-cuando', 'cuando', ['когда (союз)'], 22),
  conj('c-que', 'que', ['что (союз)', 'чтобы'], 22),
  conj('c-aunque', 'aunque', ['хотя'], 22),
  conj('c-entonces', 'entonces', ['тогда'], 22),
  // --- A2, урок 75: союз фона для контраста двух прошедших —
  // Mientras yo trabajaba, ella llegó — Пока я работал, она приехала
  conj('c-mientras', 'mientras', ['пока (союз)'], 75, {
    ruHint: 'mientras + imperfecto — длительный фон: Mientras comía, él salió',
  }),
]

/** Числительные (урок 23: 0–10; урок 34: 11–100) */
export const NUMBERS: Word[] = [
  num('num-cero', 'cero', ['ноль'], 23),
  num('num-uno', 'uno', ['один'], 23, { ruHint: 'Перед сущ. м.р.: un libro; перед ж.р.: una casa' }),
  num('num-dos', 'dos', ['два'], 23),
  num('num-tres', 'tres', ['три'], 23),
  num('num-cuatro', 'cuatro', ['четыре'], 23),
  num('num-cinco', 'cinco', ['пять'], 23),
  num('num-seis', 'seis', ['шесть'], 23),
  num('num-siete', 'siete', ['семь'], 23),
  num('num-ocho', 'ocho', ['восемь'], 23),
  num('num-nueve', 'nueve', ['девять'], 23),
  num('num-diez', 'diez', ['десять'], 23),
  // --- Урок 34: 11–100. До 29 — одно слово; дальше десятки + y + единица:
  // treinta y cinco (35), cuarenta y dos (42) — «y» = «и»
  num('num-once', 'once', ['одиннадцать'], 34),
  num('num-doce', 'doce', ['двенадцать'], 34),
  num('num-trece', 'trece', ['тринадцать'], 34),
  num('num-catorce', 'catorce', ['четырнадцать'], 34),
  num('num-quince', 'quince', ['пятнадцать'], 34),
  num('num-dieciseis', 'dieciséis', ['шестнадцать'], 34),
  num('num-diecisiete', 'diecisiete', ['семнадцать'], 34),
  num('num-dieciocho', 'dieciocho', ['восемнадцать'], 34),
  num('num-diecinueve', 'diecinueve', ['девятнадцать'], 34),
  num('num-veinte', 'veinte', ['двадцать'], 34),
  num('num-veintiuno', 'veintiuno', ['двадцать один'], 34, {
    ruHint: 'Перед сущ.: veintiún libro (м.р.), veintiuna casas (ж.р.)',
  }),
  num('num-veintidos', 'veintidós', ['двадцать два'], 34),
  num('num-veintitres', 'veintitrés', ['двадцать три'], 34),
  num('num-veinticuatro', 'veinticuatro', ['двадцать четыре'], 34),
  num('num-veinticinco', 'veinticinco', ['двадцать пять'], 34),
  num('num-veintiseis', 'veintiséis', ['двадцать шесть'], 34),
  num('num-veintisiete', 'veintisiete', ['двадцать семь'], 34),
  num('num-veintiocho', 'veintiocho', ['двадцать восемь'], 34),
  num('num-veintinueve', 'veintinueve', ['двадцать девять'], 34),
  num('num-treinta', 'treinta', ['тридцать'], 34, {
    ruHint: '36 = treinta y seis — десяток + «y» + единица',
  }),
  num('num-cuarenta', 'cuarenta', ['сорок'], 34),
  num('num-cincuenta', 'cincuenta', ['пятьдесят'], 34),
  num('num-sesenta', 'sesenta', ['шестьдесят'], 34),
  num('num-setenta', 'setenta', ['семьдесят'], 34),
  num('num-ochenta', 'ochenta', ['восемьдесят'], 34),
  num('num-noventa', 'noventa', ['девяносто'], 34),
  num('num-cien', 'cien', ['сто'], 34, { ruHint: 'cien libros — сто книг; 100+ — cientos (не в A1)' }),
  // --- Урок 47 (A2): сотни и тысяча. Существительное после сотен —
  // «doscientos libros» (м.р.) / «doscientas casas» (ж.р.) — в шаблонах
  // сотни согласуются флексией numCompForm
  num('num-doscientos', 'doscientos', ['двести'], 47),
  num('num-trescientos', 'trescientos', ['триста'], 47),
  num('num-cuatrocientos', 'cuatrocientos', ['четыреста'], 47),
  num('num-quinientos', 'quinientos', ['пятьсот'], 47),
  num('num-seiscientos', 'seiscientos', ['шестьсот'], 47),
  num('num-setecientos', 'setecientos', ['семьсот'], 47),
  num('num-ochocientos', 'ochocientos', ['восемьсот'], 47),
  num('num-novecientos', 'novecientos', ['девятьсот'], 47),
  num('num-mil', 'mil', ['тысяча'], 47, { ruHint: 'mil pesos — тысяча песо (без «un»: mil, не «un mil»)' }),
  num('num-millon', 'un millón', ['миллион'], 47, { ruHint: 'un millón de libros — миллион книг (с «de»)' }),
]

/** Конструкции (урок 26) — «кирпичи» для фраз */
export const CONSTRUCTIONS: Word[] = [
  cstr('cstr-hay', 'hay', ['есть (имеется)'], 26, {
    pattern: 'noun',
    ru: 'hay + сущ.: Hay una mesa — Есть стол (безличная форма haber)',
  }),
  cstr('cstr-hay-que', 'hay que', ['надо', 'нужно'], 26, {
    pattern: 'inf',
    ru: 'hay que + инфинитив: Hay que trabajar — Надо работать',
  }),
  cstr('cstr-ir-a', 'ir a', ['собираться (сделать)'], 26, {
    pattern: 'inf',
    ru: 'ir a + инфинитив — будущее действие: Voy a comer — Я поем',
  }),
  cstr('cstr-tener-que', 'tener que', ['быть должным'], 26, {
    pattern: 'inf',
    ru: 'tener que + инфинитив: Tengo que trabajar — Я должен работать',
  }),
  cstr('cstr-acabar-de', 'acabar de', ['только что (сделать)'], 26, {
    pattern: 'inf',
    ru: 'acabar de + инфинитив: Acabo de comer — Я только что поел',
  }),
  cstr('cstr-hace-tiempo', 'hace', ['тому назад'], 26, {
    pattern: 'number-noun',
    ru: 'hace + количество времени: Hace dos años — Два года назад',
  }),
  cstr('cstr-estar-gerundio', 'estar + герундий', ['быть в процессе'], 26, {
    pattern: 'gerund',
    ru: 'estar + герундий: Estoy comiendo — Я (сейчас) ем',
  }),
  // --- Спасательные фразы (готовые «скажите так», без грамматических терминов) ---
  cstr('cstr-dame', 'dame', ['дай'], 33, {
    pattern: 'fixed',
    ru: 'Попроси нужное: Dame el teléfono — Дай телефон',
    fixedEs: 'Dame el teléfono, por favor',
    fixedRu: 'Дай телефон, пожалуйста',
  }),
  cstr('cstr-dime', 'dime', ['скажи'], 33, {
    pattern: 'fixed',
    ru: 'Попроси сказать: Dime la verdad — Скажи правду',
    fixedEs: 'Dime la verdad',
    fixedRu: 'Скажи правду',
  }),
  cstr('cstr-mira', 'mira', ['посмотри'], 33, {
    pattern: 'fixed',
    ru: 'Направь внимание: Mira la ventana — Посмотри в окно',
    fixedEs: 'Mira la ventana',
    fixedRu: 'Посмотри в окно',
  }),
  cstr('cstr-oye', 'oye', ['послушай'], 33, {
    pattern: 'fixed',
    ru: 'Начни разговор: Oye, ¿qué pasa? — Послушай, что происходит?',
    fixedEs: 'Oye, ¿qué pasa?',
    fixedRu: 'Послушай, что происходит?',
  }),
  cstr('cstr-espera', 'espera', ['подожди'], 33, {
    pattern: 'fixed',
    ru: 'Останови момент: Espera aquí — Подожди здесь',
    fixedEs: 'Espera aquí',
    fixedRu: 'Подожди здесь',
  }),
  // --- Те же просьбы на «вы» (usted): незнакомый, старший, чиновник ---
  cstr('cstr-deme', 'déme', ['дайте'], 33, {
    pattern: 'fixed',
    ru: 'Вежливо попросите нужное: Deme el teléfono — Дайте телефон',
    fixedEs: 'Deme el teléfono, por favor',
    fixedRu: 'Дайте телефон, пожалуйста',
  }),
  cstr('cstr-digame', 'dígame', ['скажите'], 33, {
    pattern: 'fixed',
    ru: 'Вежливо попросите сказать: Dígame la verdad — Скажите правду',
    fixedEs: 'Dígame la verdad',
    fixedRu: 'Скажите правду',
  }),
  cstr('cstr-mire', 'mire', ['посмотрите'], 33, {
    pattern: 'fixed',
    ru: 'Вежливо направьте внимание: Mire la ventana — Посмотрите в окно',
    fixedEs: 'Mire la ventana',
    fixedRu: 'Посмотрите в окно',
  }),
  cstr('cstr-oiga', 'oiga', ['послушайте'], 33, {
    pattern: 'fixed',
    ru: 'Вежливо начните разговор: Oiga, ¿qué pasa? — Послушайте, что происходит?',
    fixedEs: 'Oiga, ¿qué pasa?',
    fixedRu: 'Послушайте, что происходит?',
  }),
  cstr('cstr-espere', 'espere', ['подождите'], 33, {
    pattern: 'fixed',
    ru: 'Вежливо остановите момент: Espere aquí — Подождите здесь',
    fixedEs: 'Espere aquí',
    fixedRu: 'Подождите здесь',
  }),
  // --- Вежливые формы (урок 39, P4): podría/me gustaría —
  // «мягкая» просьба и желание (мини-тема Справочника ref-cortesia) ---
  cstr('cstr-podria-pagar', '¿Podría pagar?', ['можно заплатить'], 39, {
    pattern: 'fixed',
    ru: 'Вежливая просьба через podría («могли бы»): ¿Podría pagar, por favor? — Можно заплатить, пожалуйста?',
    fixedEs: '¿Podría pagar, por favor?',
    fixedRu: 'Можно заплатить, пожалуйста?',
  }),
  cstr('cstr-trae-cuenta', '¿Me trae la cuenta?', ['принесите счёт'], 39, {
    pattern: 'fixed',
    ru: 'Вежливая просьба официанту (usted): ¿Me trae la cuenta, por favor? — Принесите счёт, пожалуйста?',
    fixedEs: '¿Me trae la cuenta, por favor?',
    fixedRu: 'Принесите счёт, пожалуйста?',
  }),

  // --- Condicional (урок 77, грамматическая волна 5): podría /
  // me gustaría / debería — «мягкая» модальность «бы». Формы —
  // инфинитив + -ía (основы неправильных совпадают с futuro),
  // русское соответствие — «бы» + прошедшее (мини-темы
  // ref-condicional и ref-cortesia) ---
  cstr('cstr-podria', 'podría', ['мог бы'], 77, {
    pattern: 'inf',
    ru: 'Условное от poder: ¿Podrías ayudarme? — Не мог бы ты мне помочь? Развитие формулы урока 39 (¿Podría pagar?) до любого глагола.',
  }),
  cstr('cstr-me-gustaria', 'me gustaría', ['я хотел бы'], 77, {
    pattern: 'inf',
    ru: 'Вежливое желание: Me gustaría viajar — Я хотел бы путешествовать. Русское «хотелось бы» не зависит от рода.',
  }),
  cstr('cstr-deberia', 'debería', ['следовало бы'], 77, {
    pattern: 'inf',
    ru: 'Совет через условное: Deberías descansar — Тебе следовало бы отдохнуть. Мягче, чем «должен» (deber, урок 63).',
  }),

  // --- Imperativo II (урок 78, грамматическая волна 5): запреты
  // («наоборот»: hables, comas) и приглашение «vamos a» («давай»).
  // Формы запретов уже хранятся у глаголов урока 33 (impNeg) —
  // урок собирает их в правило. tan rápido — половина главной
  // фразы выживания «No hables tan rápido» (мини-тема
  // ref-imperativo-neg) ---
  adv('adv-tan-rapido', 'tan rápido', ['так быстро'], 78, {}),
  adv('adv-asi', 'así', ['так'], 78, {}),
  cstr('cstr-vamos-a', 'vamos a', ['давай'], 78, {
    pattern: 'inf',
    ru: 'Приглашение и план: Vamos a comer — Давай поедим. Форма «мы» конструкции ir a (урок 7) с новой задачей — не «мы будем», а «давай».',
  }),

  // --- Imperativo III (урок 79, волна 6): приглашение с направлением.
  // То же «vamos a» урока 78, но вместо инфинитива — место:
  // Vamos al cine — «Давай в кино» (мини-тема ref-imperativo-place).
  // Контракция a + el = al — русскоговорящему она не мешает, а
  // русское направление («в кино», «на пляж», «домой») уже
  // хранится у мест в ruCases.a ---
  cstr('cstr-vamos-place', 'vamos al cine', ['давай в…', 'пойдём'], 79, {
    pattern: 'noun',
    ru: 'Приглашение с направлением: Vamos al cine — Давай в кино; Vamos a la playa — Давай на пляж. «vamos a» урока 78 с местом вместо действия; a + el = al; дом — без артикля: Vamos a casa.',
  }),
]
