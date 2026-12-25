// ============================================================
// shared/data/words/expansion.ts — расширение словаря A1–A2
// (уроки 51–67, волна 3): семья II, животные, природа, еда II,
// дом и кухня, город II и направления, профессии II, тело II и
// здоровье II, транспорт II, одежда II, эмоции и характер,
// глаголы IV–V, школа/работа/связь, порядковые, страны.
//
// Все слова с классами (nounClass) автоматически попадают в
// тематические пулы движка фраз; курируемые списки сочетаемости
// — в shared/phrases/collocations.ts (ADJ_NOUN_CLASSES для
// новых прилагательных, TENER_NOUN_IDS, VERB_OBJ_ALLOWED).
// ============================================================

import type { RuCaseKey, Word } from '../../types'
import { a, adv, invA, n, v, forms, cstr, regularForms, ruPast } from './helpers'

/**
 * Русский род перевода, когда механическое правило по окончанию
 * ошибается (см. nouns.ts): таксИ, урОк, рОт, уХо, сАлАт…
 */
const RU_GENDER: Record<string, 'm' | 'f' | 'n'> = {
  // семья II
  'n-abuelo': 'm',  // дедушка — м.р. (нарушает «а → ж.р.»)
  'n-tio': 'm',     // дядя — м.р.
  // еда II
  'n-naranja': 'm',     // апельсин — м.р.
  'n-lechuga': 'm',     // салат — м.р.
  'n-cebolla': 'm',     // лук — м.р.
  'n-sopa': 'm',        // суп — м.р.
  'n-ensalada': 'm',    // салат (блюдо) — м.р.
  'n-galleta': 'n',     // печенье — с.р.
  'n-pimienta': 'm',    // перец — м.р.
  // город II и направления
  'n-esquina': 'm',   // угол — м.р.
  'n-oficina': 'm',   // офис — м.р.
  'n-fabrica': 'm',   // завод — м.р.
  'n-correo': 'f',    // почта — ж.р.
  'n-clase': 'm',     // класс — м.р. (clase — ж.р.)
  // животные на «-ь» — м.р. (эвристика «-ь → ж.р.» ошибалась)
  'n-oso': 'm',       // медведь — м.р.
  'n-conductor': 'm', // водитель — м.р.
  'n-cinturon': 'm',  // ремень — м.р.
  'n-novio': 'm',     // парень — м.р. («У него был парень», не «была») (аудит фраз)
  'n-barco': 'm',     // корабль — м.р. (нарушает «ь → ж.р.»)
  // тело II
  'n-boca': 'm',    // рот — м.р.
  'n-nariz': 'm',   // нос — м.р.
  'n-oreja': 'n',   // ухо — с.р.
  'n-cara': 'n',    // лицо — с.р.
  'n-brazo': 'f',   // рука — ж.р.
  'n-rodilla': 'n', // колено — с.р.
  // здоровье II
  'n-tos': 'm',    // кашель — м.р.
  'n-gripe': 'm',  // грипп — м.р.
  'n-receta': 'm', // рецепт — м.р.
  // транспорт II
  'n-taxi': 'n',    // такси — с.р. (несклоняемое)
  'n-maleta': 'm',  // чемодан — м.р.
  // одежда II
  'n-bota': 'm',    // сапог — м.р.
  'n-bufanda': 'm', // шарф — м.р.
  // дом и кухня
  'n-tenedor': 'f', // вилка — ж.р.
  'n-plato': 'f',   // тарелка — ж.р.
  // природа
  'n-mediodia': 'm', // полдень — м.р. (нарушает «ь → ж.р.»)
  // работа
  'n-colega': 'm', // коллега — м.р. (общий род)
  // дополнение волны 3
  'n-labio': 'f',       // губа — ж.р.
  'n-unna': 'm',        // ноготь — м.р.
  'n-boton': 'f',       // пуговица — ж.р.
  'n-camara': 'm',      // фотоаппарат — м.р.
  'n-apartamento': 'f', // квартира — ж.р.
  'n-reunion': 'n',     // совещание — с.р.
  // волна 3, продолжение (68–73): «то, что нужно говорить на Кубе»
  'n-paloma': 'm',    // голубь — м.р. (нарушает «ь → ж.р.»)
  'n-batido': 'm',    // коктейль — м.р. (нарушает «ь → ж.р.»)
}

/** Русские переводы, существующие только во мн.ч. */
const RU_PLURAL_ONLY = new Set(['n-lentes', 'n-vacaciones', 'n-pelo', 'n-gente', 'n-efectivo'])

/**
 * Род русского слова для конкретных падежных форм RU_CASES, когда
 * переопределение использует ДРУГОЕ слово, чем ru[0]: campo →
 * «в деревне» (деревня — ж.р.), а ru[0] «поле» — с.р. Без этого
 * определитель согласуется с ru[0]: «в том деревне» (аудит фраз).
 * Ключи — ключи RU_CASES (a/en/de/sobre…), значения — род формы.
 */
const RU_CASE_GENDER: Record<string, Partial<Record<RuCaseKey, 'm' | 'f' | 'n'>>> = {
  'n-campo': { a: 'f', en: 'f', de: 'f', sobre: 'f' }, // «в деревню», не «в то поле»
}

/**
 * Русские падежные формы для переводов с предлогами:
 * «Voy a la montaña» → «иду в горы», «Voy al museo» → «иду в музей».
 */
const RU_CASES: Record<string, Partial<Record<RuCaseKey, string>>> = {
  // --- Природа (урок 53): места назначения ---
  'n-mar': { a: 'к морю', en: 'в море', de: 'из моря', sobre: 'о море' },
  'n-montana': { a: 'на гору', en: 'на горе', de: 'с горы', sobre: 'о горе' },
  'n-rio': { a: 'к реке', en: 'на реке', de: 'с реки', sobre: 'о реке' },
  'n-lago': { a: 'к озеру', en: 'на озере', de: 'с озера', sobre: 'о озере' },
  'n-bosque': { a: 'в лес', en: 'в лесу', de: 'из леса', sobre: 'о лесу' },
  'n-campo': { a: 'в деревню', en: 'в деревне', de: 'из деревни', sobre: 'о деревне' },
  'n-isla': { a: 'на остров', en: 'на острове', de: 'с острова', sobre: 'об острове' },
  // --- Дом и кухня (55): комнаты и места дома ---
  'n-sala': { a: 'в зал', en: 'в зале', de: 'из зала', sobre: 'о зале' },
  'n-jardin': { a: 'в сад', en: 'в саду', de: 'из сада', sobre: 'о саду' },
  // --- Город II (56): учреждения ---
  'n-museo': { a: 'в музей', en: 'в музее', de: 'из музея', sobre: 'о музее' },
  'n-iglesia': { a: 'в церковь', en: 'в церкви', de: 'из церкви', sobre: 'о церкви' },
  'n-biblioteca': { a: 'в библиотеку', en: 'в библиотеке', de: 'из библиотеки', sobre: 'о библиотеке' },
  'n-oficina': { a: 'в офис', en: 'в офисе', de: 'из офиса', sobre: 'об офисе' },
  'n-fabrica': { a: 'на завод', en: 'на заводе', de: 'с завода', sobre: 'о заводе' },
  'n-correo': { a: 'на почту', en: 'на почте', de: 'с почты', sobre: 'о почте' },
  'n-plaza': { a: 'на площадь', en: 'на площади', de: 'с площади', sobre: 'о площади' },
  'n-supermercado': { a: 'в супермаркет', en: 'в супермаркете', de: 'из супермаркета', sobre: 'о супермаркете' },
  'n-bar': { a: 'в бар', en: 'в баре', de: 'из бара', sobre: 'о баре' },
  'n-cine': { a: 'в кино', en: 'в кино', de: 'из кино', sobre: 'о кино' },
  'n-teatro': { a: 'в театр', en: 'в театре', de: 'из театра', sobre: 'о театре' },
  'n-universidad': { a: 'в университет', en: 'в университете', de: 'из университета', sobre: 'об университете' },
  'n-clase': { a: 'в класс', en: 'в классе', de: 'из класса', sobre: 'о классе' },
  // --- Страны (67): «Voy a México» → «еду в Мексику» ---
  'n-mexico': { a: 'в Мексику', en: 'в Мексике', de: 'из Мексики', sobre: 'о Мексике' },
  'n-espana': { a: 'в Испанию', en: 'в Испании', de: 'из Испании', sobre: 'об Испании' },
  'n-colombia': { a: 'в Колумбию', en: 'в Колумбии', de: 'из Колумбии', sobre: 'о Колумбии' },
  'n-argentina': { a: 'в Аргентину', en: 'в Аргентине', de: 'из Аргентины', sobre: 'об Аргентине' },
  'n-cuba': { a: 'на Кубу', en: 'на Кубе', de: 'с Кубы', sobre: 'о Кубе' },
  'n-peru': { a: 'в Перу', en: 'в Перу', de: 'из Перу', sobre: 'о Перу' },
  'n-chile': { a: 'в Чили', en: 'в Чили', de: 'из Чили', sobre: 'о Чили' },
  'n-estados-unidos': { a: 'в США', en: 'в США', de: 'из США', sobre: 'о США' },
  // острова и Россия: остров — «на», Россия — полный набор форм
  'n-rusia': { a: 'в Россию', en: 'в России', de: 'из России', sobre: 'о России' },
  'n-pais': { sobre: 'о стране' },
  // --- Покупки (урок 73): места назначения — «Voy a la bodega» → «иду в бодегу» ---
  'n-bodega': { a: 'в бодегу', en: 'в бодеге', de: 'из бодеги' },
  'n-panaderia': { a: 'в пекарню', en: 'в пекарне', de: 'из пекарни' },
  'n-agromercado': { a: 'на агрорынок', en: 'на агрорынке', de: 'с агрорынка' },
  'n-carniceria': { a: 'в мясную лавку', en: 'в мясной лавке', de: 'из мясной лавки' },
  // --- Imperativo III (79): «Vamos al centro» → «давай в центр» ---
  'n-centro': { a: 'в центр', en: 'в центре', de: 'из центра', sobre: 'о центре' },
  // --- Транспорт (45 + 59): «на чём еду» в t-transport-ir. barco/camion
  // добавлены позже и остались без en-case: fallback с именительным
  // давал «еду на корабль / на грузовик» (аудит фраз). Несклоняемые
  // taxi/metro прописаны для явности — их fallback случайно верен
  'n-barco': { en: 'на корабле' },
  'n-camion': { en: 'на грузовике' },
  'n-taxi': { en: 'на такси' },
  'n-metro': { en: 'на метро' },
}

