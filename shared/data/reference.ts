// ============================================================
// shared/data/reference.ts — Справочник: правила и шпаргалки A1–B1
// (тип уровня — общий LevelId курса: темы B1/B2 добавляются в данные
// без правки схемы).
//
// Один источник контента для страницы «Справочник» (/reference):
// тема = карточка со сводкой и блоками (текст, пункты, таблица,
// примеры es/ru). Примеры — только реальные разговорные фразы
// из слов приложения. Данные чистые (без импортов) — их читают
// и страница, и тесты.
// ============================================================

import type { LevelId } from './lessons'

/** Пример фразы: испанский + русский */
export interface RefExample {
  es: string
  ru: string
}

/** Буква алфавита: тапабельная карточка с озвучкой */
export interface RefLetter {
  /** Символ буквы («h», «ñ», «ll») */
  letter: string
  /** Название буквы («hache») — показывается в title/aria-подсказке плитки */
  name: string
  /** Озвучка названия вместо name: TTS-движки читают короткие слоги-не-слова
   *  по словарям чужих языков («be» — как англ. «би», «elle» — как франц.) */
  say?: string
  /** Короткая подсказка про звук («молчит», «к или с») */
  hint: string
  /** Слово-пример — озвучивается */
  example: string
  /** Перевод слова-примера */
  exampleTr: string
}

/** Блок темы справочника */
export type RefBlock =
  | { kind: 'text'; text: string }
  | { kind: 'points'; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'examples'; items: RefExample[] }
  | { kind: 'letters'; items: RefLetter[] }
  | { kind: 'timeline'; highlight?: import('../phrases/schema').TenseId[] }

/** Тема справочника */
export interface RefTopic {
  id: string
  title: string
  titleEs: string
  /** Уровень темы (LevelId курса) */
  level: LevelId
  /** Урок, к которому относится тема (подсказка «повторить урок N») */
  lesson?: number
  /** Однострочная сводка для карточки в сетке тем */
  summary: string
  blocks: RefBlock[]
}

// ============================================================
// АЛФАВИТ И ПРАВИЛА ЧТЕНИЯ
// ============================================================

/** Испанский алфавит (27 букв RAE + диграфы ll, rr) */
const ALPHABET: RefLetter[] = [
  { letter: 'a', name: 'a', hint: 'всегда «а»', example: 'amigo', exampleTr: 'друг' },
  { letter: 'b', name: 'be', say: 'bé', hint: 'звучит как v', example: 'bien', exampleTr: 'хорошо' },
  { letter: 'c', name: 'ce', hint: '«к», а перед e/i — «с»', example: 'casa', exampleTr: 'дом' },
  { letter: 'd', name: 'de', hint: 'как «д»', example: 'dedo', exampleTr: 'палец' },
  { letter: 'e', name: 'e', hint: 'всегда «э»', example: 'mesa', exampleTr: 'стол' },
  { letter: 'f', name: 'efe', hint: 'как «ф»', example: 'foto', exampleTr: 'фото' },
  { letter: 'g', name: 'ge', hint: '«г», а перед e/i — «х»', example: 'gato', exampleTr: 'кот' },
  { letter: 'h', name: 'hache', hint: 'молчит!', example: 'hola', exampleTr: 'привет' },
  { letter: 'i', name: 'i', hint: 'всегда «и»', example: 'chica', exampleTr: 'девочка' },
  { letter: 'j', name: 'jota', hint: 'всегда «х»', example: 'hijo', exampleTr: 'сын' },
  { letter: 'k', name: 'ka', hint: 'только заимствования', example: 'kilo', exampleTr: 'килограмм' },
  { letter: 'l', name: 'ele', hint: 'как «л»', example: 'libro', exampleTr: 'книга' },
  { letter: 'll', name: 'elle', say: 'doble ele', hint: '«й»', example: 'llave', exampleTr: 'ключ' },
  { letter: 'm', name: 'eme', hint: 'как «м»', example: 'mesa', exampleTr: 'стол' },
  { letter: 'n', name: 'ene', hint: 'как «н»', example: 'noche', exampleTr: 'ночь' },
  { letter: 'ñ', name: 'eñe', hint: '«нь» — визитка!', example: 'niño', exampleTr: 'ребёнок' },
  { letter: 'o', name: 'o', hint: 'всегда «о»', example: 'ojo', exampleTr: 'глаз' },
  { letter: 'p', name: 'pe', hint: '«п» без придыхания', example: 'perro', exampleTr: 'собака' },
  { letter: 'q', name: 'cu', hint: '«к», u молчит', example: 'queso', exampleTr: 'сыр' },
  { letter: 'r', name: 'erre', hint: '«р»', example: 'pero', exampleTr: 'но' },
  { letter: 'rr', name: 'erre doble', hint: 'раскат «ррр»', example: 'perro', exampleTr: 'пёс' },
  { letter: 's', name: 'ese', hint: 'чистое «с»', example: 'sol', exampleTr: 'солнце' },
  { letter: 't', name: 'te', hint: '«т» у зубов', example: 'tres', exampleTr: 'три' },
  { letter: 'u', name: 'u', hint: 'всегда «у»', example: 'uno', exampleTr: 'один' },
  { letter: 'v', name: 'uve', hint: 'звучит как b!', example: 'vino', exampleTr: 'вино' },
  { letter: 'w', name: 'uve doble', hint: 'только иностранное', example: 'web', exampleTr: 'сайт' },
  { letter: 'x', name: 'equis', hint: '«кс», а в México — «х»', example: 'taxi', exampleTr: 'такси' },
  { letter: 'y', name: 'ye', say: 'i griega', hint: '«й» или «и»', example: 'yo', exampleTr: 'я' },
  { letter: 'z', name: 'zeta', hint: '«с» (в Испании — th)', example: 'zapato', exampleTr: 'обувь' },
]

const refAlphabet: RefTopic = {
  id: 'ref-alphabet',
  title: 'Алфавит и звуки',
  titleEs: 'El abecedario',
  level: 'a1',
  summary: '27 букв + ll/rr с озвучкой: тапни по букве — услышишь её название и слово-пример',
  blocks: [
    { kind: 'text', text: 'Испанский читается почти как пишется — главная радость для новичка. Выучите 27 букв и несколько «звуковых масок» (h, j, g, c, ll, v) — и прочитаете вслух любое слово. Тапайте по буквам: услышите название и слово-пример.' },
    { kind: 'letters', items: ALPHABET },
    { kind: 'points', items: [
      'Гласные — 5 звуков, которые никогда не меняются: a, e, i, o, u звучат одинаково в любом слове. Никаких английских «эй» и «ай»: e = «э», i = «и».',
      'Лайфхак «призрак h»: h не звучит никогда. hola = «Ола», ahora = «аОра», hijo = «Ихо». Молчит — и точка.',
      'Лайфхак «близнецы b/v»: на слух одинаковы — что-то между «б» и «в». vino и bino для испанца звучат одинаково: «бино».',
      'Лайфхак «русский х»: j, ge и gi — это наше «х»: hijo = «Ихо», gente = «ХЭНте», José = «ХоСЭ».',
      'Тильда (á é í ó ú) звук не меняет — только показывает ударение: música = «МУсика», café = «каФЭ».',
    ] },
  ],
}

const refAcentos: RefTopic = {
  id: 'ref-acentos',
  title: 'Ударение и тильды',
  titleEs: 'La tilde y el acento',
  level: 'a1',
  summary: 'два правила закрывают 90% слов: гласная/n/s → предпоследний слог, иначе → последний',
  blocks: [
    { kind: 'text', text: 'Ударение в испанском можно вычислить — в этом он дружелюбнее русского. Два правила закрывают почти все слова, а тильда — кнопка «перебить правило».' },
    {
      kind: 'table',
      head: ['Слово кончается на…', 'Ударение падает', 'Примеры'],
      rows: [
        ['гласную, n или s', 'предпоследний слог', 'casa «КАса», come «КОме», hablan «АБлан»'],
        ['согласную (кроме n, s)', 'последний слог', 'comer «комЭР», usted «усТЭД», ciudad «сьюДАД»'],
      ],
    },
    { kind: 'points', items: [
      'Видите тильду — правило отключается: ударение там, где тильда. café = «каФЭ», música = «МУсика», corazón = «кораСОН», jamás = «хаМАС».',
      'Тильда не меняет звук: é — тот же звук «э», просто под ударением. Без тильды слово не «сломается» — уедет только ударение.',
      'Лайфхак «пакет вопросов»: слова-вопросы qué, dónde, cómo, cuándo, quién всегда с тильдой — запомните их одним пакетом.',
      'Лайфхак «тренировка ушами»: тапните примеры ниже и повторяйте вслух — ударение в испанском запоминается мелодией, а не правилом.',
    ] },
    { kind: 'examples', items: [
      { es: 'Un café, por favor', ru: 'Один кофе, пожалуйста' },
      { es: '¿Dónde está el baño?', ru: 'Где туалет?' },
      { es: 'La música es mi vida', ru: 'Музыка — моя жизнь' },
    ] },
  ],
}

const refLetras: RefTopic = {
  id: 'ref-letras',
  title: 'Буквы-обманщики',
  titleEs: 'Letras tramposas',
  level: 'a1',
  summary: 'h молчит, j = «х», ce/ci = «с», qu = «к», ll = «й», v = «б» — все звуковые маски в одной таблице',
  blocks: [
    { kind: 'text', text: 'Половина букв испанского читается «как в русском», но у восьми есть маски. Вот они — все в одной таблице. Прочитайте её один раз, а дальше возвращайтесь как в шпаргалку.' },
    {
      kind: 'table',
      head: ['Пишем', 'Звучит', 'Примеры'],
      rows: [
        ['h', 'молчит', 'hola «Ола», ahora «аОра»'],
        ['j', '«х»', 'hijo «Ихо», joven «ХОвэн»'],
        ['g + e/i', '«х»', 'gente «ХЭНте», gimnasio «химНАсио»'],
        ['g + a/o/u', '«г»', 'gato «ГАто», gusta «ГУста»'],
        ['gu + e/i', '«г» (u молчит)', 'guitarra «гиТАрра», guerra «ГЭРра»'],
        ['gü + e/i', '«гв»', 'pingüino «пинГИно»'],
        ['qu + e/i', '«к» (u молчит)', 'que «кэ», queso «КЭсо»'],
        ['c + e/i', '«с» (Лат. Америка)', 'cena «СЭна», cine «СИне»'],
        ['c + a/o/u', '«к»', 'casa «КАса», color «колОР»'],
        ['z', '«с» (Лат. Америка)', 'zapato «саПАто»'],
        ['ll', '«й»', 'llave «ЙАве», calle «КАйе»'],
        ['v', '«б» (как b)', 'vino «БИно» = bino'],
        ['x', '«кс», иногда «х»', 'taxi «ТАкси», México «МЕхико»'],
      ],
    },
    { kind: 'points', items: [
      'Лайфхак «гений = хенте»: запомните одно слово gente («ХЭНте») — и правило g+e/i само всплывёт в голове.',
      'ch, ll, rr — официально уже не буквы (с 2010 это диграфы), но звучат по-старому: ch = «ч» (chico), ll = «й» (llave), rr — раскат «ррр» (perro).',
      'Лайфхак «раскат по позиции»: одиночная r в начале слова или после n/l/s звучит как rr: rojo = «РРОхо», alrededor = «альРРэдэДОР».',
      'Мы учим латиноамериканское произношение: z и c+e/i = «с». В Испании это английское th (thin): zapato = «(th)апАто».',
    ] },
    { kind: 'examples', items: [
      { es: 'Hasta luego', ru: 'До скорого' },
      { es: 'Gracias, señora', ru: 'Спасибо, сеньора' },
      { es: 'Mi hermana llama a su hijo', ru: 'Моя сестра зовёт своего сына' },
    ] },
  ],
}

const refDiptongos: RefTopic = {
  id: 'ref-diptongos',
  title: 'Дифтонги: два гласных — один слог',
  titleEs: 'Los diptongos',
  level: 'a2',
  summary: 'ai = «ай», ue = «уэ»: гласные склеиваются в один слог, ударение на сильную',
  blocks: [
    { kind: 'text', text: 'Когда две гласные стоят рядом, они склеиваются в один слог — дифтонг. Сильные гласные (a, e, o) держат ударение, слабые (i, u) примыкают к ним.' },
    {
      kind: 'table',
      head: ['Сочетание', 'Звук', 'Примеры'],
      rows: [
        ['ai / ay', '«ай»', 'aire «АЙре», hay «ай»'],
        ['au', '«ау»', 'auto «АУто»'],
        ['ei', '«эй»', 'seis «сэйс»'],
        ['eu', '«эу»', 'Europa «эуРОпа»'],
        ['ia', '«йа»', 'piano «ПЬАно»'],
        ['ie', '«йэ»', 'bien «бьен»'],
        ['io', '«йо»', 'radio «РАдио»'],
        ['oi / oy', '«ой»', 'hoy «ой»'],
        ['ua', '«уа»', 'cuatro «КУАтро»'],
        ['ue', '«уэ»', 'bueno «БУэно»'],
      ],
    },
    { kind: 'points', items: [
      'Лайфхак «правило бумеранга»: если тильда стоит на слабой гласной (í, ú) — дифтонг разбивается на два слога: día = «ДИ-а», país = «па-ИС», baúl = «ба-УЛЬ».',
      'ü — самый редкий знак: две точки возвращают «у» силу после g: pingüino = «пин-ГИ-но».',
      'Buenos días = «БУЭнос ДИас» — два дифтонга в одном приветствии. Идеальная тренировка.',
    ] },
    { kind: 'examples', items: [
      { es: 'Buenos días, ¿qué tal?', ru: 'Добрый день, как дела?' },
      { es: 'Hoy tengo un buen auto', ru: 'Сегодня у меня хорошая машина' },
      { es: 'Ese país es muy pequeño', ru: 'Эта страна очень маленькая' },
    ] },
  ],
}

// ============================================================
// УРОВЕНЬ A1
// ============================================================

const refArticulos: RefTopic = {
  id: 'ref-articulos',
  title: 'Артикли и род',
  titleEs: 'Los artículos y el género',
  level: 'a1',
  lesson: 2,
  summary: 'el/la/un/una: почему la mano, el día, el agua — и как угадать род',
  blocks: [
    { kind: 'text', text: 'У каждого испанского существительного есть род — мужской (el) или женский (la). Род нужно запоминать вместе со словом: в приложении он всегда показан в скобках — (el) libro, (la) mesa.' },
    {
      kind: 'table',
      head: ['Род и число', 'Определённый («этот»)', 'Неопределённый («какой-то»)', 'Русский пример'],
      rows: [
        ['м.р. ед.ч.', 'el libro', 'un libro', 'книга / (какая-то) книга'],
        ['ж.р. ед.ч.', 'la mesa', 'una mesa', 'стол / (какой-то) стол'],
        ['м.р. мн.ч.', 'los libros', 'unos libros', 'книги / (какие-то) книги'],
        ['ж.р. мн.ч.', 'las mesas', 'unas mesas', 'столы / (какие-то) столы'],
      ],
    },
    { kind: 'points', items: [
      'Чаще всего род виден по окончанию: -o → мужской (el gato), -a → женский (la gata).',
      'Но есть «перевёртыши»: el día (день), la mano (рука), la foto (фотография), la moto (мотоцикл), el problema, el idioma.',
      '-ma/-ión обычно мужской: el clima, el sistema, el avión, el camión — но la razón.',
      'Слова на -e и согласный — учим с артиклем: el nombre, la clase, el café, la ciudad.',
      'Если слово начинается с ударной a- и женское — берём el: el agua (холодная вода = el agua fría). Во мн.ч. — las: las aguas.',
    ] },
    { kind: 'points', items: [
      'Перед родными людьми (padre, hermana, María) неопределённый артикль не ставят: «(какая-то) сестра» — не говорят, просто hermana.',
      'В отрицаниях «нет/не имею» артикль отпадает: No tengo coche — У меня нет машины.',
    ] },
    { kind: 'examples', items: [
      { es: 'El agua está fría', ru: 'Вода холодная' },
      { es: 'Tengo una pregunta', ru: 'У меня есть (один) вопрос' },
      { es: 'No tengo coche', ru: 'У меня нет машины' },
    ] },
  ],
}

