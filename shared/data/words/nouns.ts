// ============================================================
// shared/data/words/nouns.ts — существительные.
//
// Классы (nounClass) используются движком фраз для отбора слов
// в шаблоны: «ехать В школу» (place), «разговаривать С мамой» (family).
// Артикль запоминается вместе со словом — род важен для фраз.
// ============================================================

import type { RuCaseKey, Word } from '../../types'
import { n } from './helpers'

/**
 * Русский род перевода, если он не совпадает с испанским родом:
 * problema (м.р.) — «проблема» (ж.р.), computadora (ж.р.) — «компьютер» (м.р.).
 * Нужен для согласования русских прилагательных: «белая машина».
 */
const RU_GENDER: Record<string, 'm' | 'f' | 'n'> = {
  'n-dia': 'm',          // день — м.р. (нарушает правило «ь → ж.р.»)
  'n-maestro': 'm',      // учитель — м.р. (нарушает правило «ь → ж.р.»)
  'n-hombre': 'm',       // мужчина — м.р. (нарушает правило «а → ж.р.»)
  'n-cafe': 'm',         // кофе — м.р. (нарушает правило «е → с.р.»)
  'n-tarde': 'm',        // «день (после обеда)» — м.р.
  'n-hotel': 'm',        // отель — м.р. (нарушает правило «ь → ж.р.»)
  'n-tiempo': 'n',       // время — с.р. (нарушает «я → ж.р.»)
  'n-nombre': 'n',       // имя — с.р.
  'n-manana': 'n',       // утро — с.р. (совпадает с правилом, для ясности)
  // месяцы на -рь/-т: все м.р. (нарушают «ь → ж.р.»)
  'n-enero': 'm', 'n-febrero': 'm', 'n-abril': 'm', 'n-septiembre': 'm',
  'n-octubre': 'm', 'n-noviembre': 'm', 'n-diciembre': 'm',
  'n-junio': 'm', 'n-julio': 'm', // июнь/июль — м.р. (эвристика ошибалась)
  'n-cumpleanos': 'm',   // «день рождения» — м.р. (нарушает «я → ж.р.»)
  'n-peso': 'm',         // песо — несклоняемое м.р.
  'n-lluvia': 'm',       // «дождь» — м.р. (нарушает «ь → ж.р.»)
  'n-menu': 'n',         // меню — несклоняемое с.р. (нарушает правило «ю → м.р.»;
                         // мн.ч. тоже «меню», падежи не меняются)
}

/** Механический род русского слова: consonant/й → м.р., а/я/ь → ж.р., о/е → с.р. */
function ruGenderFromWord(ru: string): 'm' | 'f' | 'n' {
  const w = ru.replace(/\s*\(.*\)\s*/, '')
  if (/[ое]$/.test(w) && w.length > 1) return 'n'
  if (/[аяь]$/.test(w)) return 'f'
  return 'm'
}

/** Русские переводы, существующие только во мн.ч.: «часы», «деньги», «штаны» */
const RU_PLURAL_ONLY = new Set(['n-reloj', 'n-dinero', 'n-pantalon'])

/**
 * Русские падежные формы для переводов с предлогами.
 * Пример: «voy a la escuela» → «иду в школу» (n-espanol.a — не нужно,
 * а n-escuela.a = «в школу»), «sin azúcar» → «без сахара».
 * Существительные без аннотации исключаются из шаблонов с этим предлогом.
 */
