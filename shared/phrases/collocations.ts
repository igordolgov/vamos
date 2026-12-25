// ============================================================
// shared/phrases/collocations.ts — белый список сочетаемости.
//
// Генератор фраз собирает слова по шаблонам, и без ограничений
// сочетаемости он порождает абсурд: «уставшая кровать»
// (cansado не описывает неодушевлённое), «пишу кровать»
// (escribir не сочетается с cama), «Они не тоже работают»
// (отрицание не ставится перед всеми наречиями), «Мы читаем
// дешёвую жизнь?» (leer не сочетается с vida), «Она может мочь?»
// (модальный не сочетается с модальным), «No hay la comida»
// (hay — без определённого артикля), «У неё есть три отца»,
// «Una maestra ve a la maestra» (подлежащее = дополнение),
// «Твоя семья не хочет твой высокий карандаш» (alto описывает
// любой предмет и любое место — уточнено до точного списка:
// люди + дом/комнаты/мебель/дверь/окно/машина), «горячие часы»
// (caliente/frio — только еда и напитки), «знаменитый карандаш»,
// «интересная дверь», «красная больница», «дешёвый парк».
//
// Здесь — ручные белые списки пар:
// 1. ADJ_NOUN_CLASSES + ADJ_NOUN_EXCEPTIONS: какие КЛАССЫ
//    существительных может описывать прилагательное (+ отдельные
//    существительные-исключения). Прилагательные без записи
//    считаются универсальными (хороший/большой/новый сочетаются
//    со всем). Классы, а не отдельные пары — подсчёт фраз
//    остаётся аналитическим и точным.
// 2. VERB_OBJ_ALLOWED: для глагола — разрешённые классы
//    дополнения ПЛЮС отдельные существительные-исключения
//    (escribir → книга, письмо, слово; tener → семья,
//    имущество, время; leer → только книга, письмо…).
//    Запись заменяет собой грубые objClasses из данных глагола.
// 3. TENER_NOUN_IDS / TENER_PLURAL_IDS: существительные,
//    естественно звучащие в конструкциях «У меня есть…»
//    и «У меня есть два/три/четыре…» (padre/madre исключены:
//    у человека не бывает трёх отцов).
// 4. PREVERB_NEG_OK / NEG_BEFORE_ADVERB_RU: допустимость
//    «no + наречие». «No siempre» — корректно; «No también»,
//    «No casi» — нет (для них отрицание строится иначе).
// ============================================================

import type { NounClass, Word } from '../types'

// ============================================================
// 1. Прилагательное × существительное
// ============================================================

/** Классы существительных, которые прилагательное описывает корректно.
 *  Пустой список = только существительные из ADJ_NOUN_EXCEPTIONS. */
export const ADJ_NOUN_CLASSES: Record<string, readonly NounClass[]> = {
  // скучный — вещи и события (книга/фильм/урок), не еда («скучный салат» нет)
  // скучный — только произведения и занятия (книга/фильм/матч/работа),
  // не вещи: «скучный стол/дверь» — нет (аудит сочетаемости 2026-12)
  'a-aburrido': [],
  // Состояния человека (estar): только одушевлённые
  'a-cansado': ['person', 'family'],
  'a-contento': ['person', 'family'],
  'a-triste': ['person', 'family'],
  'a-feliz': ['person', 'family'],
  'a-enfermo': ['person', 'family'],
  'a-ocupado': ['person', 'family'],
  'a-libre': ['person', 'family'],
  'a-tranquilo': ['person', 'family', 'place', 'abstract'], // спокойный человек, спокойная ночь

  // Температура: только еда и напитки — «горячие часы», «холодный телефон» —
  // не генерируем (жалоба пользователя: «высокий карандаш»)
  'a-caliente': ['food', 'drink'],
  'a-frio': ['food', 'drink'],

  // Чистота: предметы, места, напитки
  'a-limpio': ['thing', 'place', 'drink'],
  'a-sucio': ['thing', 'place', 'drink'],

  // Возраст: только люди (молодое вино — figurатив, не берём)
  'a-joven': ['person', 'family'],

  // Внешность: люди и осязаемое (валюта исключена — deny)
  'a-bonito': ['person', 'family', 'thing', 'place'],
  'a-feo': ['person', 'family', 'thing', 'place'],
  // Характер и внешность II (урок 62): люди и животные
  'a-enojado': ['person', 'family'],
  'a-nervioso': ['person', 'family'],
  'a-simpatico': ['person', 'family'],
  'a-antipatico': ['person', 'family'],
  'a-serio': ['person', 'family'],
  'a-listo': ['person', 'family'],
  'a-inteligente': ['person', 'family'],
  'a-guapo': ['person', 'family'],
  'a-gordo': ['person', 'family', 'animal'],
  'a-delgado': ['person', 'family', 'animal'],
  'a-casado': ['person', 'family'],
  'a-soltero': ['person', 'family'],
  // заполненность и состояния предметов (урок 62, дополнение):
  // полный/пустой — о вместилищах («полный стакан/комната»),
  // не «полный урок», «полное письмо» (аудит фраз) — классы пустые,
  // только исключения ниже
  'a-lleno': [],
  'a-vacio': [],
  // открытый/закрытый — двери, окна, книги и заведения: «открытый
  // телефон/карандаш» — нет (аудит сочетаемости)
  'a-abierto': [],
  'a-cerrado': [],
  // удобный — мебель, обувь, машина, жильё: «удобное окно/телефон» — нет
  'a-comodo': [],
  // опасный — улица, животные, вода/глубина: «опасное платье/ключ» — нет
  'a-peligroso': [],
  'a-seco': ['thing'],
  'a-mojado': ['thing'],
  'a-pesado': ['thing'],
  'a-ligero': ['thing'],
  // состояния человека (дополнение)
  'a-sorprendido': ['person', 'family'],
  'a-enamorado': ['person', 'family'],
  'a-tonto': ['person', 'family'],
  // Рост (высокий/низкий): только люди и КРУПНОЕ осязаемое из исключений —
  // «высокий карандаш», «высокая школа», «высокие часы» — не генерируем
  'a-alto': ['person', 'family'],
  'a-bajo': ['person', 'family'],

  // Сложность: только задачи, языки и отдельные понятия —
  // «лёгкая кровать», «трудное молоко» — не генерируем
  'a-facil': [],
  'a-dificil': [],

  // Значимость и интерес: понятия, языки, люди (+ произведения из исключений)
  'a-importante': ['abstract', 'language', 'person'],
  'a-interesante': ['abstract', 'language', 'person'],

  // Скорость: люди и транспорт — «быстрая фотография» — не генерируем
  'a-rapido': ['person', 'family'],
  'a-lento': ['person', 'family'],

  // Длина: предметы и места — «Мы не длинные», «длинный день» — не
  // генерируем (жалоба пользователя); про людей тоже не говорят
  'a-largo': ['thing', 'place'],
  'a-corto': ['thing', 'place'],

  // Цена: предметы и еда; места — только те, где есть цена
  // (магазин/ресторан/отель — исключения): «дешёвая школа», «дешёвый парк» — нет
  'a-caro': ['thing', 'food', 'drink'],
  'a-barato': ['thing', 'food', 'drink'],

  // Цвета: предметы, еда, напитки + животные («белая лошадь»)
  // и «белый дом» (исключение); «красная больница» — не генерируем
  'a-blanco': ['thing', 'food', 'drink', 'animal'],
  'a-negro': ['thing', 'food', 'drink', 'animal'],
  'a-rojo': ['thing', 'food', 'drink'],
  'a-verde': ['thing', 'food', 'drink'],
  'a-azul': ['thing', 'food', 'drink'],
  'a-amarillo': ['thing', 'food', 'drink'],
  // Цвета II (урок 20, расширение)
  'a-gris': ['thing', 'food', 'drink', 'animal'],
  'a-marron': ['thing', 'food', 'drink', 'animal'],
  'a-rosa': ['thing', 'food', 'drink', 'animal'],
  'a-morado': ['thing', 'food', 'drink'],
  'a-anaranjado': ['thing', 'food', 'drink'],

  // Вкус и богатство: еда/напитки — «вкусный», люди/семья — «богатый»
  'a-rico': ['food', 'drink', 'person', 'family'],
  'a-dulce': ['food', 'drink'],
  'a-delicioso': ['food', 'drink'],

  // Бедность: люди и город («бедная школа» — нет)
  'a-pobre': ['person', 'family'],

  // Знаменитость: люди + произведения и известные места (исключения):
  // «знаменитый карандаш», «известный банк» — не генерируем
  'a-famoso': ['person', 'family'],

  // Сила/слабость: люди, напитки («крепкий кофе») и боль (исключения) —
  // «сильная минута», «ботинок сильный» — не говорят (жалоба пользователя)
  'a-fuerte': ['person', 'family', 'drink'],
  'a-debil': ['person', 'family', 'drink'],

  // Погода (урок 38): облака/ясность — только о погоде (климате),
  // в общие пулы не попадают: «ясная книга», «облачный стол» — нет
  'a-nublado': [],
  'a-despejado': [],

  // ============================================================
  // B1 (уроки 84–112): характер и квалификация — только люди;
  // состояние предметов/мест — по классу; полезность/возможность —
  // понятия и вещи. Без классов ось прилагательных шаблонов
  // «сущ. + качество» и «сущ. + глагол + сущ. + прил.» получает
  // «искренняя еда», «щедрая еда», «зрелая еда» (аудит фраз 2026-12)
  // ============================================================
  // Уверенность и квалификация — о людях («уверенный телефон» нет)
  'a-seguro': ['person', 'family'],
  'a-capacitado': ['person', 'family'],
  // Шум: соседи, улицы, заведения — «шумная еда» нет
  'a-ruidoso': ['person', 'family', 'place'],
  'a-silencioso': ['person', 'family', 'place'],
  // Сломанный — о предметах и механизмах (телефон, лифт, машина)
  'a-roto': ['thing'],
  // Здоровый — человек и еда («здоровая жизнь» — исключение);
  // «здоровый стол» нет
  'a-sano': ['person', 'family', 'food'],
  // Характер (урок 103) — только о людях: ответственный, пунктуальный,
  // щедрый, смелый, осторожный, искренний, скромный, упрямый, зрелый,
  // застенчивый, любезный, вежливый
  'a-responsable': ['person', 'family'],
  'a-puntual': ['person', 'family'],
  'a-generoso': ['person', 'family'],
  'a-valiente': ['person', 'family'],
  'a-cuidadoso': ['person', 'family'],
  'a-sincero': ['person', 'family'],
  'a-humilde': ['person', 'family'],
  'a-terco': ['person', 'family'],
  'a-maduro': ['person', 'family'], // о фруктах «спелый» — другая лексема, не берём
  'a-timido': ['person', 'family'],
  'a-amable': ['person', 'family'],
  'a-cortes': ['person', 'family'],
  // Порядок (урок 112): аккуратный человек и комната — «аккуратная еда» нет
  'a-ordenado': ['person', 'family', 'place'],
  'a-desordenado': ['person', 'family', 'place'],
  // Полезность и необходимость — вещи и понятия: полезный совет/книга,
  // необходимые документы; «полезная еда», «необходимая еда» нет
  'a-util': ['thing', 'abstract'],
  'a-necesario': ['thing', 'abstract'],
  // (Не)возможность и уместность — понятия: возможное решение,
  // подходящий момент; «возможный стол» нет
  'a-posible': ['abstract'],
  'a-imposible': ['abstract'],
  'a-conveniente': ['abstract'],
  // B2 (уроки 132–149): сложность и простота — о понятиях; надёжность —
  // о вещах и транспорте; известность — о людях и местах; характер —
  // только о людях; кухня (урок 141) — только еда
  'a-complejo': ['abstract'],
  'a-sencillo': ['abstract'],
  'a-preciso': ['abstract'],
  'a-detallado': ['abstract'],
  'a-fiable': ['thing', 'transport'],
  'a-rentable': ['abstract'],
  'a-sostenible': ['abstract'],
  'a-grave': ['abstract'],
  'a-conocido': ['person', 'family', 'place', 'abstract'],
  'a-desconocido': ['person', 'family', 'place', 'abstract'],
  'a-ambicioso': ['person', 'family'],
  'a-atento': ['person', 'family'],
  'a-hipocrita': ['person', 'family'],
  'a-atrevido': ['person', 'family'],
  'a-honesto': ['person', 'family'],
  'a-severo': ['person', 'family'],
  'a-sensible': ['person', 'family', 'abstract'],
  'a-frito': ['food'],
  'a-sabroso': ['food'],
  'a-crudo': ['food'],
  'a-picante': ['food'],
}