/** Механический род русского слова: consonant/й → м.р., а/я/ь → ж.р., о/е → с.р. */
function ruGenderFromWord(ru: string): 'm' | 'f' | 'n' {
  const w = ru.replace(/\s*\(.*\)\s*/, '')
  if (/[ое]$/.test(w) && w.length > 1) return 'n'
  if (/[аяь]$/.test(w)) return 'f'
  return 'm'
}

function withRuMeta(words: Word[]): Word[] {
  return words.map((w) => ({
    ...w,
    ruGender: RU_GENDER[w.id] ?? ruGenderFromWord(w.ru[0] ?? w.es),
    ruPluralOnly: RU_PLURAL_ONLY.has(w.id) || undefined,
    ruCases: RU_CASES[w.id],
    ruCaseGender: RU_CASE_GENDER[w.id],
  }))
}

// ============================================================
// Урок 51: семья II
// ============================================================
const NOUNS_FAMILY2: Word[] = withRuMeta([
  n('n-abuelo', 'abuelo', 'm', 'abuelos', ['дедушка'], 51, 'family'),
  n('n-abuela', 'abuela', 'f', 'abuelas', ['бабушка'], 51, 'family'),
  n('n-tio', 'tío', 'm', 'tíos', ['дядя'], 51, 'family'),
  n('n-tia', 'tía', 'f', 'tías', ['тётя'], 51, 'family'),
  n('n-primo', 'primo', 'm', 'primos', ['двоюродный брат'], 51, 'family'),
  n('n-prima', 'prima', 'f', 'primas', ['двоюродная сестра'], 51, 'family'),
  n('n-esposo', 'esposo', 'm', 'esposos', ['супруг'], 51, 'family'),
  n('n-esposa', 'esposa', 'f', 'esposas', ['супруга', 'жена'], 51, 'family'),
  n('n-marido', 'marido', 'm', 'maridos', ['муж'], 51, 'family'),
  n('n-novio', 'novio', 'm', 'novios', ['парень', 'жених'], 51, 'family', { ruHint: 'mi novio — мой парень; la novia — девушка/невеста' }),
  n('n-novia', 'novia', 'f', 'novias', ['девушка', 'невеста'], 51, 'family'),
  n('n-nieto', 'nieto', 'm', 'nietos', ['внук'], 51, 'family'),
  n('n-nieta', 'nieta', 'f', 'nietas', ['внучка'], 51, 'family'),
  n('n-sobrino', 'sobrino', 'm', 'sobrinos', ['племянник'], 51, 'family'),
  n('n-sobrina', 'sobrina', 'f', 'sobrinas', ['племянница'], 51, 'family'),
  n('n-gente', 'gente', 'f', 'gentes', ['люди', 'народ'], 51, 'person', { ruHint: 'la gente — люди (ед.ч. по-испански!)' }),
  n('n-pareja', 'pareja', 'f', 'parejas', ['пара', 'партнёр'], 51, 'person'),
  n('n-bebe', 'bebé', 'm', 'bebés', ['малыш', 'младенец'], 51, 'family'),
])

// ============================================================
// Урок 52: животные
// ============================================================
const NOUNS_ANIMALS: Word[] = withRuMeta([
  n('n-perro', 'perro', 'm', 'perros', ['собака', 'пёс'], 52, 'animal'),
  n('n-gato', 'gato', 'm', 'gatos', ['кошка', 'кот'], 52, 'animal'),
  n('n-pajaro', 'pájaro', 'm', 'pájaros', ['птица'], 52, 'animal'),
  n('n-caballo', 'caballo', 'm', 'caballos', ['лошадь'], 52, 'animal'),
  n('n-vaca', 'vaca', 'f', 'vacas', ['корова'], 52, 'animal'),
  n('n-cerdo', 'cerdo', 'm', 'cerdos', ['свинья'], 52, 'animal'),
  n('n-oveja', 'oveja', 'f', 'ovejas', ['овца'], 52, 'animal'),
  n('n-pez', 'pez', 'm', 'peces', ['рыба (живая)'], 52, 'animal', { ruHint: 'pez — живая рыба, pescado — рыба на столе' }),
  n('n-oso', 'oso', 'm', 'osos', ['медведь'], 52, 'animal'),
  n('n-leon', 'león', 'm', 'leones', ['лев'], 52, 'animal'),
  n('n-raton', 'ratón', 'm', 'ratones', ['мышь'], 52, 'animal'),
  n('n-tortuga', 'tortuga', 'f', 'tortugas', ['черепаха'], 52, 'animal'),
  n('n-gallina', 'gallina', 'f', 'gallinas', ['курица'], 52, 'animal'),
  n('n-mono', 'mono', 'm', 'monos', ['обезьяна'], 52, 'animal'),
  n('n-conejo', 'conejo', 'm', 'conejos', ['кролик', 'заяц'], 52, 'animal'),
  n('n-serpiente', 'serpiente', 'f', 'serpientes', ['змея'], 52, 'animal'),
  n('n-lobo', 'lobo', 'm', 'lobos', ['волк'], 52, 'animal'),
  n('n-gallo', 'gallo', 'm', 'gallos', ['петух'], 52, 'animal', { ruHint: 'На Кубе петухи поют с рассвета: el gallo canta' }),
  n('n-pato', 'pato', 'm', 'patos', ['утка'], 52, 'animal'),
  n('n-paloma', 'paloma', 'f', 'palomas', ['голубь'], 52, 'animal'),
  n('n-loro', 'loro', 'm', 'loros', ['попугай'], 52, 'animal', { esAlt: ['cotorra'], ruHint: 'В Латинской Америке попугаев часто зовут cotorra' }),
  n('n-cabra', 'cabra', 'f', 'cabras', ['коза'], 52, 'animal'),
  n('n-lagartija', 'lagartija', 'f', 'lagartijas', ['ящерица'], 52, 'animal', { ruHint: 'Ящерицы бегают по стенам каждого дома на Кубе' }),
])

// ============================================================
// Урок 53: природа
// ============================================================
const NOUNS_NATURE: Word[] = withRuMeta([
  n('n-arbol', 'árbol', 'm', 'árboles', ['дерево'], 53, 'thing'),
  n('n-flor', 'flor', 'f', 'flores', ['цветок'], 53, 'thing'),
  n('n-mar', 'mar', 'm', 'mares', ['море'], 53, 'place'),
  n('n-montana', 'montaña', 'f', 'montañas', ['гора', 'горы'], 53, 'place'),
  n('n-rio', 'río', 'm', 'ríos', ['река'], 53, 'place'),
  n('n-lago', 'lago', 'm', 'lagos', ['озеро'], 53, 'place'),
  n('n-bosque', 'bosque', 'm', 'bosques', ['лес'], 53, 'place'),
  n('n-cielo', 'cielo', 'm', 'cielos', ['небо'], 53, 'thing'),
  n('n-luna', 'luna', 'f', 'lunas', ['луна', 'месяц (спутник)'], 53, 'thing'),
  n('n-estrella', 'estrella', 'f', 'estrellas', ['звезда'], 53, 'thing'),
  n('n-campo', 'campo', 'm', 'campos', ['поле', 'деревня'], 53, 'place'),
  n('n-planta', 'planta', 'f', 'plantas', ['растение'], 53, 'thing'),
  n('n-isla', 'isla', 'f', 'islas', ['остров'], 53, 'place'),
])

// ============================================================
// Урок 54: еда и напитки II
// ============================================================
const NOUNS_FOOD2: Word[] = withRuMeta([
  n('n-naranja', 'naranja', 'f', 'naranjas', ['апельсин'], 54, 'food'),
  n('n-limon', 'limón', 'm', 'limones', ['лимон'], 54, 'food'),
  n('n-fresa', 'fresa', 'f', 'fresas', ['клубника'], 54, 'food'),
  n('n-papa', 'papa', 'f', 'papas', ['картошка'], 54, 'food', { esAlt: ['patata'], ruHint: 'papa — Латинская Америка; patata — Испания' }),
  n('n-cebolla', 'cebolla', 'f', 'cebollas', ['лук'], 54, 'food'),
  n('n-lechuga', 'lechuga', 'f', 'lechugas', ['салат (листья)'], 54, 'food'),
  n('n-zanahoria', 'zanahoria', 'f', 'zanahorias', ['морковь'], 54, 'food'),
  n('n-sopa', 'sopa', 'f', 'sopas', ['суп'], 54, 'food'),
  n('n-ensalada', 'ensalada', 'f', 'ensaladas', ['салат (блюдо)'], 54, 'food'),
  n('n-pastel', 'pastel', 'm', 'pasteles', ['торт'], 54, 'food'),
  n('n-helado', 'helado', 'm', 'helados', ['мороженое'], 54, 'food'),
  n('n-chocolate', 'chocolate', 'm', 'chocolates', ['шоколад'], 54, 'food'),
  n('n-mantequilla', 'mantequilla', 'f', 'mantequillas', ['сливочное масло'], 54, 'food'),
  n('n-aceite', 'aceite', 'm', 'aceites', ['масло'], 54, 'food', { ruHint: 'aceite de oliva — оливковое масло' }),
  n('n-pimienta', 'pimienta', 'f', 'pimientas', ['перец'], 54, 'food'),
  n('n-te', 'té', 'm', 'tés', ['чай'], 54, 'drink'),
  n('n-refresco', 'refresco', 'm', 'refrescos', ['газировка'], 54, 'drink'),
  n('n-galleta', 'galleta', 'f', 'galletas', ['печенье'], 54, 'food'),
  n('n-jamon', 'jamón', 'm', 'jamones', ['ветчина'], 54, 'food'),
  n('n-tortilla', 'tortilla', 'f', 'tortillas', ['тортилья (лепёшка)'], 54, 'food', { ruHint: 'в Мексике tortilla — основа тако' }),
  n('n-maiz', 'maíz', 'm', 'maíces', ['кукуруза'], 54, 'food', { ruHint: 'z → c во мн.ч.: maíces' }),
  n('n-frijol', 'frijol', 'm', 'frijoles', ['фасоль'], 54, 'food', { ruHint: 'los frijoles — фасоль (Лат. Ам.); в Испании las alubias' }),
  n('n-desayuno', 'desayuno', 'm', 'desayunos', ['завтрак'], 54, 'food'),
  n('n-almuerzo', 'almuerzo', 'm', 'almuerzos', ['обед'], 54, 'food'),
  n('n-cena', 'cena', 'f', 'cenas', ['ужин'], 54, 'food'),
])

