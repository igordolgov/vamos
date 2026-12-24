// ============================================================
// shared/data/lessons.ts — уроки приложения.
//
// Порядок уроков задаётся curriculum.ts (частотность и разговорная
// полезность, а не части речи): местоимения и ser/estar, вопросительные
// слова уже на 3-м уроке — сразу можно спрашивать «¿Qué es?»,
// «¿Dónde está?» — затем глаголы, семья, числа, время и тематические
// блоки. Здесь — только заголовки и описания для интерфейса.
// ============================================================

import type { Word } from '../types'

/** Описание одного урока */
export interface Lesson {
  /** Номер урока (совпадает с полем Word.lesson) */
  number: number
  /** Заголовок на русском */
  titleRu: string
  /** Заголовок на испанском */
  titleEs: string
  /** Короткое описание (для карточки урока) */
  hintRu: string
  /** С какого урока фразы с этими словами «расцветают» */
  unlocksFrom?: string
}

/** Все уроки приложения (порядок изучения — см. curriculum.ts) */
export const LESSONS: Lesson[] = [
  { number: 1, titleRu: 'Местоимения и ser/estar', titleEs: 'Pronombres y ser/estar', hintRu: 'yo, tú, soy, estoy — кто и как быть', unlocksFrom: 'Урок 3: «¿Qué es?» — ваш первый вопрос' },
  { number: 2, titleRu: 'Артикли и первые слова', titleEs: 'Los artículos', hintRu: 'el, la, un, una + casa, mesa, libro, llave — уже можно собрать «Es un libro»', unlocksFrom: 'Урок 2: «Es un libro» — первая сборка фраз' },
  { number: 3, titleRu: 'Первые вопросы', titleEs: 'Las primeras preguntas', hintRu: 'qué, quién, dónde, cómo, cuándo + muy bien', unlocksFrom: 'Урок 4: «¿Dónde trabajas?»' },
  { number: 4, titleRu: 'Базовые глаголы', titleEs: 'Verbos básicos', hintRu: 'hablar, comer, vivir, trabajar...', unlocksFrom: 'Урок 8: «Tengo dos hermanos»' },
  { number: 5, titleRu: 'Связки и числа 0–10', titleEs: 'Conectores y números', hintRu: 'y, o, pero… + cero — diez: цены и время раньше (11–100 — урок 34)', unlocksFrom: 'Урок 6: «Tengo dos hermanos» — числа в деле' },
  { number: 6, titleRu: 'Ключевые глаголы', titleEs: 'Verbos clave', hintRu: 'tener, hacer, ir, poder, querer...' },
  { number: 7, titleRu: 'Нравится и конструкции', titleEs: 'Gustar y construcciones', hintRu: 'me gusta, hay, voy a, tengo que...', unlocksFrom: 'Урок 16: «Me gusta la música»' },
  { number: 8, titleRu: 'Семья', titleEs: 'La familia', hintRu: 'padre, madre, hermano, amigo...' },
  { number: 9, titleRu: 'Притяжательные и указательные', titleEs: 'Posesivos', hintRu: 'mi, tu, su, este, ese...', unlocksFrom: 'Урок 9: «Mi hermano habla español» — mi/tu/su + семья' },
  { number: 10, titleRu: 'Люди и профессии', titleEs: 'Las personas', hintRu: 'hombre, mujer, maestro, médico...', unlocksFrom: 'Урок 10: «Yo soy maestro»' },
  { number: 11, titleRu: 'Время', titleEs: 'El tiempo', hintRu: 'día, año, semana, hora...', unlocksFrom: 'Урок 32: «Hace dos años» — hace + время' },
  { number: 12, titleRu: '«Сколько» и «который»', titleEs: 'Cuánto y cuál', hintRu: 'cuánto, cuál (числа 0–10 — урок 5, 11–100 — урок 34)', unlocksFrom: 'Урок 12: «¿Cuántos años tienes?»' },
  { number: 13, titleRu: 'Дом', titleEs: 'La casa', hintRu: 'cocina, silla, puerta… (casa/mesa — с урока 2), «Estoy en la cocina»', unlocksFrom: 'Урок 13: «Estoy en la cocina»' },
  { number: 14, titleRu: 'Места в городе', titleEs: 'Los lugares', hintRu: 'escuela, tienda, parque...', unlocksFrom: 'Урок 14: «Voy a la escuela»' },
  { number: 15, titleRu: 'Вещи I', titleEs: 'Las cosas I', hintRu: 'teléfono, dinero, reloj… (libro/llave — с урока 2)' },
  { number: 16, titleRu: 'Вещи II', titleEs: 'Las cosas II', hintRu: 'película, música, carro...', unlocksFrom: 'Урок 16: «Me gusta la música»' },
  { number: 17, titleRu: 'Прилагательные I', titleEs: 'Los adjetivos I', hintRu: 'bueno, grande, nuevo, alto...', unlocksFrom: 'Урок 17: «Eres alto» (местоимение можно не говорить)' },
  { number: 18, titleRu: 'Состояния', titleEs: 'Estados', hintRu: 'cansado, contento, feliz... (с estar)' },
  { number: 19, titleRu: 'Прилагательные II', titleEs: 'Los adjetivos II', hintRu: 'fácil, caro, limpio...' },
  { number: 20, titleRu: 'Цвета и вкусы', titleEs: 'Colores y sabores', hintRu: 'rojo, verde, dulce...' },
  { number: 21, titleRu: 'Еда и напитки I', titleEs: 'La comida I', hintRu: 'agua, pan, carne, café...', unlocksFrom: 'Урок 22: «Hay una cerveza»' },
  { number: 22, titleRu: 'Еда и напитки II', titleEs: 'La comida II', hintRu: 'manzana, vino, sal...' },
  { number: 23, titleRu: 'Предлоги', titleEs: 'Las preposiciones', hintRu: 'a, de, en, con, para...', unlocksFrom: 'Урок 23: «¿De dónde eres?»' },
  { number: 24, titleRu: 'Предлоги-фразы', titleEs: 'Preposiciones compuestas', hintRu: 'antes de, cerca de...' },
  { number: 25, titleRu: 'Наречия места и времени', titleEs: 'Adverbios I', hintRu: 'aquí, ahora, siempre, nunca...' },
  { number: 26, titleRu: 'Наречия II', titleEs: 'Adverbios II', hintRu: 'ya, todavía, casi, más...' },
  { number: 27, titleRu: 'Глаголы II', titleEs: 'Verbos II', hintRu: 'beber, abrir, buscar, esperar...' },
  { number: 28, titleRu: 'Глаголы III', titleEs: 'Verbos III', hintRu: 'usar, pensar, salir, llamar...' },
  { number: 29, titleRu: 'Неправильные глаголы', titleEs: 'Verbos irregulares', hintRu: 'decir, venir, poner, dormir...' },
  { number: 30, titleRu: 'Дополнения: lo, la, todo', titleEs: 'Los complementos', hintRu: 'lo veo, algo, nada, todo...' },
  { number: 31, titleRu: 'Абстрактные понятия', titleEs: 'Ideas', hintRu: 'vida, mundo, pregunta, verdad...' },
  { number: 32, titleRu: 'Конструкции и языки', titleEs: 'Construcciones e idiomas', hintRu: 'acabar de, hace... + español, ruso...', unlocksFrom: 'Урок 32: «¿Hablas español?»' },
  { number: 33, titleRu: 'Спасательные фразы', titleEs: 'Frases de rescate', hintRu: 'dame, déme, pon, prende, apaga — просьбы: и на «ты», и на «вы»' },
  { number: 34, titleRu: 'Числа 11–100', titleEs: 'Números 11–100', hintRu: 'once, veinte, veintidós, treinta, cien — до сотни', unlocksFrom: 'Урок 37: «Cuesta veinte pesos»' },
  { number: 35, titleRu: 'Дни недели', titleEs: 'Días de la semana', hintRu: 'lunes, martes… — el lunes = в понедельник, los lunes = по понедельникам', unlocksFrom: 'Урок 35: «El lunes trabajo»' },
  { number: 36, titleRu: 'Месяцы', titleEs: 'Los meses', hintRu: 'enero… diciembre + cumpleaños — en mayo = в мае', unlocksFrom: 'Урок 36: «Mi cumpleaños es en mayo»' },
  { number: 37, titleRu: 'Цены и часы', titleEs: 'Precios y horas', hintRu: '¿Cuánto cuesta? ¿Qué hora es? — pesos, dólares', unlocksFrom: 'Урок 37: «¿Cuánto cuesta?» — первый разговор о цене' },
  { number: 38, titleRu: 'Погода', titleEs: 'El clima', hintRu: '¿Qué tiempo hace? — hace frío/calor, llueve, está nublado', unlocksFrom: 'Урок 38: «¿Qué tiempo hace?» — первый разговор о погоде' },
  { number: 39, titleRu: 'В кафе и магазине', titleEs: 'En el café y en la tienda', hintRu: 'Quiero un café — Я хочу кофе; ¿Tiene agua?; вежливо: Me gustaría…, ¿Podría pagar?', unlocksFrom: 'Урок 39: «Quiero un café» — первый заказ в кафе' },

  // =========================================================
  // УРОВЕНЬ A2 (40–47): включается переключателем на странице уроков
  // =========================================================
  { number: 40, titleRu: 'Прошедшее: где вы были', titleEs: 'Pasado: ¿dónde estuviste?', hintRu: 'Ayer trabajé — Вчера я работал; Anoche estuve en casa — Вчера ночью я был дома', unlocksFrom: 'Урок 40: «Anoche estuve en casa» — первое предложение о прошлом' },
  { number: 41, titleRu: 'Прошедшее: обычные глаголы', titleEs: 'Pasado: verbos regulares', hintRu: 'Comí pan — Я съел хлеб; Leí el libro — Я прочитал книгу; Compré agua — Я купил воду' },
  { number: 42, titleRu: 'Прошедшее: неправильные глаголы', titleEs: 'Pasado: verbos irregulares', hintRu: 'Tuve un problema — У меня была проблема; No pude dormir — Я не смог спать; Hice la tarea — Я сделал задание' },
  { number: 43, titleRu: 'Сравнения', titleEs: 'Comparaciones', hintRu: 'El café es más caro que el té — Кофе дороже чая; mejor — лучше, peor — хуже' },
  { number: 44, titleRu: 'Тело и здоровье', titleEs: 'El cuerpo y la salud', hintRu: 'Me duele la cabeza — У меня болит голова; Tengo fiebre — У меня жар; Voy a la farmacia' },
  { number: 45, titleRu: 'Транспорт и поездки', titleEs: 'Transporte y viajes', hintRu: 'Voy en guagua — Я еду на автобусе; ¿Cuánto cuesta el boleto? — Сколько стоит билет?' },
  { number: 46, titleRu: 'Одежда', titleEs: 'La ropa', hintRu: 'Llevo una camiseta nueva — На мне новая футболка; ¿Puedo probar el vestido?' },
  { number: 47, titleRu: 'Большие числа и цены', titleEs: 'Números grandes y precios', hintRu: 'doscientos, quinientos, mil — El boleto costó quinientos pesos' },

  // =========================================================
  // УРОВЕНЬ A2, ВОЛНА 2 (48–50): возвратные, imperfecto, futuro simple
  // =========================================================
  { number: 48, titleRu: 'Мой день: возвратные глаголы', titleEs: 'Mi día: verbos reflexivos', hintRu: 'Me levanto a las siete — Я встаю в семь; Me ducho por la mañana; ¿A qué hora te acuestas?' },
  { number: 49, titleRu: 'Прошедшее: привычное (imperfecto)', titleEs: 'Pasado: imperfecto', hintRu: 'Antes yo trabajaba — Раньше я работал; Normalmente dormía bien — Обычно я спал хорошо; «вчера» — trabajé, «раньше» — trabajaba' },
  { number: 50, titleRu: 'Будущее (futuro simple)', titleEs: 'Futuro simple', hintRu: 'Mañana yo trabajaré — Завтра я буду работать; неправильные основы: tendré, haré, saldré, diré' },

  // =========================================================
  // УРОВЕНЬ A2, ВОЛНА 3 (51–67): расширение словаря до полного
  // покрытия A1–A2. Грамматика уже изучена — новая лексика сразу
  // работает во всех шаблонах и временах.
  // =========================================================
  { number: 51, titleRu: 'Семья II', titleEs: 'La familia II', hintRu: 'abuelo, tío, primo, novio — вся семья: Tengo un nieto — У меня есть внук' },
  { number: 52, titleRu: 'Животные и птицы', titleEs: 'Animales y aves', hintRu: 'perro, gallo, lagartija — Tengo un perro, Veo una lagartija' },
  { number: 53, titleRu: 'Природа', titleEs: 'La naturaleza', hintRu: 'mar, montaña, árbol — Voy al mar — Я еду к морю' },
  { number: 54, titleRu: 'Еда и напитки II', titleEs: 'La comida II', hintRu: 'naranja, sopa, pastel — Me gusta el helado — Мне нравится мороженое' },
  { number: 55, titleRu: 'Дом и кухня', titleEs: 'La casa y la cocina', hintRu: 'nevera, plato, tenedor — La cocina está limpia — Кухня чистая' },
  { number: 56, titleRu: 'Город II и направления', titleEs: 'La ciudad II y direcciones', hintRu: 'museo, derecha, recto — Siga todo recto — Идите прямо' },
  { number: 57, titleRu: 'Профессии II', titleEs: 'Las profesiones II', hintRu: 'cocinero, abogado, jefe — El jefe trabaja mucho — Начальник много работает' },
  { number: 58, titleRu: 'Тело II и здоровье II', titleEs: 'El cuerpo II y la salud II', hintRu: 'boca, dedo, gripe — Tengo tos — У меня кашель' },
  { number: 59, titleRu: 'Транспорт II и поездки', titleEs: 'Transporte II y viajes', hintRu: 'taxi, maleta, pasaporte — ¿Dónde está mi maleta? — Где мой чемодан?' },
  { number: 60, titleRu: 'Одежда II', titleEs: 'La ropa II', hintRu: 'falda, calcetín, bufanda — Los calcetines son nuevos — Носки новые' },
  { number: 61, titleRu: 'Спорт и отдых', titleEs: 'Deporte y ocio', hintRu: 'fútbol, fiesta, guitarra — Me gusta el fútbol — Мне нравится футбол' },
  { number: 62, titleRu: 'Эмоции и характер', titleEs: 'Emociones y carácter', hintRu: 'enojado, simpático, listo — Está enojado — Он злится' },
  { number: 63, titleRu: 'Глаголы IV', titleEs: 'Verbos IV', hintRu: 'escuchar, mirar, manejar, tomar — Escucho música — Я слушаю музыку' },
  { number: 64, titleRu: 'Глаголы V', titleEs: 'Verbos V', hintRu: 'olvidar, enseñar, dibujar — Reír — смеяться: ¡Qué rico, me río!' },
  { number: 65, titleRu: 'Школа, работа и связь', titleEs: 'Escuela, trabajo y conexión', hintRu: 'examen, empresa, mensaje — Escribo un mensaje — Я пишу сообщение' },
  { number: 66, titleRu: 'Порядковые и время II', titleEs: 'Ordinales y tiempo II', hintRu: 'primero, mediodía, madrugada — El primer día — первый день' },
  { number: 67, titleRu: 'Страны и национальности', titleEs: 'Países y nacionalidades', hintRu: 'México, español, cubano — Soy de México — Я из Мексики' },

  // =========================================================
  // УРОВЕНЬ A2, ВОЛНА 3, ПРОДОЛЖЕНИЕ (68–73): «то, что нужно
  // говорить на Кубе» — насекомые, фрукты и viandas, морская
  // еда, посуда, покупки.
  // =========================================================
  { number: 68, titleRu: 'Насекомые', titleEs: 'Los insectos', hintRu: 'el mosquito кусает, la cucaracha бегает — repelente!', unlocksFrom: 'Урок 68: «Hay una cucaracha en la cocina» — первые фразы о насекомых' },
  { number: 69, titleRu: 'Фрукты Кубы', titleEs: 'Frutas de Cuba', hintRu: 'mango, piña, papaya (lechosa), mamey — ¡Está dulce!' },
  { number: 70, titleRu: 'Овощи, viandas и продукты', titleEs: 'Verduras, viandas y productos', hintRu: 'yuca, malanga, boniato — гарниры Кубы; ajo — база софрито' },
  { number: 71, titleRu: 'Рыба и морепродукты', titleEs: 'Pescados y mariscos', hintRu: 'langosta — главное блюдо кубинских ресторанов; camarones' },
  { number: 72, titleRu: 'Посуда и кухня Кубы', titleEs: 'Utensilios de cocina', hintRu: 'la olla a presión — сердце кубинской кухни; pilón — ступка', unlocksFrom: 'Урок 72: «Dame una cuchara, por favor» — что просят на кухне' },
  { number: 73, titleRu: 'За покупками на Кубе', titleEs: 'De compras en Cuba', hintRu: 'бодега по карточкам (la libreta), агрорынок; media libra, una docena', unlocksFrom: 'Урок 73: «Voy a la bodega» — куда ходят за едой' },

  // =========================================================
  // УРОВЕНЬ A2, ВОЛНА 3, ЗАВЕРШЕНИЕ (74): pretérito perfecto
  // compuesto — «недавнее» прошедшее (hoy, ya, esta semana)
  // =========================================================
  { number: 74, titleRu: 'Прошедшее: недавнее (perfecto)', titleEs: 'Pasado: perfecto compuesto', hintRu: 'He comido — Я (уже) поел; hoy, ya, esta semana — маркеры недавнего' },

  // =========================================================
  // УРОВЕНЬ A2, ГРАММАТИЧЕСКАЯ ВОЛНА 4 (75): контраст двух прошедших —
  // фон (imperfecto) + эпизод (indefinido) в одной фразе. Без новых
  // глаголов: контраст тренируется на уже известных действиях
  // =========================================================
  { number: 75, titleRu: 'Два прошедших: контраст', titleEs: 'Dos pasados: indefinido e imperfecto', hintRu: 'Mientras yo trabajaba, ella llegó — Пока я работал, она приехала; de niño — в детстве (imperfecto), ayer — вчера (indefinido)', unlocksFrom: 'Урок 75: «Mientras yo trabajaba, ella llegó» — фон и эпизод в одной фразе' },

  // =========================================================
  // УРОВЕНЬ A2, ГРАММАТИЧЕСКАЯ ВОЛНА 5 (76–78): систематизация —
  // чередование корня («правило сапога»), condicional («бы») и
  // imperativo II (запреты + «vamos a»)
  // =========================================================
  { number: 76, titleRu: 'Чередование корня: e→ie, o→ue, e→i', titleEs: 'Verbos con cambio de raíz', hintRu: 'prefiero, encuentro, cuento, almuerzo — «правило сапога»: cierro — cerramos (nosotros не меняется)', unlocksFrom: 'Урок 76: «No encuentro mi teléfono» — первая фраза с чередованием' },
  { number: 77, titleRu: 'Condicional: мог бы, хотел бы', titleEs: 'Condicional', hintRu: '¿Podrías ayudarme? — Не мог бы ты помочь?; Me gustaría viajar — Я хотел бы путешествовать; Deberías descansar — Тебе следовало бы отдохнуть', unlocksFrom: 'Урок 77: «Me gustaría viajar» — вежливое «бы» на любом глаголе' },

  // =========================================================
  // УРОВЕНЬ A2, ГРАММАТИЧЕСКАЯ ВОЛНА 5, ЗАВЕРШЕНИЕ (78): imperativo II —
  // запреты («наоборот») и приглашение «vamos a» («давай»)
  // =========================================================
  { number: 78, titleRu: 'Imperativo II: запреты и «давай»', titleEs: 'Imperativo II: prohibiciones y «vamos a»', hintRu: 'No hables tan rápido — Не говори так быстро; Vamos a comer — Давай поедим; запрет «наоборот»: hables (−ar → -es), comas (−er/−ir → -as)', unlocksFrom: 'Урок 78: «No hables tan rápido» — главная фраза выживания' },

  // =========================================================
  // УРОВЕНЬ A2, ГРАММАТИЧЕСКАЯ ВОЛНА 6 (79): imperativo III —
  // приглашение с направлением («vamos a» + место) и вежливый
  // запрет (usted-формы Imperativo I в задаче запрета урока 78)
  // =========================================================
  { number: 79, titleRu: 'Imperativo III: «Vamos al cine»', titleEs: 'Imperativo III: «Vamos al cine»', hintRu: 'Vamos al cine — Давай в кино; a + el = al (al centro, a la playa); Vamos a casa — домой (без артикля); No hable tan rápido, por favor — вежливый запрет на «вы»', unlocksFrom: 'Урок 79: «Vamos al cine» — приглашение с направлением' },

  // =========================================================
  // УРОВЕНЬ A2, ГРАММАТИЧЕСКАЯ ВОЛНА 7 (80): три прошедших —
  // выбор времени по маркеру (perfecto vs indefinido) и «ещё не»
  // =========================================================
  { number: 80, titleRu: 'Три прошедших: выбор по маркеру', titleEs: 'Tres pasados: la elección por el marcador', hintRu: 'Esta semana he descansado, ayer trabajé — маркер решает время: период не закрыт → he trabajado, закрыт (ayer, la semana pasada, el otro día) → trabajé; Todavía no he comido — Я ещё не ел', unlocksFrom: 'Урок 80: «Todavía no he comido» — «ещё не» и выбор прошедшего по маркеру' },
]