const RU_CASES: Record<string, Partial<Record<RuCaseKey, string>>> = {
  // --- Места: a / en / de / desde / hasta / cerca de ---
  'n-escuela': { a: 'в школу', en: 'в школе', de: 'из школы', desde: 'из школы', hasta: 'до школы', sobre: 'о школе' },
  'n-casa': { a: 'домой', en: 'дома', de: 'из дома', desde: 'из дома', hasta: 'до дома', sobre: 'о доме' },
  'n-trabajo': { a: 'на работу', en: 'на работе', de: 'с работы', desde: 'с работы', hasta: 'до работы', sobre: 'о работе' },
  'n-tienda': { a: 'в магазин', en: 'в магазине', de: 'из магазина' },
  'n-mercado': { a: 'на рынок', en: 'на рынке', de: 'с рынка' },
  'n-parque': { a: 'в парк', en: 'в парке', de: 'из парка' },
  'n-playa': { a: 'на пляж', en: 'на пляже', de: 'с пляжа' },
  'n-ciudad': { a: 'в город', en: 'в городе', de: 'из города', desde: 'из города', hasta: 'до города' },
  'n-banco': { a: 'в банк', en: 'в банке', de: 'из банка' },
  'n-hotel': { a: 'в отель', en: 'в отеле', de: 'из отеля' },
  'n-hospital': { a: 'в больницу', en: 'в больнице', de: 'из больницы' },
  'n-restaurante': { a: 'в ресторан', en: 'в ресторане', de: 'из ресторана' },
  'n-calle': { a: 'на улицу', en: 'на улице', de: 'с улицы' },
  'n-cocina': { a: 'на кухню', en: 'на кухне', de: 'с кухни' },
  'n-cuarto': { a: 'в комнату', en: 'в комнате', de: 'из комнаты' },
  'n-bano': { a: 'в ванную', en: 'в ванной', de: 'из ванной' },

  // --- A2 (уроки 44–46): новые места, человек, транспорт ---
  'n-farmacia': { a: 'в аптеку', en: 'в аптеке', de: 'из аптеки' },
  'n-estacion': { a: 'на станцию', en: 'на станции', de: 'со станции', desde: 'со станции' },
  'n-aeropuerto': { a: 'в аэропорт', en: 'в аэропорту', de: 'из аэропорта', desde: 'из аэропорта' },
  'n-dentista': { con: 'со стоматологом', dat: 'стоматологу', a: 'стоматолога' },
  // транспорт: «en guagua» → «на автобусе» (шаблон «Voy en guagua»)
  'n-bus': { en: 'на автобусе' },
  'n-tren': { en: 'на поезде' },
  'n-avion': { en: 'на самолёте' },
  'n-bicicleta': { en: 'на велосипеде' },
  'n-moto': { en: 'на мотоцикле' },

  // --- Люди и семья: con (творительный), dat (кому), a (кого) ---
  'n-amigo': { con: 'с другом', dat: 'другу', a: 'друга' },
  'n-amiga': { con: 'с подругой', dat: 'подруге', a: 'подругу' },
  'n-familia': { con: 'с семьёй', dat: 'семье', a: 'семью', para: 'для семьи' },
  'n-madre': { con: 'с мамой', dat: 'маме', a: 'маму', para: 'для мамы' },
  'n-padre': { con: 'с папой', dat: 'папе', a: 'папу', para: 'для папы' },
  'n-hermano': { con: 'с братом', dat: 'брату', a: 'брата' },
  'n-hermana': { con: 'с сестрой', dat: 'сестре', a: 'сестру' },
  'n-hijo': { con: 'с сыном', dat: 'сыну', a: 'сына' },
  'n-hija': { con: 'с дочкой', dat: 'дочке', a: 'дочку' },
  'n-nino': { con: 'с ребёнком', dat: 'ребёнку', a: 'ребёнка' },
  'n-nina': { con: 'с девочкой', dat: 'девочке', a: 'девочку' },
  'n-hombre': { con: 'с мужчиной', dat: 'мужчине', a: 'мужчину' },
  'n-mujer': { con: 'с женщиной', dat: 'женщине', a: 'женщину' },
  'n-persona': { con: 'с человеком', dat: 'человеку', a: 'человека' },
  'n-senor': { con: 'с господином', dat: 'господину', a: 'господина' },
  'n-maestro': { con: 'с учителем', dat: 'учителю', a: 'учителя' },
  'n-maestra': { con: 'с учительницей', dat: 'учительнице', a: 'учительницу' },
  'n-medico': { con: 'с врачом', dat: 'врачу', a: 'врача' },
  'n-medica': { con: 'с врачом', dat: 'врачу', a: 'врача' },
  'n-estudiante': { con: 'со студентом', dat: 'студенту', a: 'студента' },

  // --- Поверхности и предметы: en (на…). «sobre» у поверхностей НЕТ:
  // «hablar sobre la mesa» = «говорить о столе» (тема), а не «на столе» —
  // иначе движок даёт «Я говорю на столе» (аудит предлогов)
  'n-mesa': { en: 'на столе' },
  'n-silla': { en: 'на стуле' },
  'n-cama': { en: 'на кровати' },
  'n-bolsa': { en: 'в сумке' },
  'n-carro': { en: 'в машине' },
  'n-papel': { en: 'на бумаге' },

  // --- Еда/абстрактное: sin (родительный), de, sobre (о…) ---
  'n-azucar': { sin: 'без сахара' },
  'n-sal': { sin: 'без соли' },
  'n-cafe': { sin: 'без кофе' },
  'n-musica': { sin: 'без музыки', sobre: 'о музыке' },
  'n-dinero': { sin: 'без денег' },
  'n-problema': { sin: 'без проблем', sobre: 'о проблеме' },
  'n-pregunta': { sin: 'без вопросов', sobre: 'о вопросе' },
  'n-comida': { sobre: 'о еде' },
  'n-libro': { sobre: 'о книге' },
  'n-pelicula': { sobre: 'о фильме' },
  'n-vida': { sobre: 'о жизни' },
  'n-amor': { sobre: 'о любви' },
  'n-mundo': { sobre: 'о мире' },
  'n-tiempo': { sin: 'без времени', sobre: 'о времени' },
  'n-historia': { sobre: 'об истории' },
  'n-idea': { sobre: 'об идее' },
}