// ============================================================
// Урок 55: дом и кухня
// ============================================================
const NOUNS_HOUSE2: Word[] = withRuMeta([
  n('n-sala', 'sala', 'f', 'salas', ['зал', 'гостиная'], 55, 'place'),
  n('n-jardin', 'jardín', 'm', 'jardines', ['сад'], 55, 'place'),
  n('n-pared', 'pared', 'f', 'paredes', ['стена'], 55, 'thing'),
  n('n-suelo', 'suelo', 'm', 'suelos', ['пол'], 55, 'thing'),
  n('n-nevera', 'nevera', 'f', 'neveras', ['холодильник'], 55, 'thing', { esAlt: ['refrigerador'] }),
  n('n-horno', 'horno', 'm', 'hornos', ['духовка', 'печь'], 55, 'thing'),
  n('n-estufa', 'estufa', 'f', 'estufas', ['плита'], 55, 'thing', { ruHint: 'la estufa — плита (Лат. Ам.); в Испании la cocina' }),
  n('n-plato', 'plato', 'm', 'platos', ['тарелка', 'блюдо'], 55, 'thing'),
  n('n-vaso', 'vaso', 'm', 'vasos', ['стакан'], 55, 'thing'),
  n('n-taza', 'taza', 'f', 'tazas', ['чашка'], 55, 'thing'),
  n('n-cuchara', 'cuchara', 'f', 'cucharas', ['ложка'], 55, 'thing'),
  n('n-tenedor', 'tenedor', 'm', 'tenedores', ['вилка'], 55, 'thing'),
  n('n-cuchillo', 'cuchillo', 'm', 'cuchillos', ['нож'], 55, 'thing'),
  n('n-toalla', 'toalla', 'f', 'toallas', ['полотенце'], 55, 'thing'),
  n('n-jabon', 'jabón', 'm', 'jabones', ['мыло'], 55, 'thing'),
  n('n-espejo', 'espejo', 'm', 'espejos', ['зеркало'], 55, 'thing'),
  n('n-lampara', 'lámpara', 'f', 'lámparas', ['лампа'], 55, 'thing'),
  n('n-sofa', 'sofá', 'm', 'sofás', ['диван'], 55, 'thing', { esAlt: ['sofà'] }),
  n('n-escalera', 'escalera', 'f', 'escaleras', ['лестница'], 55, 'thing'),
  n('n-garaje', 'garaje', 'm', 'garajes', ['гараж'], 55, 'place'),
  n('n-alfombra', 'alfombra', 'f', 'alfombras', ['ковёр'], 55, 'thing'),
  n('n-apartamento', 'apartamento', 'm', 'apartamentos', ['квартира'], 55, 'place', {
    ruHint: 'el apartamento — квартира (по-русски ж.р.)',
  }),
])

// ============================================================
// Урок 56: город II, учреждения и направления
// ============================================================
const NOUNS_CITY2: Word[] = withRuMeta([
  n('n-museo', 'museo', 'm', 'museos', ['музей'], 56, 'place'),
  n('n-iglesia', 'iglesia', 'f', 'iglesias', ['церковь'], 56, 'place'),
  n('n-biblioteca', 'biblioteca', 'f', 'bibliotecas', ['библиотека'], 56, 'place'),
  n('n-oficina', 'oficina', 'f', 'oficinas', ['офис'], 56, 'place'),
  n('n-fabrica', 'fábrica', 'f', 'fábricas', ['завод'], 56, 'place'),
  n('n-correo', 'correo', 'm', 'correos', ['почта'], 56, 'place'),
  n('n-plaza', 'plaza', 'f', 'plazas', ['площадь'], 56, 'place'),
  n('n-supermercado', 'supermercado', 'm', 'supermercados', ['супермаркет'], 56, 'place'),
  n('n-bar', 'bar', 'm', 'bares', ['бар'], 56, 'place'),
  n('n-cine', 'cine', 'm', 'cines', ['кинотеатр'], 56, 'place'),
  n('n-teatro', 'teatro', 'm', 'teatros', ['театр'], 56, 'place'),
  n('n-puente', 'puente', 'm', 'puentes', ['мост'], 56, 'place'),
  n('n-gasolinera', 'gasolinera', 'f', 'gasolineras', ['заправка'], 56, 'place'),
])

const ADVERBS_DIRECTION: Word[] = [
  adv('adv-derecha', 'a la derecha', ['направо', 'справа'], 56, {}, { ruHint: 'Gire a la derecha — поверните направо' }),
  adv('adv-izquierda', 'a la izquierda', ['налево', 'слева'], 56, {}, { ruHint: 'a la izquierda — налево; не путать с derecha' }),
  adv('adv-recto', 'todo recto', ['прямо'], 56, {}, { ruHint: 'Siga todo recto — идите прямо' }),
  adv('adv-arriba', 'arriba', ['наверху'], 56, {}, { ruHint: 'El gato está arriba — кот наверху' }),
  adv('adv-abajo', 'abajo', ['внизу'], 56, {}),
  adv('adv-delante', 'delante (de)', ['впереди', 'перед'], 56, {}),
  adv('adv-detras', 'detrás (de)', ['позади', 'за'], 56, {}, { ruHint: 'detrás (de) — позади; delante (de) — впереди' }),
  adv('adv-enfrente', 'enfrente (de)', ['напротив'], 56, {}),
  adv('adv-quizas', 'quizás', ['наверное', 'может быть'], 56, {}, { ruHint: 'quizás — допущение, не место' }),
]

const NOUNS_DIRECTION: Word[] = withRuMeta([
  n('n-esquina', 'esquina', 'f', 'esquinas', ['угол (улицы)'], 56, 'place'),
  n('n-semaforo', 'semáforo', 'm', 'semáforos', ['светофор'], 56, 'thing'),
])

// ============================================================
// Урок 57: профессии II
// ============================================================
const NOUNS_PROF2: Word[] = withRuMeta([
  n('n-cocinero', 'cocinero', 'm', 'cocineros', ['повар'], 57, 'person'),
  n('n-camarero', 'camarero', 'm', 'camareros', ['официант'], 57, 'person', { esAlt: ['mesero'] }),
  n('n-policia', 'policía', 'm', 'policías', ['полицейский'], 57, 'person'),
  n('n-ingeniero', 'ingeniero', 'm', 'ingenieros', ['инженер'], 57, 'person'),
  n('n-abogado', 'abogado', 'm', 'abogados', ['юрист', 'адвокат'], 57, 'person'),
  n('n-enfermera', 'enfermera', 'f', 'enfermeras', ['медсестра'], 57, 'person'),
  n('n-vendedor', 'vendedor', 'm', 'vendedores', ['продавец'], 57, 'person'),
  n('n-taxista', 'taxista', 'm', 'taxistas', ['таксист'], 57, 'person'),
  n('n-conductor', 'conductor', 'm', 'conductores', ['водитель'], 57, 'person'),
  n('n-jefe', 'jefe', 'm', 'jefes', ['начальник'], 57, 'person'),
  n('n-empleado', 'empleado', 'm', 'empleados', ['сотрудник'], 57, 'person'),
  n('n-peluquero', 'peluquero', 'm', 'peluqueros', ['парикмахер'], 57, 'person'),
  n('n-dueno', 'dueño', 'm', 'dueños', ['владелец', 'хозяин'], 57, 'person'),
])

// ============================================================
// Урок 58: тело II и здоровье II
// ============================================================
const NOUNS_BODY2: Word[] = withRuMeta([
  n('n-boca', 'boca', 'f', 'bocas', ['рот'], 58, 'body'),
  n('n-nariz', 'nariz', 'f', 'narices', ['нос'], 58, 'body'),
  n('n-oreja', 'oreja', 'f', 'orejas', ['ухо (снаружи)'], 58, 'body'),
  n('n-pelo', 'pelo', 'm', 'pelos', ['волосы'], 58, 'body', { ruHint: 'el pelo — волосы (у испанских ед.ч., по-русски мн.ч.)' }),
  n('n-cara', 'cara', 'f', 'caras', ['лицо'], 58, 'body'),
  n('n-dedo', 'dedo', 'm', 'dedos', ['палец'], 58, 'body'),
  n('n-brazo', 'brazo', 'm', 'brazos', ['рука (от плеча)'], 58, 'body', { ruHint: 'brazo — рука целиком, mano — кисть' }),
  n('n-cuello', 'cuello', 'm', 'cuellos', ['шея'], 58, 'body'),
  n('n-rodilla', 'rodilla', 'f', 'rodillas', ['колено'], 58, 'body'),
  n('n-hombro', 'hombro', 'm', 'hombros', ['плечо'], 58, 'body'),
  n('n-corazon', 'corazón', 'm', 'corazones', ['сердце'], 58, 'body'),
  n('n-piel', 'piel', 'f', 'pieles', ['кожа'], 58, 'body'),
  n('n-labio', 'labio', 'm', 'labios', ['губа'], 58, 'body'),
  n('n-unna', 'uña', 'f', 'uñas', ['ноготь'], 58, 'body'),
  // щека́ — зеркало слова n-sheka davai (тело III); ударение на последний слог
  n('n-sheka', 'mejilla', 'f', 'mejillas', ['щека'], 58, 'body'),
])

const NOUNS_HEALTH2: Word[] = withRuMeta([
  n('n-resfriado', 'resfriado', 'm', 'resfriados', ['простуда'], 58, 'abstract'),
  n('n-tos', 'tos', 'f', 'toses', ['кашель'], 58, 'abstract'),
  n('n-gripe', 'gripe', 'f', 'gripes', ['грипп'], 58, 'abstract'),
  n('n-pastilla', 'pastilla', 'f', 'pastillas', ['таблетка'], 58, 'thing'),
  n('n-receta', 'receta', 'f', 'recetas', ['рецепт'], 58, 'thing'),
  n('n-cita', 'cita', 'f', 'citas', ['запись (к врачу)', 'свидание'], 58, 'thing', { ruHint: 'hacer una cita — записаться' }),
  n('n-jarabe', 'jarabe', 'm', 'jarabes', ['сироп (лекарство)'], 58, 'thing'),
  n('n-aspirina', 'aspirina', 'f', 'aspirinas', ['аспирин'], 58, 'thing'),
])