/** Отдельные существительные, разрешённые поверх классов */
export const ADJ_NOUN_EXCEPTIONS: Record<string, readonly string[]> = {
  // скучный — произведения и занятия: «скучный фильм/матч/работа»,
  // не «скучный стол/дверь» (аудит сочетаемости)
  'a-aburrido': ['n-libro', 'n-pelicula', 'n-video', 'n-cancion', 'n-historia', 'n-trabajo', 'n-partido', 'n-concierto', 'n-dia', 'n-juego', 'n-leccion'],
  // открытый/закрытый — двери, окна, книги, сумки и заведения
  'a-abierto': ['n-puerta', 'n-ventana', 'n-libro', 'n-bolsa', 'n-carta', 'n-tienda', 'n-restaurante', 'n-cafe', 'n-cine', 'n-teatro', 'n-mercado', 'n-museo', 'n-banco', 'n-escuela'],
  'a-cerrado': ['n-puerta', 'n-ventana', 'n-libro', 'n-bolsa', 'n-carta', 'n-tienda', 'n-restaurante', 'n-cafe', 'n-cine', 'n-teatro', 'n-mercado', 'n-museo', 'n-banco', 'n-escuela'],
  // удобный — мебель, обувь, машина и жильё: «удобное кресло/диван/кровать»
  'a-comodo': ['n-silla', 'n-sofa', 'n-cama', 'n-carro', 'n-zapato', 'n-bota', 'n-casa', 'n-cuarto'],
  // лёгкий/трудный — только задачи, языки и понятия: «лёгкая кровать»,
  // «трудное молоко», «деньги лёгкие» — не генерируем
  'a-facil': ['n-problema', 'n-pregunta', 'n-respuesta', 'n-espanol', 'n-ruso', 'n-ingles', 'n-historia', 'n-palabra', 'n-dia'],
  'a-dificil': ['n-problema', 'n-pregunta', 'n-respuesta', 'n-espanol', 'n-ruso', 'n-ingles', 'n-historia', 'n-palabra', 'n-dia', 'n-tiempo', 'n-vida'],
  // рост: люди (класс) + крупное осязаемое: дом, комнаты, мебель,
  // дверь/окно, машина — «высокий карандаш», «высокая школа» — нет
  'a-alto': ['n-casa', 'n-cuarto', 'n-cocina', 'n-mesa', 'n-silla', 'n-puerta', 'n-ventana', 'n-cama', 'n-carro'],
  'a-bajo': ['n-casa', 'n-cuarto', 'n-cocina', 'n-mesa', 'n-silla', 'n-puerta', 'n-ventana', 'n-cama', 'n-carro'],
  // быстрый/медленный — люди, машина, еда (fast food), ответ, музыка
  'a-rapido': ['n-carro', 'n-comida', 'n-respuesta', 'n-musica', 'n-cancion'],
  'a-lento': ['n-carro', 'n-musica', 'n-cancion'],
  // длинный/короткий — произведения и сюжеты: «длинный фильм»,
  // «длинная история», «короткая песня»
  'a-largo': ['n-historia', 'n-pelicula', 'n-cancion'],
  'a-corto': ['n-historia', 'n-pelicula', 'n-cancion'],
  // крепкий/слабый — о боли: «сильная боль», «слабая боль»
  'a-fuerte': ['n-dolor'],
  'a-debil': ['n-dolor'],
  // дешёвый/дорогой о жизни, музыке и местах с ценой за вход/услугу:
  // «жизнь здесь дешёвая», «дешёвая музыка», «дорогой ресторан»
  'a-caro': ['n-vida', 'n-musica', 'n-tienda', 'n-restaurante', 'n-hotel'],
  'a-barato': ['n-vida', 'n-musica', 'n-tienda', 'n-restaurante', 'n-hotel'],
  // богатый/бедный — о городе: «богатый город», «бедный город»
  'a-rico': ['n-ciudad'],
  'a-pobre': ['n-ciudad'],
  // полный/пустой — вместилища и помещения: «полный стакан», «пустая комната»,
  // «полный автобус» — не «полный урок/письмо/гитара» (аудит фраз)
  'a-lleno': ['n-vaso', 'n-taza', 'n-botella', 'n-copa', 'n-jarra', 'n-cocina', 'n-cuarto', 'n-sala', 'n-bano', 'n-casa', 'n-plaza', 'n-teatro', 'n-cine', 'n-restaurante', 'n-cafe', 'n-tienda', 'n-mercado'],
  'a-vacio': ['n-vaso', 'n-taza', 'n-botella', 'n-copa', 'n-jarra', 'n-cocina', 'n-cuarto', 'n-sala', 'n-bano', 'n-casa', 'n-plaza', 'n-teatro', 'n-cine', 'n-restaurante', 'n-cafe', 'n-tienda', 'n-mercado'],
  // опасный — улица/место и опасные звери: «опасный крокодил»,
  // «опасная улица», «опасная лестница» — не «опасный ключ/платье»
  'a-peligroso': ['n-calle', 'n-lugar', 'n-mar', 'n-escalera', 'n-perro', 'n-serpiente', 'n-oso', 'n-hormiga'],
  // важный/интересный — произведения: «важная книга», «интересный фильм»
  'a-importante': ['n-libro', 'n-pelicula'],
  'a-interesante': ['n-libro', 'n-pelicula', 'n-foto'],
  // знаменитый — произведения и известные места
  'a-famoso': ['n-libro', 'n-pelicula', 'n-foto', 'n-cancion', 'n-musica', 'n-historia',
    'n-ciudad', 'n-calle', 'n-parque', 'n-playa', 'n-hotel', 'n-restaurante', 'n-escuela'],
  // здоровый — образ жизни и привычки: «vida sana» (жизнь — абстракция,
  // класс food её не пускает)
  'a-sano': ['n-vida'],
  // полезный — совет (B1, урок 113): абстракция, но «совет полезен» —
  // говорим; остальное покрывают классы thing/abstract
  'a-util': ['n-consejo'],
  // цвета: «белый дом» — о других зданиях не звучит («красная больница»)
  'a-blanco': ['n-casa'],
  'a-negro': ['n-casa'],
  'a-rojo': ['n-casa'],
  'a-verde': ['n-casa'],
  'a-azul': ['n-casa'],
  'a-amarillo': ['n-casa'],
}