const refPlural: RefTopic = {
  id: 'ref-plural',
  title: 'Множественное число',
  titleEs: 'El plural',
  level: 'a1',
  lesson: 2,
  summary: 'гласная + s, согласная + es, -z → -ces: libro→libros, ciudad→ciudades, lápiz→lápices',
  blocks: [
    {
      kind: 'table',
      head: ['Окончание ед.ч.', 'Правило', 'Пример', 'Мн.ч.'],
      rows: [
        ['гласная', '+ s', 'libro, casa', 'libros, casas'],
        ['согласная', '+ es', 'ciudad, profesor', 'ciudades, profesores'],
        ['-z', '→ -ces', 'lápiz, pez', 'lápices, peces'],
      ],
    },
    { kind: 'points', items: [
      'Артикль меняется вместе с числом: el libro → los libros, un libro → unos libros.',
      'Прилагательное согласуется: la casa grande → las casas grandes.',
      'Русские слова, которые только во мн.ч. (деньги, люди), в испанском обычные: dinero, gente.',
    ] },
    { kind: 'examples', items: [
      { es: 'Tengo dos hermanos', ru: 'У меня есть два брата' },
      { es: 'Las casas son grandes', ru: 'Дома большие' },
    ] },
  ],
}

const refPronombres: RefTopic = {
  id: 'ref-pronombres',
  title: 'Личные местоимения',
  titleEs: 'Los pronombres personales',
  level: 'a1',
  lesson: 1,
  summary: 'yo, tú, usted, nosotros, ustedes: латиноамериканский набор из пяти форм и когда местоимение можно опустить',
  blocks: [
    {
      kind: 'table',
      head: ['Испанский', 'Русский', 'Пояснение'],
      rows: [
        ['yo', 'я', '—'],
        ['tú', 'ты', 'неформальное общение'],
        ['usted', 'Вы (вежл.)', 'форма глагола — как он: usted habla'],
        ['él / ella', 'он / она', '—'],
        ['nosotros', 'мы', '—'],
        ['ustedes', 'вы (мн.ч.)', 'форма глагола — как они: ustedes hablan'],
        ['ellos / ellas', 'они', '—'],
      ],
    },
    { kind: 'points', items: [
      'Форма глагола уже показывает лицо, поэтому yo/tú обычно опускают: (Yo) trabajo, (Tú) hablas español.',
      'Вежливое «Вы» = usted, но глагол в 3-м лице ед.ч.: ¿Usted habla español? — Вы говорите по-испански?',
      '«Вы» ко многим = ustedes + 3-е лицо мн.ч.: ¿Ustedes son maestros?',
      'В русском вежливое «Вы» требует большой буквы — в испанском usted пишется с маленькой.',
    ] },
    { kind: 'examples', items: [
      { es: '¿Usted habla español?', ru: 'Вы говорите по-испански?' },
      { es: 'Nosotros vivimos aquí', ru: 'Мы живём здесь' },
    ] },
  ],
}

const refSerEstar: RefTopic = {
  id: 'ref-ser-estar',
  title: 'Ser vs Estar',
  titleEs: 'Ser y estar',
  level: 'a1',
  lesson: 1,
  summary: 'ser — постоянный признак, estar — место и состояние: Soy maestro, pero hoy estoy cansado',
  blocks: [
    {
      kind: 'table',
      head: ['Лицо', 'ser (быть — признак)', 'estar (быть — состояние/место)'],
      rows: [
        ['yo', 'soy', 'estoy'],
        ['tú', 'eres', 'estás'],
        ['él/ella/usted', 'es', 'está'],
        ['nosotros', 'somos', 'estamos'],
        ['ustedes/ellos', 'son', 'están'],
      ],
    },
    { kind: 'points', items: [
      'ser — то, что человек/предмет ЕСТЬ по жизни: профессия, национальность, характер, материал, цена: Soy ruso, es maestro, la mesa es de madera.',
      'estar — ГДЕ и В КАКОМ СОСТОЯНИИ: estoy en casa, está aquí.',
      'Состояние, которое изменилось (устал, болен, грустен) — estar: Estoy cansado, la sopa está fría.',
      'Погода: Hace frío (букв. «делает холод» — без ser/estar), Está nublado (облачно) — estar для того, как выглядит небо прямо сейчас.',
    ] },
    { kind: 'examples', items: [
      { es: 'Soy maestro', ru: 'Я учитель' },
      { es: 'Estoy en la cocina', ru: 'Я на кухне' },
      { es: 'Estoy cansado', ru: 'Я усталый' },
      { es: 'La sopa está caliente', ru: 'Суп горячий (сейчас)' },
    ] },
  ],
}

const refPresente: RefTopic = {
  id: 'ref-presente',
  title: 'Настоящее время',
  titleEs: 'El presente',
  level: 'a1',
  lesson: 4,
  summary: 'три спряжения -ar/-er/-ir + главные неправильные: soy, tengo, voy, hago, salgo',
  blocks: [
    // Цветовая линия времени (сводный план): все времена — одна шкала,
    // подсвечено время темы
    { kind: 'timeline', highlight: ['presente'] },
    {
      kind: 'table',
      head: ['Лицо', '-ar (hablar)', '-er (comer)', '-ir (vivir)'],
      rows: [
        ['yo', 'hablo', 'como', 'vivo'],
        ['tú', 'hablas', 'comes', 'vives'],
        ['él/ella/usted', 'habla', 'come', 'vive'],
        ['nosotros', 'hablamos', 'comemos', 'vivimos'],
        ['ustedes/ellos', 'hablan', 'comen', 'viven'],
      ],
    },
    { kind: 'text', text: 'Неправильные глаголы — самые нужные в разговоре. Их формы из словаря приложения:' },
    {
      kind: 'table',
      head: ['глагол', 'yo', 'tú', 'él/usted', 'ustedes'],
      rows: [
        ['ser', 'soy', 'eres', 'es', 'son'],
        ['estar', 'estoy', 'estás', 'está', 'están'],
        ['ir', 'voy', 'vas', 'va', 'van'],
        ['tener', 'tengo', 'tienes', 'tiene', 'tienen'],
        ['hacer', 'hago', 'haces', 'hace', 'hacen'],
        ['poder', 'puedo', 'puedes', 'puede', 'pueden'],
        ['querer', 'quiero', 'quieres', 'quiere', 'quieren'],
        ['venir', 'vengo', 'vienes', 'viene', 'vienen'],
        ['salir', 'salgo', 'sales', 'sale', 'salen'],
        ['poner', 'pongo', 'pones', 'pone', 'ponen'],
        ['decir', 'digo', 'dices', 'dice', 'dicen'],
        ['ver', 'veo', 'ves', 've', 'ven'],
        ['dar', 'doy', 'das', 'da', 'dan'],
        ['conocer', 'conozco', 'conoces', 'conoce', 'conocen'],
        ['dormir', 'duermo', 'duermes', 'duerme', 'duermen'],
      ],
    },
    { kind: 'points', items: [
      'Чередование гласной (e→ie, o→ue) в первых лицах: querer → quiero, poder → puedo, dormir → duerme.',
      'Глаголы на -go в «я»: tengo, vengo, salgo, pongo, digo, hago — их стоит выучить столбиком.',
    ] },
    { kind: 'examples', items: [
      { es: 'Hablo un poco de español', ru: 'Я немного говорю по-испански' },
      { es: 'Tengo dos hermanos', ru: 'У меня есть два брата' },
    ] },
  ],
}

const refPreguntas: RefTopic = {
  id: 'ref-preguntas',
  title: 'Вопросы',
  titleEs: 'Las preguntas',
  level: 'a1',
  lesson: 3,
  summary: 'qué, dónde, cuándo, cómo, quién, cuánto + порядок «вопрос + глагол» и ¿...?',
  blocks: [
    {
      kind: 'table',
      head: ['Слово', 'Русский', 'Пример'],
      rows: [
        ['¿Qué?', 'Что?', '¿Qué es? — Что это?'],
        ['¿Quién?', 'Кто?', '¿Quién es? — Кто это?'],
        ['¿Dónde?', 'Где?', '¿Dónde trabajas? — Где ты работаешь?'],
        ['¿Cuándo?', 'Когда?', '¿Cuándo vienes? — Когда ты придёшь?'],
        ['¿Cómo?', 'Как?', '¿Cómo estás? — Как ты?'],
        ['¿Cuánto?', 'Сколько?', '¿Cuánto cuesta? — Сколько стоит?'],
        ['¿Cuál?', 'Который/Какой?', '¿Cuál es tu nombre? — Как тебя зовут?'],
        ['¿Por qué?', 'Почему?', '¿Por qué no? — Почему нет?'],
      ],
    },
    { kind: 'points', items: [
      'Вопросительное слово ставится в начало: ¿Dónde vives? — порядок «вопрос + глагол (+ подлежащее)».',
      'Вопрос с ¿...? начинается с ¿ (вопросительный знак открывает фразу).',
      'Да/нет-вопросы строит интонация: ¿Trabajas aquí? — Ты работаешь здесь? Порядок слов как в утверждении.',
      'por qué = «почему», porque = «потому что», pero = «но».',
      'cuánto с существительным согласуется: ¿Cuántos años tienes? — Сколько тебе лет?',
    ] },
    { kind: 'examples', items: [
      { es: '¿Qué es esto?', ru: 'Что это такое?' },
      { es: '¿Dónde está el baño?', ru: 'Где туалет?' },
    ] },
  ],
}

const refPosesivos: RefTopic = {
  id: 'ref-posesivos',
  title: 'Притяжательные и указательные',
  titleEs: 'Posesivos y demostrativos',
  level: 'a1',
  lesson: 9,
  summary: 'mi/tu/su + este/ese/aquel: одна форма на всех владельцев и «свой» по-испански',
  blocks: [
    {
      kind: 'table',
      head: ['Испанский', 'Русский', 'Пример'],
      rows: [
        ['mi / mis', 'мой / мои', 'mi casa — мой дом'],
        ['tu / tus', 'твой / твои', 'tu libro — твоя книга'],
        ['su / sus', 'его, её, их, Ваш / —и', 'su coche — его/её/их машина'],
        ['nuestro/-a/-os/-as', 'наш / наши', 'nuestra escuela'],
      ],
    },
    { kind: 'points', items: [
      'su = «его», «её», «их» и вежливое «Ваш» — из-за этого частая двусмысленность: если непонятно, уточняют словом de él/de ella.',
      'mi/tu/su не меняются по роду (mi padre, mi madre), но меняются по числу: mis libros, tus cosas.',
      '«свой» в испанском отдельного слова нет: «Он читает свою книгу» = Él lee su libro.',
      'указательные: este (этот, рядом со мной), ese (этот, рядом с тобой), aquel (тот, далеко).',
    ] },
    {
      kind: 'table',
      head: ['Расстояние', 'м.р. ед.ч.', 'ж.р. ед.ч.', 'мн.ч.'],
      rows: [
        ['этот', 'este', 'esta', 'estos / estas'],
        ['этот (у тебя)', 'ese', 'esa', 'esos / esas'],
        ['тот (далеко)', 'aquel', 'aquella', 'aquellos / aquellas'],
      ],
    },
    { kind: 'examples', items: [
      { es: 'Mi hermana habla español', ru: 'Моя сестра говорит по-испански' },
      { es: 'Este libro es nuevo', ru: 'Эта книга новая' },
    ] },
  ],
}

const refGustar: RefTopic = {
  id: 'ref-gustar',
  title: 'Gustar: мне нравится',
  titleEs: 'El verbo gustar',
  level: 'a1',
  lesson: 7,
  summary: 'me gusta el café / me gustan los libros: согласуется ВЕЩЬ, а не «я»',
  blocks: [
    {
      kind: 'table',
      head: ['Испанский', 'Русский'],
      rows: [
        ['Me gusta el café', 'Мне нравится кофе (одна вещь)'],
        ['Me gustan los libros', 'Мне нравятся книги (много)'],
        ['Me gusta hablar español', 'Мне нравится говорить по-испански'],
        ['¿Te gusta la música?', 'Тебе нравится музыка?'],
        ['No me gusta el frío', 'Мне не нравится холод'],
      ],
    },
    { kind: 'points', items: [
      'Логика испанского: «кофе нравится мне». Поэтому меняется не «я», а форма глагола: gusta (ед.ч.) / gustan (мн.ч.).',
      'Кому: me (мне), te (тебе), le (ему/ей), nos (нам), les (им).',
      'С едой/вещами во мн.ч. — gustan: Me gustan las manzanas.',
      'усиление: me encanta = «мне очень нравится», no me gusta nada = «совсем не нравится».',
      'Болезнь/боль так же: Me duele la cabeza — «мне болит голова» (голова болит мне).',
    ] },
    { kind: 'examples', items: [
      { es: 'Me gusta la música', ru: 'Мне нравится музыка' },
      { es: 'Me gustan los libros nuevos', ru: 'Мне нравятся новые книги' },
    ] },
  ],
}

const refHay: RefTopic = {
  id: 'ref-hay',
  title: 'Hay: есть / имеется',
  titleEs: 'Hay',
  level: 'a1',
  lesson: 26,
  summary: 'hay una mesa / no hay mesa: одна форма на все числа и особое «нет» в русском',
  blocks: [
    { kind: 'text', text: 'hay — неизменяемая форма (от haber): «есть», «имеется». Работает и с единственным, и с множественным числом: Hay una mesa — Hay dos mesas.' },
    { kind: 'points', items: [
      'Неопределённость обязательна: говорят Hay un teléfono (есть какой-то телефон), а не «Hay el teléfono».',
      'В отрицании артикль отпадает: No hay teléfono — Телефона нет. Русский при этом ставит родительный: «нет стола», «нет воды».',
      'Вопрос: ¿Hay wifi? — Есть вай-фай?',
      'С местом: Hay un problema en la casa — В доме есть проблема.',
      'Не путать с «есть/кушать»: comer — кушать, hay — «имеется». В приложении фраза «здесь есть хлеб» = hay, потому что «есть»-кушать звучало бы двусмысленно.',
    ] },
    { kind: 'examples', items: [
      { es: 'Hay una mesa en la cocina', ru: 'На кухне есть стол' },
      { es: 'No hay agua', ru: 'Нет воды' },
      { es: '¿Hay wifi aquí?', ru: 'Здесь есть вай-фай?' },
    ] },
  ],
}