// ============================================================
// Урок 59: транспорт II и поездки
// ============================================================
const NOUNS_TRANSPORT2: Word[] = withRuMeta([
  n('n-taxi', 'taxi', 'm', 'taxis', ['такси'], 59, 'transport'),
  n('n-metro', 'metro', 'm', 'metros', ['метро'], 59, 'transport'),
  n('n-camion', 'camión', 'm', 'camiones', ['грузовик'], 59, 'transport', { esAlt: ['camioneta'] }),
  n('n-barco', 'barco', 'm', 'barcos', ['корабль', 'лодка'], 59, 'transport'),
  n('n-maleta', 'maleta', 'f', 'maletas', ['чемодан'], 59, 'thing'),
  n('n-mapa', 'mapa', 'm', 'mapas', ['карта'], 59, 'thing'),
  n('n-pasaporte', 'pasaporte', 'm', 'pasaportes', ['паспорт'], 59, 'thing'),
  n('n-vuelo', 'vuelo', 'm', 'vuelos', ['рейс', 'полёт'], 59, 'thing'),
])

// ============================================================
// Урок 60: одежда II
// ============================================================
const NOUNS_CLOTHES2: Word[] = withRuMeta([
  n('n-falda', 'falda', 'f', 'faldas', ['юбка'], 60, 'thing'),
  n('n-blusa', 'blusa', 'f', 'blusas', ['блузка'], 60, 'thing'),
  n('n-sueter', 'suéter', 'm', 'suéteres', ['свитер'], 60, 'thing'),
  n('n-calcetin', 'calcetín', 'm', 'calcetines', ['носок'], 60, 'thing'),
  n('n-cinturon', 'cinturón', 'm', 'cinturones', ['ремень'], 60, 'thing'),
  n('n-bota', 'bota', 'f', 'botas', ['сапог', 'ботинок'], 60, 'thing'),
  n('n-pijama', 'pijama', 'm', 'pijamas', ['пижама'], 60, 'thing'),
  n('n-lentes', 'lentes', 'm', 'lentes', ['очки'], 60, 'thing', { esAlt: ['gafas'], ruHint: 'los lentes — очки (по-русски только мн.ч.)' }),
  n('n-guante', 'guante', 'm', 'guantes', ['перчатка'], 60, 'thing'),
  n('n-bufanda', 'bufanda', 'f', 'bufandas', ['шарф'], 60, 'thing'),
  n('n-bolsillo', 'bolsillo', 'm', 'bolsillos', ['карман'], 60, 'thing'),
  n('n-boton', 'botón', 'm', 'botones', ['пуговица'], 60, 'thing'),
])

// ============================================================
// Урок 61: спорт, отдых и праздники
// ============================================================
const NOUNS_SPORT: Word[] = withRuMeta([
  n('n-futbol', 'fútbol', 'm', 'fútbol', ['футбол'], 61, 'thing'),
  n('n-deporte', 'deporte', 'm', 'deportes', ['спорт'], 61, 'thing'),
  n('n-partido', 'partido', 'm', 'partidos', ['матч'], 61, 'thing'),
  n('n-equipo', 'equipo', 'm', 'equipos', ['команда'], 61, 'thing'),
  n('n-concierto', 'concierto', 'm', 'conciertos', ['концерт'], 61, 'thing'),
  n('n-fiesta', 'fiesta', 'f', 'fiestas', ['вечеринка', 'праздник'], 61, 'thing'),
  n('n-baile', 'baile', 'm', 'bailes', ['танец'], 61, 'abstract'),
  n('n-guitarra', 'guitarra', 'f', 'guitarras', ['гитара'], 61, 'thing'),
  n('n-piano', 'piano', 'm', 'pianos', ['пианино'], 61, 'thing'),
  n('n-paseo', 'paseo', 'm', 'paseos', ['прогулка'], 61, 'thing'),
  n('n-vacaciones', 'vacaciones', 'f', 'vacaciones', ['каникулы', 'отпуск'], 61, 'abstract', { ruHint: 'las vacaciones — каникулы (только мн.ч.)' }),
  n('n-juguete', 'juguete', 'm', 'juguetes', ['игрушка'], 61, 'thing'),
  n('n-radio', 'radio', 'f', 'radios', ['радио'], 61, 'thing'),
  n('n-television', 'televisión', 'f', 'televisiones', ['телевизор'], 61, 'thing', { esAlt: ['televisor'] }),
  n('n-camara', 'cámara', 'f', 'cámaras', ['фотоаппарат'], 61, 'thing'),
])

// ============================================================
// Урок 65: школа, работа и связь
// ============================================================
const NOUNS_SCHOOL: Word[] = withRuMeta([
  n('n-cuaderno', 'cuaderno', 'm', 'cuadernos', ['тетрадь'], 65, 'thing'),
  n('n-mochila', 'mochila', 'f', 'mochilas', ['рюкзак'], 65, 'thing'),
  n('n-clase', 'clase', 'f', 'clases', ['класс'], 65, 'place', { ruHint: 'la clase — и класс (комната), и урок' }),
  n('n-leccion', 'lección', 'f', 'lecciones', ['урок (раздел)'], 65, 'thing'),
  n('n-examen', 'examen', 'm', 'exámenes', ['экзамен'], 65, 'thing'),
  n('n-universidad', 'universidad', 'f', 'universidades', ['университет'], 65, 'place'),
  n('n-empresa', 'empresa', 'f', 'empresas', ['фирма', 'компания'], 65, 'place'),
  n('n-sueldo', 'sueldo', 'm', 'sueldos', ['зарплата'], 65, 'abstract'),
  n('n-colega', 'colega', 'm', 'colegas', ['коллега'], 65, 'person'),
  n('n-precio', 'precio', 'm', 'precios', ['цена'], 65, 'abstract'),
  n('n-tarjeta', 'tarjeta', 'f', 'tarjetas', ['карта (банковская)'], 65, 'thing'),
  n('n-moneda', 'moneda', 'f', 'monedas', ['монета'], 65, 'thing'),
  n('n-internet', 'internet', 'm', 'internet', ['интернет'], 65, 'thing'),
  n('n-mensaje', 'mensaje', 'm', 'mensajes', ['сообщение'], 65, 'thing'),
  n('n-pagina', 'página', 'f', 'páginas', ['страница'], 65, 'thing'),
  n('n-reunion', 'reunión', 'f', 'reuniones', ['совещание', 'встреча'], 65, 'abstract'),
  n('n-efectivo', 'efectivo', 'm', 'efectivos', ['наличные'], 65, 'thing', { ruHint: 'en efectivo — наличными (по-русски только мн.ч.)' }),
  n('n-video', 'video', 'm', 'videos', ['видео'], 65, 'thing', { ruHint: 'el video — es-419; в Испании el vídeo' }),
])

// ============================================================
// Урок 66: порядковые числа и время II
// ============================================================
const NOUNS_TIME2: Word[] = withRuMeta([
  n('n-mediodia', 'mediodía', 'm', 'mediodías', ['полдень'], 66, 'abstract', { ruHint: 'a mediodía — в полдень' }),
  n('n-madrugada', 'madrugada', 'f', 'madrugadas', ['раннее утро'], 66, 'abstract', { ruHint: 'de madrugada — рано утром, до рассвета' }),
  n('n-fin', 'fin', 'm', 'fines', ['конец'], 66, 'abstract', { ruHint: 'al final — в конце; el fin de semana — выходные' }),
  n('n-principio', 'principio', 'm', 'principios', ['начало'], 66, 'abstract', { ruHint: 'al principio — в начале' }),
  n('n-mitad', 'mitad', 'f', 'mitades', ['половина (часть)'], 66, 'abstract', { ruHint: 'la mitad — половина (целого)' }),
])

// ============================================================
// Урок 67: страны и национальности
// (страны — place, но исключены из общих пулов: COUNTRY_NOUN_IDS
// в templates.ts; живут в «Soy de…»/«Voy a…»)
// ============================================================
const NOUNS_COUNTRIES: Word[] = withRuMeta([
  n('n-pais', 'país', 'm', 'países', ['страна'], 67, 'place'),
  n('n-mexico', 'México', 'm', 'Méxicos', ['Мексика'], 67, 'place'),
  n('n-espana', 'España', 'f', 'Españas', ['Испания'], 67, 'place'),
  n('n-estados-unidos', 'Estados Unidos', 'm', 'Estados Unidos', ['США', 'Америка'], 67, 'place', { ruHint: 'los Estados Unidos — США (мн.ч.)' }),
  n('n-colombia', 'Colombia', 'f', 'Colombias', ['Колумбия'], 67, 'place'),
  n('n-argentina', 'Argentina', 'f', 'Argentinas', ['Аргентина'], 67, 'place'),
  n('n-cuba', 'Cuba', 'f', 'Cubas', ['Куба'], 67, 'place'),
  n('n-peru', 'Perú', 'm', 'Perús', ['Перу'], 67, 'place'),
  n('n-chile', 'Chile', 'm', 'Chiles', ['Чили'], 67, 'place'),
  n('n-rusia', 'Rusia', 'f', 'Rusias', ['Россия'], 67, 'place'),
])

const NOUNS_NATIONALITY: Word[] = withRuMeta([
  n('n-mexicano', 'mexicano', 'm', 'mexicanos', ['мексиканец'], 67, 'person'),
  n('n-colombiano', 'colombiano', 'm', 'colombianos', ['колумбиец'], 67, 'person'),
  n('n-argentino', 'argentino', 'm', 'argentinos', ['аргентинец'], 67, 'person'),
  n('n-cubano', 'cubano', 'm', 'cubanos', ['кубинец'], 67, 'person'),
  n('n-peruano', 'peruano', 'm', 'peruanos', ['перуанец'], 67, 'person'),
  n('n-americano', 'americano', 'm', 'americanos', ['американец'], 67, 'person'),
  n('n-nacionalidad', 'nacionalidad', 'f', 'nacionalidades', ['национальность'], 67, 'abstract'),
  n('n-ruso-nac', 'ruso', 'm', 'rusos', ['россиянин'], 67, 'person', { ruHint: 'el ruso — россиянин; la rusa — россиянка; ruso — и «русский язык»' }),
])