/** Запрещённые пары «прилагательное × существительное» — сильнее классов:
 *  цвета не описывают фильмы и фото («чёрный фильм», «красное фото» —
 *  по-испански только «película en blanco y negro», «foto en blanco y negro») */
export const ADJ_NOUN_DENY: Record<string, readonly string[]> = {
  // цвета — не про фильмы/фото и не про валюту («красный песо»)
  'a-blanco': ['n-pelicula', 'n-foto', 'n-peso', 'n-dolar'],
  'a-negro': ['n-pelicula', 'n-foto', 'n-peso', 'n-dolar'],
  'a-rojo': ['n-pelicula', 'n-foto', 'n-peso', 'n-dolar'],
  'a-verde': ['n-pelicula', 'n-foto', 'n-peso', 'n-dolar'],
  'a-azul': ['n-pelicula', 'n-foto', 'n-peso', 'n-dolar'],
  'a-amarillo': ['n-pelicula', 'n-foto', 'n-peso', 'n-dolar'],
  'a-anaranjado': ['n-pelicula', 'n-foto', 'n-peso', 'n-dolar'],
  // размер не описывает вещество/блюдо целиком: «маленькая соль»,
  // «маленькое мясо» — не генерируем (жалоба пользователя);
  // и длительности: «маленькая минута», «большой час», «маленькая неделя»
  'a-pequeno': ['n-sal', 'n-carne', 'n-minuto', 'n-hora', 'n-momento', 'n-manana', 'n-tarde', 'n-noche', 'n-tiempo', 'n-ano', 'n-mes', 'n-semana', 'n-dia'],
  'a-grande': ['n-minuto', 'n-hora', 'n-momento', 'n-manana', 'n-tarde', 'n-noche', 'n-tiempo', 'n-ano', 'n-mes', 'n-semana'],
  // «новая минута», «старое время», «новая правда», «новый дождь», «старая боль» — нет
  // (полный список — в конце ADJ_NOUN_DENY)
  // «важная минута», «важная ночь», «важная музыка», «важный месяц» — нет
  'a-importante': ['n-minuto', 'n-hora', 'n-noche', 'n-manana', 'n-tarde', 'n-mes', 'n-musica', 'n-cancion', 'n-mundo'],
  // «интересная дверь» исключена классами; время и деньги — deny
  'a-interesante': ['n-minuto', 'n-hora', 'n-dinero', 'n-tiempo'],
  // красота не про валюту: «красивый песо» — нет (исключения ниже перебивали
  // запрет — перенесены сюда, ничего не генерировали лишнего)
  'a-bonito': ['n-peso', 'n-dolar'],
  'a-feo': ['n-peso', 'n-dolar'],
  // сладкое/вкусное/богатое — не про соль: «сладкая соль», «вкусная соль» — нет
  // (раньше эти слова лежали в исключениях и РАЗРЕШАЛИ «сладкую соль»)
  'a-dulce': ['n-sal', 'n-carne', 'n-huevo', 'n-pescado', 'n-pollo'],
  'a-delicioso': ['n-sal'],
  'a-rico': ['n-sal'],
  // крепкий/слабый — не про воду, молоко и газировку: «крепкая вода» — нет
  // (напитки разрешены классом; «сильная боль» осталась в исключениях)
  'a-fuerte': ['n-agua', 'n-leche', 'n-refresco', 'n-batido', 'n-jugo'],
  'a-debil': ['n-agua', 'n-leche', 'n-refresco', 'n-batido', 'n-jugo'],
  // «спокойная проблема», «спокойное имя», «спокойный способ» — нет
  'a-tranquilo': ['n-minuto', 'n-hora', 'n-tiempo', 'n-dinero', 'n-problema', 'n-pregunta', 'n-respuesta', 'n-idea', 'n-razon', 'n-manera', 'n-verdad', 'n-parte', 'n-nombre', 'n-historia'],
  // длина — не про двери и окна: «короткая дверь», «длинное окно» — нет
  // (аудит сочетаемости; про них говорят «высокая», не «длинная»)
  'a-largo': ['n-puerta', 'n-ventana'],
  'a-corto': ['n-puerta', 'n-ventana'],
  // новизна/старость — не про погоду и боль: «новый дождь», «старая боль» — нет
  'a-nuevo': ['n-minuto', 'n-hora', 'n-momento', 'n-manana', 'n-tarde', 'n-noche', 'n-tiempo', 'n-verdad', 'n-razon', 'n-lluvia', 'n-nieve', 'n-dolor'],
  'a-viejo': ['n-minuto', 'n-hora', 'n-momento', 'n-manana', 'n-tarde', 'n-noche', 'n-tiempo', 'n-verdad', 'n-razon', 'n-lluvia', 'n-nieve', 'n-dolor'],
}