/** Метаданные урока по номеру */
export function getLesson(number: number): Lesson | undefined {
  return LESSONS.find((l) => l.number === number)
}

// ============================================================
// Уровни: A1 — уроки 1–39 (базовый словарь, настоящее время),
// A2 — уроки 40–80 (прошедшее время, сравнения, здоровье…),
// B1 и B2 — уроки 81+ (заложены в типах и константах; появляются
// в интерфейсе по мере наполнения — переключатель уровней
// деактивирует уровни без уроков).
// Уровень старше A1 скрыт переключателем на странице уроков
// (settings.level): пока он не включён, его уроки и слова не
// показываются и не попадают в практику.
// ============================================================

/** Идентификатор уровня (CEFR-шкала курса) */
export type LevelId = 'a1' | 'a2' | 'b1' | 'b2'

/** Все уровни по возрастанию (порядок переключателя на странице уроков) */
export const LEVELS = ['a1', 'a2', 'b1', 'b2'] as const

/** Порядок уровня: сравнение «урок/слово старше моего уровня?» вместо
 *  сравнения строк ('a2' > 'b1' по алфавиту — ловушка; сравниваем ординалы) */
export const LEVEL_ORDER: Record<LevelId, number> = { a1: 1, a2: 2, b1: 3, b2: 4 }