// ============================================================
// Урок 68: насекомые — комар кусает, таракан бегает — repelente!
// ============================================================
const NOUNS_INSECTS: Word[] = withRuMeta([
  n('n-mosca', 'mosca', 'f', 'moscas', ['муха'], 68, 'animal'),
  n('n-mosquito', 'mosquito', 'm', 'mosquitos', ['комар'], 68, 'animal', { ruHint: 'Комары на Кубе — главная летняя беда: repelente!' }),
  n('n-abeja', 'abeja', 'f', 'abejas', ['пчела'], 68, 'animal'),
  n('n-mariposa', 'mariposa', 'f', 'mariposas', ['бабочка'], 68, 'animal'),
  n('n-arana', 'araña', 'f', 'arañas', ['паук'], 68, 'animal'),
  n('n-hormiga', 'hormiga', 'f', 'hormigas', ['муравей'], 68, 'animal'),
  n('n-cucaracha', 'cucaracha', 'f', 'cucarachas', ['таракан'], 68, 'animal'),
])

// ============================================================
// Урок 69: фрукты Кубы — mango, piña, papaya (lechosa), mamey
// ============================================================
const NOUNS_FRUITS_CUBA: Word[] = withRuMeta([
  n('n-mango', 'mango', 'm', 'mangos', ['манго'], 69, 'food'),
  n('n-pina', 'piña', 'f', 'piñas', ['ананас'], 69, 'food'),
  n('n-papaya', 'papaya', 'f', 'papayas', ['папайя'], 69, 'food', { esAlt: ['lechosa'], ruHint: 'На Кубе папайю называют lechosa' }),
  n('n-guayaba', 'guayaba', 'f', 'guayabas', ['гуава'], 69, 'food', { ruHint: 'С ней делают dulce de guayaba и соки' }),
  n('n-mamey', 'mamey', 'm', 'mameyes', ['мамей'], 69, 'food', { ruHint: 'Красный сладкий фрукт; batido de mamey — любимый коктейль Кубы' }),
  n('n-aguacate', 'aguacate', 'm', 'aguacates', ['авокадо'], 69, 'food'),
  n('n-sandia', 'sandía', 'f', 'sandías', ['арбуз'], 69, 'food'),
  n('n-uva', 'uva', 'f', 'uvas', ['виноград'], 69, 'food'),
])

// ============================================================
// Урок 70: овощи, viandas и продукты — юка/маланга/батат —
// гарниры Кубы; чеснок — база софрито
// ============================================================
const NOUNS_VIANDAS: Word[] = withRuMeta([
  n('n-ajo', 'ajo', 'm', 'ajos', ['чеснок'], 70, 'food', { ruHint: 'el mojo — кубинский чесночный соус' }),
  n('n-pepino', 'pepino', 'm', 'pepinos', ['огурец'], 70, 'food'),
  n('n-repollo', 'repollo', 'm', 'repollos', ['капуста'], 70, 'food'),
  n('n-pimiento', 'pimiento', 'm', 'pimientos', ['перец (овощ)'], 70, 'food', { ruHint: 'Не путать с pimienta (урок 54) — специя' }),
  n('n-calabaza', 'calabaza', 'f', 'calabazas', ['тыква'], 70, 'food'),
  n('n-yuca', 'yuca', 'f', 'yucas', ['юка (маниока)'], 70, 'food', { ruHint: 'yuca con mojo — главный гарнир кубинского стола' }),
  n('n-malanga', 'malanga', 'f', 'malangas', ['маланга'], 70, 'food', { ruHint: 'Корень вроде картошки — vianda Кубы' }),
  n('n-boniato', 'boniato', 'm', 'boniatos', ['батат'], 70, 'food', { ruHint: 'Сладкий картофель — тоже vianda' }),
  n('n-garbanzo', 'garbanzo', 'm', 'garbanzos', ['нут'], 70, 'food'),
  n('n-lenteja', 'lenteja', 'f', 'lentejas', ['чечевица'], 70, 'food'),
  n('n-salchicha', 'salchicha', 'f', 'salchichas', ['колбаса'], 70, 'food'),
  n('n-caramelo', 'caramelo', 'm', 'caramelos', ['конфета'], 70, 'food'),
  n('n-miel', 'miel', 'f', 'mieles', ['мёд'], 70, 'food'),
  n('n-batido', 'batido', 'm', 'batidos', ['молочный коктейль'], 70, 'drink', { ruHint: 'batido de mamey / de plátano — надо попробовать' }),
])

// ============================================================
// Урок 71: рыба и морепродукты — langosta — главное блюдо
// кубинских ресторанов; pez (урок 52) — живая рыба
// ============================================================
const NOUNS_SEAFOOD: Word[] = withRuMeta([
  // морепродукты — класс food, но по-русски одушевлённые:
  // «принесли краба/тунца», не «принесли краб» (аудит фраз)
  n('n-langosta', 'langosta', 'f', 'langostas', ['лангуст'], 71, 'food', { animate: true, ruHint: 'langosta — лобстер/лангуст, главное блюдо кубинских ресторанов' }),
  n('n-camaron', 'camarón', 'm', 'camarones', ['креветка'], 71, 'food', { animate: true }),
  n('n-cangrejo', 'cangrejo', 'm', 'cangrejos', ['краб'], 71, 'food', { animate: true, ruHint: 'Крабы бегают по манграм всего карибского побережья' }),
  n('n-pulpo', 'pulpo', 'm', 'pulpos', ['осьминог'], 71, 'food', { animate: true }),
  n('n-calamar', 'calamar', 'm', 'calamares', ['кальмар'], 71, 'food', { animate: true }),
  n('n-caracol', 'caracol', 'm', 'caracoles', ['улитка'], 71, 'food', { animate: true }),
  n('n-atun', 'atún', 'm', 'atunes', ['тунец'], 71, 'food', { animate: true, ruHint: 'В бодегах продают консервированный atún' }),
  n('n-sardina', 'sardina', 'f', 'sardinas', ['сардина'], 71, 'food', { animate: true }),
])

// ============================================================
// Урок 72: посуда и кухня Кубы — la olla a presión — сердце
// кубинской кухни, pilón — ступка для чеснока
// ============================================================
const NOUNS_KITCHEN_CUBA: Word[] = withRuMeta([
  n('n-olla', 'olla', 'f', 'ollas', ['кастрюля'], 72, 'thing', { ruHint: 'la olla a presión — скороварка: сердце каждой кубинской кухни' }),
  n('n-sarten', 'sartén', 'f', 'sartenes', ['сковорода'], 72, 'thing'),
  n('n-colador', 'colador', 'm', 'coladores', ['дуршлаг'], 72, 'thing'),
  n('n-botella', 'botella', 'f', 'botellas', ['бутылка'], 72, 'thing'),
  n('n-jarra', 'jarra', 'f', 'jarras', ['кувшин'], 72, 'thing'),
  n('n-copa', 'copa', 'f', 'copas', ['бокал'], 72, 'thing'),
  n('n-servilleta', 'servilleta', 'f', 'servilletas', ['салфетка'], 72, 'thing'),
  n('n-pilon', 'pilón', 'm', 'pilones', ['ступка'], 72, 'thing', { ruHint: 'Деревянная ступка для чеснока и специй — есть на каждой кубинской кухне' }),
])

// ============================================================
// Урок 73: за покупками на Кубе — бодега по карточкам (la libreta),
// агрорынок; меры рынка — media libra de carne, una docena de huevos
// ============================================================
const NOUNS_SHOPPING_CUBA: Word[] = withRuMeta([
  n('n-bodega', 'bodega', 'f', 'bodegas', ['бодега'], 73, 'place', { ruHint: 'Бодега — продуктовая лавка по карточкам (la libreta)' }),
  n('n-panaderia', 'panadería', 'f', 'panaderías', ['пекарня'], 73, 'place'),
  n('n-agromercado', 'agromercado', 'm', 'agromercados', ['агрорынок'], 73, 'place', { ruHint: 'Рынок сельхозпродукции: там свежие фрукты и овощи' }),
  n('n-carniceria', 'carnicería', 'f', 'carnicerías', ['мясная лавка'], 73, 'place'),
  n('n-docena', 'docena', 'f', 'docenas', ['дюжина'], 73, 'abstract', { ruHint: 'una docena de huevos — дюжина яиц; на Кубе яйца продают дюжинами' }),
  n('n-libra', 'libra', 'f', 'libras', ['фунт'], 73, 'abstract', { ruHint: 'На агрорынках взвешивают в libras: media libra de carne — полфунта мяса' }),
  n('n-kilo', 'kilo', 'm', 'kilos', ['килограмм'], 73, 'abstract', { esAlt: ['kilogramo'] }),
])