/** Прилагательное семантически сочетается с существительным? */
// Мемоизация: функция — чистый взгляд на статичные белые списки,
// но движок вызывает её миллионы раз за подсчёт (каждый пересчёт
// состава известных слов перебирает все пары «прилагательное ×
// существительное» осей). Без кеша проверка «класс в списке»
// складывалась в секунды блокировки UI на страницах уроков/слов.
const ADJ_SEM_CACHE = new Map<string, boolean>()
export function adjSemCompatible(adj: Word, noun: Word): boolean {
  const key = `${adj.id}|${noun.id}`
  const hit = ADJ_SEM_CACHE.get(key)
  if (hit !== undefined) return hit
  const res = adjSemCompatibleCalc(adj, noun)
  if (ADJ_SEM_CACHE.size > 300_000) ADJ_SEM_CACHE.clear()
  ADJ_SEM_CACHE.set(key, res)
  return res
}

function adjSemCompatibleCalc(adj: Word, noun: Word): boolean {
  if (ADJ_NOUN_DENY[adj.id]?.includes(noun.id)) return false
  if (ADJ_NOUN_EXCEPTIONS[adj.id]?.includes(noun.id)) return true
  const allowed = ADJ_NOUN_CLASSES[adj.id]
  if (!allowed) return true // универсальное: хороший, большой, новый…
  if (allowed.length === 0) return false // только исключения
  return !!noun.nounClass && allowed.includes(noun.nounClass)
}

/** Прилагательное сочетается с лицом (местоимение-подлежащее):
 *  «Я — молодой» — да, «Я — дешёвый», «Молоко — трудное» — нет */
export function adjPersonCompatible(adj: Word): boolean {
  const allowed = ADJ_NOUN_CLASSES[adj.id]
  if (!allowed) return true
  return allowed.includes('person') || allowed.includes('family')
}

/**
 * Существительные, которые МОГУТ сравниваться по этому качеству —
 * оба члена сравнения (аудит фраз). Без пула — качество универсальное
 * (большой, хороший). Пул убирает межкатегорный абсурд:
 * «сок новее рубашки», «экзамен длиннее телевизора» не генерируются.
 */
const COMP_ADJ_NOUNS: Record<string, readonly string[]> = {
  // новый/старый: вещи с «возрастом» — техника, транспорт, жильё, одежда;
  // еда/напитки — «свежее», не «новее»
  'a-nuevo': [
    'n-carro', 'n-moto', 'n-bicicleta', 'n-telefono', 'n-computadora', 'n-television',
    'n-camara', 'n-radio', 'n-reloj', 'n-casa', 'n-apartamento', 'n-libro',
    'n-camisa', 'n-vestido', 'n-abrigo', 'n-chaqueta', 'n-zapato', 'n-sombrero', 'n-maleta', 'n-bolsa',
  ],
  'a-viejo': [
    'n-carro', 'n-moto', 'n-bicicleta', 'n-telefono', 'n-computadora', 'n-television',
    'n-camara', 'n-radio', 'n-reloj', 'n-casa', 'n-apartamento', 'n-libro',
    'n-camisa', 'n-vestido', 'n-abrigo', 'n-chaqueta', 'n-zapato', 'n-sombrero', 'n-maleta', 'n-bolsa',
  ],
  // длинный/короткий: фильмы, матчи, песни и одежда по длине;
  // «экзамен длиннее телевизора», «вечеринка длиннее команды» — нет
  'a-largo': [
    'n-pelicula', 'n-partido', 'n-cancion',
    'n-vestido', 'n-pantalon', 'n-falda', 'n-abrigo', 'n-chaqueta', 'n-sueter', 'n-camisa', 'n-blusa', 'n-bufanda', 'n-cinturon',
  ],
  'a-corto': [
    'n-pelicula', 'n-partido', 'n-cancion',
    'n-vestido', 'n-pantalon', 'n-falda', 'n-abrigo', 'n-chaqueta', 'n-sueter', 'n-camisa', 'n-blusa', 'n-bufanda', 'n-cinturon',
  ],
}

/** Прилагательное в сравнении сочетается с существительным?
 *  (оба члена сравнения — COMP_ADJ_NOUNS) */
export function compNounOk(adj: Word, noun: Word): boolean {
  const pool = COMP_ADJ_NOUNS[adj.id]
  return pool ? pool.includes(noun.id) : true
}

// ============================================================
// 2. Глагол × прямое дополнение
// ============================================================

/** Правило дополнения: классы + отдельные существительные-исключения */
export interface VerbObjRule {
  classes: readonly NounClass[]
  nouns: readonly string[]
  /** Точечный запрет внутри разрешённых классов:
   *  querer (thing) — но «хочу сообщение» нет */
  deny?: readonly string[]
}

/** «Иметь»: семья, имущество, время — но не еда («мало курицы»),
 *  не музыка/жизнь/слово («есть музыка») и не абстрактные дни */
// ============================================================
// 2.1. Новые слова расширения A1–A2: животные и семья II —
// естественные хозяева «Tengo…»; новая еда — comer/dar/pagar
// ============================================================

export const TENER_NOUN_IDS: readonly string[] = [
  // семья и близкие
  'n-padre', 'n-madre', 'n-hijo', 'n-hija', 'n-hermano', 'n-hermana', 'n-familia', 'n-amigo', 'n-amiga', 'n-nino', 'n-nina',
  // имущество и вещи
  'n-casa', 'n-carro', 'n-telefono', 'n-computadora', 'n-libro', 'n-llave', 'n-reloj', 'n-ropa', 'n-camisa', 'n-zapato',
  'n-bolsa', 'n-pelicula', 'n-foto', 'n-regalo', 'n-carta', 'n-papel', 'n-lapiz', 'n-pluma', 'n-mesa', 'n-silla', 'n-cama', 'n-cosa',
  // время, деньги, работа, мысли
  'n-tiempo', 'n-dinero', 'n-trabajo', 'n-problema', 'n-pregunta', 'n-respuesta', 'n-idea', 'n-historia',
  // A2: здоровье (урок 44) и одежда (46) — «Tengo fiebre», «Tengo talla» нет —
  // fiebre без артикля; одежда — обычное имущество
  'n-fiebre', 'n-medicina',
  'n-camiseta', 'n-vestido', 'n-chaqueta', 'n-abrigo', 'n-sombrero',
  // A2 волна 3: семья II (урок 51), животные-питомцы (52), вещи дома (55),
  // здоровье II (58) — «Tengo un abuelo», «Tengo un perro», «Tengo gripe»
  'n-abuelo', 'n-abuela', 'n-tio', 'n-tia', 'n-primo', 'n-prima', 'n-esposo', 'n-esposa',
  'n-marido', 'n-novio', 'n-novia', 'n-nieto', 'n-nieta', 'n-sobrino', 'n-bebe',
  'n-perro', 'n-gato', 'n-pajaro', 'n-caballo', 'n-tortuga', 'n-conejo', 'n-pez',
  // A2 волна 3, продолжение: посуда (72) и фрукты (69) — домашний запас
  'n-olla', 'n-sarten', 'n-botella', 'n-jarra', 'n-copa', 'n-colador', 'n-pilon',
  'n-mango', 'n-pina', 'n-papaya', 'n-aguacate', 'n-mamey',
  'n-nevera', 'n-plato', 'n-vaso', 'n-taza', 'n-espejo', 'n-lampara', 'n-sofa', 'n-toalla',
  'n-maleta', 'n-mapa', 'n-pasaporte',
  'n-cuaderno', 'n-mochila', 'n-tarjeta',
  'n-resfriado', 'n-gripe', 'n-tos', 'n-pastilla',
  // B1: состояния и планы (уроки 83, 101, 105, 119) — «Tengo miedo»,
  // «Tengo suerte», «Tengo un plan»; celos/vergüenza без артикля,
  // как fiebre урока 44
  'n-miedo', 'n-suerte', 'n-celos', 'n-verguenza', 'n-confianza', 'n-esperanza',
  'n-exito', 'n-plan', 'n-proyecto', 'n-objetivo', 'n-meta', 'n-deseo', 'n-consejo',
]