const refTener: RefTopic = {
  id: 'ref-tener',
  title: 'Tener: иметь, возраст, должен',
  titleEs: 'El verbo tener',
  level: 'a1',
  lesson: 6,
  summary: 'tengo dos hermanos, tengo 30 años, tengo que trabajar — три главные роли',
  blocks: [
    {
      kind: 'table',
      head: ['Лицо', 'форма', 'Пример'],
      rows: [
        ['yo', 'tengo', 'Tengo un coche'],
        ['tú', 'tienes', '¿Tienes hora?'],
        ['él/ella/usted', 'tiene', 'Tiene 30 años'],
        ['nosotros', 'tenemos', 'Tenemos tiempo'],
        ['ustedes/ellos', 'tienen', 'Tienen dos hijos'],
      ],
    },
    { kind: 'points', items: [
      'Возраст — tener, а не ser: Tengo 30 años (букв. «я имею 30 лет»), не «soy 30».',
      'Долженствование: tener que + инфинитив = «надо/должен»: Tengo que trabajar — Мне надо работать.',
      '«У меня есть …» — именно tener: No tengo dinero — У меня нет денег.',
      'Русское «мне нужно» может быть и «necesito»: Necesito agua — Мне нужна вода.',
    ] },
    { kind: 'examples', items: [
      { es: 'Tengo dos hermanos', ru: 'У меня есть два брата' },
      { es: 'Tengo que estudiar hoy', ru: 'Мне надо учиться сегодня' },
    ] },
  ],
}

const refPreposiciones: RefTopic = {
  id: 'ref-preposiciones',
  title: 'Предлоги: a, de, en, con, para, por',
  titleEs: 'Las preposiciones',
  level: 'a1',
  lesson: 23,
  summary: 'al/del, «идти в» — ir a, «жить в» — vivir en: предлог закреплён за глаголом',
  blocks: [
    {
      kind: 'table',
      head: ['Предлог', 'Основные значения', 'Пример'],
      rows: [
        ['a', 'куда, кому', 'Voy a la escuela — Я иду в школу'],
        ['de', 'откуда, чей, из', 'Soy de Rusia, el libro de Ana'],
        ['en', 'где (в/на)', 'Vivo en Moscú, estoy en casa'],
        ['con', 'с', 'Habla conmigo — Говори со мной'],
        ['para', 'для, чтобы', 'para mí — для меня'],
        ['por', 'по, из-за, за (обмен)', 'por favor, gracias por todo'],
      ],
    },
    { kind: 'points', items: [
      'Слитные формы: a + el → al (al trabajo), de + el → del (del centro).',
      '«идти в/на» = ir a, но «быть в» = estar en: Voy a la escuela, pero estoy en casa.',
      'Предлог живёт у глагола: hablar con (говорить с), depender de (зависеть от), pensar en (думать о).',
      'Личное «а» перед людьми — обязательный предлог-знак прямого дополнения: Veo a María (Я вижу Марию), но Veo la casa.',
      'con + mí/ti сливаются: conmigo (со мной), contigo (с тобой).',
    ] },
    { kind: 'examples', items: [
      { es: 'Voy al trabajo', ru: 'Я иду на работу' },
      { es: 'Veo a mi hermana', ru: 'Я вижу мою сестру' },
      { es: 'Hablo con ella', ru: 'Я говорю с ней' },
    ] },
  ],
}

const refComplementos: RefTopic = {
  id: 'ref-complementos',
  title: 'Прямое и косвенное дополнение: lo, la, le',
  titleEs: 'Los complementos lo/la/le',
  level: 'a1',
  lesson: 30,
  summary: 'Lo veo — Я его вижу; Le doy el libro — Я даю ему книгу; место — перед глаголом',
  blocks: [
    {
      kind: 'table',
      head: ['Кого/что', 'м.р.', 'ж.р.', 'мн.ч.', 'Русский'],
      rows: [
        ['прямое (кого? что?)', 'lo', 'la', 'los / las', 'его / её / их'],
        ['кому? (получатель)', 'le', 'le', 'les', 'ему / ей / им'],
      ],
    },
    { kind: 'points', items: [
      'Место — перед глаголом: Lo veo (Я его вижу), No lo conozco (Я его не знаю).',
      'С инфинитивом можно приклеить в конец: Quiero verlo = Lo quiero ver.',
      'Личное а сохраняется, если человек назван словом: Veo a mi hermano — Veo... а если заменён на lo — предлог исчезает: Lo veo.',
      'le для получателя: Le escribo una carta — Я пишу ему письмо.',
      'В отрицании no ставится перед местоимением: No lo veo — Я его не вижу.',
      'В Латинской Америке lo заменяет и «его»-человека: Lo conozco — Я его знаю.',
    ] },
    { kind: 'examples', items: [
      { es: 'Lo veo todos los días', ru: 'Я вижу его каждый день' },
      { es: '¿La conoces?', ru: 'Ты её знаешь?' },
      { es: 'No lo tengo', ru: 'У меня его нет' },
    ] },
  ],
}

const refImperativo: RefTopic = {
  id: 'ref-imperativo',
  title: 'Императив: попроси и останови',
  titleEs: 'El imperativo',
  level: 'a1',
  lesson: 33,
  summary: 'Espera, ven, mira — и как запретить: no + глагол с другой формой',
  blocks: [
    { kind: 'text', text: 'Императив — форма просьбы и приказа. Для «ты» она почти совпадает с формой «он»: hablar → habla (говори), comer → come, vivir → vive, esperar → espera. Самые нужные — неправильные:' },
    {
      kind: 'table',
      head: ['глагол', 'делай (tú)', 'запрет (no + …)', 'Русский'],
      rows: [
        ['decir', 'di', 'no digas', 'скажи / не говори'],
        ['venir', 'ven', 'no vengas', 'иди / не приходи'],
        ['hacer', 'haz', 'no hagas', 'делай / не делай'],
        ['poner', 'pon', 'no pongas', 'клади / не клади'],
        ['salir', 'sal', 'no salgas', 'выходи / не выходи'],
        ['esperar', 'espera', 'no esperes', 'жди / не жди'],
        ['hablar', 'habla', 'no hables', 'говори / не говори'],
        ['dormir', 'duerme', 'no duermas', 'спи / не спи'],
      ],
    },
    { kind: 'points' , items: [
      'Местоимения приклеиваются к утверждению: dime (скажи мне), dame (дай мне), но разделяются в запрете: no me digas (не говори мне).',
      'Смягчение — por favor в конце: Espera aquí, por favor.',
      'Вежливое «вы» (usted) использует форму на -a/-e: hable, espere, coma.',
      'Множественное «вы» — ustedes: та же форма + «-n» (hablen, esperen, coman) — именно она тренируется в «Спряженнях» на оси «Императив: вы»: форма вежливого императива совпадает с формой «они» настоящего.',
    ] },
    { kind: 'examples', items: [
      { es: 'Espera aquí, por favor', ru: 'Подожди здесь, пожалуйста' },
      { es: 'Dame un café, por favor', ru: 'Дай мне кофе, пожалуйста' },
      { es: 'No hables tan rápido', ru: 'Не говори так быстро' },
    ] },
  ],
}

const refNumerosTiempo: RefTopic = {
  id: 'ref-numeros-tiempo',
  title: 'Числа, даты, время',
  titleEs: 'Números, fechas y hora',
  level: 'a1',
  // числа 0–10 — с урока 5 (P5), 11–100 — урок 34, даты и часы — 35–37
  lesson: 5,
  summary: 'cero—cien, el lunes = в понедельник, en mayo = в мае, ¿Qué hora es?',
  blocks: [
    {
      kind: 'table',
      head: ['1–10', '11–20', '21–60', 'круглые'],
      rows: [
        ['uno', 'once', 'veintiuno', 'treinta (30)'],
        ['dos', 'doce', 'veintidós', 'cuarenta (40)'],
        ['tres', 'trece', 'veintitrés', 'cincuenta (50)'],
        ['cuatro', 'catorce', 'cuarenta y dos', 'sesenta (60)'],
        ['cinco', 'quince', 'treinta y cinco', 'cien (100)'],
      ],
    },
    { kind: 'points', items: [
      'После 20 — «десяток + y + единица»: treinta y cinco (35), cuarenta y dos (42).',
      'Дни недели: el lunes = «в понедельник», los lunes = «по понедельникам»: El lunes trabajo — В понедельник я работаю.',
      'Месяцы: en mayo = «в мае»: Mi cumpleaños es en mayo.',
      'Возраст и цены — cuánto: ¿Cuánto cuesta? — Сколько стоит? Cuesta veinte pesos.',
      'Время: ¿Qué hora es? — Es la una (1:00), Son las dos (2:00), Son las tres y media (3:30).',
    ] },
    { kind: 'examples', items: [
      { es: 'Tengo veinticinco años', ru: 'Мне двадцать пять лет' },
      { es: 'El lunes voy al médico', ru: 'В понедельник я иду к врачу' },
      { es: 'Son las dos y media', ru: 'Сейчас пол третьего' },
    ] },
  ],
}

const refAdverbios: RefTopic = {
  id: 'ref-adverbios',
  title: 'Наречия и их место',
  titleEs: 'Los adverbios',
  level: 'a1',
  lesson: 25,
  summary: 'también/tampoco, ya/todavía, siempre/nunca: до глагола или после всей фразы',
  blocks: [
    {
      kind: 'table',
      head: ['Пара', 'Русский', 'Пример'],
      rows: [
        ['también / tampoco', 'тоже / тоже НЕ', 'Yo también — Я тоже; Yo tampoco — Я тоже не'],
        ['ya / todavía', 'уже / ещё', 'Ya comí — Я уже поел; Todavía no — Ещё нет'],
        ['siempre / nunca', 'всегда / никогда', 'Siempre trabajo — Я всегда работаю'],
        ['muy / mucho', 'очень / много', 'muy bueno, trabajo mucho'],
        ['bien / mal', 'хорошо / плохо', 'Hablo bien — Я хорошо говорю'],
      ],
    },
    { kind: 'points', items: [
      'siempre, nunca, ya, todavía, también, tampoco ставятся ПЕРЕД глаголом: Nunca fumo — Я никогда не курю.',
      'Двойное отрицание — норма: No veo nada — Я ничего не вижу (букв. «не вижу ничего»).',
      'nunca может стоять в начале и тогда no не нужен: Nunca como aquí.',
      'mucho после глагола: Trabajo mucho — Я много работаю; muy перед прилагательным: muy bueno.',
    ] },
    { kind: 'examples', items: [
      { es: 'Yo tampoco hablo ruso', ru: 'Я тоже не говорю по-русски' },
      { es: 'Todavía no tengo hora', ru: 'У меня ещё нет времени' },
    ] },
  ],
}

const refAdjetivos: RefTopic = {
  id: 'ref-adjetivos',
  title: 'Прилагательные: род и место',
  titleEs: 'Los adjetivos: género y posición',
  level: 'a1',
  lesson: 17,
  summary: 'alto/alta/altos: прилагательное согласуется с существительным и стоит ПОСЛЕ него',
  blocks: [
    {
      kind: 'table',
      head: ['Тип', 'м.р.', 'ж.р.', 'мн.ч.', 'Пример'],
      rows: [
        ['-o', 'alto', 'alta', 'altos / altas', 'Eres alto — Ты высокий'],
        ['-e (одинаково)', 'grande', 'grande', 'grandes', 'La casa es grande — Дом большой'],
        ['согласный (одинаково)', 'feliz', 'feliz', 'felices', 'Estoy feliz — Я счастлив'],
      ],
    },
    { kind: 'points', items: [
      'Прилагательное стоит ПОСЛЕ существительного: un carro nuevo — новая машина (не «un nuevo carro»).',
      'Род и число меняются вместе с существительным: un carro nuevo, una casa nueva, unos carros nuevos, casas nuevas.',
      'Перед существительным в ед.ч. три прилагательные укорачиваются: bueno → buen (un buen café), malo → mal, grande → gran (una gran casa).',
      'muy стоит перед прилагательным: muy bueno — очень хороший; mucho — отдельно (mucho trabajo).',
    ] },
    { kind: 'examples', items: [
      { es: 'Eres alto', ru: 'Ты высокий' },
      { es: 'Un buen café, por favor', ru: 'Хороший кофе, пожалуйста' },
      { es: 'La casa es grande', ru: 'Дом большой' },
    ] },
  ],
}

const refEste: RefTopic = {
  id: 'ref-este',
  title: 'Указательные: este, esa',
  titleEs: 'Los demostrativos: este, ese',
  level: 'a1',
  lesson: 9,
  summary: 'este — этот (рядом со мной), ese — тот (около собеседника): род и число как у артикля',
  blocks: [
    {
      kind: 'table',
      head: ['Рядом со мной', 'Около собеседника / дальше', 'Русский'],
      rows: [
        ['este libro', 'ese libro', 'эта книга / та книга'],
        ['esta mesa', 'esa mesa', 'этот стол / тот стол'],
        ['estos libros', 'esos libros', 'эти книги / те книги'],
        ['estas mesas', 'esas mesas', 'эти столы / те столы'],
      ],
    },
    { kind: 'points', items: [
      'Указательное согласуется как артикль: род + число — este (м.р.), esta (ж.р.), estos/esas (мн.ч.).',
      'este = рядом со мной, ese = около собеседника или просто дальше.',
      'Для «совсем вон там» есть aquel/aquella — в приложении не используется, но встречается в жизни.',
      'В вопросе «Что это?» артикль не нужен: ¿Qué es esto? — Что это?',
    ] },
    { kind: 'examples', items: [
      { es: 'Este libro es nuevo', ru: 'Эта книга новая' },
      { es: 'Ese carro es nuevo', ru: 'Та машина новая' },
      { es: '¿Qué es esto?', ru: 'Что это?' },
    ] },
  ],
}

const refGerundio: RefTopic = {
  id: 'ref-gerundio',
  title: 'Прямо сейчас: estar + gerundio',
  titleEs: 'Estar + gerundio',
  level: 'a1',
  lesson: 32,
  summary: 'estoy trabajando: процесс в момент речи — -ando/-iendo, как русское «прямо сейчас»',
  blocks: [
    {
      kind: 'table',
      head: ['Инфинитив', 'Gerundio', 'Пример'],
      rows: [
        ['-ar', '-ando', 'trabajar → trabajando'],
        ['-er', '-iendo', 'comer → comiendo'],
        ['-ir', '-iendo', 'vivir → viviendo'],
        ['неправильные', 'o→u, e→i', 'dormir → durmiendo, pedir → pidiendo'],
      ],
    },
    { kind: 'points', items: [
      'Схема: estar (estoy, estás, está…) + gerundio: Estoy trabajando — Я (прямо сейчас) работаю.',
      'Обычное настоящее тоже говорит о «сейчас» (Trabajo), но gerundio подчёркивает процесс в момент речи.',
      'Gerundio не меняется по лицам и числам — меняется только estar: estamos comiendo — мы сейчас едим.',
      'Отрицание обычное: No estoy durmiendo — Я не сплю.',
    ] },
    { kind: 'examples', items: [
      { es: 'Estoy trabajando', ru: 'Я сейчас работаю' },
      { es: 'Estoy comiendo pan', ru: 'Я сейчас ем хлеб' },
      { es: 'Estoy durmiendo', ru: 'Я сплю' },
    ] },
  ],
}