// ============================================================
// Урок 62: эмоции и характер (прилагательные)
// ============================================================
const ADJECTIVES_EMOTIONS: Word[] = [
  a('a-enojado', 'enojado', ['злой', 'злится'], 62, regA('enojado'), true, { ruHint: 'Estoy enojado — Я злюсь (с estar)' }),
  a('a-nervioso', 'nervioso', ['нервный', 'нервничаю'], 62, regA('nervioso'), true),
  a('a-simpatico', 'simpático', ['симпатичный (о человеке)', 'приятный'], 62, regA('simpático')),
  a('a-antipatico', 'antipático', ['неприятный'], 62, regA('antipático')),
  a('a-serio', 'serio', ['серьёзный'], 62, regA('serio')),
  a('a-listo', 'listo', ['сообразительный', 'готов'], 62, regA('listo'), true, { ruHint: 'listo — и «умный», и «готов»: Estoy listo — Я готов' }),
  a('a-inteligente', 'inteligente', ['умный'], 62, invA('inteligente', 'inteligentes')),
  a('a-tonto', 'tonto', ['глупый'], 62, regA('tonto'), false, { ruHint: 'tonto — глупый (грубо); tonta — ж.р.' }),
  a('a-guapo', 'guapo', ['красивый (о человеке)'], 62, regA('guapo')),
  a('a-gordo', 'gordo', ['толстый'], 62, regA('gordo')),
  a('a-delgado', 'delgado', ['худой', 'стройный'], 62, regA('delgado')),
  a('a-casado', 'casado', ['женат', 'замужем'], 62, regA('casado'), true),
  a('a-soltero', 'soltero', ['холостой', 'незамужняя'], 62, regA('soltero'), true),
  // заполненность и состояния предметов
  a('a-aburrido', 'aburrido', ['скучающий', 'скучный'], 62, regA('aburrido'), true, { ruHint: 'Estoy aburrido — Мне скучно; el libro es aburrido — книга скучная' }),
  a('a-sorprendido', 'sorprendido', ['удивлённый'], 62, regA('sorprendido'), true),
  a('a-enamorado', 'enamorado', ['влюблённый'], 62, regA('enamorado'), true),
  a('a-lleno', 'lleno', ['полный'], 62, regA('lleno')),
  a('a-vacio', 'vacío', ['пустой'], 62, regA('vacío')),
  a('a-abierto', 'abierto', ['открытый'], 62, regA('abierto')),
  a('a-cerrado', 'cerrado', ['закрытый'], 62, regA('cerrado')),
  a('a-comodo', 'cómodo', ['удобный'], 62, regA('cómodo')),
  a('a-peligroso', 'peligroso', ['опасный'], 62, regA('peligroso')),
  a('a-seco', 'seco', ['сухой'], 62, regA('seco')),
  a('a-mojado', 'mojado', ['мокрый'], 62, regA('mojado')),
  a('a-pesado', 'pesado', ['тяжёлый'], 62, regA('pesado')),
  a('a-ligero', 'ligero', ['нетяжёлый', 'лёгкий'], 62, regA('ligero')),
]

// ============================================================
// Урок 20 (дополнение): цвета II
// ============================================================
const ADJECTIVES_COLORS2: Word[] = [
  a('a-gris', 'gris', ['серый'], 20, invA('gris', 'grises')),
  a('a-marron', 'marrón', ['коричневый'], 20, invA('marrón', 'marrones')),
  a('a-rosa', 'rosa', ['розовый'], 20, invA('rosa', 'rosas'), false, { ruHint: 'rosa не меняется: camisa rosa, camisas rosa' }),
  a('a-morado', 'morado', ['фиолетовый'], 20, regA('morado')),
  a('a-anaranjado', 'anaranjado', ['оранжевый'], 20, regA('anaranjado'), false, { ruHint: 'anaranjado — оранжевый; цвет апельсина (naranja)' }),
]

/** regA нужна в этом файле для прилагательных выше */
function regA(m: string): { m: string; f: string; mp: string; fp: string } {
  const stem = m.slice(0, -1)
  return { m, f: stem + 'a', mp: stem + 'os', fp: stem + 'as' }
}