/** Существительные, естественно звучащие во мн.ч. с числом:
 *  «два брата», «три книги» — но не «три отца», «трое денег» */
export const TENER_PLURAL_IDS: readonly string[] = [
  'n-hijo', 'n-hija', 'n-hermano', 'n-hermana', 'n-amigo', 'n-amiga', 'n-nino', 'n-nina',
  'n-casa', 'n-carro', 'n-telefono', 'n-computadora', 'n-libro', 'n-llave', 'n-reloj', 'n-camisa', 'n-zapato',
  'n-bolsa', 'n-pelicula', 'n-foto', 'n-regalo', 'n-carta', 'n-lapiz', 'n-pluma', 'n-mesa', 'n-silla', 'n-cama', 'n-cosa',
  'n-problema', 'n-pregunta', 'n-respuesta', 'n-idea', 'n-historia', 'n-trabajo',
  // A2 волна 3: семья II, животные, вещи дома/школы
  'n-primo', 'n-prima', 'n-nieto', 'n-nieta', 'n-sobrino',
  'n-perro', 'n-gato', 'n-pajaro', 'n-caballo', 'n-tortuga', 'n-conejo',
  // A2 волна 3, продолжение: посуда и фрукты — «две сковородки», «два манго»
  'n-olla', 'n-sarten', 'n-botella', 'n-copa', 'n-jarra', 'n-mango', 'n-sandia', 'n-aguacate',
  'n-plato', 'n-vaso', 'n-taza', 'n-cuaderno', 'n-mochila', 'n-maleta', 'n-pastilla',
]

/** Еда и напитки (для «дать/платить/делать» — ручные списки) */
const FOOD_DRINK: readonly string[] = [
  'n-agua', 'n-comida', 'n-pan', 'n-leche', 'n-queso', 'n-huevo', 'n-carne', 'n-pollo', 'n-pescado',
  'n-arroz', 'n-fruta', 'n-manzana', 'n-platano', 'n-tomate', 'n-cafe', 'n-cerveza', 'n-jugo', 'n-vino',
  'n-azucar', 'n-sal',
  // расширение (урок 54): фрукты, овощи, блюда, напитки
  'n-naranja', 'n-limon', 'n-fresa', 'n-papa', 'n-cebolla', 'n-lechuga', 'n-zanahoria',
  'n-sopa', 'n-ensalada', 'n-pastel', 'n-helado', 'n-chocolate', 'n-mantequilla', 'n-aceite',
  'n-galleta', 'n-jamon', 'n-tortilla', 'n-te', 'n-refresco',
  // волна 3, продолжение (69–71): фрукты Кубы, viandas, морская еда
  'n-mango', 'n-pina', 'n-papaya', 'n-guayaba', 'n-mamey', 'n-aguacate', 'n-sandia', 'n-uva',
  'n-ajo', 'n-pepino', 'n-repollo', 'n-pimiento', 'n-calabaza', 'n-yuca', 'n-malanga', 'n-boniato',
  'n-langosta', 'n-camaron', 'n-cangrejo', 'n-pulpo', 'n-calamar', 'n-caracol', 'n-atun', 'n-sardina',
  'n-garbanzo', 'n-lenteja', 'n-salchicha', 'n-caramelo', 'n-miel', 'n-batido',
]

/** Глаголы, чьи грубые objClasses порождают абсурд — с точным списком */
/** a-medio — количество, а не качество: «Он — половина», «половина бокал» —
 *  не генерируем (пустой список = сочетаний нет) */
ADJ_NOUN_CLASSES['a-medio'] = []