const refRescate: RefTopic = {
  id: 'ref-rescate',
  title: 'Шпаргалка: спасательные фразы',
  titleEs: 'Frases de rescate',
  level: 'a1',
  lesson: 33,
  summary: 'фразы, которые держат разговор, пока словарь маленький',
  blocks: [
    { kind: 'text', text: 'Эти фразы стоит проговорить наизусть в первую неделю: они держат любой разговор, пока словарь маленький.' },
    { kind: 'examples', items: [
      { es: '¿Cómo se dice «…» en español?', ru: 'Как сказать «…» по-испански?' },
      { es: 'Más despacio, por favor', ru: 'Медленнее, пожалуйста' },
      { es: '¿Puede repetir?', ru: 'Повторите, пожалуйста' },
      { es: 'No entiendo', ru: 'Я не понимаю' },
      { es: '¿Hablas ruso?', ru: 'Ты говоришь по-русски?' },
      { es: 'Dame agua, por favor', ru: 'Дай мне воды, пожалуйста' },
      { es: 'Espera aquí', ru: 'Подожди здесь' },
      { es: 'La cuenta, por favor', ru: 'Счёт, пожалуйста' },
      { es: '¿Dónde está el baño?', ru: 'Где туалет?' },
      { es: 'Me duele la cabeza', ru: 'У меня болит голова' },
    ] },
  ],
}

// ============================================================
// УРОВЕНЬ A2
// ============================================================

const refIndefinido: RefTopic = {
  id: 'ref-indefinido',
  title: 'Прошедшее: indefinido',
  titleEs: 'Pretérito indefinido',
  level: 'a2',
  lesson: 40,
  summary: 'trabajé, comí, viví + неправильные fui, estuve, tuve: завершённое прошлое',
  blocks: [
    // Цветовая линия времени (сводный план): все времена — одна шкала,
    // подсвечено время темы
    { kind: 'timeline', highlight: ['indefinido'] },
    {
      kind: 'table',
      head: ['Лицо', '-ar (trabajar)', '-er/-ir (comer/vivir)'],
      rows: [
        ['yo', 'trabajé', 'comí / viví'],
        ['tú', 'trabajaste', 'comiste / viviste'],
        ['él/ella/usted', 'trabajó', 'comió / vivió'],
        ['nosotros', 'trabajamos', 'comimos / vivimos'],
        ['ustedes/ellos', 'trabajaron', 'comieron / vivieron'],
      ],
    },
    { kind: 'text', text: 'Главные неправильные — их формы из уроков 40–42:' },
    {
      kind: 'table',
      head: ['глагол', 'я', 'ты', 'он/она', 'они'],
      rows: [
        ['ser / ir', 'fui', 'fuiste', 'fue', 'fueron'],
        ['estar', 'estuve', 'estuviste', 'estuvo', 'estuvieron'],
        ['tener', 'tuve', 'tuviste', 'tuvo', 'tuvieron'],
        ['hacer', 'hice', 'hiciste', 'hizo', 'hicieron'],
        ['poder', 'pude', 'pudiste', 'pudo', 'pudieron'],
        ['venir', 'vine', 'viniste', 'vino', 'vinieron'],
        ['decir', 'dije', 'dijiste', 'dijo', 'dijeron'],
        ['poner', 'puse', 'pusiste', 'puso', 'pusieron'],
        ['querer', 'quise', 'quisiste', 'quiso', 'quisieron'],
        ['dormir', 'dormí', 'dormiste', 'durmió', 'durmieron'],
      ],
    },
    { kind: 'points', items: [
      'indefinido — завершённый эпизод: Вчера, ночью, в прошлом году: Ayer trabajé — Вчера я работал.',
      'ser и ir в этом времени совпадают: fui = «я был» и «я пошёл».',
      'Обратите внимание на ударения: trabajé, comió, vivieron — ударная буква ставится явно.',
      'В Латинской Америке в разговорной речи и «вчера», и «сегодня утром» чаще берут indefinido (Anoche comí); perfecto compuesto (см. отдельную тему и урок 74) — для «сегодня / на этой неделе» и более вежливой нормы.',
    ] },
    { kind: 'examples', items: [
      { es: 'Ayer trabajé en casa', ru: 'Вчера я работал дома' },
      { es: 'Anoche estuve en el centro', ru: 'Вчера ночью я был в центре' },
      { es: 'No pude dormir', ru: 'Я не смог спать' },
    ] },
  ],
}

const refComparaciones: RefTopic = {
  id: 'ref-comparaciones',
  title: 'Сравнения',
  titleEs: 'Las comparaciones',
  level: 'a2',
  lesson: 43,
  summary: 'más caro que, mejor que, peor que: четыре прилагательных со своими формами',
  blocks: [
    {
      kind: 'table',
      head: ['Испанский', 'Русский'],
      rows: [
        ['El café es más caro que el té', 'Кофе дороже чая'],
        ['Este libro es menos interesante', 'Эта книга менее интересная'],
        ['Tan caro como el té', 'такой же дорогой, как чай'],
        ['Mejor / peor', 'лучше / хуже'],
        ['Mayor / menor', 'старше / младше'],
      ],
    },
    { kind: 'points', items: [
      'Схема: más/menos + прилагательное + que + то, с чем сравниваем: más caro que el té.',
      'равенство: tan + прилагательное + como: Tan caro como.',
      'четыре нерегулярных: bueno → mejor, malo → peor, grande → mayor (о возрасте), pequeño → menor.',
      'В русском сравнение строится родительным: «дороже ЧАЯ» — в испанском после que артикль сохраняется: más caro que el té.',
    ] },
    { kind: 'examples', items: [
      { es: 'La casa es más grande que el auto', ru: 'Дом больше машины' },
      { es: 'Este café es mejor', ru: 'Этот кофе лучше' },
    ] },
  ],
}

const refReflexivos: RefTopic = {
  id: 'ref-reflexivos',
  title: 'Возвратные глаголы',
  titleEs: 'Los verbos reflexivos',
  level: 'a2',
  lesson: 48,
  summary: 'levantarse → me levanto: частица me/te/se меняется вместе с лицом, глагол — с числом',
  blocks: [
    {
      kind: 'table',
      head: ['Лицо', 'levantarse (вставать)', 'Русский'],
      rows: [
        ['yo', 'me levanto', 'я встаю'],
        ['tú', 'te levantas', 'ты встаёшь'],
        ['él/ella/usted', 'se levanta', 'он встаёт'],
        ['nosotros', 'nos levantamos', 'мы встаём'],
        ['ustedes/ellos', 'se levantan', 'они встают'],
      ],
    },
    { kind: 'points', items: [
      'Возвратный глагол = действие на себя: levantarse (вставать), ducharse (принимать душ), acostarse (ложиться), despertarse (просыпаться).',
      'Частица идёт перед глаголом: Me levanto a las siete — Я встаю в семь.',
      'В вопросе о времени дня: ¿A qué hora te acuestas? — Во сколько ты ложишься?',
      'Часть глагола спрягается, частица меняется по лицу — никогда «se levanto».',
    ] },
    { kind: 'examples', items: [
      { es: 'Me levanto a las siete', ru: 'Я встаю в семь' },
      { es: 'Me ducho por la mañana', ru: 'Я принимаю душ утром' },
    ] },
  ],
}

const refImperfecto: RefTopic = {
  id: 'ref-imperfecto',
  title: 'Imperfecto: привычное прошлое',
  titleEs: 'Pretérito imperfecto',
  level: 'a2',
  lesson: 49,
  summary: 'trabajaba, era, iba: «раньше», «обычно» — и как выбрать между indefinido и imperfecto',
  blocks: [
    // Цветовая линия времени (сводный план): все времена — одна шкала,
    // подсвечено время темы
    { kind: 'timeline', highlight: ['imperfecto'] },
    {
      kind: 'table',
      head: ['Лицо', '-ar (trabajar)', '-er/-ir (comer/vivir)'],
      rows: [
        ['yo', 'trabajaba', 'comía / vivía'],
        ['tú', 'trabajabas', 'comías / vivías'],
        ['él/ella/usted', 'trabajaba', 'comía / vivía'],
        ['nosotros', 'trabajábamos', 'comíamos / vivíamos'],
        ['ustedes/ellos', 'trabajaban', 'comían / vivían'],
      ],
    },
    {
      kind: 'table',
      head: ['глагол', 'я', 'он/она', 'они'],
      rows: [
        ['ser', 'era', 'era', 'eran'],
        ['ir', 'iba', 'iba', 'iban'],
        ['ver', 'veía', 'veía', 'veían'],
      ],
    },
    { kind: 'points', items: [
      'imperfecto — процесс, привычка, фон: Antes yo trabajaba — Раньше я работал. Normalmente dormía bien — Обычно я спал хорошо.',
      'Маркеры imperfecto: antes (раньше), normalmente (обычно), siempre (всегда), cada día (каждый день).',
      'Маркеры indefinido: ayer (вчера), anoche (вчера ночью), el año pasado (в прошлом году), dos veces (два раза).',
      '«вчера» — trabajé (завершённый факт), «раньше» — trabajaba (повторявшееся).',
    ] },
    { kind: 'examples', items: [
      { es: 'Antes yo vivía en Moscú', ru: 'Раньше я жил в Москве' },
      { es: 'Normalmente dormía bien', ru: 'Обычно я спал хорошо' },
    ] },
  ],
}

const refFuturo: RefTopic = {
  id: 'ref-futuro',
  title: 'Будущее: futuro simple и ir a',
  titleEs: 'El futuro',
  level: 'a2',
  lesson: 50,
  summary: 'trabajaré, tendré, haré — и разговорное voy a + инфинитив',
  blocks: [
    // Цветовая линия времени (сводный план): все времена — одна шкала,
    // подсвечено время темы
    { kind: 'timeline', highlight: ['futuro'] },
    {
      kind: 'table',
      head: ['Лицо', '-ar/-er/-ir (одинаково: hablar)', 'Русский'],
      rows: [
        ['yo', 'hablaré', 'я буду говорить'],
        ['tú', 'hablarás', 'ты будешь говорить'],
        ['él/ella/usted', 'hablará', 'он будет говорить'],
        ['nosotros', 'hablaremos', 'мы будем говорить'],
        ['ustedes/ellos', 'hablarán', 'они будут говорить'],
      ],
    },
    { kind: 'text', text: 'Несколько глаголов меняют основу — окончания те же:' },
    {
      kind: 'table',
      head: ['глагол', 'основа', 'я', 'Русский'],
      rows: [
        ['tener', 'tendr-', 'tendré', 'буду иметь'],
        ['poder', 'podr-', 'podré', 'смогу'],
        ['hacer', 'har-', 'haré', 'сделаю'],
        ['venir', 'vendr-', 'vendré', 'приду'],
        ['salir', 'saldr-', 'saldré', 'выйду'],
        ['poner', 'pondr-', 'pondré', 'положу'],
        ['decir', 'dir-', 'diré', 'скажу'],
        ['ser', 'ser-', 'seré', 'буду'],
        ['estar', 'estar-', 'estaré', 'буду (где-то)'],
        ['querer', 'querr-', 'querré', 'захочу'],
      ],
    },
    { kind: 'points', items: [
      'В разговоре будущее чаще строят через ir a + инфинитив: Voy a trabajar — Я буду работать.',
      'futuro simple звучит чуть формальнее и про обещания: Mañana lo haré — Завтра я это сделаю.',
      'Русское будущее несовершенного вида = «буду + инфинитив»: «буду читать»; совершенного — одним словом: «прочитаю» = leeré.',
    ] },
    { kind: 'examples', items: [
      { es: 'Mañana trabajaré en casa', ru: 'Завтра я буду работать дома' },
      { es: 'Voy a estudiar español', ru: 'Я буду изучать испанский' },
      { es: 'Tendré tiempo mañana', ru: 'У меня будет время завтра' },
    ] },
  ],
}

// Perfecto compuesto (урок 74, P4): «недавнее» прошедшее
const refPerfecto: RefTopic = {
  id: 'ref-perfecto',
  title: 'Прошедшее: perfecto compuesto',
  titleEs: 'Pretérito perfecto compuesto',
  level: 'a2',
  lesson: 74,
  summary: 'he comido = «я (уже) поел»: недавнее прошлое с маркерами hoy, ya, esta semana',
  blocks: [
    // Цветовая линия времени (сводный план): все времена — одна шкала,
    // подсвечено время темы
    { kind: 'timeline', highlight: ['perfecto'] },
    {
      kind: 'table',
      head: ['Лицо', 'haber', 'пример (-ar)', 'пример (-er/-ir)'],
      rows: [
        ['yo', 'he', 'he trabajado', 'he comido / he vivido'],
        ['tú', 'has', 'has trabajado', 'has comido'],
        ['él/ella/usted', 'ha', 'ha trabajado', 'ha comido'],
        ['nosotros', 'hemos', 'hemos trabajado', 'hemos comido'],
        ['ustedes/ellos', 'han', 'han trabajado', 'han comido'],
      ],
    },
    { kind: 'points', items: [
      'Формула: haber в настоящем + причастие — he comido, has vivido. haber не переводится: «я поел», а не «я имею съеденным».',
      'Причастие: -ar → -ado (trabajado), -er/-ir → -ido (comido, vivido).',
      'Неправильные причастия — учим как слова: visto (видел→ увидел), hecho (сделал), dicho (сказал), escrito (написал), puesto (положил), abierto (открыл), vuelto (вернулся), leído (прочитал).',
      'Маркеры недавнего: hoy, esta semana, esta mañana, ya. «Hoy he comido paella» — Сегодня я (уже) поел паэлью.',
      'Граница с indefinido (урок 40): «сегодня / на этой неделе» — perfecto; «вчера / давно» — indefinido (comí ayer).',
    ] },
    { kind: 'examples', items: [
      { es: 'Hoy he trabajado mucho', ru: 'Сегодня я много работал' },
      { es: 'Ya he visto la película', ru: 'Я уже посмотрел фильм' },
      { es: 'Esta semana he comprado pan', ru: 'На этой неделе я купил хлеб' },
      { es: 'Todavía no he comido', ru: 'Я ещё не ел' },
    ] },
  ],
}

// Контраст двух прошедших (урок 75): фон + эпизод в одной фразе
const refDosPasados: RefTopic = {
  id: 'ref-dos-pasados',
  title: 'Два прошедших: как выбрать',
  titleEs: 'Indefinido o imperfecto',
  level: 'a2',
  lesson: 75,
  summary: 'фон — imperfecto, эпизод — indefinido: Mientras yo trabajaba, ella llegó',
  blocks: [
    // Цветовая линия времени (сводный план): все времена — одна шкала,
    // подсвечено время темы
    { kind: 'timeline', highlight: ['imperfecto', 'indefinido'] },
    {
      kind: 'table',
      head: ['Ситуация', 'Время', 'Пример', 'Русский'],
      rows: [
        ['длительный фон, привычка', 'imperfecto', 'Mientras yo trabajaba…', 'Пока я работал…'],
        ['вторгающийся эпизод', 'indefinido', '…ella llegó', '…она приехала'],
        ['повторявшееся «в детстве»', 'imperfecto', 'De niño yo jugaba', 'В детстве я играл'],
        ['разовый факт «вчера»', 'indefinido', 'Ayer jugué', 'Вчера я играл (один раз)'],
        ['до / теперь (одно действие)', 'imp. + presente', 'Antes yo trabajaba, ahora yo trabajo', 'Раньше я работал, теперь я работаю'],
      ],
    },
    { kind: 'points', items: [
      'Схема рассказа: фон ставит сцену (imperfecto — работали, жил, было темно), эпизод двигает сюжет (indefinido — приехал, увидел, сказал).',
      'mientras и cuando открывают фон: Mientras comía, él salió — Пока я ел, он вышел. Оба глагола могут стоять и в imperfecto (два фона), но эпизод — всегда indefinido.',
      'По-русски оба времени звучат «работал»: различие несут маркеры и роль в фразе — «пока/в детстве/обычно» → trabajaba, «вчера/однажды» → trabajó.',
      'Маркеры imperfecto: antes, de niño, normalmente, todos los días, siempre. Маркеры indefinido: ayer, anoche, la semana pasada, un día.',
      'Пара «до/теперь» — лучшая тренировка формы: Antes vivía en La Habana, ahora vivo en Moscú.',
    ] },
    { kind: 'examples', items: [
      { es: 'Mientras yo trabajaba, ella llegó', ru: 'Пока я работал, она приехала' },
      { es: 'Cuando yo vivía en La Habana, un día llegó mi hermano', ru: 'Когда я жил в Гаване, однажды приехал мой брат' },
      { es: 'De niño yo jugaba en la calle', ru: 'В детстве я играл на улице' },
      { es: 'Antes yo dormía bien, ahora yo no duermo bien', ru: 'Раньше я спал хорошо, теперь я не сплю хорошо' },
    ] },
  ],
}