// ============================================================
// Уроки 63–64: глаголы IV–V
// ============================================================
const VERBS_EXPANSION: Word[] = [
  // --- Глаголы IV (урок 63) ---
  v('v-escuchar', 'escuchar', ['слушать'], 63, {
    transitive: true,
    objClasses: ['thing', 'abstract', 'person', 'family'],
    ruPast: ruPast('слушал', 'слушала', 'слушали'),
    ruFut: ['послушаю', 'послушаешь', 'послушает', 'послушаем', 'послушаете', 'послушают'],
    ruInf: 'слушать',
    ruForms: ['слушаю', 'слушаешь', 'слушает', 'слушаем', 'слушаете', 'слушают'],
  }),
  v('v-mirar', 'mirar', ['смотреть'], 63, {
    transitive: true,
    objClasses: ['thing', 'place', 'person', 'family', 'animal'],
    ruPast: ruPast('смотрел', 'смотрела', 'смотрели'),
    ruFut: ['посмотрю', 'посмотришь', 'посмотрит', 'посмотрим', 'посмотрите', 'посмотрят'],
    ruInf: 'смотреть',
    ruForms: ['смотрю', 'смотришь', 'смотрит', 'смотрим', 'смотрите', 'смотрят'],
  }),
  v('v-preguntar', 'preguntar', ['спрашивать'], 63, {
    transitive: true,
    objClasses: ['person', 'family'],
    ruPast: ruPast('спрашивал', 'спрашивала', 'спрашивали'),
    ruFut: ['спрошу', 'спросишь', 'спросит', 'спросим', 'спросите', 'спросят'],
    ruInf: 'спрашивать',
    ruForms: ['спрашиваю', 'спрашиваешь', 'спрашивает', 'спрашиваем', 'спрашиваете', 'спрашивают'],
  }),
  v('v-responder', 'responder', ['отвечать'], 63, {
    transitive: true,
    objClasses: ['person', 'family'],
    ruPast: ruPast('отвечал', 'отвечала', 'отвечали'),
    ruFut: ['отвечу', 'ответишь', 'ответит', 'ответим', 'ответите', 'ответят'],
    ruInf: 'отвечать',
    ruForms: ['отвечаю', 'отвечаешь', 'отвечает', 'отвечаем', 'отвечаете', 'отвечают'],
  }),
  v('v-manejar', 'manejar', ['водить (машину)'], 63, {
    transitive: true,
    objClasses: ['transport'],
    ruPast: ruPast('водил', 'водила', 'водили'),
    ruFut: ['поведу', 'поведёшь', 'поведёт', 'поведём', 'поведёте', 'поведут'],
    ruInf: 'водить',
    ruForms: ['вожу', 'водишь', 'водит', 'водим', 'водите', 'водят'],
  }, { ruHint: 'manejar — Латинская Америка; conducir — Испания' }),
  v('v-vender', 'vender', ['продавать'], 63, {
    transitive: true,
    objClasses: ['thing', 'food', 'drink'],
    ruPast: ruPast('продавал', 'продавала', 'продавали'),
    ruFut: ['продам', 'продашь', 'продаст', 'продадим', 'продадите', 'продадут'],
    ruInf: 'продавать',
    ruForms: ['продаю', 'продаёшь', 'продаёт', 'продаём', 'продаёте', 'продают'],
  }),
  v('v-gastar', 'gastar', ['тратить'], 63, {
    transitive: true,
    objClasses: ['abstract'],
    ruPast: ruPast('тратил', 'тратила', 'тратили'),
    ruFut: ['потрачу', 'потратишь', 'потратит', 'потратим', 'потратите', 'потратят'],
    ruInf: 'тратить',
    ruForms: ['трачу', 'тратишь', 'тратит', 'тратим', 'тратите', 'тратят'],
  }),
  v('v-amar', 'amar', ['любить'], 63, {
    transitive: true,
    objClasses: ['person', 'family', 'animal', 'abstract'],
    ruPast: ruPast('любил', 'любила', 'любили'),
    ruFut: ['полюблю', 'полюбишь', 'полюбит', 'полюбим', 'полюбите', 'полюбят'],
    ruInf: 'любить',
    ruForms: ['люблю', 'любишь', 'любит', 'любим', 'любите', 'любят'],
  }),
  v('v-odiar', 'odiar', ['ненавидеть'], 63, {
    transitive: true,
    objClasses: ['person', 'family', 'animal', 'abstract'],
    ruPast: ruPast('ненавидел', 'ненавидела', 'ненавидели'),
    ruFut: ['возненавижу', 'возненавидишь', 'возненавидит', 'возненавидим', 'возненавидите', 'возненавидят'],
    ruInf: 'ненавидеть',
    ruForms: ['ненавижу', 'ненавидишь', 'ненавидит', 'ненавидим', 'ненавидите', 'ненавидят'],
  }),
  v('v-lavar', 'lavar', ['мыть'], 63, {
    transitive: true,
    objClasses: ['thing', 'body'],
    ruPast: ruPast('мыл', 'мыла', 'мыли'),
    ruFut: ['помою', 'помоешь', 'помоет', 'помоем', 'помоете', 'помоют'],
    ruInf: 'мыть',
    ruForms: ['мою', 'моешь', 'моет', 'моем', 'моете', 'моют'],
  }),
  v('v-cepillar', 'cepillar', ['чистить (щёткой)'], 63, {
    transitive: true,
    objClasses: ['thing', 'body'],
    ruPast: ruPast('чистил', 'чистила', 'чистили'),
    ruFut: ['почищу', 'почистишь', 'почистит', 'почистим', 'почистите', 'почистят'],
    ruInf: 'чистить',
    ruForms: ['чищу', 'чистишь', 'чистит', 'чистим', 'чистите', 'чистят'],
  }),
  v('v-visitar', 'visitar', ['посещать'], 63, {
    transitive: true,
    objClasses: ['person', 'family', 'place'],
    ruPast: ruPast('посещал', 'посещала', 'посещали'),
    ruFut: ['посещу', 'посетишь', 'посетит', 'посетим', 'посетите', 'посетят'],
    ruInf: 'посещать',
    ruForms: ['посещаю', 'посещаешь', 'посещает', 'посещаем', 'посещаете', 'посещают'],
  }),
  v('v-entrar', 'entrar', ['входить'], 63, {
    transitive: false,
    placeAdv: true,
    dirAdv: true,
    withPrep: ['prep-en'],
    ruPast: ruPast('вошёл', 'вошла', 'вошли'),
    ruFut: ['войду', 'войдёшь', 'войдёт', 'войдём', 'войдёте', 'войдут'],
    ruInf: 'входить',
    ruForms: ['вхожу', 'входишь', 'входит', 'входим', 'входите', 'входят'],
  }),
  v('v-servir', 'servir', ['подавать (на стол)'], 63, {
    transitive: true,
    objClasses: ['food', 'drink'],
    forms: forms(['sirvo', 'sirves', 'sirve', 'servimos', 'servís', 'sirven']),
    ruPast: ruPast('подавал', 'подавала', 'подавали'),
    ruFut: ['подам', 'подашь', 'подаст', 'подадим', 'подадите', 'подадут'],
    ruInf: 'подавать',
    ruForms: ['подаю', 'подаёшь', 'подаёт', 'подаём', 'подаёте', 'подают'],
  }, { ruHint: 'e → i: sirvo' }),
  v('v-deber', 'deber', ['должен', 'быть должным'], 63, {
    modal: true,
    transitive: false,
    ruPast: ruPast('должен был', 'должна была', 'должны были'),
    ruInf: 'быть должным',
    ruForms: ['должен', 'должна', 'должен', 'должны', 'должны', 'должны'],
    // «deberé» = «буду должен»: фолбэк «буду быть должным» не читается;
    // вежливое «Вы» (индекс 4) — «будете должны»
    ruFut: ['буду должен', 'будешь должен', 'будет должен', 'будем должны', 'будете должны', 'будут должны'],
  }, { ruHint: 'Debo trabajar — Я должен работать; дальше идёт инфинитив' }),
  v('v-tomar', 'tomar', ['принимать', 'брать'], 63, {
    transitive: true,
    objClasses: ['thing', 'food', 'drink', 'abstract'],
    ruPast: ruPast('принял', 'приняла', 'приняли'),
    ruFut: ['приму', 'примешь', 'примет', 'примем', 'примете', 'примут'],
    ruInf: 'принимать',
    ruForms: ['принимаю', 'принимаешь', 'принимает', 'принимаем', 'принимаете', 'принимают'],
  }, { ruHint: 'tomar café — пить кофе, tomar medicina — принимать лекарство' }),

  // --- Глаголы V (урок 64) ---
  v('v-olvidar', 'olvidar', ['забывать'], 64, {
    transitive: true,
    objClasses: ['thing', 'abstract', 'person', 'family'],
    ruPast: ruPast('забывал', 'забывала', 'забывали'),
    ruFut: ['забуду', 'забудешь', 'забудет', 'забудем', 'забудете', 'забудут'],
    ruInf: 'забывать',
    ruForms: ['забываю', 'забываешь', 'забывает', 'забываем', 'забываете', 'забывают'],
  }),
  v('v-ensenar', 'enseñar', ['учить', 'показывать'], 64, {
    transitive: true,
    objClasses: ['thing', 'abstract', 'person', 'family'],
    ruPast: ruPast('учил', 'учила', 'учили'),
    ruFut: ['научу', 'научишь', 'научит', 'научим', 'научите', 'научат'],
    ruInf: 'учить',
    ruForms: ['учу', 'учишь', 'учит', 'учим', 'учите', 'учат'],
  }, { ruHint: 'enseñar español — учить испанскому' }),
  v('v-dibujar', 'dibujar', ['рисовать'], 64, {
    transitive: true,
    objClasses: ['thing', 'animal'],
    ruPast: ruPast('рисовал', 'рисовала', 'рисовали'),
    ruFut: ['нарисую', 'нарисуешь', 'нарисует', 'нарисуем', 'нарисуете', 'нарисуют'],
    ruInf: 'рисовать',
    ruForms: ['рисую', 'рисуешь', 'рисует', 'рисуем', 'рисуете', 'рисуют'],
  }),
  v('v-pintar', 'pintar', ['красить', 'писать (красками)'], 64, {
    transitive: true,
    objClasses: ['thing', 'place'],
    ruPast: ruPast('красил', 'красила', 'красили'),
    ruFut: ['покрашу', 'покрасишь', 'покрасит', 'покрасим', 'покрасите', 'покрасят'],
    ruInf: 'красить',
    ruForms: ['крашу', 'красишь', 'красит', 'красим', 'красите', 'красят'],
  }),
  v('v-pasear', 'pasear', ['гулять'], 64, {
    transitive: false,
    placeAdv: true,
    ruPast: ruPast('гулял', 'гуляла', 'гуляли'),
    ruFut: ['погуляю', 'погуляем', 'погуляешь', 'погуляет', 'погуляете', 'погуляют'],
    ruInf: 'гулять',
    ruForms: ['гуляю', 'гуляешь', 'гуляет', 'гуляем', 'гуляете', 'гуляют'],
  }),
  v('v-regresar', 'regresar', ['вернуться', 'возвращаться'], 64, {
    transitive: false,
    placeAdv: true,
    dirAdv: true,
    ruPast: ruPast('вернулся', 'вернулась', 'вернулись'),
    ruFut: ['вернусь', 'вернёшься', 'вернётся', 'вернёмся', 'вернётесь', 'вернутся'],
    ruInf: 'возвращаться',
    ruForms: ['возвращаюсь', 'возвращаешься', 'возвращается', 'возвращаемся', 'возвращаетесь', 'возвращаются'],
  }, { ruHint: 'Regreso a casa — Я возвращаюсь домой' }),
  v('v-llorar', 'llorar', ['плакать'], 64, {
    transitive: false,
    ruPast: ruPast('плакал', 'плакала', 'плакали'),
    ruFut: ['заплачу', 'заплачешь', 'заплачет', 'заплачем', 'заплачете', 'заплачут'],
    ruInf: 'плакать',
    ruForms: ['плачу', 'плачешь', 'плачет', 'плачем', 'плачете', 'плачут'],
  }),
  v('v-gritar', 'gritar', ['кричать'], 64, {
    transitive: false,
    ruPast: ruPast('кричал', 'кричала', 'кричали'),
    ruFut: ['закричу', 'закричишь', 'закричит', 'закричим', 'закричите', 'закричат'],
    ruInf: 'кричать',
    ruForms: ['кричу', 'кричишь', 'кричит', 'кричим', 'кричите', 'кричат'],
  }),
  v('v-invitar', 'invitar', ['приглашать'], 64, {
    transitive: true,
    objClasses: ['person', 'family'],
    ruPast: ruPast('приглашал', 'приглашала', 'приглашали'),
    ruFut: ['приглашу', 'пригласишь', 'пригласит', 'пригласим', 'пригласите', 'пригласят'],
    ruInf: 'приглашать',
    ruForms: ['приглашаю', 'приглашаешь', 'приглашает', 'приглашаем', 'приглашаете', 'приглашают'],
  }),
  v('v-ofrecer', 'ofrecer', ['предлагать (услугу)', 'предложить'], 64, {
    transitive: true,
    objClasses: ['thing', 'food', 'drink', 'abstract'],
    forms: forms(['ofrezco', 'ofreces', 'ofrece', 'ofrecemos', 'ofrecéis', 'ofrecen']),
    ruPast: ruPast('предлагал', 'предлагала', 'предлагали'),
    ruFut: ['предложу', 'предложишь', 'предложит', 'предложим', 'предложите', 'предложат'],
    ruInf: 'предлагать (услугу)',
    ruForms: ['предлагаю', 'предлагаешь', 'предлагает', 'предлагаем', 'предлагаете', 'предлагают'],
  }, { ruHint: 'c → zc: ofrezco; proponer — предлагать (план, идею)' }),
  v('v-cambiar', 'cambiar', ['менять'], 64, {
    transitive: true,
    objClasses: ['thing', 'abstract'],
    ruPast: ruPast('менял', 'меняла', 'меняли'),
    ruFut: ['поменяю', 'поменяешь', 'поменяет', 'поменяем', 'поменяете', 'поменяют'],
    ruInf: 'менять',
    ruForms: ['меняю', 'меняешь', 'меняет', 'меняем', 'меняете', 'меняют'],
  }),
  v('v-reir', 'reír', ['смеяться'], 64, {
    transitive: false,
    forms: forms(['río', 'ríes', 'ríe', 'reímos', 'reís', 'ríen']),
    ruPast: ruPast('смеялся', 'смеялась', 'смеялись'),
    ruFut: ['засмеюсь', 'засмеёшься', 'засмеётся', 'засмеёмся', 'засмеётесь', 'засмеются'],
    ruInf: 'смеяться',
    ruForms: ['смеюсь', 'смеёшься', 'смеётся', 'смеёмся', 'смеётесь', 'смеются'],
  }, { ruHint: 'í с ударением: río' }),
  v('v-sonreir', 'sonreír', ['улыбаться'], 64, {
    transitive: false,
    forms: forms(['sonrío', 'sonríes', 'sonríe', 'sonreímos', 'sonreís', 'sonríen']),
    ruPast: ruPast('улыбался', 'улыбалась', 'улыбались'),
    ruFut: ['улыбнусь', 'улыбнёшься', 'улыбнётся', 'улыбнёмся', 'улыбнётесь', 'улыбнутся'],
    ruInf: 'улыбаться',
    ruForms: ['улыбаюсь', 'улыбаешься', 'улыбается', 'улыбаемся', 'улыбаетесь', 'улыбаются'],
  }),
  v('v-besar', 'besar', ['целовать'], 64, {
    transitive: true,
    objClasses: ['person', 'family'],
    ruPast: ruPast('целовал', 'целовала', 'целовали'),
    ruFut: ['поцелую', 'поцелуешь', 'поцелует', 'поцелуем', 'поцелуете', 'поцелуют'],
    ruInf: 'целовать',
    ruForms: ['целую', 'целуешь', 'целует', 'целуем', 'целуете', 'целуют'],
  }),
  v('v-abrazar', 'abrazar', ['обнимать'], 64, {
    transitive: true,
    objClasses: ['person', 'family'],
    ruPast: ruPast('обнимал', 'обнимала', 'обнимали'),
    ruFut: ['обниму', 'обнимешь', 'обнимет', 'обнимем', 'обнимете', 'обнимут'],
    ruInf: 'обнимать',
    ruForms: ['обнимаю', 'обнимаешь', 'обнимает', 'обнимаем', 'обнимаете', 'обнимают'],
  }),
  v('v-alquilar', 'alquilar', ['арендовать'], 64, {
    transitive: true,
    objClasses: ['thing', 'place'],
    ruPast: ruPast('арендовал', 'арендовала', 'арендовали'),
    ruFut: ['арендую', 'арендуешь', 'арендует', 'арендуем', 'арендуете', 'арендуют'],
    ruInf: 'арендовать',
    ruForms: ['арендую', 'арендуешь', 'арендует', 'арендуем', 'арендуете', 'арендуют'],
  }, { ruHint: 'alquilar — арендовать/снимать (квартиру, машину)' }),
]