/** Верхний уровень корпуса: «всё, что есть в словаре» (статистика по умолчанию) */
export const TOP_LEVEL = LEVELS[LEVELS.length - 1]

/** Последний урок уровня A1 (A2 начинается с урока 40) */
export const A1_LAST_LESSON = 39

/** Последний урок уровня A2 (B1 начинается с урока 81) */
export const A2_LAST_LESSON = 80

/** Последний урок уровня B1 — план наполнения (фактическая граница
 *  вырастет вместе с LESSONS; гейты режут по min(константа, LESSONS.length)) */
export const B1_LAST_LESSON = 120

/** Последний урок уровня B2 — план наполнения */
export const B2_LAST_LESSON = 160

/** Верхняя граница урока каждого уровня (план корпуса) */
const LEVEL_LAST_LESSON: Record<LevelId, number> = {
  a1: A1_LAST_LESSON,
  a2: A2_LAST_LESSON,
  b1: B1_LAST_LESSON,
  b2: B2_LAST_LESSON,
}

/** Уровень урока по номеру */
export function lessonLevel(number: number): LevelId {
  if (number <= A1_LAST_LESSON) return 'a1'
  if (number <= A2_LAST_LESSON) return 'a2'
  if (number <= B1_LAST_LESSON) return 'b1'
  return 'b2'
}