export const VERB_OBJ_ALLOWED: Record<string, VerbObjRule> = {
  // ---------- чтение/письмо/память/речь: «читаю жизнь», «верю историю» — нет ----------
  'v-leer': { classes: [], nouns: ['n-libro', 'n-carta', 'n-papel', 'n-palabra', 'n-historia'] },
  'v-escribir': { classes: [], nouns: ['n-libro', 'n-carta', 'n-palabra', 'n-nombre', 'n-historia'] },
  'v-recordar': { classes: [], nouns: ['n-nombre', 'n-foto', 'n-idea', 'n-historia', 'n-respuesta'] },
  'v-decir': { classes: [], nouns: ['n-palabra', 'n-verdad', 'n-nombre'] },
  'v-creer': { classes: [], nouns: [] }, // creer — только с людьми и в наречных шаблонах

  // ---------- иметь/хотеть/нуждаться/ждать/искать ----------
  'v-tener': { classes: [], nouns: TENER_NOUN_IDS },
  // нуждаться: вещи, еда, напитки + время/деньги/работа/ответ/помощь —
  // «Necesito agua/ayuda» — выживательные фразы (аудит переводчика
  // мыслей: «мне нужна вода» не находилась вовсе — drink/food были
  // отрезаны грубым списком)
  'v-necesitar': { classes: ['thing', 'food', 'drink'], nouns: ['n-tiempo', 'n-dinero', 'n-trabajo', 'n-respuesta', 'n-ayuda'] },
  'v-esperar': { classes: [], nouns: ['n-respuesta'] }, // лица — в шаблоне с личным «a»
  'v-buscar': { classes: [], nouns: ['n-telefono', 'n-computadora', 'n-llave', 'n-libro', 'n-carro', 'n-bolsa', 'n-ropa', 'n-camisa', 'n-zapato', 'n-reloj', 'n-pluma', 'n-lapiz', 'n-dinero', 'n-trabajo', 'n-casa', 'n-perro', 'n-gato', 'n-mapa', 'n-maleta', 'n-pasaporte'] },

  // ---------- давать/делать/платить/класть: «даю стол», «плачу деньги» — нет ----------
  'v-dar': { classes: [], nouns: ['n-regalo', 'n-libro', 'n-foto', 'n-carta', 'n-papel', 'n-lapiz', 'n-pluma', 'n-llave', 'n-bolsa', 'n-dinero', 'n-telefono', 'n-computadora', 'n-ropa', 'n-camisa', 'n-zapato', 'n-reloj', 'n-palabra', ...FOOD_DRINK] },
  'v-hacer': { classes: [], nouns: ['n-comida', 'n-pan', 'n-cafe', 'n-jugo', 'n-vino', 'n-cerveza', 'n-carne', 'n-pollo', 'n-pescado', 'n-arroz', 'n-huevo', 'n-queso', 'n-fruta', 'n-manzana', 'n-platano', 'n-tomate', 'n-foto', 'n-trabajo', 'n-musica'] },
  'v-pagar': { classes: [], nouns: [...FOOD_DRINK, 'n-carro', 'n-telefono', 'n-computadora', 'n-libro', 'n-ropa', 'n-camisa', 'n-zapato', 'n-boleto', 'n-camiseta', 'n-chaqueta', 'n-abrigo', 'n-sombrero', 'n-vestido'] },
  'v-poner': { classes: [], nouns: ['n-mesa', 'n-libro', 'n-ropa', 'n-pluma', 'n-lapiz', 'n-llave', 'n-bolsa', 'n-telefono', 'n-dinero', 'n-comida', 'n-pan', 'n-carne', 'n-pollo', 'n-pescado', 'n-arroz', 'n-huevo', 'n-queso', 'n-fruta', 'n-manzana', 'n-platano', 'n-tomate', 'n-sal', 'n-azucar'] },

  // ---------- пользоваться/носить/оставлять/открывать: «использую кровать» — нет ----------
  'v-usar': { classes: [], nouns: ['n-telefono', 'n-computadora', 'n-lapiz', 'n-pluma', 'n-papel', 'n-llave', 'n-carro', 'n-mesa', 'n-silla', 'n-bolsa', 'n-ropa', 'n-camisa', 'n-zapato', 'n-reloj', 'n-libro'] },
  // llevar = «носить» — только одежда и аксессуары. Подарок убран:
  // «носить подарок» (привычно) не говорят — «нести/везти» (жалоба пользователя).
  // Переносимое (телефон, деньги…) остаётся — но в русской фразе
  // «носит С СОБОЙ» (LLEVAR_CARRY_NOUNS ниже)
  'v-llevar': { classes: [], nouns: ['n-ropa', 'n-camisa', 'n-zapato', 'n-bolsa', 'n-llave', 'n-telefono', 'n-dinero', 'n-reloj', 'n-libro', 'n-pluma', 'n-lapiz', 'n-computadora', 'n-carta'] },
  'v-dejar': { classes: [], nouns: ['n-libro', 'n-llave', 'n-bolsa', 'n-carta', 'n-regalo', 'n-papel', 'n-dinero', 'n-telefono', 'n-lapiz', 'n-pluma', 'n-comida'] },
  'v-abrir': { classes: [], nouns: ['n-puerta', 'n-ventana', 'n-libro', 'n-bolsa', 'n-carta'] },
  'v-cerrar': { classes: [], nouns: ['n-puerta', 'n-ventana', 'n-libro', 'n-bolsa', 'n-carta'] },
  // терять: только теряемое — ключи, телефон, деньги, документы, время;
  // «теряет стол/дверь» — нет (аудит сочетаемости; матч — «проигрывает»,
  // не «теряет», поэтому partido тоже не здесь)
  'v-perder': { classes: [], nouns: ['n-llave', 'n-telefono', 'n-dinero', 'n-pasaporte', 'n-maleta', 'n-bolsa', 'n-reloj', 'n-tiempo'] },
  // мыть: посуду, одежду (стирка), машину, пол и окна, руки/волосы;
  // «моет дверь/книгу/стол» — нет (аудит сочетаемости)
  'v-lavar': { classes: [], nouns: ['n-plato', 'n-vaso', 'n-taza', 'n-olla', 'n-sarten', 'n-copa', 'n-jarra', 'n-cuchillo', 'n-tenedor', 'n-cuchara', 'n-ropa', 'n-camisa', 'n-camiseta', 'n-pantalon', 'n-vestido', 'n-carro', 'n-moto', 'n-bicicleta', 'n-mano', 'n-cara', 'n-pelo', 'n-suelo', 'n-espejo', 'n-ventana'] },

  // ---------- начинать/заканчивать/изучать/есть: «ем воду», «начинаю жизнь» — нет ----------
  // напитки — только beber; соль и масло не «едят» (аудит сочетаемости)
  'v-comer': { classes: ['food'], deny: ['n-sal', 'n-aceite', 'n-comida'], nouns: [] },
  'v-empezar': { classes: [], nouns: ['n-libro', 'n-trabajo', 'n-historia', 'n-pelicula'] },
  'v-terminar': { classes: [], nouns: ['n-libro', 'n-trabajo', 'n-historia', 'n-pelicula'] },
  'v-estudiar': { classes: ['language'], nouns: ['n-palabra', 'n-historia'] },
  'v-aprender': { classes: ['language'], nouns: ['n-palabra', 'n-historia'] },

  // ---------- расширение A1–A2 (глаголы IV–V, уроки 63–64) ----------
  'v-escuchar': { classes: [], nouns: ['n-musica', 'n-cancion', 'n-radio', 'n-palabra', 'n-historia', 'n-concierto', 'n-piano', 'n-guitarra'] },
  'v-preguntar': { classes: [], nouns: ['n-pregunta', 'n-palabra'] },
  'v-responder': { classes: [], nouns: ['n-pregunta', 'n-palabra', 'n-respuesta'] },
  // слышать: звуки и источники звука — «слышит шарф/прогулку» нет (аудит фраз)
  'v-oir': { classes: [], nouns: ['n-telefono', 'n-musica', 'n-cancion', 'n-radio', 'n-historia', 'n-palabra', 'n-concierto', 'n-verdad'] },
  // смотреть: то, что смотрят — «смотрит стул/шарф» нет; люди — в шаблоне с личным «a»
  'v-mirar': { classes: [], nouns: ['n-pelicula', 'n-video', 'n-foto', 'n-mapa', 'n-partido', 'n-concierto', 'n-juego', 'n-cielo', 'n-mar', 'n-libro'] },
  // чистить щёткой: зубы, волосы, обувь, машину, зеркало, посуду —
  // «чистит спину/глаз/ногу» нет (аудит сочетаемости: класс body пускал
  // все части тела; расчёсывание волос — cepillarse el pelo)
  'v-cepillar': { classes: [], nouns: ['n-diente', 'n-pelo', 'n-bota', 'n-zapato', 'n-carro', 'n-espejo', 'n-plato', 'n-tenedor', 'n-cuchara', 'n-cuchillo'] },
  // красить: жильё, комнаты, дверь и окно — «красит улицу/город/школу» нет
  // (аудит сочетаемости: класс place пускал все места)
  'v-pintar': { classes: [], nouns: ['n-casa', 'n-cocina', 'n-cuarto', 'n-bano', 'n-puerta', 'n-ventana'] },
  'v-manejar': { classes: [], nouns: ['n-carro', 'n-moto', 'n-bicicleta', 'n-camion', 'n-taxi'] },
  'v-gastar': { classes: [], nouns: ['n-dinero', 'n-tiempo', 'n-sueldo'] },
  'v-tomar': { classes: ['food', 'drink'], nouns: ['n-medicina', 'n-pastilla', 'n-foto'] },
  // просить: + счёт/меню/помощь — первые фразы выживания
  // («Pide la cuenta / pide ayuda» — аудиат сочетаемости)
  'v-pedir': { classes: ['food', 'drink'], nouns: ['n-cuenta', 'n-menu', 'n-ayuda'] },
  // забывать: только конкретное забываемое — класс abstract пускал
  // «забывает месяц/половину/помощь» (аудит фраз)
  'v-olvidar': { classes: [], nouns: ['n-nombre', 'n-libro', 'n-llave', 'n-telefono', 'n-palabra', 'n-cumpleanos', 'n-cita'] },
  'v-ensenar': { classes: ['language'], nouns: ['n-palabra', 'n-espanol', 'n-ruso', 'n-ingles', 'n-historia'] },
  'v-ofrecer': { classes: ['food', 'drink'], nouns: ['n-ayuda', 'n-trabajo', 'n-regalo', 'n-dinero'] },
  'v-cambiar': { classes: [], nouns: ['n-dinero', 'n-ropa', 'n-camisa', 'n-zapato', 'n-bolsa', 'n-telefono', 'n-idea'] },
  // целовать/обнимать: семья, пара и близкие — «целую студентку/начальника» нет
  'v-besar': { classes: [], nouns: ['n-madre', 'n-padre', 'n-hermano', 'n-hermana', 'n-abuelo', 'n-abuela', 'n-hijo', 'n-hija', 'n-esposo', 'n-esposa', 'n-novio', 'n-novia', 'n-amigo', 'n-amiga'] },
  'v-abrazar': { classes: [], nouns: ['n-madre', 'n-padre', 'n-hermano', 'n-hermana', 'n-abuelo', 'n-abuela', 'n-hijo', 'n-hija', 'n-esposo', 'n-esposa', 'n-novio', 'n-novia', 'n-amigo', 'n-amiga'] },
  // посещать: люди (классы) + места, которые посещают: музей, парк,
  // пляж, город, больница… «посещает кухню/ванную/рынок» — нет
  // (аудит сочетаемости: класс place пускал все места)
  'v-visitar': { classes: ['person', 'family'], nouns: ['n-museo', 'n-parque', 'n-playa', 'n-ciudad', 'n-hospital', 'n-universidad', 'n-iglesia', 'n-escuela'] },
  'v-alquilar': { classes: [], nouns: ['n-casa', 'n-carro', 'n-apartamento', 'n-bicicleta', 'n-moto', 'n-maleta'] },
  // querer: + животные — «Quiero un perro» (данные objClasses не включают animal);
  // «хочу танец/сообщение/дверь/окно/стену» нет (deny — точечный запрет внутри
  // thing; дверь и окно не «хотят» — аудит сочетаемости)
  'v-querer': { classes: ['thing', 'food', 'drink'], deny: ['n-baile', 'n-mensaje', 'n-puerta', 'n-ventana', 'n-pared'], nouns: ['n-tiempo', 'n-dinero', 'n-perro', 'n-gato', 'n-pajaro', 'n-caballo', 'n-tortuga', 'n-conejo', 'n-loro', 'n-pato', 'n-langosta', 'n-camaron'] },
  // ---------- уборка: limpiar — только о ПОМЕЩЕНИЯХ ----------
  // «Учитель убирает карандаш» — не говорят: limpiar — об уборке
  // (жалоба пользователя), а убирают дом/кухню/комнату, не вещи.
  // Вещи — чистить-вытирать, в словаре их нет: убираем помещения
  'v-limpiar': { classes: [], nouns: ['n-casa', 'n-cocina', 'n-cuarto', 'n-bano'] },
  // ==== Аудит фраз (ручной разбор выборки) ====
  // приносить: ТОЛЬКО переносимое — еда, напитки, лекарства, вещи,
  // документы и деньги; «девочка приносит матч/прогулку/город» —
  // не генерируем (жалоба пользователя: «Его девочка не приносит матч»).
  // Официант приносит счёт/меню, гость — подарок/еду
  'v-traer': {
    classes: ['food', 'drink'],
    nouns: [
      'n-comida', 'n-pan', 'n-fruta', 'n-chocolate', 'n-caramelo',
      'n-pastel', 'n-ensalada', 'n-sopa', 'n-desayuno', 'n-almuerzo', 'n-cena',
      'n-agua', 'n-cafe', 'n-leche', 'n-jugo', 'n-cerveza', 'n-vino', 'n-botella',
      'n-medicina', 'n-aspirina',
      'n-libro', 'n-cuaderno', 'n-carta', 'n-pluma', 'n-lapiz', 'n-foto', 'n-camara',
      'n-telefono', 'n-computadora', 'n-llave', 'n-dinero', 'n-efectivo', 'n-maleta',
      'n-regalo', 'n-cuenta', 'n-menu',
    ],
  },
  // выигрывать: матч/партию/футбол — «выигрывает стену» нет
  'v-ganar': { classes: [], nouns: ['n-partido', 'n-futbol'] },
  // примерять: одежду и обувь — «примеряешь карман/доллар» нет
  'v-probar': { classes: [], nouns: ['n-camisa', 'n-chaqueta', 'n-abrigo', 'n-vestido', 'n-zapato', 'n-bota', 'n-sueter', 'n-pijama', 'n-falda', 'n-blusa', 'n-guante', 'n-bufanda', 'n-pantalon', 'n-camiseta', 'n-sombrero'] },
  // рисовать: предметы и живое — «рисует таблетку» нет
  'v-dibujar': { classes: [], nouns: ['n-casa', 'n-arbol', 'n-flor', 'n-perro', 'n-gato', 'n-pajaro', 'n-carro', 'n-sol', 'n-luna', 'n-mesa', 'n-pajaro'] },
  // готовить: продукты — «готовит мёд/соль/перец-специю» нет
  'v-cocinar': { classes: [], nouns: ['n-arroz', 'n-carne', 'n-pollo', 'n-pescado', 'n-huevo', 'n-papa', 'n-malanga', 'n-boniato', 'n-yuca', 'n-calabaza', 'n-repollo', 'n-cebolla', 'n-ajo', 'n-tomate', 'n-lechuga', 'n-sopa', 'n-ensalada', 'n-pastel', 'n-pan', 'n-salchicha', 'n-langosta', 'n-camaron', 'n-cangrejo', 'n-calamar', 'n-pulpo', 'n-platano', 'n-fresa'] },
  // включать/выключать: свет, экраны и приборы — «включает книгу» нет
  'v-prender': { classes: [], nouns: ['n-luz', 'n-computadora', 'n-television'] },
  'v-apagar': { classes: [], nouns: ['n-luz', 'n-computadora', 'n-television'] },

  // ---------- чередование корня (урок 76) ----------
  // предпочитать: еда и напитки — родовая генерика («Prefiero el café»);
  // «предпочитаю дверь/стол» нет (грубый класс thing порождал абсурд)
  'v-preferir': { classes: ['food', 'drink'], nouns: [] },
  // находить: теряемое и искомое — «Encuentro la mesa/la vida» нет
  'v-encontrar': {
    classes: [],
    nouns: ['n-telefono', 'n-computadora', 'n-llave', 'n-libro', 'n-carro', 'n-mapa', 'n-maleta',
      'n-pasaporte', 'n-reloj', 'n-ropa', 'n-camisa', 'n-bolsa', 'n-dinero', 'n-trabajo', 'n-casa',
      'n-pluma', 'n-lapiz', 'n-perro', 'n-gato'],
  },
  // рассказывать: история, пересказ фильма, правда — «рассказываю стол» нет
  'v-contar': { classes: [], nouns: ['n-historia', 'n-pelicula', 'n-verdad'] },

  // ============================================================
  // B1 (уроки 92–111): транзитивные глаголы с грубыми objClasses —
  // точные списки вместо классов: «обсуждает стол», «подписывает
  // телефон», «выписывает книгу» — не говорят (аудит фраз 2026-12)
  // ============================================================
  // ---------- мнение и обсуждение (92–93) ----------
  // обсуждать: темы и проблемы, не вещи: «Discutimos el precio/el plan»
  'v-discutir': { classes: [], nouns: ['n-precio', 'n-problema', 'n-plan', 'n-idea', 'n-contrato', 'n-proyecto', 'n-noticia', 'n-presupuesto', 'n-pregunta'] },
  // ---------- работа (93): нанимают людей — person в v-do не попадает ----------
  // ---------- деньги (95) ----------
  // экономить: деньги, время, силы — «экономит телефон» нет
  'v-ahorrar': { classes: [], nouns: ['n-dinero', 'n-tiempo', 'n-energia'] },
  // ---------- ремонты (96) и дорога (100) ----------
  // чинить: техника, транспорт, одежда и проблемы — «чинит книгу» нет
  'v-arreglar': { classes: [], nouns: ['n-telefono', 'n-computadora', 'n-carro', 'n-moto', 'n-bicicleta', 'n-reloj', 'n-television', 'n-neumatico', 'n-ropa', 'n-camisa', 'n-problema', 'n-averia'] },
  // пересекать: улицы, границы, пути — «пересекает стол» нет
  'v-cruzar': { classes: ['place'], nouns: [] },
  // ---------- клиника (97) ----------
  // выписывать: лекарства и анализы — «выписывает стол» нет
  'v-recetar': { classes: [], nouns: ['n-medicina', 'n-pastilla', 'n-vacuna', 'n-analisis'] },
  // ---------- путешествия (98) ----------
  // бронировать: столики, билеты, жильё — «бронирует телефон» нет
  'v-reservar': { classes: ['place'], nouns: ['n-mesa', 'n-boleto'] },
  // ---------- эмоции и риск (104–105) ----------
  // блокировать: путь, канал, телефон, дверь — «блокирует подарок» нет
  'v-bloquear': { classes: [], nouns: ['n-camino', 'n-canal', 'n-telefono', 'n-puerta', 'n-calle', 'n-entrada', 'n-salida'] },
  // рисковать: жизнью, деньгами, работой, здоровьем — «рискует столом» нет
  'v-arriesgar': { classes: [], nouns: ['n-vida', 'n-dinero', 'n-trabajo', 'n-salud'] },
  // ---------- документы и медиа (106–107) ----------
  // подписывать: документы, бумаги — «подписывает телефон» нет
  'v-firmar': { classes: [], nouns: ['n-contrato', 'n-formulario', 'n-papel', 'n-carta', 'n-firma'] },
  // объявлять и публиковать: новости, фото, решения — «объявляет стол» нет
  'v-anunciar': { classes: [], nouns: ['n-noticia', 'n-anuncio', 'n-precio', 'n-decision', 'n-cambio', 'n-aumento', 'n-accidente', 'n-plan', 'n-proyecto'] },
  'v-publicar': { classes: [], nouns: ['n-foto', 'n-noticia', 'n-anuncio', 'n-libro', 'n-programa', 'n-opinion'] },
  // сортировать/перерабатывать: мусор, бумага, бутылки — «сортирует книгу» нет
  'v-reciclar': { classes: [], nouns: ['n-basura', 'n-papel', 'n-botella'] },
  // ---------- выбор и решение (109–110) ----------
  // принимать/отклонять: предложения, приглашения, подарки, извинения —
  // «принимает стол» нет; лица — в шаблонах с «a + лицо»
  'v-aceptar': { classes: [], nouns: ['n-regalo', 'n-consejo', 'n-trabajo', 'n-idea', 'n-plan', 'n-disculpa', 'n-dinero', 'n-permiso', 'n-decision'] },
  'v-rechazar': { classes: [], nouns: ['n-regalo', 'n-consejo', 'n-trabajo', 'n-idea', 'n-plan', 'n-disculpa', 'n-dinero', 'n-permiso', 'n-decision'] },
  // избегать: шума, пробок, проблем, ошибок — «избегает стол» нет
  'v-evitar': { classes: [], nouns: ['n-ruido', 'n-trafico', 'n-problema', 'n-accidente', 'n-error', 'n-atasco', 'n-multa'] },
  // ---------- речь (111): упоминать — темы и события, не вещи ----------
  'v-mencionar': { classes: [], nouns: ['n-problema', 'n-idea', 'n-noticia', 'n-error', 'n-precio', 'n-plan', 'n-deseo', 'n-opinion'] },
}