// ============================================================
// Глаголы VI (урок 76): чередование корня — «правило сапога».
// e→ie / o→ue / e→i меняются ТОЛЬКО под ударением (yo/tú/usted/
// ellos); nosotros сохраняет основу (cierro — cerramos).
// Курс уже знает представителей каждого типа (quiero, puedo, cierro,
// duermo, pido) — здесь достраиваются самые частотные, которых ещё
// не было, каждый с известным типом чередования.
// ============================================================
const VERBS_STEM_CHANGE: Word[] = [
  v('v-preferir', 'preferir', ['предпочитать'], 76, {
    forms: forms(['prefiero', 'prefieres', 'prefiere', 'preferimos', 'preferís', 'prefieren']),
    // indefinido: e → i в 3-м лице (prefirió), как у pedir/seguir
    past: forms(['preferí', 'preferiste', 'prefirió', 'preferimos', 'preferisteis', 'prefirieron']),
    ruPast: ruPast('предпочёл', 'предпочла', 'предпочли'),
    ruFut: ['предпочту', 'предпочтёшь', 'предпочтёт', 'предпочтём', 'предпочтёте', 'предпочтут'],
    transitive: true,
    objClasses: ['food', 'drink', 'thing'],
    ruInf: 'предпочитать',
    ruForms: ['предпочитаю', 'предпочитаешь', 'предпочитает', 'предпочитаем', 'предпочитаете', 'предпочитают'],
  }, { ruHint: 'e → ie: prefiero. Prefiero el café — Я предпочитаю кофе (меняется ударный корень, nosotros — нет: preferimos)' }),

  v('v-encontrar', 'encontrar', ['находить', 'встречать'], 76, {
    forms: forms(['encuentro', 'encuentras', 'encuentra', 'encontramos', 'encontráis', 'encuentran']),
    // indefinido правильный (encuentro — только в настоящем)
    ruPast: ruPast('нашёл', 'нашла', 'нашли'),
    ruFut: ['найду', 'найдёшь', 'найдёт', 'найдём', 'найдёте', 'найдут'],
    transitive: true,
    objClasses: ['thing', 'place'],
    ruInf: 'находить',
    ruForms: ['нахожу', 'находишь', 'находит', 'находим', 'находите', 'находят'],
  }, { ruHint: 'o → ue: encuentro. No encuentro mi teléfono — Не могу найти телефон (самая частая фраза выживания)' }),

  v('v-contar', 'contar', ['рассказывать', 'считать'], 76, {
    forms: forms(['cuento', 'cuentas', 'cuenta', 'contamos', 'contáis', 'cuentan']),
    ruPast: ruPast('рассказал', 'рассказала', 'рассказали'),
    ruFut: ['расскажу', 'расскажешь', 'расскажет', 'расскажем', 'расскажете', 'расскажут'],
    transitive: true,
    objClasses: ['abstract'],
    ruInf: 'рассказывать',
    ruForms: ['рассказываю', 'рассказываешь', 'рассказывает', 'рассказываем', 'рассказываете', 'рассказывают'],
  }, { ruHint: 'o → ue: cuento. contar hasta diez — считать до десяти; contar una historia — рассказывать историю' }),

  v('v-almorzar', 'almorzar', ['обедать'], 76, {
    forms: forms(['almuerzo', 'almuerzas', 'almuerza', 'almorzamos', 'almorzáis', 'almuerzan']),
    // almorcé — z → c перед e (орфографическое изменение, как buscar)
    past: forms(['almorcé', 'almorzaste', 'almorzó', 'almorzamos', 'almorzasteis', 'almorzaron']),
    ruPast: ruPast('пообедал', 'пообедала', 'пообедали'),
    ruFut: ['пообедаю', 'пообедаешь', 'пообедает', 'пообедаем', 'пообедаете', 'пообедают'],
    ruInf: 'обедать',
    ruForms: ['обедаю', 'обедаешь', 'обедает', 'обедаем', 'обедаете', 'обедают'],
  }, { ruHint: 'o → ue: almuerzo. ¿A qué hora almuerzas? — Во сколько ты обедаешь?' }),
]

// ============================================================
// Приветствия и вежливость (конструкции-фразы) — уроки 1 и 3:
// самые нужные слова любого языка. pattern: 'fixed' — не
// комбинируются, показываются как готовые фразы.
// ============================================================
const CONSTRUCTIONS_GREETINGS: Word[] = [
  cstr('cstr-hola', 'Hola', ['привет'], 1, { pattern: 'fixed', ru: 'Привет / Здравствуйте — приветствие в любое время', fixedEs: 'Hola', fixedRu: 'Привет' }),
  cstr('cstr-buenos-dias', 'Buenos días', ['добрый день'], 1, { pattern: 'fixed', ru: 'Добрый день (до полудня)', fixedEs: 'Buenos días', fixedRu: 'Добрый день' }),
  cstr('cstr-gracias', 'Gracias', ['спасибо'], 1, { pattern: 'fixed', ru: 'Спасибо', fixedEs: 'Gracias', fixedRu: 'Спасибо' }),
  cstr('cstr-por-favor', 'Por favor', ['пожалуйста'], 1, { pattern: 'fixed', ru: 'Пожалуйста (просьба)', fixedEs: 'Por favor', fixedRu: 'Пожалуйста' }),
  cstr('cstr-adios', 'Adiós', ['до свидания'], 1, { pattern: 'fixed', ru: 'До свидания / Прощай', fixedEs: 'Adiós', fixedRu: 'До свидания' }),
  cstr('cstr-buenas-tardes', 'Buenas tardes', ['добрый день (после полудня)'], 3, { pattern: 'fixed', ru: 'Добрый день (после полудня и до вечера)', fixedEs: 'Buenas tardes', fixedRu: 'Добрый день' }),
  cstr('cstr-buenas-noches', 'Buenas noches', ['добрый вечер', 'доброй ночи'], 3, { pattern: 'fixed', ru: 'Добрый вечер / Спокойной ночи', fixedEs: 'Buenas noches', fixedRu: 'Добрый вечер' }),
  cstr('cstr-hasta-luego', 'Hasta luego', ['до скорого'], 3, { pattern: 'fixed', ru: 'До скорого / До встречи', fixedEs: 'Hasta luego', fixedRu: 'До скорого' }),
  cstr('cstr-perdon', 'Perdón', ['извините'], 3, { pattern: 'fixed', ru: 'Извините (просьба простить)', fixedEs: 'Perdón', fixedRu: 'Извините' }),
  cstr('cstr-disculpe', 'Disculpe', ['извините (вежл.)'], 3, { pattern: 'fixed', ru: 'Извините (обращение к незнакомому, вежливо)', fixedEs: 'Disculpe', fixedRu: 'Извините' }),
  cstr('cstr-de-nada', 'De nada', ['не за что'], 3, { pattern: 'fixed', ru: 'Не за что (ответ на спасибо)', fixedEs: 'De nada', fixedRu: 'Не за что' }),
  cstr('cstr-lo-siento', 'Lo siento', ['мне жаль'], 3, { pattern: 'fixed', ru: 'Мне жаль / Извините (сожаление)', fixedEs: 'Lo siento', fixedRu: 'Мне жаль' }),
  cstr('cstr-mucho-gusto', 'Mucho gusto', ['очень приятно'], 3, { pattern: 'fixed', ru: 'Очень приятно (при знакомстве)', fixedEs: 'Mucho gusto', fixedRu: 'Очень приятно' }),
  cstr('cstr-salud', '¡Salud!', ['будьте здоровы'], 3, { pattern: 'fixed', ru: 'Будьте здоровы (при чихании) / За здоровье!', fixedEs: '¡Salud!', fixedRu: 'Будьте здоровы!' }),
]

// ============================================================
// Урок 79 (волна 6): imperativo III — место приглашения
// «Vamos al centro». centro — «центр города»: куда приглашают
// в Латинской Америке (Vieja Habana → el centro). Класс place:
// слово автоматически работает во всех местах-шаблонах движка
// («Estoy en el centro», «Voy al centro») и в русле ruCases
// («в центр» — направление для «Давай в центр»)
// ============================================================
const NOUNS_WAVE6: Word[] = withRuMeta([
  n('n-centro', 'centro', 'm', 'centros', ['центр'], 79, 'place', {
    ruHint: 'el centro — центр города: Vamos al centro — Давай в центр',
  }),
])

// ============================================================
// Урок 66: порядковые числа (прилагательные)
// ============================================================
const ORDINALS: Word[] = [
  a('a-primero', 'primero', ['первый'], 66, regA('primero'), false, { ruHint: 'primero → primer: el primer día' }),
  a('a-segundo', 'segundo', ['второй'], 66, regA('segundo')),
  a('a-tercero', 'tercero', ['третий'], 66, regA('tercero'), false, { ruHint: 'tercero → tercer: el tercer día' }),
  a('a-ultimo', 'último', ['последний'], 66, regA('último')),
  a('a-medio', 'medio', ['половина', 'средний'], 66, regA('medio')),
]

// ============================================================
// Сборка расширения
// ============================================================
export const EXPANSION_ADJECTIVES: Word[] = [
  ...ADJECTIVES_EMOTIONS,
  ...ADJECTIVES_COLORS2,
  ...ORDINALS,
]

export const EXPANSION_NOUNS: Word[] = [
  ...NOUNS_FAMILY2,
  ...NOUNS_ANIMALS,
  ...NOUNS_NATURE,
  ...NOUNS_FOOD2,
  ...NOUNS_HOUSE2,
  ...NOUNS_CITY2,
  ...NOUNS_DIRECTION,
  ...NOUNS_PROF2,
  ...NOUNS_BODY2,
  ...NOUNS_HEALTH2,
  ...NOUNS_TRANSPORT2,
  ...NOUNS_CLOTHES2,
  ...NOUNS_SPORT,
  ...NOUNS_SCHOOL,
  ...NOUNS_TIME2,
  ...NOUNS_COUNTRIES,
  ...NOUNS_NATIONALITY,
  ...NOUNS_INSECTS,
  ...NOUNS_FRUITS_CUBA,
  ...NOUNS_VIANDAS,
  ...NOUNS_SEAFOOD,
  ...NOUNS_KITCHEN_CUBA,
  ...NOUNS_SHOPPING_CUBA,
  ...NOUNS_WAVE6,
]

export const EXPANSION_ADVERBS: Word[] = ADVERBS_DIRECTION

export const EXPANSION_VERBS: Word[] = [...VERBS_EXPANSION, ...VERBS_STEM_CHANGE]

export const EXPANSION_CONSTRUCTIONS: Word[] = CONSTRUCTIONS_GREETINGS