/** Уроки конкретного уровня в порядке изучения (пусто — уровень ещё
 *  не наполнен: переключатель страниц уроков его деактивирует) */
export function lessonsOfLevel(level: LevelId): Lesson[] {
  return LESSONS.filter((l) => lessonLevel(l.number) === level)
}

/** Верхняя граница номеров уроков для уровня (для гейтов практики).
 *  min(план уровня, фактическое число уроков): пока B1 не наполнен,
 *  гейт уровня B1 = весь словарь (A1+A2), а когда LESSONS дорастёт
 *  до 120+, гейт A2 остаётся 80 — не «поехал» за новым контентом. */
export function levelMaxLesson(level: LevelId): number {
  return Math.min(LEVEL_LAST_LESSON[level], LESSONS.length)
}

/** Слово относится к уровню A2? (оставлено для совместимости; для
 *  сравнений «старше ли уровень» используйте LEVEL_ORDER) */
export function isA2Lesson(number: number): boolean {
  return lessonLevel(number) === 'a2'
}

/** Урок относится к уровню level или более раннему? */
export function isLevelOrEarlier(number: number, level: LevelId): boolean {
  return LEVEL_ORDER[lessonLevel(number)] <= LEVEL_ORDER[level]
}

/** Слова, отсортированные по урокам и исходному порядку словаря */
export function wordsOrderedByLesson(words: Word[]): Word[] {
  return [...words].sort((x, y) => x.lesson - y.lesson)
}