/**
 * Применяем русские переопределения к списку существительных
 * (по умолчанию род русского перевода = испанский род).
 */
function withRuMeta(words: Word[]): Word[] {
  return words.map((w) => ({
    ...w,
    ruGender: RU_GENDER[w.id] ?? ruGenderFromWord(w.ru[0] ?? w.es),
    ruPluralOnly: RU_PLURAL_ONLY.has(w.id) || undefined,
    ruCases: RU_CASES[w.id],
  }))
}

export const NOUNS: Word[] = withRuMeta([

  // ===== Урок 2: первые слова (P4 — сборка фраз со второго урока;
  // перенесены из уроков 8 «дом» и 11 «вещи», порядок = curriculum) =====
  n('n-casa', 'casa', 'f', 'casas', ['дом'], 2, 'place', { ruHint: 'en casa — дома (без артикля)' }),
  n('n-mesa', 'mesa', 'f', 'mesas', ['стол'], 2, 'thing'),
  n('n-libro', 'libro', 'm', 'libros', ['книга'], 2, 'thing'),
  n('n-llave', 'llave', 'f', 'llaves', ['ключ'], 2, 'thing'),

  // ===== Урок 6: семья =====
  n('n-padre', 'padre', 'm', 'padres', ['отец', 'папа'], 6, 'family', { esAlt: ['papá'] }),
  n('n-madre', 'madre', 'f', 'madres', ['мать', 'мама'], 6, 'family', { esAlt: ['mamá'] }),
  n('n-hijo', 'hijo', 'm', 'hijos', ['сын'], 6, 'family'),
  n('n-hija', 'hija', 'f', 'hijas', ['дочь'], 6, 'family'),
  n('n-hermano', 'hermano', 'm', 'hermanos', ['брат'], 6, 'family'),
  n('n-hermana', 'hermana', 'f', 'hermanas', ['сестра'], 6, 'family'),
  n('n-familia', 'familia', 'f', 'familias', ['семья'], 6, 'family'),
  n('n-amigo', 'amigo', 'm', 'amigos', ['друг'], 6, 'family'),
  n('n-amiga', 'amiga', 'f', 'amigas', ['подруга', 'подруга (жен.)'], 6, 'family'),
  n('n-nino', 'niño', 'm', 'niños', ['ребёнок', 'мальчик'], 6, 'person'),
  n('n-nina', 'niña', 'f', 'niñas', ['девочка'], 6, 'person'),

  // ===== Урок 7: люди и профессии =====
  n('n-hombre', 'hombre', 'm', 'hombres', ['мужчина'], 7, 'person'),
  n('n-mujer', 'mujer', 'f', 'mujeres', ['женщина'], 7, 'person'),
  n('n-persona', 'persona', 'f', 'personas', ['человек', 'личность'], 7, 'person'),
  n('n-senor', 'señor', 'm', 'señores', ['господин', 'мистер'], 7, 'person', { esAlt: ['señora (ж.р.)'] }),
  n('n-maestro', 'maestro', 'm', 'maestros', ['учитель'], 7, 'person'),
  n('n-maestra', 'maestra', 'f', 'maestras', ['учительница'], 7, 'person'),
  n('n-medico', 'médico', 'm', 'médicos', ['врач'], 7, 'person'),
  n('n-medica', 'médica', 'f', 'médicas', ['доктор', 'врач'], 7, 'person'),
  n('n-estudiante', 'estudiante', 'm', 'estudiantes', ['студент', 'ученик'], 7, 'person', {
    ruHint: 'Род определяется по полу: el estudiante / la estudiante',
  }),

  // ===== Урок 8: дом (casa/mesa переехали в урок 2 — P4) =====
  n('n-cuarto', 'cuarto', 'm', 'cuartos', ['комната'], 8, 'place'),
  n('n-cocina', 'cocina', 'f', 'cocinas', ['кухня'], 8, 'place'),
  n('n-silla', 'silla', 'f', 'sillas', ['стул'], 8, 'thing'),
  n('n-puerta', 'puerta', 'f', 'puertas', ['дверь'], 8, 'thing'),
  n('n-ventana', 'ventana', 'f', 'ventanas', ['окно'], 8, 'thing'),
  n('n-cama', 'cama', 'f', 'camas', ['кровать'], 8, 'thing'),
  n('n-bano', 'baño', 'm', 'baños', ['ванная', 'туалет'], 8, 'place'),

  // ===== Урок 9: места в городе =====
  n('n-escuela', 'escuela', 'f', 'escuelas', ['школа'], 9, 'place'),
  n('n-trabajo', 'trabajo', 'm', 'trabajos', ['работа'], 9, 'place', { ruHint: 'trabajo — и «работа», и место работы' }),
  n('n-ciudad', 'ciudad', 'f', 'ciudades', ['город'], 9, 'place'),
  n('n-calle', 'calle', 'f', 'calles', ['улица'], 9, 'place'),
  n('n-tienda', 'tienda', 'f', 'tiendas', ['магазин'], 9, 'place'),
  n('n-restaurante', 'restaurante', 'm', 'restaurantes', ['ресторан'], 9, 'place'),
  n('n-mercado', 'mercado', 'm', 'mercados', ['рынок'], 9, 'place'),
  n('n-parque', 'parque', 'm', 'parques', ['парк'], 9, 'place'),
  n('n-playa', 'playa', 'f', 'playas', ['пляж'], 9, 'place'),
  n('n-hotel', 'hotel', 'm', 'hoteles', ['отель'], 9, 'place'),
  n('n-banco', 'banco', 'm', 'bancos', ['банк'], 9, 'place'),
  n('n-hospital', 'hospital', 'm', 'hospitales', ['больница'], 9, 'place'),

  // ===== Урок 10: еда и напитки =====
  n('n-agua', 'agua', 'f', 'aguas', ['вода'], 10, 'drink', {
    articleGender: 'm',
    ruHint: 'Женский род, но артикль «el»: el agua fría',
  }),
  n('n-comida', 'comida', 'f', 'comidas', ['еда', 'еда (приём пищи)'], 10, 'food'),
  n('n-pan', 'pan', 'm', 'panes', ['хлеб'], 10, 'food'),
  n('n-leche', 'leche', 'f', 'leches', ['молоко'], 10, 'drink'),
  n('n-queso', 'queso', 'm', 'quesos', ['сыр'], 10, 'food'),
  n('n-huevo', 'huevo', 'm', 'huevos', ['яйцо'], 10, 'food'),
  n('n-carne', 'carne', 'f', 'carnes', ['мясо'], 10, 'food'),
  n('n-pollo', 'pollo', 'm', 'pollos', ['курица (мясо)', 'курятина'], 10, 'food'),
  n('n-pescado', 'pescado', 'm', 'pescados', ['рыба (блюдо)'], 10, 'food'),
  n('n-arroz', 'arroz', 'm', 'arroces', ['рис'], 10, 'food'),
  n('n-fruta', 'fruta', 'f', 'frutas', ['фрукт', 'фрукты'], 10, 'food'),
  n('n-manzana', 'manzana', 'f', 'manzanas', ['яблоко'], 10, 'food'),
  n('n-platano', 'plátano', 'm', 'plátanos', ['банан'], 10, 'food', {
    esAlt: ['banana', 'banano'],
    ruHint: 'В Латинской Америке чаще banana / banano (plátano — крупный зелёный)',
  }),
  n('n-tomate', 'tomate', 'm', 'tomates', ['помидор'], 10, 'food'),
  n('n-cafe', 'café', 'm', 'cafés', ['кофе'], 10, 'drink'),
  n('n-cerveza', 'cerveza', 'f', 'cervezas', ['пиво'], 10, 'drink'),
  n('n-jugo', 'jugo', 'm', 'jugos', ['сок'], 10, 'drink', { esAlt: ['zumo (Испания)'] }),
  n('n-vino', 'vino', 'm', 'vinos', ['вино'], 10, 'drink'),
  n('n-azucar', 'azúcar', 'm', 'azúcares', ['сахар'], 10, 'food', { ruHint: 'café sin azúcar — кофе без сахара' }),
  n('n-sal', 'sal', 'f', 'sales', ['соль'], 10, 'food', { ruHint: 'sin sal — без соли' }),

  // ===== Урок 11: вещи I (libro/llave переехали в урок 2 — P4) =====
  n('n-telefono', 'teléfono', 'm', 'teléfonos', ['телефон'], 11, 'thing', {
    esAlt: ['celular'],
    ruHint: 'Мобильный телефон — celular',
  }),
  n('n-computadora', 'computadora', 'f', 'computadoras', ['компьютер'], 11, 'thing', {
    esAlt: ['computador'],
    ruHint: 'В Латинской Америке — computadora (в Испании — ordenador)',
  }),
  n('n-dinero', 'dinero', 'm', 'dineros', ['деньги'], 11, 'abstract'),
  n('n-reloj', 'reloj', 'm', 'relojes', ['часы'], 11, 'thing'),
  n('n-ropa', 'ropa', 'f', 'ropas', ['одежда'], 11, 'thing'),
  n('n-camisa', 'camisa', 'f', 'camisas', ['рубашка'], 11, 'thing'),
  n('n-zapato', 'zapato', 'm', 'zapatos', ['ботинок', 'туфля'], 11, 'thing'),
  n('n-bolsa', 'bolsa', 'f', 'bolsas', ['сумка', 'пакет'], 11, 'thing'),

  // ===== Урок 12: вещи II =====
  n('n-pelicula', 'película', 'f', 'películas', ['фильм'], 12, 'thing'),
  n('n-musica', 'música', 'f', 'músicas', ['музыка'], 12, 'abstract'),
  n('n-cancion', 'canción', 'f', 'canciones', ['песня'], 12, 'abstract'),
  n('n-foto', 'foto', 'f', 'fotos', ['фотография'], 12, 'thing', { es: 'foto', ruHint: 'От fotografía, артикль женский' }),
  n('n-regalo', 'regalo', 'm', 'regalos', ['подарок'], 12, 'thing'),
  n('n-carta', 'carta', 'f', 'cartas', ['письмо'], 12, 'thing'),
  n('n-papel', 'papel', 'm', 'papeles', ['бумага'], 12, 'thing'),
  n('n-lapiz', 'lápiz', 'm', 'lápices', ['карандаш'], 12, 'thing'),
  n('n-pluma', 'pluma', 'f', 'plumas', ['ручка'], 12, 'thing', {
    esAlt: ['bolígrafo'],
    ruHint: 'В Латинской Америке — pluma (в Испании — bolígrafo)',
  }),
  n('n-carro', 'carro', 'm', 'carros', ['машина'], 12, 'thing', {
    esAlt: ['auto'],
    ruHint: 'В Латинской Америке — carro / auto (в Испании — coche)',
  }),

  // ===== Урок 30: время =====
  n('n-dia', 'día', 'm', 'días', ['день'], 30, 'abstract'),
  n('n-noche', 'noche', 'f', 'noches', ['ночь'], 30, 'abstract'),
  n('n-manana', 'mañana', 'f', 'mañanas', ['утро'], 30, 'abstract'),
  n('n-tarde', 'tarde', 'f', 'tardes', ['день (после обеда)'], 30, 'abstract'),
  n('n-ano', 'año', 'm', 'años', ['год'], 30, 'abstract'),
  n('n-mes', 'mes', 'm', 'meses', ['месяц'], 30, 'abstract'),
  n('n-semana', 'semana', 'f', 'semanas', ['неделя'], 30, 'abstract'),
  n('n-hora', 'hora', 'f', 'horas', ['час'], 30, 'abstract'),
  n('n-minuto', 'minuto', 'm', 'minutos', ['минута'], 30, 'abstract'),
  n('n-tiempo', 'tiempo', 'm', 'tiempos', ['время'], 30, 'abstract', { ruHint: 'No tengo tiempo — У меня нет времени' }),
  n('n-momento', 'momento', 'm', 'momentos', ['момент'], 30, 'abstract'),
  n('n-vida', 'vida', 'f', 'vidas', ['жизнь'], 30, 'abstract'),

  // ===== Урок 31: абстрактные понятия =====
  n('n-mundo', 'mundo', 'm', 'mundos', ['мир'], 31, 'abstract'),
  n('n-amor', 'amor', 'm', 'amores', ['любовь'], 31, 'abstract'),
  n('n-problema', 'problema', 'm', 'problemas', ['проблема'], 31, 'abstract', { ruHint: 'Несмотря на окончание -a, слово мужского рода' }),
  n('n-pregunta', 'pregunta', 'f', 'preguntas', ['вопрос'], 31, 'abstract'),
  n('n-respuesta', 'respuesta', 'f', 'respuestas', ['ответ'], 31, 'abstract'),
  n('n-palabra', 'palabra', 'f', 'palabras', ['слово'], 31, 'abstract'),
  n('n-nombre', 'nombre', 'm', 'nombres', ['имя'], 31, 'abstract'),
  n('n-cosa', 'cosa', 'f', 'cosas', ['вещь', 'штука'], 31, 'thing'),
  n('n-lugar', 'lugar', 'm', 'lugares', ['место'], 31, 'place'),
  n('n-parte', 'parte', 'f', 'partes', ['часть'], 31, 'abstract'),
  n('n-manera', 'manera', 'f', 'maneras', ['способ', 'манера'], 31, 'abstract'),
  n('n-razon', 'razón', 'f', 'razones', ['причина', 'правота'], 31, 'abstract'),
  n('n-verdad', 'verdad', 'f', 'verdades', ['правда'], 31, 'abstract'),
  n('n-idea', 'idea', 'f', 'ideas', ['идея'], 31, 'abstract'),
  n('n-historia', 'historia', 'f', 'historias', ['история', 'рассказ'], 31, 'abstract'),

  // ===== Урок 32: языки =====
  n('n-espanol', 'español', 'm', 'españoles', ['испанский язык'], 32, 'language'),
  n('n-ruso', 'ruso', 'm', 'rusos', ['русский язык'], 32, 'language'),
  n('n-ingles', 'inglés', 'm', 'ingleses', ['английский язык'], 32, 'language'),

  // ===== Урок 33: бытовые слова для просьб (спасательные фразы) =====
  n('n-luz', 'luz', 'f', 'luces', ['свет'], 33, 'thing', {
    ruHint: 'Prende la luz — Включи свет; No hay luz — Нет света',
  }),

  // ===== Урок 35: дни недели (с маленькой буквы; el lunes = в понедельник) =====
  n('n-lunes', 'lunes', 'm', 'lunes', ['понедельник'], 35, 'abstract', {
    ruHint: 'el lunes — в понедельник; los lunes — по понедельникам',
  }),
  n('n-martes', 'martes', 'm', 'martes', ['вторник'], 35, 'abstract'),
  n('n-miercoles', 'miércoles', 'm', 'miércoles', ['среда'], 35, 'abstract'),
  n('n-jueves', 'jueves', 'm', 'jueves', ['четверг'], 35, 'abstract'),
  n('n-viernes', 'viernes', 'm', 'viernes', ['пятница'], 35, 'abstract'),
  n('n-sabado', 'sábado', 'm', 'sábados', ['суббота'], 35, 'abstract'),
  n('n-domingo', 'domingo', 'm', 'domingos', ['воскресенье'], 35, 'abstract'),

  // ===== Урок 36: месяцы и день рождения (en mayo = в мае) =====
  n('n-enero', 'enero', 'm', 'eneros', ['январь'], 36, 'abstract'),
  n('n-febrero', 'febrero', 'm', 'febreros', ['февраль'], 36, 'abstract'),
  n('n-marzo', 'marzo', 'm', 'marzos', ['март'], 36, 'abstract'),
  n('n-abril', 'abril', 'm', 'abriles', ['апрель'], 36, 'abstract'),
  n('n-mayo', 'mayo', 'm', 'mayos', ['май'], 36, 'abstract'),
  n('n-junio', 'junio', 'm', 'junios', ['июнь'], 36, 'abstract'),
  n('n-julio', 'julio', 'm', 'julios', ['июль'], 36, 'abstract'),
  n('n-agosto', 'agosto', 'm', 'agostos', ['август'], 36, 'abstract'),
  n('n-septiembre', 'septiembre', 'm', 'septiembres', ['сентябрь'], 36, 'abstract', { esAlt: ['setiembre'] }),
  n('n-octubre', 'octubre', 'm', 'octubres', ['октябрь'], 36, 'abstract'),
  n('n-noviembre', 'noviembre', 'm', 'noviembres', ['ноябрь'], 36, 'abstract'),
  n('n-diciembre', 'diciembre', 'm', 'diciembres', ['декабрь'], 36, 'abstract'),
  n('n-cumpleanos', 'cumpleaños', 'm', 'cumpleaños', ['день рождения'], 36, 'abstract', {
    ruHint: 'М.р., хотя по-русски кончается на «-я»: el cumpleaños',
  }),

  // ===== Урок 37: цены — ¿Cuánto cuesta? =====
  n('n-peso', 'peso', 'm', 'pesos', ['песо'], 37, 'thing', {
    ruHint: 'Валюта Мексики, Аргентины, Колумбии, Кубы, Чили; не склоняется: двадцать песо',
  }),
  n('n-dolar', 'dólar', 'm', 'dólares', ['доллар'], 37, 'thing'),

  // ===== Урок 38: погода — ¿Qué tiempo hace? =====
  // Слова погоды ТОЛЬКО в своих шаблонах (WEATHER_NOUN_IDS):
  // «Tengo sol», «Hay nieve», «Quiero lluvia» — не генерируем
  n('n-clima', 'clima', 'm', 'climas', ['погода'], 38, 'abstract', {
    ruHint: 'El clima — погода, климат. В Латинской Америке «Как погода?» — «¿Cómo es el clima?»',
  }),
  n('n-calor', 'calor', 'm', 'calores', ['жара'], 38, 'abstract', {
    ruHint: 'Hace calor — Жарко. Tengo calor — Мне жарко',
  }),
  n('n-frio', 'frío', 'm', 'fríos', ['холод'], 38, 'abstract', {
    ruHint: 'Hace frío — Холодно. Не путай с «frío»-прилагательным: agua fría — холодная вода',
  }),
  n('n-sol', 'sol', 'm', 'soles', ['солнце'], 38, 'abstract'),
  n('n-viento', 'viento', 'm', 'vientos', ['ветер'], 38, 'abstract', {
    ruHint: 'Hace viento — Ветрено',
  }),
  n('n-fresco', 'fresco', 'm', 'frescos', ['прохлада'], 38, 'abstract', {
    ruHint: 'Hace fresco — Прохладно (не холодно, но и не тепло)',
  }),
  n('n-lluvia', 'lluvia', 'f', 'lluvias', ['дождь'], 38, 'abstract'),
  n('n-nieve', 'nieve', 'f', 'nieves', ['снег'], 38, 'abstract'),
  n('n-nube', 'nube', 'f', 'nubes', ['облако'], 38, 'abstract'),
  n('n-grado', 'grado', 'm', 'grados', ['градус'], 38, 'abstract', {
    ruHint: 'Hace veinte grados — Двадцать (двадцати) градусов',
  }),

  // ===== Урок 39: в кафе и магазине — Quiero un café, ¿Tiene…? =====
  // Слова сценария ТОЛЬКО в своих шаблонах (SCENARIO_NOUN_IDS):
  // «Busco la cuenta», «Hay menú» — не генерируем
  n('n-cuenta', 'cuenta', 'f', 'cuentas', ['счёт'], 39, 'abstract', {
    ruHint: 'La cuenta, por favor — Счёт, пожалуйста (в кафе и ресторане)',
  }),
  n('n-menu', 'menú', 'm', 'menús', ['меню'], 39, 'abstract', {
    ruHint: 'El menú — меню. В Латинской Америке «menú» — также комплексный обед',
  }),

  // ===== Урок 42 (A2): прошедшее время — неправильные глаголы =====
  n('n-tarea', 'tarea', 'f', 'tareas', ['задание'], 42, 'abstract', {
    ruHint: 'Hice la tarea — Я сделал задание',
  }),
  n('n-juego', 'juego', 'm', 'juegos', ['игра'], 42, 'thing', {
    ruHint: 'jugar — играть; el juego — игра',
  }),
  n('n-ayuda', 'ayuda', 'f', 'ayudas', ['помощь'], 42, 'abstract', {
    ruHint: 'Necesito ayuda — Мне нужна помощь',
  }),

  // ===== Урок 44 (A2): тело и здоровье =====
  // Класс body: части тела ТОЛЬКО в шаблоне «Me duele…» (болит/болят) —
  // «Compré una cabeza», «Hay un ojo» не генерируем
  n('n-cabeza', 'cabeza', 'f', 'cabezas', ['голова'], 44, 'body', {
    ruHint: 'Me duele la cabeza — У меня болит голова',
  }),
  n('n-garganta', 'garganta', 'f', 'gargantas', ['горло'], 44, 'body'),
  n('n-estomago', 'estómago', 'm', 'estómagos', ['живот'], 44, 'body'),
  n('n-espalda', 'espalda', 'f', 'espaldas', ['спина'], 44, 'body'),
  n('n-ojo', 'ojo', 'm', 'ojos', ['глаз'], 44, 'body'),
  n('n-mano', 'mano', 'f', 'manos', ['рука'], 44, 'body', {
    ruHint: 'la mano — ж.р., хотя заканчивается на -o',
  }),
  n('n-pie', 'pie', 'm', 'pies', ['ступня'], 44, 'body', {
    ruHint: 'el pie — ступня (стопа); нога целиком — la pierna',
  }),
  n('n-diente', 'diente', 'm', 'dientes', ['зуб'], 44, 'body'),
  n('n-pierna', 'pierna', 'f', 'piernas', ['нога'], 44, 'body'),
  n('n-dolor', 'dolor', 'm', 'dolores', ['боль'], 44, 'abstract', {
    ruHint: 'tener dolor de cabeza — испытывать головную боль',
  }),
  n('n-fiebre', 'fiebre', 'f', 'fiebres', ['жар', 'температура'], 44, 'abstract', {
    ruHint: 'Tengo fiebre — У меня жар (температура). Без артикля: без un',
  }),
  n('n-medicina', 'medicina', 'f', 'medicinas', ['лекарство'], 44, 'thing', {
    esAlt: ['medicamento'],
  }),
  n('n-farmacia', 'farmacia', 'f', 'farmacias', ['аптека'], 44, 'place'),
  n('n-dentista', 'dentista', 'm', 'dentistas', ['стоматолог'], 44, 'person'),

  // ===== Урок 45 (A2): транспорт и поездки =====
  // Класс transport: «Voy en guagua» — только в своём шаблоне
  // guagua — лат.-американское слово автобуса; прежние синонимы
  // остаются допустимыми вариантами при вводе (esAlt). guagua — ж.р.,
  // русский перевод «автобус» — м.р. (ruGender выводится из русского
  // слова: «белый автобус»)
  n('n-bus', 'guagua', 'f', 'guaguas', ['автобус'], 45, 'transport', {
    esAlt: ['bus', 'autobús'],
    ruHint: 'Voy en guagua — Я еду на автобусе',
  }),
  n('n-tren', 'tren', 'm', 'trenes', ['поезд'], 45, 'transport'),
  n('n-avion', 'avión', 'm', 'aviones', ['самолёт'], 45, 'transport'),
  n('n-bicicleta', 'bicicleta', 'f', 'bicicletas', ['велосипед'], 45, 'transport', {
    ruHint: 'en bicicleta — на велосипеде',
  }),
  n('n-moto', 'moto', 'f', 'motos', ['мотоцикл'], 45, 'transport'),
  n('n-boleto', 'boleto', 'm', 'boletos', ['билет'], 45, 'thing', {
    esAlt: ['billete'],
    ruHint: 'boleto de avión — авиабилет',
  }),
  n('n-estacion', 'estación', 'f', 'estaciones', ['станция', 'вокзал'], 45, 'place'),
  n('n-aeropuerto', 'aeropuerto', 'm', 'aeropuertos', ['аэропорт'], 45, 'place'),

  // ===== Урок 46 (A2): одежда =====
  n('n-camiseta', 'camiseta', 'f', 'camisetas', ['футболка'], 46, 'thing'),
  n('n-pantalon', 'pantalón', 'm', 'pantalones', ['штаны'], 46, 'thing', {
    ruHint: 'los pantalones — штаны; по-русски только во мн.ч.',
  }),
  n('n-vestido', 'vestido', 'm', 'vestidos', ['платье'], 46, 'thing'),
  n('n-chaqueta', 'chaqueta', 'f', 'chaquetas', ['куртка'], 46, 'thing'),
  n('n-abrigo', 'abrigo', 'm', 'abrigos', ['пальто'], 46, 'thing'),
  n('n-sombrero', 'sombrero', 'm', 'sombreros', ['шляпа'], 46, 'thing'),
  n('n-talla', 'talla', 'f', 'tallas', ['размер'], 46, 'abstract', {
    ruHint: '¿Qué talla necesita? — Какой размер вам нужен? (одежда и обувь)',
  }),
])