/** Существительные, допустимые в роли дополнения глагола */
// Мемоизация по паре «глагол, массив оси»: оси шаблонов — стабильные
// ссылки (массивы из templates.ts), результат фильтра от них не меняется.
// Вызывается на каждый пересчёт дополнений (objNounWays по всем глаголам
// оси на каждого кандидата брутфорса) — без кеша это миллионы лишних
// фильтраций массива существительных.
const VERB_OBJ_NOUNS_CACHE = new WeakMap<Word[], Map<string, Word[]>>()
export function verbObjAllowedNouns(verb: Word, nouns: Word[]): Word[] {
  let byVerb = VERB_OBJ_NOUNS_CACHE.get(nouns)
  if (!byVerb) {
    byVerb = new Map()
    VERB_OBJ_NOUNS_CACHE.set(nouns, byVerb)
  }
  const hit = byVerb.get(verb.id)
  if (hit) return hit
  const res = verbObjAllowedNounsCalc(verb, nouns)
  byVerb.set(verb.id, res)
  return res
}

function verbObjAllowedNounsCalc(verb: Word, nouns: Word[]): Word[] {
  const rule = VERB_OBJ_ALLOWED[verb.id]
  if (!rule) {
    const cls = verb.verb?.objClasses
    if (!cls || cls.length === 0) return []
    return nouns.filter((n) => cls.includes(n.nounClass as never))
  }
  return nouns.filter(
    (n) =>
      !rule.deny?.includes(n.id) &&
      (rule.classes.includes(n.nounClass as never) || rule.nouns.includes(n.id)),
  )
}