// Чередование корня (урок 76): «правило сапога» — e→ie / o→ue / e→i
const refDiptongacion: RefTopic = {
  id: 'ref-diptongacion',
  title: 'Чередование корня: «правило сапога»',
  titleEs: 'Verbos con cambio de raíz',
  level: 'a2',
  lesson: 76,
  summary: 'e→ie, o→ue, e→i меняются только под ударением: cierro — cerramos (nosotros не меняется)',
  blocks: [
    {
      kind: 'table',
      head: ['Тип', 'yo / tú / él / ellos', 'nosotros', 'Примеры'],
      rows: [
        ['e → ie', 'cierro, cierras', 'cerramos', 'querer, cerrar, entender, pensar, perder, preferir'],
        ['o → ue', 'cuento, cuentas', 'contamos', 'poder, dormir, volver, costar, contar, encontrar'],
        ['e → i', 'pido, pides', 'pedimos', 'pedir, seguir, servir'],
      ],
    },
    { kind: 'points', items: [
      '«Сапог»: изменения только в формах yo/tú/usted/ellos — графически это «сапог» в таблице спряжения. nosotros остаётся на правильной основе: cierro — cerramos, cuento — contamos, duermo — dormimos.',
      'Меняется только гласный УДАРНОГО корня, окончания обычные. Это не исключения — так живут самые частые глаголы языка.',
      'Особые случаи: juego (u→ue — единственный частый), río (reír: e→í).',
      'В indefinido чередования обычно нет: cerré, conté, encontré. Но у -ir-глаголов 3-е лицо меняется: durmió (o→u), prefirió, pidió (e→i).',
    ] },
    { kind: 'examples', items: [
      { es: 'Prefiero el café', ru: 'Я предпочитаю кофе' },
      { es: 'No encuentro mi teléfono', ru: 'Я не могу найти телефон' },
      { es: 'Yo cuento una historia, nosotros contamos chistes', ru: 'Я рассказываю историю, мы рассказываем шутки' },
      { es: '¿A qué hora almuerzas? — Yo almuerzo a las dos', ru: 'Во сколько ты обедаешь? — Я обедаю в два' },
    ] },
  ],
}

// Condicional simple (урок 77): «мягкая» модальность «бы»
const refCondicional: RefTopic = {
  id: 'ref-condicional',
  title: 'Condicional: «мог бы / хотел бы»',
  titleEs: 'Condicional simple',
  level: 'a2',
  lesson: 77,
  summary: 'инфинитив + -ía: hablaría, comería; неправильные основы как в futuro: podría, haría, tendría',
  blocks: [
    {
      kind: 'table',
      head: ['Лицо', 'hablar', 'poder (неправ.)', 'Русский'],
      rows: [
        ['yo', 'hablaría', 'podría', 'я говорил бы / мог бы'],
        ['tú', 'hablarías', 'podrías', 'ты говорил бы'],
        ['él/ella/usted', 'hablaría', 'podría', 'он говорил бы / Вы могли бы'],
        ['nosotros', 'hablaríamos', 'podríamos', 'мы говорили бы'],
        ['ustedes/ellos', 'hablarían', 'podrían', 'они говорили бы'],
      ],
    },
    { kind: 'points', items: [
      'Формула: инфинитив + -ía (ударение на í): hablaría, comería, viviría. Одно окончание на все роды — проще, чем прошедшее.',
      'Неправильные основы те же, что в futuro simple: podría (podré), tendría (tendré), haría (haré), saldría, diría, querría, sabría, vendría.',
      'По-русски — «бы» + прошедшее: trabajaría → «работал бы», compraría → «купил бы».',
      'Три коммуникативные задачи: просьба (¿Podrías ayudarme? — Не мог бы ты помочь?), желание (Me gustaría viajar — Я хотел бы путешествовать), совет (Deberías descansar — Тебе следовало бы отдохнуть).',
      'Развитие формул урока 39: ¿Podría pagar? и me gustaría были заученными фразами — теперь условное работает с любым глаголом.',
    ] },
    { kind: 'examples', items: [
      { es: '¿Podrías hablar más despacio, por favor?', ru: 'Не мог бы ты говорить медленнее, пожалуйста?' },
      { es: 'Me gustaría visitar Cuba', ru: 'Я хотел бы посетить Кубу' },
      { es: 'Deberías dormir más', ru: 'Тебе следовало бы больше спать' },
      { es: 'Yo compraría una casa en La Habana', ru: 'Я купил бы дом в Гаване' },
    ] },
  ],
}

// Imperativo II (урок 78): запреты «наоборот» и приглашение «vamos a»
const refImperativoNeg: RefTopic = {
  id: 'ref-imperativo-neg',
  title: 'Imperativo II: запреты и «давай»',
  titleEs: 'Prohibiciones y «vamos a»',
  level: 'a2',
  lesson: 78,
  summary: 'запрет = форма «наоборот»: habla → no hables, come → no comas; Vamos a comer — «давай поедим»',
  blocks: [
    {
      kind: 'table',
      head: ['глагол', 'делай (tú)', 'запрет (no + …)', 'Русский'],
      rows: [
        ['hablar', 'habla', 'no hables', 'говори / не говори'],
        ['comer', 'come', 'no comas', 'ешь / не ешь'],
        ['dormir', 'duerme', 'no duermas', 'спи / не спи'],
        ['cerrar', 'cierra', 'no cierres', 'закрывай / не закрывай'],
        ['venir', 'ven', 'no vengas', 'иди / не приходи'],
        ['hacer', 'haz', 'no hagas', 'делай / не делай'],
        ['poner', 'pon', 'no pongas', 'клади / не клади'],
        ['salir', 'sal', 'no salgas', 'выходи / не выходи'],
      ],
    },
    { kind: 'points', items: [
      'Правило «наоборот»: в утверждении форма почти совпадает с формой «он» (habla, come), в запрете — с формой «ты» настоящего: -ar → -es (hables), -er/-ir → -as (comas, duermas).',
      'Частые неправильные запрета — чанки урока 33: no vengas, no hagas, no pongas, no digas, no vayas, no seas.',
      'Местоимения: в утверждении приклеиваются (dime — «скажи мне»), в запрете разделяются (no me digas — «не говори мне»).',
      'Главная фраза выживания: No hables tan rápido, por favor — Не говори так быстро, пожалуйста (tan rápido = «так быстро», así = «так»).',
      'Приглашение и план: Vamos a + инфинитив = «Давай…» — форма «мы» конструкции ir a (урок 7): Vamos a comer — Давай поедим; ¿Vamos a bailar? — Давай потанцуем?',
    ] },
    { kind: 'examples', items: [
      { es: 'No hables tan rápido, por favor', ru: 'Не говори так быстро, пожалуйста' },
      { es: 'No esperes aquí', ru: 'Не жди здесь' },
      { es: 'Vamos a comer, ya es tarde', ru: 'Давай поедим, уже поздно' },
      { es: '¿Vamos a bailar?', ru: 'Давай потанцуем?' },
    ] },
  ],
}

// Imperativo III (урок 79): приглашение с направлением
// («vamos a» + место, контракция al) и вежливый запрет (usted)
const refImperativoPlace: RefTopic = {
  id: 'ref-imperativo-place',
  title: 'Imperativo III: «Vamos al cine»',
  titleEs: 'Vamos a un lugar',
  level: 'a2',
  lesson: 79,
  summary: 'Vamos a + место — «Давай в…»: al cine, a la playa, a casa; и вежливый запрет No hable tan rápido',
  blocks: [
    {
      kind: 'table',
      head: ['Место', 'Испанский', 'Русский'],
      rows: [
        ['el cine', 'Vamos al cine', 'Давай в кино (a + el = al)'],
        ['el centro', 'Vamos al centro', 'Давай в центр'],
        ['el mercado', 'Vamos al mercado', 'Давай на рынок'],
        ['la playa', 'Vamos a la playa', 'Давай на пляж (a + la — не сливается)'],
        ['la fiesta', '¿Vamos a la fiesta?', 'Давай на вечеринку?'],
        ['casa', 'Vamos a casa', 'Давай домой (без артикля)'],
      ],
    },
    { kind: 'points', items: [
      'То же «vamos a» урока 78, но вместо действия — место: Vamos a comer — «давай поедим», Vamos al cine — «давай в кино».',
      'Контракция обязательна: a + el = al (al cine, al centro, al mercado); перед la/los/las остаётся a (a la playa, a la fiesta).',
      'Дом — без артикля: Vamos a casa — Давай домой (как en casa — «дома»).',
      'Русское направление заливается из словаря: «в кино/в парк», «на пляж/на рынок», «домой» — падеж думать не надо.',
      'Вежливый запрет: у «usted» утверждение и запрет — одна форма (hable / No hable), в отличие от «ты» (habla / no hables): No hable tan rápido, por favor — Не говорите так быстро, пожалуйста.',
    ] },
    { kind: 'examples', items: [
      { es: 'Vamos al cine, ¿sí?', ru: 'Давай в кино, ладно?' },
      { es: '¿Vamos a la playa mañana?', ru: 'Давай на пляж завтра?' },
      { es: 'Vamos a casa, estoy cansado', ru: 'Давай домой, я устал' },
      { es: 'No hable tan rápido, por favor', ru: 'Не говорите так быстро, пожалуйста' },
    ] },
  ],
}

// Три прошедших (урок 80, волна 7): выбор времени по маркеру
const refTresPasados: RefTopic = {
  id: 'ref-tres-pasados',
  title: 'Три прошедших: выбор по маркеру',
  titleEs: 'Los tres pasados',
  level: 'a2',
  lesson: 80,
  summary: 'маркер решает: период не закрыт — he trabajado, закрыт — trabajé, фон и привычка — trabajaba',
  blocks: [
    // Цветовая линия времени (сводный план): все времена — одна шкала,
    // подсвечено время темы
    { kind: 'timeline', highlight: ['perfecto', 'indefinido'] },
    {
      kind: 'table',
      head: ['Маркер', 'Время', 'Пример', 'Русский'],
      rows: [
        ['hoy / esta semana / esta mañana / ya', 'perfecto', 'Esta semana he trabajado', 'На этой неделе я работал'],
        ['ayer / anoche / la semana pasada / el otro día', 'indefinido', 'Ayer trabajé', 'Вчера я работал'],
        ['antes / de niño / normalmente / todos los días', 'imperfecto', 'Antes trabajaba', 'Раньше я работал'],
        ['todavía no', 'perfecto: результата нет', 'Todavía no he comido', 'Я ещё не ел'],
      ],
    },
    { kind: 'points', items: [
      'Тест «отрезка»: если период ещё не закончился к моменту речи (сегодня, эта неделя, это утро) — perfecto: Hoy he descansado. Если отрезок закрыт (вчера, на прошлой неделе, на днях) — indefinido: Ayer descansé.',
      'По-русски все три времени звучат «работал»: выбор делает МАРКЕР, а не перевод. Русский вид (сов./несов.) не совпадает с выбором испанского времени — «на этой неделе я работал» → he trabajado, «вчера я работал» → trabajé.',
      '«ещё не» = todavía no + he + причастие: Todavía no he dormido — Я ещё не спал. Пара «уже / ещё не» — Ya he comido / Todavía no he comido — держит семантику результата.',
      'Через неделю «esta semana» станет закрытым периодом: в понедельник скажешь La semana pasada trabajé, а Esta semana he trabajado — снова про новую неделю.',
    ] },
    { kind: 'examples', items: [
      { es: 'Esta semana he descansado, ayer trabajé', ru: 'На этой неделе я отдыхал, вчера работал' },
      { es: 'El otro día trabajé hasta las ocho', ru: 'На днях я работал до восьми' },
      { es: 'Todavía no he comido, vamos a comer juntos', ru: 'Я ещё не ел, давай поедим вместе' },
      { es: '— ¿Ya has comido? — Todavía no he comido', ru: '— Ты уже ел? — Я ещё не ел' },
    ] },
  ],
}

// Вежливые формы (урок 39, P4): могла бы / хотел бы — «мягкие» просьбы
const refCortesia: RefTopic = {
  id: 'ref-cortesia',
  title: 'Вежливые формы: podría, gustaría',
  titleEs: 'Fórmulas de cortesía',
  level: 'a1',
  lesson: 39,
  summary: 'podría («могли бы») и me gustaría («я хотел бы») — просьбы и желания без категоричности',
  blocks: [
    {
      kind: 'table',
      head: ['Формула', 'Когда', 'Пример', 'Русский'],
      rows: [
        ['¿Podría…?', 'просьба на «вы», мягче, чем puede', '¿Podría pagar, por favor?', 'Можно заплатить, пожалуйста?'],
        ['¿Puede…?', 'просьба на «вы», обычная', '¿Puede ayudarme?', 'Вы можете мне помочь?'],
        ['Me gustaría…', 'вежливое желание, заказ', 'Me gustaría un café', 'Я хотел бы кофе'],
        ['Quiero…', 'прямой заказ (обычный)', 'Quiero un café', 'Я хочу кофе'],
        ['¿Me trae…?', 'просьба официанту (usted)', '¿Me trae la cuenta, por favor?', 'Принесите счёт, пожалуйста?'],
      ],
    },
    { kind: 'points', items: [
      'podría — сослагательное от poder («могли бы»): звучит мягче и вежливее. Для курса это формула: заучите готовые фразы (¿Podría pagar?), спряжение придёт на B1.',
      'me gustaría — буквально «мне нравилось бы», по-русски «я хотел бы». Гость в кафе: Me gustaría agua — Я хотел бы воды.',
      'Мягкость добавляет por favor в конце: ¿Podría pagar, por favor?',
      'Правило-подсказка: к незнакомому — podría/usted-формы; к своему — puedes/quiero.',
    ] },
    { kind: 'examples', items: [
      { es: '¿Podría pagar, por favor?', ru: 'Можно заплатить, пожалуйста?' },
      { es: 'Me gustaría un café', ru: 'Я хотел бы кофе' },
      { es: '¿Me trae la cuenta, por favor?', ru: 'Принесите счёт, пожалуйста?' },
    ] },
  ],
}

// ============================================================
// B1 (уроки 81–120): subjuntivo и пороговая грамматика.
// Русского subjuntivo нет — его функции делят «чтобы» + прошедшее
// (желание), настоящее/будущее (эмоции, сомнение — по ВИДУ русского
// глагола), «бы» (нереальное) и прошедшее (косвенная речь); это
// отражено в каждой теме.
// ============================================================

