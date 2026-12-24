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

  // =========================================================
  // УРОВЕНЬ B1 (81–120): subjuntivo, условные фразы, мнения,
  // косвенная речь, пассив «se» + тематическая лексика порогового
  // уровня. Главная грамматическая новинка — subjuntivo: форма
  // «желаемого мира» (quiero que vengas), которой в русском
  // соответствует «чтобы» + прошедшее.
  // =========================================================
  { number: 81, titleRu: 'Subjuntivo: образование', titleEs: 'Presente de subjuntivo', hintRu: 'hablo → hable, como → coma, vivo → viva; tengo → tenga, hago → haga, vengo → venga — берём форму «yo», убираем -o, меняем гласную', unlocksFrom: 'Урок 82: «Quiero que me llames» — первая фраза с subjuntivo' },
  { number: 82, titleRu: 'Quiero que…: желание и приказ', titleEs: 'Quiero que…', hintRu: 'Quiero que me llames — Я хочу, чтобы ты позвонил; Espero que vengas — Надеюсь, ты придёшь; Necesito que me ayudes — Мне нужно, чтобы ты помог', unlocksFrom: 'Урок 82: «Quiero que me llames» — subjuntivo после желания' },
  { number: 83, titleRu: 'Me alegra que…: эмоции', titleEs: 'Me alegra que…', hintRu: 'Me alegra que hayas venido — Меня радует, что ты пришёл; Siento que estés enfermo — Мне жаль, что ты болен; Tengo miedo de que llueva — Боюсь, что дождь пойдёт' },
  { number: 84, titleRu: 'Dudo que…: сомнение и мнение', titleEs: 'Dudo que…', hintRu: 'Dudo que sea verdad — Сомневаюсь, что это правда; No creo que llueva — Не думаю, что дождь пойдёт; Es posible que tenga razón — Возможно, он прав' },
  { number: 85, titleRu: 'Cuando + subjuntivo: будущее после «когда»', titleEs: 'Cuando + subjuntivo', hintRu: 'Cuando llegues, hablamos — Когда придёшь, поговорим; En cuanto tenga tiempo — Как только будет время; Antes de que salgas — Прежде чем ты уйдёшь' },
  { number: 86, titleRu: 'Busco alguien que…: относительные с subjuntivo', titleEs: 'Busco alguien que…', hintRu: 'Busco un vecino que hable ruso — Ищу соседа, который говорит по-русски; subjuntivo, потому что человека ещё нет — он существует только в желании' },
  { number: 87, titleRu: 'Imperfecto de subjuntivo', titleEs: 'Imperfecto de subjuntivo', hintRu: 'hablara/hablase — «hable» в прошлом: Si yo fuera tú… — Если бы я был тобой; основа — из indefinido: hablaron → hablara, dijeron → dijera' },
  { number: 88, titleRu: 'Si tuviera…: нереальные условия', titleEs: 'Si + imperfecto de subjuntivo', hintRu: 'Si tuviera tiempo, viajaría — Если бы было время, я бы поехал; две части: Si + imperfecto de subjuntivo → condicional', unlocksFrom: 'Урок 88: «Si tuviera tiempo, viajaría» — «если бы… то бы»' },
  { number: 89, titleRu: 'Хотя и вопреки', titleEs: 'Aunque y a pesar de', hintRu: 'Aunque llueva, salgo — Даже если дождь пойдёт, выйду; A pesar de la lluvia — Несмотря на дождь; Sin embargo — Тем не менее' },
  { number: 90, titleRu: 'Por и para', titleEs: 'Por y para', hintRu: 'Gracias por todo — Спасибо за всё; Este regalo es para ti — Этот подарок для тебя; por — причина/обмен, para — цель/адресат' },
  { number: 91, titleRu: 'Прошлое, настоящее, будущее', titleEs: 'Pasado, presente y futuro', hintRu: 'el pasado, el presente, el futuro — три времени одним взглядом; en mi época — в моё время; el siglo pasado — в прошлом веке' },
  { number: 92, titleRu: 'Мнение и согласие', titleEs: 'Opiniones', hintRu: 'En mi opinión… — По моему мнению…; Estoy de acuerdo — Я согласен; ¿Qué te parece? — Как тебе кажется?; Discutimos el precio' },
  { number: 93, titleRu: 'Работа: собеседование', titleEs: 'El trabajo: la entrevista', hintRu: 'Tengo una entrevista de trabajo — У меня собеседование; Envía tu currículum — Пришли резюме; el contrato, el puesto, la experiencia' },
  { number: 94, titleRu: 'Квартира и соседи', titleEs: 'El apartamento y los vecinos', hintRu: 'El alquiler es caro — Аренда дорогая; El vecino hace ruido — Сосед шумит; Me mudo en mayo — Я переезжаю в мае' },
  { number: 95, titleRu: 'Деньги: экономить и вкладывать', titleEs: 'El dinero: ahorrar e invertir', hintRu: 'Quiero ahorrar dinero — Я хочу копить деньги; la factura — квитанция; el presupuesto — бюджет; invertir en algo — вкладывать во что-то' },
  { number: 96, titleRu: 'Услуги и ремонты', titleEs: 'Servicios y reparaciones', hintRu: 'El carro está roto — Машина сломана; Llevo el carro al taller — Везу машину в мастерскую; Me quejo del ruido — Я жалуюсь на шум' },
  { number: 97, titleRu: 'Клиника: анализы и прививки', titleEs: 'La clínica', hintRu: 'La salud es importante — Здоровье важно; El médico me recetó una medicina — Врач выписал мне лекарство; una vacuna, un análisis' },
  { number: 98, titleRu: 'Путешествия II: бронь и дорога', titleEs: 'Viajes II', hintRu: 'Tengo una reserva — У меня бронь; Cruzamos la frontera — Мы пересекаем границу; la aduana, la excursión, el alojamiento' },
  { number: 99, titleRu: 'Стихии: гроза и ураган', titleEs: 'Fenómenos naturales', hintRu: 'La tormenta llega — Гроза приближается; truenos y relámpagos — гром и молнии; el huracán — сезон ураганов на Кубе' },
  { number: 100, titleRu: 'Автомобиль и дорога', titleEs: 'El coche y la carretera', hintRu: 'No hay gasolina — Нет бензина; ¿Tienes licencia? — У тебя есть права?; Chocó con el carro — Он столкнулся с машиной' },
  { number: 101, titleRu: 'Эмоции II', titleEs: 'Las emociones II', hintRu: 'Tengo celos — Я ревную; Me da vergüenza — Мне стыдно; La confianza es importante — Доверие важно; el orgullo, la envidia, la esperanza' },
  { number: 102, titleRu: 'Отношения: свадьба и ссоры', titleEs: 'Relaciones', hintRu: 'La boda es en junio — Свадьба в июне; Tuvimos una pelea — У нас была ссора; el compromiso, el divorcio, un beso' },
  { number: 103, titleRu: 'Характер', titleEs: 'El carácter', hintRu: 'Es muy responsable — Он очень ответственный; Siempre llega puntual — Всегда приходит вовремя; valiente, sincero, humilde, terco' },
  { number: 104, titleRu: 'Глаголы чувств', titleEs: 'Verbos de emociones', hintRu: 'Extraño a mi familia — Я скучаю по семье; Me preocupa el examen — Меня беспокоит экзамен; Se enamoraron — Они влюбились; ¡Diviértete! — Веселись!' },
  { number: 105, titleRu: 'Успех и риск', titleEs: 'Éxito y riesgo', hintRu: '¡Buena suerte! — Удачи!; Logró su meta — Он достиг своей цели; Es un riesgo — Это риск; la oportunidad, el éxito, el fracaso' },
  { number: 106, titleRu: 'Правила и документы', titleEs: 'Reglas y documentos', hintRu: 'Es la ley — Таков закон; Necesito un permiso — Мне нужно разрешение; Me pusieron una multa — Мне выписали штраф; Prohibido fumar — Курить запрещено' },
  { number: 107, titleRu: 'Новости и медиа', titleEs: 'Noticias y medios', hintRu: 'Veo las noticias — Я смотрю новости; leo el periódico — читаю газету; un anuncio — объявление; publicar una foto — опубликовать фото' },
  { number: 108, titleRu: 'Общество и среда', titleEs: 'Sociedad y medio ambiente', hintRu: 'La basura — мусор; Reciclamos — Мы сортируем (перерабатываем); El gobierno decidió — Правительство решило; votar — голосовать; el desempleo' },
  { number: 109, titleRu: 'Глаголы B1 I: выбор и решение', titleEs: 'Verbos B1 I', hintRu: 'Conseguí el boleto — Я достал билет; Elige tú — Выбирай ты; Resolvimos el problema — Мы решили проблему; aceptar, rechazar, proponer, apoyar' },
  { number: 110, titleRu: 'Глаголы B1 II: обещания и советы', titleEs: 'Verbos B1 II', hintRu: 'Te prometo que sí — Обещаю тебе, что да; Lo niego — Я это отрицаю; Te recomiendo este libro — Рекомендую тебе эту книгу; evitar, insistir, sugerir' },
  { number: 111, titleRu: 'Глаголы речи', titleEs: 'Verbos de habla', hintRu: 'Explícame otra vez — Объясни мне ещё раз; Traduzco del español — Я перевожу с испанского; Mencionó un problema — Он упомянул проблему; charlar — болтать' },
  { number: 112, titleRu: 'Прилагательные B1', titleEs: 'Adjetivos B1', hintRu: 'Es útil — Это полезно; Llegar puntual es necesario — Приходить вовремя необходимо; ordenado, posible, imposible, cortés' },
  { number: 113, titleRu: 'Абстрактные B1', titleEs: 'Ideas B1', hintRu: 'Tomé una decisión — Я принял решение; Dame un consejo — Дай мне совет; No hay solución — Нет решения; el deseo, la disculpa, el error' },
  { number: 114, titleRu: 'Место и пространство', titleEs: 'Lugares y espacios', hintRu: 'La entrada es libre — Вход свободный; La salida es por aquí — Выход здесь; la parada del guagua — остановка автобуса; la distancia' },
  { number: 115, titleRu: 'Группы и количество', titleEs: 'Grupos y cantidades', hintRu: 'La mayoría está de acuerdo — Большинство согласно; el resto — остальные; un montón de gente — куча народу; una serie de problemas' },
  { number: 116, titleRu: 'Городская жизнь', titleEs: 'La ciudad B1', hintRu: 'Hay mucho tráfico — Много движения; Estamos en un atasco — Мы стоим в пробке; Dejé una propina — Я оставил чаевые; un descuento — скидка' },
  { number: 117, titleRu: 'Косвенная речь: сказал, что', titleEs: 'Estilo indirecto I', hintRu: 'Dijo que estaba cansado — Он сказал, что он устал; dijo que + прошедшее: чужие слова пересказываются формой прошлого' },
  { number: 118, titleRu: 'Косвенная речь: вопросы', titleEs: 'Estilo indirecto II', hintRu: 'Me preguntó si tenía tiempo — Он спросил, есть ли у меня время; preguntó si/dónde/cuándo + прошедшее' },
  { number: 119, titleRu: 'Цели и планы', titleEs: 'Metas y planes', hintRu: 'Mi meta es viajar — Моя цель — путешествовать; ¿Cuál es el plan? — Какой план?; el proyecto, el objetivo; Ojalá haya llegado — Надеюсь, он уже приехал' },
  { number: 120, titleRu: 'Se vende: пассив', titleEs: 'La pasiva con se', hintRu: 'Se habla español aquí — Здесь говорят по-испански; Se vende casa — Продаётся дом; Se busca cocinero — Ищется повар; кто делает — неважно', unlocksFrom: 'Урок 120: «Se habla español aquí» — безличный пассив' },  // =========================================================
  // УРОВЕНЬ B2 (121–160): перфектные формы haber, коннекторы
  // аргументации, глаголы с предлогами, se accidental и безличная
  // молва, идиомы + тематическая лексика верхнего уровня.
  // Главная грамматическая новинка — haber + причастие в трёх
  // режимах: habría hecho («сделал бы уже»), habré hecho
  // («к моменту сделаю»), si hubiera hecho («если бы сделал»).
  // =========================================================
  { number: 121, titleRu: 'Habría hecho: condicional compuesto', titleEs: 'Condicional compuesto', hintRu: 'Yo habría terminado el informe — Я бы уже закончил отчёт; habría + причастие: действие случилось бы раньше, если бы…' },
  { number: 122, titleRu: 'Si hubiera…, habría…: нереальное прошлое', titleEs: 'Si + pluscuamperfecto', hintRu: 'Si hubiera tenido tiempo, habría viajado — Если бы было время, я бы поехал (но не было и не поехал); si + hubiera + причастие → habría + причастие' },
  { number: 123, titleRu: 'Habré terminado: futuro perfecto', titleEs: 'Futuro perfecto', hintRu: 'Para el viernes habré terminado todo — К пятнице я закончу всё; habré + причастие: действие будет ЗАВЕРШЕНО к моменту' },
  { number: 124, titleRu: 'Наверное, уже приехал', titleEs: 'Suposiciones sobre el pasado', hintRu: 'Seguramente habrá llegado — Наверное, он уже приехал; habré/habrán + причастие = догадка о прошлом (не уверенность)' },
  { number: 125, titleRu: 'Además y por lo tanto', titleEs: 'Conectores I', hintRu: 'Además, es barato — К тому же это дёшево; por lo tanto — следовательно; no obstante — тем не менее' },
  { number: 126, titleRu: 'Es decir, o sea', titleEs: 'Conectores II', hintRu: 'Es decir, mañana — То есть завтра; o sea — иначе говоря; de todos modos — в любом случае' },
  { number: 127, titleRu: 'Verbo + preposición I', titleEs: 'Verbo + preposición I', hintRu: 'Depende de ti — Зависит от тебя; Confío en ti — Доверяю тебе; Recurro a mi familia — Обращаюсь к семье: глагол просит СВОЙ предлог' },
  { number: 128, titleRu: 'Verbo + preposición II', titleEs: 'Verbo + preposición II', hintRu: 'Me ocupo de los niños — Я занимаюсь детьми; Se casa con María — Он женится на Марии; Sueño con viajar — Мечтаю путешествовать' },
  { number: 129, titleRu: 'Мотив и следствие', titleEs: 'Motivo y consecuencia', hintRu: '¿Cuál es el motivo? — Какая причина?; Como consecuencia… — Как следствие…; la causa — причина' },
  { number: 130, titleRu: 'Ni siquiera: усиление отрицания', titleEs: 'Ni siquiera', hintRu: 'Ni siquiera me llamó — Он даже не позвонил; Apenas duermo — Я почти не сплю; Desgraciadamente — К сожалению' },
  { number: 131, titleRu: 'Карьера: повышение и пенсия', titleEs: 'La carrera', hintRu: 'Recibí un ascenso — Я получил повышение; la jubilación — пенсия; están en huelga — они бастуют; La familia se reúne en diciembre' },
  { number: 132, titleRu: 'Бизнес и переговоры', titleEs: 'Los negocios', hintRu: 'Llegamos a un acuerdo — Мы пришли к соглашению; Cerramos el trato — Мы закрыли сделку; Negociamos el precio — Обговариваем цену' },
  { number: 133, titleRu: 'Кредит и долги', titleEs: 'Créditos y deudas', hintRu: 'Pedir un préstamo — Взять кредит; Tengo muchas deudas — У меня много долгов; la hipoteca, el interés (процент!)' },
  { number: 134, titleRu: 'Происшествия', titleEs: 'Incidentes', hintRu: 'Hubo un incendio — Был пожар; Robaron mi teléfono — У меня украли телефон; el ladrón — вор; el bombero — пожарный' },
  { number: 135, titleRu: 'Политика', titleEs: 'La política', hintRu: 'Las elecciones son en abril — Выборы в апреле; Mi voto es secreto — Мой голос тайный; El presidente gobierna el país' },
  { number: 136, titleRu: 'Экология II', titleEs: 'El medio ambiente II', hintRu: 'Las fábricas contaminan el agua — Заводы загрязняют воду; Protejo la naturaleza — Я защищаю природу; las especies en peligro' },
  { number: 137, titleRu: 'Образование', titleEs: 'La educación', hintRu: 'Aprobé el examen — Я сдал экзамен; Suspender el examen — завалить экзамен; la beca — стипендия; el título — диплом' },
  { number: 138, titleRu: 'Технологии', titleEs: 'La tecnología', hintRu: 'Descargo la aplicación — Я скачиваю приложение; Cambiar la contraseña — Сменить пароль; Actualizo el sistema' },
  { number: 139, titleRu: 'Искусство', titleEs: 'El arte', hintRu: 'Una obra de arte — Произведение искусства; Voy a la exposición — Иду на выставку; La banda actúa hoy — Группа выступает сегодня' },
  { number: 140, titleRu: 'Спорт', titleEs: 'El deporte', hintRu: 'El partido terminó en empate — Матч закончился ничьей; el árbitro — судья; Entreno todos los días — Я тренируюсь каждый день' },
  { number: 141, titleRu: 'Готовка и вкус', titleEs: 'La cocina', hintRu: 'Frío huevo — Я жарю яйцо (freír: frío/freímos); Huevo frito — Яичница; La carne está cruda — Мясо сырое' },
  { number: 142, titleRu: 'Закон', titleEs: 'La ley', hintRu: 'Cometió un delito — Он совершил преступление; el juez — судья (м.р.!); El juez lo condenó — Судья его приговорил; el testigo — свидетель' },
  { number: 143, titleRu: 'Документы и переезд', titleEs: 'Documentos', hintRu: 'Necesito un visado — Мне нужна виза; Vivo en el extranjero — Я живу за границей; los trámites — оформление' },
  { number: 144, titleRu: 'Глаголы B2 I: оценка', titleEs: 'Verbos B2 I', hintRu: 'Criticó mi decisión — Он раскритиковал моё решение; Defiendo mi opinión — Я отстаиваю мнение; Reconozco mi error — Признаю ошибку; Te advierto — Предупреждаю' },
  { number: 145, titleRu: 'Глаголы B2 II: изменения', titleEs: 'Verbos B2 II', hintRu: 'Reduzco el gasto — Я сокращаю расходы; El servicio mejoró — Сервис улучшился; Surgió un problema — Возникла проблема; ¿Qué ocurre? — Что происходит?' },
  { number: 146, titleRu: 'Прилагательные B2', titleEs: 'Adjetivos B2', hintRu: 'Un problema complejo — Сложная проблема; Una explicación sencilla — Простое объяснение; Un error grave — Серьёзная ошибка; un carro fiable — надёжный' },
  { number: 147, titleRu: 'Абстрактные B2', titleEs: 'Ideas B2', hintRu: 'Las ventajas y desventajas — Плюсы и минусы; El efecto del clima — Влияние климата; Un nuevo enfoque — Новый подход' },
  { number: 148, titleRu: 'Эмоции III', titleEs: 'Las emociones III', hintRu: 'La angustia de la espera — Тоска ожидания; Con asombro — С удивлением; Sin rencor — Без обиды; con cariño — с нежностью' },
  { number: 149, titleRu: 'Характер II', titleEs: 'El carácter II', hintRu: 'Es muy atento — Он очень внимательный; Una pregunta atrevida — Дерзкий вопрос; severo — строгий; hipócrita — лицемерный' },
  { number: 150, titleRu: 'Общество II', titleEs: 'La sociedad II', hintRu: 'El consumo de energía — Потребление энергии; Los impuestos suben — Налоги растут; la desigualdad — неравенство' },
  { number: 151, titleRu: 'Se me olvidó: нечаянность', titleEs: 'El se accidental', hintRu: 'Se me olvidaron las llaves — Я забыл ключи («само забылось»); виноватого нет — действие нечаянное' },
  { number: 152, titleRu: 'Se dice que: молва', titleEs: 'Se dice que…', hintRu: 'Se dice que va a llover — Говорят, что будет дождь; источник не назван — говорят вообще' },
  { number: 153, titleRu: 'Aunque sea: уступка', titleEs: 'Aunque sea…', hintRu: 'Iré aunque sea por una hora — Пойду, хотя бы на час; соглашаюсь на минимум' },
  { number: 154, titleRu: 'Si hubiera sabido: два шага в прошлое', titleEs: 'Pluscuamperfecto de subjuntivo', hintRu: 'Si hubiera sabido la verdad, habría dicho algo — Если бы я знал правду, я бы что-нибудь сказал; действие ещё РАНЬШЕ нереального' },
  { number: 155, titleRu: 'Идиомы I', titleEs: 'Modismos I', hintRu: 'Metí la pata — Я сел в лужу; Echo de menos a mi familia — Скучаю по семье; Me da igual — Мне всё равно' },
  { number: 156, titleRu: 'Идиомы II', titleEs: 'Modismos II', hintRu: 'No me di cuenta del error — Я не заметил ошибки; La lluvia echó a perder el viaje — Дождь испортил поездку; ¡Me tomas el pelo! — Ты меня разыгрываешь!' },
  { number: 157, titleRu: 'Косвенная речь III: будущее', titleEs: 'Estilo indirecto III', hintRu: 'Dijo que vendría — Он сказал, что придёт; futuro → condicional: vendrá → vendría; Al parecer, todo salió bien' },
  { number: 158, titleRu: 'Аргументация', titleEs: 'Argumentación', hintRu: 'Por un lado… por otro lado… — С одной стороны… с другой стороны…; Un buen argumento — Хороший аргумент' },
  { number: 159, titleRu: 'Ojalá hubiera: сожаление', titleEs: 'Ojalá + pluscuamperfecto', hintRu: 'Ojalá hubiera estudiado antes — Хоть бы я учился раньше! (уже не изменить)' },
  { number: 160, titleRu: 'Финал: достижения', titleEs: 'Logros y recuerdos', hintRu: 'Cada logro cuenta — Каждое достижение важно; Un buen recuerdo — Хорошее воспоминание; ¡Felicidades por tu logro! — Поздравляю!' },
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