/** Глагол сочетается с существительным-дополнением? */
export function verbObjCompatible(verb: Word, noun: Word): boolean {
  return verbObjAllowedNouns(verb, [noun]).length > 0
}

// ============================================================
// 2a-2. llevar: «носить» и «носить с собой»
// ============================================================
// носить в русском сочетается с одеждой и аксессуарами («носит очки»,
// «носит часы», «носит сумку»). Про переносимое говорят «носит С СОБОЙ
// телефон/деньги» — без «с собой» фраза звучит неполно (жалоба
// пользователя: «Он носит … телефон?»). С этими существительными
// в русской фразе после «носит» ставим «с собой», а в «estar +
// герундии» берём глагол «нести» («Он несёт (сейчас) деньги»).
export const LLEVAR_CARRY_NOUNS: ReadonlySet<string> = new Set([
  'n-llave', 'n-telefono', 'n-dinero', 'n-libro', 'n-pluma', 'n-lapiz', 'n-computadora', 'n-carta',
])

// ============================================================
// 2b. Глагол + предлог места: естественность сочетания
// ============================================================
// Жить/работать сочетаются не с каждым местом: «живу в ресторане»,
// «работаю на пляже» — не говорят. Белые списки мест для каждого
// глагола (движок verb+prep+np сверяет по ним). Запреты — точечные
// исключения поверх разрешённых ключей ruCases.

/** Где естественно жить / работать (место + глагол) */
export const VERB_PREP_PLACE_OK: Record<string, readonly string[]> = {
  // «живу дома / в комнате / в городе / на улице / в отеле» — да;
  // «живу в ресторане / на рынке / в ванной» — нет (аудит предлогов)
  'v-vivir': ['n-casa', 'n-cuarto', 'n-ciudad', 'n-calle', 'n-hotel'],
  // «работаю дома / в школе / на заводе / в офисе / на кухне…» — да;
  // «работаю на пляже / в парке / в церкви» — нет
  'v-trabajar': [
    'n-casa', 'n-escuela', 'n-hospital', 'n-tienda', 'n-restaurante', 'n-banco',
    'n-hotel', 'n-farmacia', 'n-mercado', 'n-cocina', 'n-fabrica', 'n-oficina',
    'n-universidad', 'n-correo', 'n-supermercado', 'n-bar', 'n-teatro', 'n-museo',
    'n-aeropuerto', 'n-estacion', 'n-cine', 'n-bodega', 'n-panaderia', 'n-carniceria',
  ],
}

/** Точечные запреты глагол+предлог+существительное:
 *  «entro en casa → вхожу домой» — редуцированная форма, для обучения
 *  берём только полные «вхожу в школу» */
export const VERB_PREP_NOUN_DENY: Record<string, Record<string, readonly string[]>> = {
  'v-entrar': { 'prep-en': ['n-casa'] },
}

// ============================================================
// 3. Наречие × отрицание
// ============================================================

/** Наречия, корректно звучащие после «no» («No siempre trabajo») */
export const PREVERB_NEG_OK: readonly string[] = ['adv-siempre']

/** Наречия с особым отрицанием «adv + no» («Ya no trabajo») */
export const NEG_BEFORE_ADVERB: readonly string[] = ['adv-ya', 'adv-todavia']

/** Русские формы для «adv + no»: ya → «уже не», todavía → «ещё не» */
export const NEG_BEFORE_ADVERB_RU: Record<string, string> = {
  'adv-ya': 'уже не',
  'adv-todavia': 'ещё не',
}