const refSubjuntivo: RefTopic = {
  id: 'ref-subjuntivo',
  title: 'Subjuntivo: как образуется',
  titleEs: 'Presente de subjuntivo',
  level: 'b1',
  lesson: 81,
  summary: 'форма «yo» минус -o + противоположная гласная: hable, coma, tenga; особые sea, esté, vaya, haya',
  blocks: [
    {
      kind: 'table',
      head: ['Лицо', '-ar (hablar)', '-er (comer)', '-ir (vivir)'],
      rows: [
        ['yo', 'hable', 'coma', 'viva'],
        ['tú', 'hables', 'comas', 'vivas'],
        ['él/ella/usted', 'hable', 'coma', 'viva'],
        ['nosotros', 'hablemos', 'comamos', 'vivamos'],
        ['ustedes/ellos', 'hablen', 'coman', 'vivan'],
      ],
    },
    {
      kind: 'table',
      head: ['глагол', 'yo', 'tú', 'él/usted', 'ustedes'],
      rows: [
        ['ser', 'sea', 'seas', 'sea', 'sean'],
        ['estar', 'esté', 'estés', 'esté', 'estén'],
        ['ir', 'vaya', 'vayas', 'vaya', 'vayan'],
        ['dar', 'dé', 'des', 'dé', 'den'],
        ['saber', 'sepa', 'sepas', 'sepa', 'sepan'],
        ['haber', 'haya', 'hayas', 'haya', 'hayan'],
        ['tener', 'tenga', 'tengas', 'tenga', 'tengan'],
        ['hacer', 'haga', 'hagas', 'haga', 'hagan'],
        ['venir', 'venga', 'vengas', 'venga', 'vengan'],
        ['decir', 'diga', 'digas', 'diga', 'digan'],
        ['querer', 'quiera', 'quieras', 'quiera', 'quieran'],
        ['poder', 'pueda', 'puedas', 'pueda', 'puedan'],
        ['dormir', 'duerma', 'duermas', 'duerma', 'duerman'],
      ],
    },
    { kind: 'points', items: [
      'Subjuntivo — не время, а «режим» глагола: факт → indicativo (hablo español), желание/сомнение/эмоция → subjuntivo (quiero que hables).',
      'Правило yo-основы: берём форму «yo» настоящего, убираем -o и добавляем противоположную гласную: hablo → hable, como → coma, tengo → tenga, digo → diga. Нерегулярная форма «yo» сохраняется: conozco → conozca, salgo → salga.',
      'У глаголов на -ir с чередованием e→i оно идёт по всем лицам: pedir → pida, pidamos.',
      '«Сапог» сохраняется (quiera, pueda, duerma), но в nosotros расклеивается: queramos, podamos, durmamos — как в presente.',
      'Шесть полностью особых — выучить как стишок: sea, esté, vaya, dé, sepa, haya. Ojalá — «дай бог / хоть бы» — всегда + subjuntivo: Ojalá llueva.',
    ] },
    { kind: 'examples', items: [
      { es: 'Quiero que hables español', ru: 'Я хочу, чтобы ты говорил по-испански' },
      { es: 'Espero que vengas', ru: 'Надеюсь, ты придёшь' },
      { es: 'Ojalá llueva', ru: 'Дай бог, дождь пойдёт' },
      { es: 'Tengo miedo de que llueva', ru: 'Боюсь, что дождь пойдёт' },
    ] },
  ],
}

const refSubjQuiero: RefTopic = {
  id: 'ref-subj-quiero',
  title: 'Quiero que…: желание и приказ',
  titleEs: 'Quiero que + subjuntivo',
  level: 'b1',
  lesson: 82,
  summary: 'quiero + инфинитив, когда действую сам; quiero que + subjuntivo, когда о другом: Quiero que llames',
  blocks: [
    {
      kind: 'table',
      head: ['Ситуация', 'Формула', 'Пример', 'Русский'],
      rows: [
        ['действие одного лица', 'quiero + инфинитив', 'Quiero comer', 'Я хочу поесть'],
        ['хочу, чтобы другой сделал', 'quiero que + subjuntivo', 'Quiero que llames', 'Я хочу, чтобы ты позвонил'],
        ['надежда', 'espero que + subjuntivo', 'Espero que vengas', 'Надеюсь, ты придёшь'],
        ['нужно, чтобы другой…', 'necesito que + subjuntivo', 'Necesito que me ayudes', 'Мне нужно, чтобы ты помог'],
        ['просьба-вопрос', '¿Quieres que…?', '¿Quieres que vengas?', 'Хочешь, чтобы ты пришёл?'],
      ],
    },
    { kind: 'points', items: [
      'que появляется только при смене действующего лица: Quiero comer — сам; Quiero QUE comas — другой.',
      'По-русски subjuntivo звучит как «чтобы» + прошедшее: quiero que llames = «хочу, чтобы ты позвонил». Форма меняется по лицу того, о ком речь: quiero que venga — чтобы ОН пришёл.',
      'Espero que по-русски — «надеюсь, что» + будущее: Espero que trabajes mañana — Надеюсь, ты поработаешь завтра.',
      'Отрицание — в придаточном: No quiero que salgas — Я не хочу, чтобы ты выходил.',
    ] },
    { kind: 'examples', items: [
      { es: 'Quiero que llames', ru: 'Я хочу, чтобы ты позвонил' },
      { es: 'Espero que vengas', ru: 'Надеюсь, ты придёшь' },
      { es: 'Necesito que me ayudes', ru: 'Мне нужно, чтобы ты помог' },
      { es: 'No quiero que salgas', ru: 'Я не хочу, чтобы ты выходил' },
    ] },
  ],
}

const refSubjEmociones: RefTopic = {
  id: 'ref-subj-emociones',
  title: 'Me alegra que…: эмоции',
  titleEs: 'Subjuntivo con emociones',
  level: 'b1',
  lesson: 83,
  summary: 'эмоция о другом = que + subjuntivo: me alegra, siento, me molesta, tengo miedo de que llueva',
  blocks: [
    {
      kind: 'table',
      head: ['Эмоция', 'Формула', 'Пример', 'Русский'],
      rows: [
        ['радость', 'me alegra que', 'Me alegra que estés aquí', 'Меня радует, что ты здесь'],
        ['жаль', 'siento que', 'Siento que no puedas venir', 'Мне жаль, что ты не можешь прийти'],
        ['раздражение', 'me molesta que', 'Me molesta que llegues tarde', 'Меня раздражает, что ты приходишь поздно'],
        ['страх', 'tengo miedo de que', 'Tengo miedo de que llueva', 'Боюсь, что дождь пойдёт'],
      ],
    },
    { kind: 'points', items: [
      'Эмоция о другом человеке = que + subjuntivo: me alegra, siento, me molesta, tengo miedo de que…',
      'Presente de subjuntivo по-русски — НАСТОЯЩЕЕ для несовершенного глагола («descanses» — «отдыхаешь») и БУДУЩЕЕ для совершенного («vengas» — «придёшь»), не прошедшее.',
      'Событие уже случилось — перфект: haya + причастие: Me alegra que hayas venido — Меня радует, что ты пришёл.',
      'У страха — de que: tengo miedo DE que llueva; одно слово урока: el miedo — страх.',
    ] },
    {
      kind: 'table',
      head: ['По-русски', 'Испанская форма', 'Пример', 'Перевод'],
      rows: [
        ['что ты отдыхаешь', 'presente de subjuntivo', 'Me alegra que descanses', 'Меня радует, что ты отдыхаешь'],
        ['что ты будешь отдыхать / отдохнёшь', 'presente de subjuntivo (о будущем)', 'Espero que descanses mañana', 'Надеюсь, что завтра ты отдохнёшь'],
        ['что ты отдыхал', 'imperfecto de subjuntivo', 'No creía que descansaras', 'Не думал, что ты отдыхал'],
        ['что ты отдохнул', 'perfecto de subjuntivo (haya + причастие)', 'Me alegra que hayas descansado', 'Меня радует, что ты отдохнул'],
      ],
    },
    { kind: 'examples', items: [
      { es: 'Me alegra que estés aquí', ru: 'Меня радует, что ты здесь' },
      { es: 'Siento que no puedas venir', ru: 'Мне жаль, что ты не можешь прийти' },
      { es: 'Me molesta que llegues tarde', ru: 'Меня раздражает, что ты приходишь поздно' },
      { es: 'Tengo miedo de que llueva', ru: 'Боюсь, что дождь пойдёт' },
    ] },
  ],
}

const refSubjDuda: RefTopic = {
  id: 'ref-subj-duda',
  title: 'Dudo que…: сомнение',
  titleEs: 'Duda y negación',
  level: 'b1',
  lesson: 84,
  summary: 'верю — обычное время, сомневаюсь — subjuntivo: creo que tiene razón, но no creo que tenga razón',
  blocks: [
    {
      kind: 'table',
      head: ['Уверенность', 'Время', 'Пример', 'Русский'],
      rows: [
        ['creo que — верю', 'indicativo', 'Creo que tiene razón', 'Думаю, он прав'],
        ['no creo que — не верю', 'subjuntivo', 'No creo que tenga razón', 'Не думаю, что он прав'],
        ['dudo que — сомневаюсь', 'subjuntivo', 'Dudo que sea verdad', 'Сомневаюсь, что это правда'],
        ['es posible que', 'subjuntivo', 'Es posible que llegue tarde', 'Возможно, он придёт поздно'],
        ['estoy seguro de que', 'indicativo', 'Estoy seguro de que vendrá', 'Я уверен, что он придёт'],
      ],
    },
    { kind: 'points', items: [
      'Правило: верю → факт (обычное время), сомневаюсь или отрицаю → subjuntivo.',
      'no creo que — всегда subjuntivo: отрицание мнения снимает уверенность.',
      'Так же работают оценки: es posible que, es importante que, es necesario que + subjuntivo.',
      'Уверенность — de que: Estoy seguro de que vendrá.',
    ] },
    { kind: 'examples', items: [
      { es: 'Dudo que sea verdad', ru: 'Сомневаюсь, что это правда' },
      { es: 'No creo que llueva', ru: 'Не думаю, что дождь пойдёт' },
      { es: 'Es posible que tenga razón', ru: 'Возможно, он прав' },
      { es: 'Creo que sí', ru: 'Думаю, что да' },
    ] },
  ],
}

const refCuandoSubj: RefTopic = {
  id: 'ref-cuando-subj',
  title: 'Cuando + subjuntivo: будущее',
  titleEs: 'Cuando + subjuntivo',
  level: 'b1',
  lesson: 85,
  summary: 'событие ещё не случилось → subjuntivo: Cuando llegues, hablamos; en cuanto tenga tiempo',
  blocks: [
    {
      kind: 'table',
      head: ['Ситуация', 'Время', 'Пример', 'Русский'],
      rows: [
        ['когда — всегда так', 'indicativo', 'Cuando llego, como', 'Когда я прихожу, я ем'],
        ['когда — было', 'imperfecto', 'Cuando tenías tiempo, viajábamos', 'Когда у тебя было время, мы путешествовали'],
        ['когда — ещё не случилось', 'subjuntivo', 'Cuando llegues, hablamos', 'Когда придёшь, поговорим'],
        ['как только', 'en cuanto + subjuntivo', 'En cuanto tenga tiempo, te llamo', 'Как только будет время, позвоню'],
        ['прежде чем', 'antes de que + subjuntivo', 'Antes de que salgas, cierra la ventana', 'Прежде чем ты уйдёшь, закрой окно'],
      ],
    },
    { kind: 'points', items: [
      'Событие ещё не случилось → subjuntivo; уже случилось или происходит всегда → обычная форма: когда БУДЕТ — subjuntivo, когда было — imperfecto.',
      'Главная часть — настоящее в значении будущего: hablamos — «поговорим».',
      'En cuanto — «как только», antes de que — «прежде чем» — оба ведут subjuntivo.',
    ] },
    { kind: 'examples', items: [
      { es: 'Cuando llegues, hablamos', ru: 'Когда придёшь, поговорим' },
      { es: 'En cuanto tenga tiempo, te llamo', ru: 'Как только будет время, позвоню' },
      { es: 'Antes de que salgas, cierra la ventana', ru: 'Прежде чем ты уйдёшь, закрой окно' },
      { es: 'Cuando tenías tiempo, viajábamos', ru: 'Когда у тебя было время, мы путешествовали' },
    ] },
  ],
}

const refRelativesSubj: RefTopic = {
  id: 'ref-relatives-subj',
  title: 'Busco alguien que…',
  titleEs: 'Relativas con subjuntivo',
  level: 'b1',
  lesson: 86,
  summary: 'человек ещё не существует → subjuntivo: busco un vecino que hable ruso; conozco a uno que habla',
  blocks: [
    {
      kind: 'table',
      head: ['Человек / вещь', 'Время', 'Пример', 'Русский'],
      rows: [
        ['он есть — знаю его', 'indicativo', 'Conozco a un vecino que habla ruso', 'Я знаю соседа, который говорит по-русски'],
        ['его нет — только ищу', 'subjuntivo', 'Busco un vecino que hable ruso', 'Ищу соседа, который говорил бы по-русски'],
        ['вещь с требованием', 'subjuntivo', 'Necesito un carro que gaste poco', 'Нужна машина, которая расходует мало'],
        ['кто-нибудь', 'alguien que + subjuntivo', 'Busco a alguien que me ayude', 'Ищу того, кто мне поможет'],
      ],
    },
    { kind: 'points', items: [
      'Человек существует только в желании → subjuntivo: он пока не найден.',
      'Нашёл и знаешь — indicativo: Conozco a un vecino que habla ruso.',
      'По-русски поиск звучит «который бы»: ищу соседа, который ГОВОРИЛ БЫ по-русски.',
      'То же о вещах: Necesito un carro que gaste poco — машина, которая расходовала бы мало.',
    ] },
    { kind: 'examples', items: [
      { es: 'Busco un vecino que hable ruso', ru: 'Ищу соседа, который говорил бы по-русски' },
      { es: 'Conozco a un vecino que habla ruso', ru: 'Я знаю соседа, который говорит по-русски' },
      { es: 'Necesito un carro que gaste poco', ru: 'Нужна машина, которая расходует мало' },
      { es: 'Busco a alguien que me ayude', ru: 'Ищу того, кто мне поможет' },
    ] },
  ],
}

const refSubjImperfecto: RefTopic = {
  id: 'ref-subj-imperfecto',
  title: 'Imperfecto de subjuntivo',
  titleEs: 'Imperfecto de subjuntivo',
  level: 'b1',
  lesson: 87,
  summary: 'основа из indefinido: hablaron → hablara; fuera, tuviera, hiciera; второй вариант hablase',
  blocks: [
    {
      kind: 'table',
      head: ['глагол', 'indefinido (они)', 'imperfecto de subjuntivo', 'Русский'],
      rows: [
        ['hablar', 'hablaron', 'hablara', 'говорил бы'],
        ['comer', 'comieron', 'comiera', 'поел бы'],
        ['ser / ir', 'fueron', 'fuera', 'был бы'],
        ['estar', 'estuvieron', 'estuviera', 'был бы (где-то)'],
        ['tener', 'tuvieron', 'tuviera', 'имел бы'],
        ['hacer', 'hicieron', 'hiciera', 'сделал бы'],
        ['decir', 'dijeron', 'dijera', 'сказал бы'],
        ['poder', 'pudieron', 'pudiera', 'мог бы'],
        ['querer', 'quisieron', 'quisiera', 'хотел бы'],
      ],
    },
    { kind: 'points', items: [
      'Основа — 3-е лицо мн.ч. indefinido минус -ron + -ra: hablaron → hablara, dijeron → dijera. Окончания: -ara/-aras/-ara/-áramos/-arais/-aran.',
      'Второй вариант на -se: hablase — то же самое, реже и книжнее.',
      'Фраза-визитка советов: Si yo fuera tú… — Если бы я был тобой (fuera — самая частая форма испанского языка).',
      'Como si + imperfecto de subjuntivo — «как будто»: Habla como si fuera el jefe — Он говорит, как будто он начальник.',
    ] },
    { kind: 'examples', items: [
      { es: 'Si yo fuera tú, hablaría con ella', ru: 'Если бы я был тобой, я говорил бы с ней' },
      { es: 'Habla como si fuera el jefe', ru: 'Он говорит, как будто бы он начальник' },
      { es: 'Si tuviera tiempo, viajaría', ru: 'Если бы у меня было время, я путешествовал бы' },
      { es: 'Si tuviera dinero, descansaría', ru: 'Если бы у меня были деньги, я отдыхал бы' },
    ] },
  ],
}

const refSiCondicional: RefTopic = {
  id: 'ref-si-condicional',
  title: 'Si tuviera…: если бы',
  titleEs: 'Si + imperfecto de subjuntivo',
  level: 'b1',
  lesson: 88,
  summary: 'Si + imperfecto de subjuntivo → condicional: Si tuviera tiempo, viajaría — нереальная мечта',
  blocks: [
    {
      kind: 'table',
      head: ['Условие', 'Формула', 'Пример', 'Русский'],
      rows: [
        ['реальный план', 'si + presente → futuro', 'Si tengo tiempo, viajaré', 'Если будет время, поеду'],
        ['мечта (времени нет)', 'si + imperfecto de subjuntivo → condicional', 'Si tuviera tiempo, viajaría', 'Если бы было время, поехал бы'],
      ],
    },
    { kind: 'points', items: [
      'Две части: первая — всегда imperfecto de subjuntivo (никогда не будущее!), вторая — condicional урока 77.',
      'Tuviera — времени НЕТ, это мечта: «если бы у меня было…». Si tengo tiempo — реальный план: время, может быть, будет.',
      'По-русски «бы» в обеих частях: «если бы было время, я бы поехал».',
      'Si yo fuera tú — совет из формы вне si: буквально «если бы я был тобой».',
    ] },
    { kind: 'examples', items: [
      { es: 'Si tuviera tiempo, viajaría', ru: 'Если бы было время, я бы поехал' },
      { es: 'Si tuviera dinero, descansaría', ru: 'Если бы были деньги, я бы отдыхал' },
      { es: 'Si tengo tiempo, viajaré', ru: 'Если будет время, поеду' },
      { es: 'Si yo fuera tú, bailaría más', ru: 'Если бы я был тобой, я бы больше танцевал' },
    ] },
  ],
}

const refAunque: RefTopic = {
  id: 'ref-aunque',
  title: 'Aunque: хотя и даже если',
  titleEs: 'Aunque y a pesar de',
  level: 'b1',
  lesson: 89,
  summary: 'факт — llueve, предположение — llueva; a pesar de la lluvia; sin embargo — тем не менее',
  blocks: [
    {
      kind: 'table',
      head: ['Связка', 'Когда', 'Пример', 'Русский'],
      rows: [
        ['aunque + indicativo', 'факт: дождь идёт', 'Aunque llueve, salgo', 'Хотя идёт дождь, я выхожу'],
        ['aunque + subjuntivo', 'предположение: может пойти', 'Aunque llueva, salgo', 'Даже если дождь пойдёт, выйду'],
        ['a pesar de + существительное', 'несмотря на', 'A pesar de la lluvia, salimos', 'Несмотря на дождь, мы вышли'],
        ['a pesar de que + фраза', 'несмотря на то что', 'A pesar de que llueve, salimos', 'Несмотря на то что идёт дождь, мы вышли'],
        ['sin embargo', 'тем не менее, между предложениями', 'Quiero ir; sin embargo, no tengo tiempo', 'Хочу пойти; тем не менее, нет времени'],
      ],
    },
    { kind: 'points', items: [
      'Aunque — «хотя» (факт) и «даже если» (предположение): выбор решает время после aunque.',
      'A pesar de + существительное, a pesar de que + фраза — «несмотря на».',
      'Sin embargo — «тем не менее» — строит контраст между целыми предложениями.',
      'Разговорные связки: por supuesto — конечно, por ejemplo — например.',
    ] },
    { kind: 'examples', items: [
      { es: 'Aunque llueva, salgo', ru: 'Даже если дождь пойдёт, выйду' },
      { es: 'Aunque llueve, salgo', ru: 'Хотя идёт дождь, я выхожу' },
      { es: 'A pesar de la lluvia, salimos', ru: 'Несмотря на дождь, мы вышли' },
      { es: 'Quiero ir; sin embargo, no tengo tiempo', ru: 'Хочу пойти; тем не менее, нет времени' },
    ] },
  ],
}

const refOpinion: RefTopic = {
  id: 'ref-opinion',
  title: 'Мнение и согласие',
  titleEs: 'Opiniones',
  level: 'b1',
  lesson: 92,
  summary: 'En mi opinión…, ¿Qué te parece?, Estoy de acuerdo; discutir — обсуждать, а не ссориться',
  blocks: [
    {
      kind: 'table',
      head: ['Задача', 'Формула', 'Пример', 'Русский'],
      rows: [
        ['спросить мнение', '¿Qué te parece?', '¿Qué te parece?', 'Как тебе кажется?'],
        ['мне кажется', 'me parece', 'Me parece bien', 'Мне кажется, хорошо'],
        ['высказать мнение', 'en mi opinión', 'En mi opinión, el alquiler es caro', 'По моему мнению, аренда дорогая'],
        ['согласиться', 'estoy de acuerdo', 'Estoy de acuerdo contigo', 'Я с тобой согласен'],
        ['обсуждать', 'discutir', 'Discutimos el precio', 'Мы обсуждаем цену'],
      ],
    },
    { kind: 'points', items: [
      'Согласие — с estar: Estoy de acuerdo — Я согласен; No estoy de acuerdo — не согласен. De acuerdo con alguien — согласен с кем-то.',
      'parecer — «казаться»: Me parece bien — Мне кажется, хорошо.',
      'discutir чаще «обсуждать», чем «ссориться» — спор с эмоциями по-испански pelear.',
      'Высказать мнение — dar mi opinión.',
    ] },
    { kind: 'examples', items: [
      { es: 'Estoy de acuerdo', ru: 'Я согласен' },
      { es: '¿Qué te parece?', ru: 'Как тебе кажется?' },
      { es: 'En mi opinión, el alquiler es caro', ru: 'По моему мнению, аренда дорогая' },
      { es: 'Discutimos el precio', ru: 'Мы обсуждаем цену' },
    ] },
  ],
}

const refIndirecto: RefTopic = {
  id: 'ref-indirecto',
  title: 'Косвенная речь: dijo que…',
  titleEs: 'Estilo indirecto',
  level: 'b1',
  lesson: 117,
  summary: 'чужие слова — шаг назад во времени: estoy → dijo que estaba; vendré → dijo que vendría',
  blocks: [
    {
      kind: 'table',
      head: ['Прямая речь', 'Косвенная речь', 'Русский'],
      rows: [
        ['Estoy cansado', 'Dijo que estaba cansado', 'Он сказал, что он устал'],
        ['Tengo tiempo', 'Dijo que tenía tiempo', 'Он сказал, что у него есть время'],
        ['Vine ayer', 'Dijo que vino ayer', 'Он сказал, что приходил вчера'],
        ['Vendré mañana', 'Dijo que vendría mañana', 'Он сказал, что придёт завтра'],
      ],
    },
    { kind: 'points', items: [
      'Сдвиг на шаг назад: presente → imperfecto (soy → era), indefinido/perfecto → indefinido (vine → vino), futuro → condicional (vendré → vendría).',
      'По-русски почти всегда «сказал, что» + прошедшее: Dijo que no tenía tiempo — Он сказал, что у него нет времени.',
      'Вместо dijo — глаголы речи урока 111: Aseguró que estaba bien — Он заверил, что с ним всё хорошо.',
      'Согласование с подлежащим: Yo dije, Tú dijiste, Nosotros dijimos.',
    ] },
    { kind: 'examples', items: [
      { es: 'Dijo que estaba cansado', ru: 'Он сказал, что он устал' },
      { es: 'Dijo que no tenía tiempo', ru: 'Он сказал, что у него нет времени' },
      { es: 'Aseguró que estaba bien', ru: 'Он заверил, что с ним всё хорошо' },
      { es: 'Dijo que trabajaría', ru: 'Он сказал, что будет работать' },
    ] },
  ],
}

const refIndirectoPreguntas: RefTopic = {
  id: 'ref-indirecto-preguntas',
  title: 'Косвенные вопросы',
  titleEs: 'Estilo indirecto: preguntas',
  level: 'b1',
  lesson: 118,
  summary: 'si — «ли» в да/нет-вопросе; слово сохраняется: preguntó dónde vivía; ответ — dijo que sí',
  blocks: [
    {
      kind: 'table',
      head: ['Прямой вопрос', 'Косвенный вопрос', 'Русский'],
      rows: [
        ['¿Tienes tiempo?', 'Me preguntó si tenía tiempo', 'Он спросил, есть ли у меня время'],
        ['¿Dónde vives?', 'Me preguntó dónde vivía', 'Он спросил меня, где я живу'],
        ['¿Cuándo llegas?', 'Preguntó cuándo llegaba', 'Спросил, когда я приезжаю'],
      ],
    },
    { kind: 'points', items: [
      'Да/нет-вопрос в косвенной речи = si — «ли»: ¿Tienes tiempo? → preguntó si tenía tiempo.',
      'Вопросительное слово сохраняется, que после него НЕ нужен: preguntó dónde vivía.',
      'Ответ: Dijo que sí / Dijo que no — Он сказал, что да / что нет.',
      'И вопрос, и ответ стоят в прошлом — тот же сдвиг на шаг назад урока 117.',
    ] },
    { kind: 'examples', items: [
      { es: 'Me preguntó si tenía tiempo', ru: 'Он спросил, есть ли у меня время' },
      { es: 'Me preguntó dónde vivía', ru: 'Он спросил меня, где я живу' },
      { es: 'Dijo que sí', ru: 'Он сказал, что да' },
      { es: 'Dijo que no', ru: 'Он сказал, что нет' },
    ] },
  ],
}

const refPasivaSe: RefTopic = {
  id: 'ref-pasiva-se',
  title: 'Se vende: пассив',
  titleEs: 'La pasiva con se',
  level: 'b1',
  lesson: 120,
  summary: 'кто делает — неважно: Se vende casa, Se busca cocinero, Se habla español aquí',
  blocks: [
    {
      kind: 'table',
      head: ['Объявление', 'Русский', 'глагол'],
      rows: [
        ['Se vende casa', 'Продаётся дом', 'vender'],
        ['Se venden carros', 'Продаются машины', 'vender'],
        ['Se alquila apartamento', 'Сдаётся квартира', 'alquilar'],
        ['Se busca cocinero', 'Ищется повар', 'buscar'],
        ['Se necesita ayuda', 'Нужна помощь', 'necesitar'],
        ['Se habla español aquí', 'Здесь говорят по-испански', 'hablar'],
      ],
    },
    { kind: 'points', items: [
      'Формула: se + глагол в 3-м лице — кто делает, неважно. По-русски безлично: «продаётся», «говорят», «ищется».',
      'Согласование с подлежащим: Se vende casa (один) — Se venden carros (несколько).',
      'В объявлениях единственное число звучит естественней.',
      'Лица в вакансиях без артикля: Se busca cocinero, не «un cocinero».',
    ] },
    { kind: 'examples', items: [
      { es: 'Se habla español aquí', ru: 'Здесь говорят по-испански' },
      { es: 'Se vende casa', ru: 'Продаётся дом' },
      { es: 'Se busca cocinero', ru: 'Ищется повар' },
      { es: 'Se alquila apartamento', ru: 'Сдаётся квартира' },
    ] },
  ],
}

const refPorPara: RefTopic = {
  id: 'ref-por-para',
  title: 'Para или por',
  titleEs: 'Para o por',
  level: 'a2',
  lesson: 23,
  summary: 'para = «для, чтобы» (цель), por = «из-за, за» (причина): главная путаница A2',
  blocks: [
    {
      kind: 'table',
      head: ['Предлог', 'Когда', 'Пример', 'Русский'],
      rows: [
        ['para', 'цель, назначение', 'El regalo es para ti', 'Подарок для тебя'],
        ['para', 'адресат', 'Una mesa para dos', 'Стол на двоих'],
        ['para', 'срок «к»', 'Para mañana', 'К завтрашнему дню'],
        ['por', 'причина «из-за»', 'Gracias por la ayuda', 'Спасибо за помощь'],
        ['por', 'обмен «за»', 'Dos por veinte', 'Два за двадцать'],
        ['por', 'время суток', 'por la noche', 'ночью'],
      ],
    },
    { kind: 'points', items: [
      'Простое правило-подсказка: para смотрит ВПЕРЁД (для кого/зачем это), por смотрит НАЗАД (почему/за что).',
      'Устойчивые пары с por: por favor (пожалуйста), gracias por todo (спасибо за всё), por la mañana (утром).',
      '«чтобы + глагол» = para + инфинитив: Estudio para hablar español — Я учусь, чтобы говорить по-испански.',
      'Движение: por = «по/через» (по улице), para = «в направлении» (Voy para casa — разговорное «домой»).',
    ] },
    { kind: 'examples', items: [
      { es: 'El regalo es para ti', ru: 'Подарок для тебя' },
      { es: 'Gracias por todo', ru: 'Спасибо за всё' },
      { es: 'Trabajo por la noche', ru: 'Я работаю ночью' },
    ] },
  ],
}


// =========================================================
// B2 (уроки 121–160): перфектные формы haber, коннекторы,
// глаголы с предлогами, se accidental, молва, идиомы
// =========================================================

const refCondCompuesto: RefTopic = {
  id: 'ref-cond-compuesto',
  title: 'Habría hecho: condicional compuesto',
  titleEs: 'Condicional compuesto',
  level: 'b2',
  lesson: 121,
  summary: 'habría + причастие: то, что случилось бы РАНЬШЕ, если бы… — «закончил бы (уже)»',
  blocks: [
    {
      kind: 'table',
      head: ['Лицо', 'haber в condicional', 'hablar', 'comer'],
      rows: [
        ['yo', 'habría', 'habría hablado', 'habría comido'],
        ['tú', 'habrías', 'habrías hablado', 'habrías comido'],
        ['él/ella/usted', 'habría', 'habría hablado', 'habría comido'],
        ['nosotros', 'habríamos', 'habríamos hablado', 'habríamos comido'],
        ['ustedes/ellos', 'habrían', 'habrían hablado', 'habrían comido'],
      ],
    },
    { kind: 'points', items: [
      'Механика как в perfecto (he trabajado, урок 74), но haber в condicional. Причастие НЕ меняется по лицам и числам.',
      'Смысл: действие случилось бы РАНЬШЕ другого нереального: Yo habría terminado el informe — Я бы уже закончил отчёт.',
      'Русский перевод — «бы» + совершенный вид: habría terminado — «закончил бы».',
      'Чаще всего в паре с условием прошлого (урок 122): Si hubiera tenido tiempo, habría viajado.',
    ] },
    { kind: 'examples', items: [
      { es: 'Yo habría terminado el informe', ru: 'Я бы уже закончил отчёт' },
      { es: 'Habrían llegado antes', ru: 'Они бы уже приехали раньше' },
      { es: 'No habría dicho nada', ru: 'Я бы ничего не сказал' },
    ] },
  ],
}

const refSiHubiera: RefTopic = {
  id: 'ref-si-hubiera',
  title: 'Si hubiera…, habría…: нереальное прошлое',
  titleEs: 'Si + pluscuamperfecto de subjuntivo',
  level: 'b2',
  lesson: 122,
  summary: 'si + hubiera + причастие → habría + причастие: обе части о прошлом, которого не было',
  blocks: [
    {
      kind: 'table',
      head: ['Тип условия', 'Формула', 'Пример', 'Русский'],
      rows: [
        ['реальное (si + presente)', 'Si tienes tiempo, viaja', 'Si tienes tiempo, viaja', 'Если будет время — поезжай'],
        ['нереальное сейчас (урок 88)', 'Si + imperfecto de subj → condicional', 'Si tuviera tiempo, viajaría', 'Если бы (сейчас) было время — поехал бы'],
        ['нереальное в прошлом', 'Si + hubiera + part. → habría + part.', 'Si hubiera tenido tiempo, habría viajado', 'Если бы (тогда) было время — поехал бы'],
      ],
    },
    { kind: 'points', items: [
      'hubiera/hubieras/hubiera/hubiéramos/hubieran — imperfecto de subjuntivo от haber.',
      'Обе части о прошлом, которого не было: не было времени — и не поехал. Два шага назад.',
      'По-русски обе нереальные схемы звучат одинаково («если бы… то бы») — испанская форма различает глубину прошлого.',
    ] },
    { kind: 'examples', items: [
      { es: 'Si hubiera tenido tiempo, habría viajado', ru: 'Если бы у меня было время, я бы поехал' },
      { es: 'Si hubiéramos sabido, habríamos venido', ru: 'Если бы мы знали, мы бы пришли' },
      { es: '¿Qué habría pasado?', ru: 'Что бы случилось?' },
    ] },
  ],
}

const refFutPerfecto: RefTopic = {
  id: 'ref-fut-perfecto',
  title: 'Habré terminado: futuro perfecto',
  titleEs: 'Futuro perfecto',
  level: 'b2',
  lesson: 123,
  summary: 'habré + причастие: действие будет ЗАВЕРШЕНО к моменту — «к пятнице закончу»',
  blocks: [
    {
      kind: 'table',
      head: ['Лицо', 'haber в futuro', 'terminar', 'llegar'],
      rows: [
        ['yo', 'habré', 'habré terminado', 'habré llegado'],
        ['tú', 'habrás', 'habrás terminado', 'habrás llegado'],
        ['él/ella/usted', 'habrá', 'habrá terminado', 'habrá llegado'],
        ['nosotros', 'habremos', 'habremos terminado', 'habremos llegado'],
        ['ustedes/ellos', 'habrán', 'habrán terminado', 'habrán llegado'],
      ],
    },
    { kind: 'points', items: [
      'Маркеры момента: para el viernes (к пятнице), antes de las ocho (до восьми), cuando llegues (когда придёшь).',
      'По-русски — просто совершенное будущее: «закончу». Испанская форма добавляет «к сроку».',
      'habrá + причастие о прошлом (урок 124) — догадка: Seguramente habrá llegado — Наверное, он уже приехал.',
    ] },
    { kind: 'examples', items: [
      { es: 'Para el viernes habré terminado todo', ru: 'К пятнице я закончу всё' },
      { es: 'Cuando llegues, ya habré cocinado', ru: 'Когда ты придёшь, я уже приготовлю' },
    ] },
  ],
}

const refConectores: RefTopic = {
  id: 'ref-conectores',
  title: 'Además, por lo tanto, es decir: коннекторы',
  titleEs: 'Conectores del discurso',
  level: 'b2',
  lesson: 125,
  summary: 'además — добавить, por lo tanto — вывод, no obstante — против, es decir / o sea — пояснить',
  blocks: [
    {
      kind: 'table',
      head: ['Коннектор', 'Роль', 'Пример', 'Русский'],
      rows: [
        ['además', 'добавить аргумент', 'Además, es barato', 'К тому же это дёшево'],
        ['por lo tanto', 'сделать вывод', 'Por lo tanto, no puedo ir', 'Следовательно, я не могу пойти'],
        ['no obstante', 'противопоставить', 'No obstante, seguiré', 'Тем не менее я продолжу'],
        ['es decir', 'пояснить (нейтр.)', 'Es decir, mañana', 'То есть завтра'],
        ['o sea', 'пояснить (разгор.)', 'O sea, que no vendrá', 'То есть он не придёт'],
        ['de todos modos', 'при любом раскладе', 'De todos modos, gracias', 'В любом случае, спасибо'],
      ],
    },
    { kind: 'points', items: [
      'Коннектор стоит в начале предложения и отделяется запятой: Además, es barato.',
      'Без связок монолог — список предложений; с ними — рассуждение. Это главный признак B2.',
      'Аргументация: Por un lado…, por otro lado… — с одной стороны…, с другой стороны… (урок 158).',
    ] },
    { kind: 'examples', items: [
      { es: 'Además, necesito descansar', ru: 'К тому же мне нужно отдохнуть' },
      { es: 'Por lo tanto, hay que decidir', ru: 'Следовательно, надо решать' },
      { es: 'O sea, ¿empezamos mañana?', ru: 'То есть начинаем завтра?' },
    ] },
  ],
}

const refVerboPrep: RefTopic = {
  id: 'ref-verbo-prep',
  title: 'Verbo + preposición: свой предлог',
  titleEs: 'Verbos con preposición',
  level: 'b2',
  lesson: 127,
  summary: 'depender de, confiar en, recurrir a, ocuparse de, casarse con, soñar con — учим глагол сразу с предлогом',
  blocks: [
    {
      kind: 'table',
      head: ['Глагол + предлог', 'Русский', 'Пример', 'Перевод'],
      rows: [
        ['depender DE', 'зависеть от', 'Depende de ti', 'Зависит от тебя'],
        ['confiar EN', 'доверять кому-то', 'Confío en ti', 'Я тебе доверяю'],
        ['recurrir A', 'обращаться к', 'Recurro a mi familia', 'Обращаюсь к семье'],
        ['ocuparse DE', 'заниматься чем-то', 'Me ocupo de los niños', 'Я занимаюсь детьми'],
        ['casarse CON', 'жениться на', 'Se casa con María', 'Он женится на Марии'],
        ['soñar CON', 'мечтать о', 'Sueño con viajar', 'Мечтаю путешествовать'],
      ],
    },
    { kind: 'points', items: [
      'Предлог нельзя выбрать по-русски: русский «зависеть от» подсказывает de, но «доверять кому-то» — не подсказывает en.',
      'Учим глагол СРАЗУ с предлогом, как одно слово: «depender de», «confiar en».',
      'Относительные с предлогом (урок 129): el motivo por el que… — причина, по которой…; la casa en la que vivo — дом, в котором я живу.',
    ] },
    { kind: 'examples', items: [
      { es: 'Todo depende del tiempo', ru: 'Всё зависит от погоды' },
      { es: 'Sueño con volver', ru: 'Мечтаю вернуться' },
      { es: 'Este es el motivo por el que llamé', ru: 'Вот причина, по которой я позвонил' },
    ] },
  ],
}

const refSeAccidental: RefTopic = {
  id: 'ref-se-accidental',
  title: 'Se me olvidó: нечаянность',
  titleEs: 'El se accidental',
  level: 'b2',
  lesson: 151,
  summary: 'se + me/te/le + глагол + вещь: «само забылось» — вины не видно',
  blocks: [
    {
      kind: 'table',
      head: ['Лицо', 'Ед.ч.', 'Мн.ч.', 'Русский'],
      rows: [
        ['yo', 'Se me olvida la llave', 'Se me olvidan las llaves', 'Я забыл ключ / ключи'],
        ['tú', 'Se te olvida', 'Se te olvidan', 'Ты забываешь'],
        ['él/ella', 'Se le olvida', 'Se le olvidan', 'Он(а) забывает'],
        ['nosotros', 'Se nos olvida', 'Se nos olvidan', 'Мы забываем'],
        ['ustedes', 'Se les olvida', 'Se les olvidan', 'Они забывают'],
      ],
    },
    { kind: 'points', items: [
      'Число глагола — по вещи: Se me olvida el teléfono — Se me olvidan los teléfonos.',
      'Работает не только с olvidar: Se me rompió el carro — Машина сломалась (у меня, нечаянно).',
      'По-русски — обычное «я забыл»: испанская форма добавляет «само собой» — лёгкое оправдание.',
    ] },
    { kind: 'examples', items: [
      { es: 'Se me olvidaron las llaves', ru: 'Я нечаянно забыл ключи' },
      { es: 'Se nos rompió el carro', ru: 'У нас сломалась машина' },
    ] },
  ],
}

const refSeDice: RefTopic = {
  id: 'ref-se-dice',
  title: 'Se dice que…: молва',
  titleEs: 'Se dice que…',
  level: 'b2',
  lesson: 152,
  summary: 'безличная молва: говорят вообще, источник не назван — Se dice que va a llover',
  blocks: [
    {
      kind: 'table',
      head: ['Формула', 'Пример', 'Русский'],
      rows: [
        ['se dice que + futuro', 'Se dice que llegará mañana', 'Говорят, он завтра приедет'],
        ['se dice que + presente', 'Se dice que es difícil', 'Говорят, это трудно'],
        ['dicen que… (без se)', 'Dicen que va a llover', 'Говорят, дождь будет'],
        ['se cree que…', 'Se cree que viene', 'Считается, что он придёт'],
      ],
    },
    { kind: 'points', items: [
      'Это пассив урока 120 в роли молвы: подлежащего-человека нет ни в испанском, ни в русском.',
      'Подлежащее после que согласуется с формой: Se dice que vendrá — говорят, он придёт; Se dice que vendrán — придут.',
      'Для слухов о будущем будущее время: Se dice que el gobierno va a subir los impuestos.',
    ] },
    { kind: 'examples', items: [
      { es: 'Se dice que va a llover', ru: 'Говорят, что будет дождь' },
      { es: 'Se dice que el restaurante es bueno', ru: 'Говорят, ресторан хороший' },
    ] },
  ],
}

const refIdioms: RefTopic = {
  id: 'ref-idiomas-b2',
  title: 'Идиомы: meter la pata и друзья',
  titleEs: 'Modismos',
  level: 'b2',
  lesson: 155,
  summary: 'сел в лужу, скучать, всё равно, осознать, испортить, разыгрывать — целиком, не слово в слово',
  blocks: [
    {
      kind: 'table',
      head: ['Идиома', 'Дословно', 'Смысл', 'Пример'],
      rows: [
        ['meter la pata', 'вставить лапу', 'сел в лужу', 'Metí la pata delante del jefe'],
        ['echar de menos', 'кидать в меньшее', 'скучать (Испания)', 'Echo de menos a mi familia'],
        ['dar igual', 'делать равным', 'быть всё равно', 'Me da igual'],
        ['darse cuenta de', 'дать себе счёт', 'осознать, заметить', 'No me di cuenta del error'],
        ['echar a perder', 'кинуть портить', 'испортить', 'La lluvia echó a perder el viaje'],
        ['tomar el pelo', 'тянуть за волос', 'разыгрывать', '¡Me tomas el pelo!'],
      ],
    },
    { kind: 'points', items: [
      'Идиомы не переводятся слово в слово: учим целиком, как пословицы.',
      'echar de menos — Испания; в Латаме — extrañar (урок 104).',
      'Возвратные идиомы меняются по лицам: Te diste cuenta — ты заметил; No me di cuenta — я не заметил.',
    ] },
    { kind: 'examples', items: [
      { es: 'Metí la pata delante del jefe', ru: 'Я сел в лужу перед начальником' },
      { es: 'No me di cuenta del error', ru: 'Я не заметил ошибки' },
      { es: '¡Me tomas el pelo!', ru: 'Ты меня разыгрываешь!' },
    ] },
  ],
}

const refIndirectoFuturo: RefTopic = {
  id: 'ref-indirecto-futuro',
  title: 'Косвенная речь III: сдвиг времён',
  titleEs: 'Estilo indirecto III',
  level: 'b2',
  lesson: 157,
  summary: 'сдвиг на шаг назад: present → imperfecto, futuro → condicional, perfecto → pluscuamperfecto',
  blocks: [
    {
      kind: 'table',
      head: ['Прямая речь', 'Косвенная речь', 'Пример', 'Русский'],
      rows: [
        ['presente', 'imperfecto', '«Soy» → Dijo que era', 'сказал, что он…'],
        ['indefinido', 'pluscuamperfecto', '«Vine» → Dijo que había venido', 'сказал, что приходил'],
        ['futuro', 'condicional', '«Vendré» → Dijo que vendría', 'сказал, что придёт'],
        ['perfecto', 'pluscuamperfecto', '«He ido» → Dijo que había ido', 'сказал, что ходил'],
      ],
    },
    { kind: 'points', items: [
      'Русский не сдвигает будущее: «придёт» и в прямой, и в косвенной речи — сдвиг показывает только испанская форма.',
      'Al parecer, — по-видимому: Al parecer, todo salió bien.',
      'Вопросы косвенные: Me preguntó SI/DÓNDE/CUÁNDO + прошедшее (урок 118).',
    ] },
    { kind: 'examples', items: [
      { es: 'Yo dije que vendría', ru: 'Я сказал, что приду' },
      { es: 'Dijo que había terminado', ru: 'Он сказал, что закончил' },
      { es: 'Al parecer, vendrán', ru: 'По-видимому, они придут' },
    ] },
  ],
}

/** Все темы справочника (порядок = порядок уровней и уроков) */
export const REFERENCE_TOPICS: RefTopic[] = [
  // Алфавит и чтение — фундамент, в начале списка
  refAlphabet,
  refAcentos,
  refLetras,
  refPronombres,
  refArticulos,
  refPlural,
  refSerEstar,
  refPreguntas,
  refPresente,
  refAdjetivos,
  refPosesivos,
  refEste,
  refGustar,
  refHay,
  refTener,
  refPreposiciones,
  refComplementos,
  refGerundio,
  refImperativo,
  refNumerosTiempo,
  refAdverbios,
  refRescate,
  refCortesia,
  // A2
  refDiptongos,
  refIndefinido,
  refComparaciones,
  refReflexivos,
  refImperfecto,
  refFuturo,
  refPorPara,
  refPerfecto,
  refDosPasados,
  refDiptongacion,
  refCondicional,
  refImperativoNeg,
  refImperativoPlace,
  refTresPasados,
  // B1
  refSubjuntivo,
  refSubjQuiero,
  refSubjEmociones,
  refSubjDuda,
  refCuandoSubj,
  refRelativesSubj,
  refSubjImperfecto,
  refSiCondicional,
  refAunque,
  refOpinion,
  refIndirecto,
  refIndirectoPreguntas,
  refPasivaSe,
  // B2
  refCondCompuesto,
  refSiHubiera,
  refFutPerfecto,
  refConectores,
  refVerboPrep,
  refSeAccidental,
  refSeDice,
  refIdioms,
  refIndirectoFuturo,
]

/** Тема по идентификатору */
export function getRefTopic(id: string): RefTopic | undefined {
  return REFERENCE_TOPICS.find((t) => t.id === id)
}
