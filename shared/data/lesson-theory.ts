// ============================================================
// shared/data/lesson-theory.ts — шпаргалка перед уроком.
//
// Короткая теория (2–6 пунктов) для каждого урока: показывается
// на странице урока выше списка слов — как Guidebook в Duolingo,
// только компактнее. Пункты — практические правила, которые
// прямо влияют на сборку фраз в практике урока.
// ============================================================

/** Теория одного урока */
export interface LessonTheory {
  /** Короткие пункты-правила */
  points: string[]
}

/** Теория по номеру урока */
export const LESSON_THEORY: Record<number, LessonTheory> = {
  1: { points: [
    'yo, tú, él/ella — это подлежащие; глагол ser (постоянный признак) и estar (место/состояние) спрягаются по-разному: soy, eres, es / estoy, estás, está.',
    'Местоимение можно не говорить: форма глагола уже показывает лицо — (Yo) soy maestro.',
    'Estar для места и самочувствия: Estoy en casa, Estoy cansado.',
  ] },
  2: { points: [
    'Род существительного — с артиклем: el libro, la mesa. Род запоминаем вместе со словом.',
    'Неопределённый артикль un/una = «какой-то»: un libro. Перед родными людьми un/una не ставится: «una hermana» — не говорят.',
    'Первая сборка фраз: Es un libro — Это книга; ¿Es una mesa? — Это стол?',
    'Мн.ч.: гласная + s (libros), согласная + es (ciudades), -z → -ces (lápices).',
  ] },
  3: { points: [
    'Вопросительное слово в начале: ¿Dónde trabajas? ¿Qué es? ¿Cómo estás?',
    'Да/нет-вопрос — та же фраза с интонацией: ¿Trabajas aquí?',
    'muy + прилагательное: muy bien, muy grande. bien — наречие «хорошо», bueno — прилагательное «хороший».',
  ] },
  4: { points: [
    'Спряжение -ar: hablo, hablas, habla, hablamos, hablan; -er: como…; -ir: vivo…',
    'Глагол в настоящем сам называет лицо: Hablo español — Я говорю по-испански.',
    'Транзитивный глагол берёт дополнение: leo el libro; непереходный — обстоятельство: trabajo aquí.',
  ] },
  5: { points: [
    'Связки: y (и), o (или), pero (но), porque (потому что), si (если).',
    'pero и porque соединяют части фразы: Trabajo, pero no estudio; Estudio, porque quiero viajar.',
    'si = «если»: Si tengo tiempo, estudio español.',
    'Числа 0–10 уже здесь: с ними можно назвать цену, количество и возраст — dos cafés, tengo treinta años.',
  ] },
  6: { points: [
    'tener — «иметь» и возраст: Tengo 30 años.',
    'poder/querer + инфинитив: Puedo venir, Quiero comer.',
    'hacer/ir — самые частые: Hago la tarea, Voy a la escuela (ir a + место).',
  ] },
  7: { points: [
    'gustar: «нравится ВЕЩЬ» — Me gusta el café (ед.ч.), Me gustan los libros (мн.ч.).',
    'hay = «есть/имеется» — без артикля-указания: Hay una mesa, No hay agua.',
    'hay que + инфинитив = «надо (вообще)»: Hay que trabajar. tener que = «мне надо».',
  ] },
  8: { points: [
    'Семья: padre/madre, hermano/hermana, hijo/hija. Слово уже показывает род — артикль согласуется: el padre, la madre.',
    'Мн.ч. смешанной группы — мужской род: padres (родители), hijos (дети).',
    'Перед родственниками неопределённый артикль не ставится: «un hermano» — не говорят, просто hermano.',
  ] },
  9: { points: [
    'mi/tu/su — не меняются по роду (mi padre, mi madre), но меняются по числу: mis libros.',
    'su = «его/её/их/Ваш» — четыре перевода: смысл подскажет контекст.',
    'este/esta (этот), ese/esa (этот у тебя), aquel/aquella (тот далеко) — согласуются с существительным.',
  ] },
  10: { points: [
    'Профессия без артикля: Soy maestro — Я учитель, не «soy un maestro».',
    'El hombre es maestro — род профессии согласуется с лицом (maestra для женщины).',
    'Люди — одушевлённые: прямое дополнение-человек требует личного «а»: Veo a María.',
  ] },
  11: { points: [
    'Время: día (день), año (год), semana (неделя), hora (час), mes (месяц).',
    'hace + время = «тому назад»: hace dos años — два года назад.',
    'Единицы времени не бывают «hay»: «Hay una semana» — не говорят.',
  ] },
  12: { points: [
    'cuánto/cuántos = «сколько»: ¿Cuántos años tienes? — согласование: cuántos с мн.ч.',
    'cuál = «какой/который»: ¿Cuál es tu nombre?',
    'Числа 0–10 — с урока 5: с числительным 2+ существительное во мн.ч.: dos libros.',
  ] },
  13: { points: [
    'Дом: casa, cocina, mesa, puerta. «в комнате» = en la habitación.',
    'Место обстоятельством: estoy en la cocina — en + артикль.',
    'casa «дома» без артикля: Estoy en casa (букв. «в доме-как-концепт»).',
  ] },
  14: { points: [
    'Места города: escuela, tienda, parque, trabajo. «идти в» = ir a: Voy a la escuela.',
    '«быть в» = estar en: Estoy en la escuela.',
    'al = a + el: Voy al parque (сжатие обязательное).',
  ] },
  15: { points: [
    'Вещи: libro, teléfono, dinero. «деньги» — единственное число в испанском.',
    'tengo + вещь = «у меня есть»: Tengo un teléfono.',
    'buscar/esperar — глаголы-преследования: Espero un taxi — Жду такси.',
  ] },
  16: { points: [
    'Вещи II: película, música, carro. «смотреть фильм» — ver, «слушать музыку» — escuchar.',
    'gustar с этими словами: Me gusta la música, Me gustan las películas.',
    'español/ruso/inglés — языки: hablo español (без предлога).',
  ] },
  17: { points: [
    'Прилагательное ПОСЛЕ существительного и согласуется: la casa grande, el coche nuevo.',
    'Мн.ч. прилагательного: casas grandes. Род: nuevo/nueva.',
    'ser + прилагательное = постоянный признак: El café es caro.',
  ] },
  18: { points: [
    'Состояния — с estar: Estoy cansado, contento, feliz.',
    'estar меняет смысл прилагательного: listo (умный → ser / готов → estar).',
    '«мне холодно» — Tengo frío (букв. «имею холод»).',
  ] },
  19: { points: [
    'Прилагательные II: fácil, caro, limpio. Общие свойства — ser: La tarea es fácil.',
    'fácil/difícil не меняются по роду, только по числу: fácil/fáciles.',
    '«мне легко/трудно делать» — es fácil para mí.',
  ] },
  20: { points: [
    'Цвета: rojo, verde, azul. После существительного: la casa roja.',
    'azul, verde, gris — один род (не меняются), только число: los coches azules.',
    'вкусы: dulce (сладкий), salado (солёный).',
  ] },
  21: { points: [
    'Еда I: agua, pan, carne, café. Пить/есть: beber agua, comer pan.',
    '«хлеба нет» — род.п.: No hay pan. Массовые продукты — без артикля.',
    'Съесть/выпить с дополнением: Como pan, Bebo agua — глагол без объекта звучит пусто.',
  ] },
  22: { points: [
    'Еда II: manzana, vino, sal. Соль/сахар — неисчисляемые: mucha sal.',
    '«много/мало» + неисчисляемое — mucho/poco: mucho vino, poco pan.',
    'Хочу: Quiero una manzana — заказ еды это quiero + un/una.',
  ] },
  23: { points: [
    'Предлоги: a (куда), de (откуда), en (где), con (с), para (для).',
    'al/del — слитные: a+el→al, de+el→del.',
    'С людьми — личное «а»: hablar con María; conmigo/contigo — со мной/с тобой.',
  ] },
  24: { points: [
    'Составные предлоги: antes de (до), después de (после), cerca de (около), lejos de (далеко от).',
    'После них тоже de + сущ.: antes de la cena.',
    '«перед домом» = cerca de la casa; предлог — связка между глаголом и местом.',
  ] },
  25: { points: [
    'Наречия места/времени: aquí (здесь), allí (там), ahora (сейчас), siempre (всегда), nunca (никогда).',
    'siempre/nunca — перед глаголом: Nunca fumo.',
    'Отрицание в испанском двойное: No veo nada — Я ничего не вижу.',
  ] },
  26: { points: [
    'Наречия II: ya (уже), todavía (ещё), casi (почти), más (более).',
    'Todavía no = «ещё нет», ya no = «уже не» — частые живые ответы.',
    'hace + число + время = «тому назад»: Hace dos años.',
  ] },
  27: { points: [
    'Глаголы II: beber, abrir, buscar, esperar. buscar/esperar требуют дополнения: Busco el teléfono.',
    'Орфографическое изменение в прошлом: buscar → busqué (урок 41).',
    'abrir — неправильное причастие: abierto.',
  ] },
  28: { points: [
    'Глаголы III: usar, pensar, salir, llamar. pensar en = «думать о», llamar a = «звонить/звать».',
    'salir de = «выйти из»: Salgo de casa.',
    'usar — «использовать» с вещью: Uso el teléfono.',
  ] },
  29: { points: [
    'Неправильные: decir (digo), venir (vengo), poner (pongo), dormir (duerme), conocer (conozco).',
    'Глаголы на -go в «я»: tengo, vengo, salgo, pongo, digo, hago.',
    'conocer = «быть знакомым (с кем-то)» — saber = «знать (факт/уметь)».',
  ] },
  30: { points: [
    'Прямое дополнение — местоимение: lo (его), la (её), los/las (их).',
    'Место — перед глаголом: Lo veo, No lo conozco.',
    'todo/toda/todos — «всё/всё/все»: Todo bien, Todos van.',
  ] },
  31: { points: [
    'Абстрактные: vida, mundo, pregunta, verdad. С артиклем: la vida — жизнь вообще.',
    '«задать вопрос» — hacer una pregunta (не «preguntar una pregunta»).',
    'la verdad — правду/правда: Dime la verdad.',
  ] },
  32: { points: [
    'acabar de + инфинитив = «только что»: Acabo de comer.',
    'hace + время + que + глагол = «делаю что-то уже N времени»: Hace dos años que vivo aquí.',
    'estar + герундий = «делаю сейчас»: Estoy comiendo — Я (сейчас) ем.',
    'Языки без предлога: Hablo español, aprendo ruso.',
  ] },
  33: { points: [
    'Императив «ты»: почти форма «он» — espera, mira, habla.',
    'Неправильные императивы: di (скажи), ven (иди), haz (делай), pon (клади), sal (выйди).',
    'dame/dime = «дай мне/скажи мне»: местоимение приклеивается. Запрет: no + особая форма: no esperes, no digas.',
  ] },
  34: { points: [
    'Числа 11–29: одно слово (quince, veinte, veintidós); после 30 — «десяток + y»: treinta y cinco.',
    'cien = 100; «сто» + существительное: cien pesos.',
    'Цены: cuesta + число: Cuesta veinte pesos.',
  ] },
  35: { points: [
    'Дни недели с маленькой буквы: lunes, martes…',
    'el lunes = «в понедельник» (один раз), los lunes = «по понедельникам» (каждый).',
    'Дни — мужской род, артикль вместо предлога: El lunes trabajo.',
  ] },
  36: { points: [
    'Месяцы: enero… diciembre — с маленькой буквы, артикль не нужен.',
    '«в мае» = en mayo. «моё день рождения» = mi cumpleaños.',
    'Дата: el 5 de mayo — «пятое мая» (порядковое число + de + месяц).',
  ] },
  37: { points: [
    '¿Cuánto cuesta? — Сколько стоит? Cuesta veinte pesos.',
    '¿Qué hora es? — Es la una (ед.ч.), Son las dos (мн.ч.).',
    'peso/dólar — валюты: un dólar, dos dólares.',
  ] },
  38: { points: [
    'Погода: hace + frío/calor/viento (букв. «делает холод/жару»).',
    'Llueve/Nieva — дождит/снежит; Está nublado — облачно.',
    'температура: Hace diez grados — «делает десять градусов».',
  ] },
  39: { points: [
    'Заказ: Quiero un café, Pido un menú — артикль un/una обязателен.',
    '¿Tiene agua? — «У вас есть вода?» (вежливо: форма usted).',
    'La cuenta, por favor — «Счёт, пожалуйста» — финальная фраза любого кафе.',
  ] },

  // ===== A2 =====
  40: { points: [
    'indefinido — завершённое прошлое: Ayer trabajé, Anoche estuve en casa.',
    'estar/ir в прошлом: estuve (был где-то), fui (был/пошёл).',
    'Маркеры: ayer (вчера), anoche (вчера ночью), el año pasado (в прошлом году).',
  ] },
  41: { points: [
    'Правильные глаголы в прошлом: trabajé, comiste, vivió — ударение на окончании.',
    'Орфографические: buscar → busqué, comer → comí. «съел хлеб» = comí pan.',
    'Без дополнения еда/питьё не звучит: «Comí pan» — да; «Comí» с намеком на это — да, но в прошлом «съел» требует объекта.',
  ] },
  42: { points: [
    'Неправильные основы: tuve (имел), pude (смог), hice (сделал), dije (сказал), vine (пришёл), puse (положил).',
    'ser/ir = fui, fuiste, fue… — одна таблица на два глагола.',
    'Русский перевод подбирает вид: «сделал/сказал/смог» — совершенный, «работал/жил» — несовершенный.',
  ] },
  43: { points: [
    'Сравнение: más/menos + прилагательное + que: más caro que el té.',
    'Нерегулярные: mejor (лучше), peor (хуже), mayor (старше), menor (младше).',
    'Равенство: tan… como: Tan caro como el té.',
  ] },
  44: { points: [
    'Боль: Me duele la cabeza — «голова болит мне»; согласование с больной частью: Me duelen los pies.',
    'Состояние: Tengo fiebre — У меня жар (букв. «имею жар»).',
    'К врачу: Voy al médico, Voy a la farmacia.',
  ] },
  45: { points: [
    'Транспорт: «идти на автобусе» = ir en guagua, ir en coche — en, не «a».',
    'Билеты: ¿Cuánto cuesta el boleto? Boletos продают в la taquilla.',
    'Поездки: viajar a + место (ехать в): Viajo a México.',
  ] },
  46: { points: [
    'Одежда: «ношу» = llevar: Llevo una camiseta nueva.',
    '«примерить» = probarse: ¿Puedo probar el vestido? — можно без частицы при предмете.',
    'Цвет/размер согласуются с одеждой: unos pantalones azules.',
  ] },
  47: { points: [
    'Большие числа: doscientos (200), quinientos (500), mil (1000).',
    '200–900 согласуются по роду: doscientos pesos, doscientas personas.',
    'Цены: El boleto costó quinientos pesos — costó в прошлом.',
  ] },
  48: { points: [
    'Возвратный глагол = действие на себя: me levanto, te levantas, se levanta.',
    'Мой день: levantarse (вставать), ducharse (принимать душ), acostarse (ложиться).',
    '¿A qué hora te acuestas? — Во сколько ты ложишься? a las + час.',
  ] },
  49: { points: [
    'imperfecto — привычное прошлое: Antes yo trabajaba — Раньше я работал.',
    'Неправильные всего три: era (был), iba (ходил), veía (видел).',
    '«вчера» — trabajé (indefinido, факт), «раньше» — trabajaba (imperfecto, привычка).',
  ] },
  50: { points: [
    'Futuro simple: инфинитив + é/ás/á/emos/án: trabajaré, comerás, vivirá.',
    'Неправильные основы: tendré, haré, saldré, diré — окончания те же.',
    'Разговорный вариант: ir a + инфинитив: Voy a trabajar = Я буду работать.',
  ] },

  // ============================================================
  // A2, волна 3 (51–67): расширение словаря. Грамматика уже
  // изучена — пункты про употребление новых слов во фразах.
  // ============================================================
  51: { points: [
    'Семья II: abuelo/abuela (дедушка/бабушка), tío/tía (дядя/тётя), primo/prima (двоюродные), nieto/nieta (внуки), sobrino (племянник).',
    'novio/novia — парень/девушка; esposo/esposa — супруг/супруга; marido — муж.',
    'Как и с близкими, с семьёй II un/una не ставится: mi tío, «un abuelo» — не говорят.',
  ] },
  52: { points: [
    'Животные с артиклем: el perro (собака), la vaca (корова). pez — живая рыба, pescado — рыба на столе.',
    'Tengo un perro — У меня есть собака; Veo un gato — Я вижу кота.',
    'На Кубе их видно каждый день: el gallo поёт, la lagartija бегает по стене.',
  ] },
  53: { points: [
    'Voy a la montaña — Я иду в горы; Voy al mar — Я еду к морю (a + el = al).',
    'Природа: el árbol (дерево), la flor (цветок), el bosque (лес), la estrella (звезда).',
    'По-русски направления различаются: в лес, в горах, на реке, к морю — форма зависит от слова.',
  ] },
  54: { points: [
    'Фрукты и овощи: la naranja (апельсин), el limón (лимон), la papa (картошка), la cebolla (лук).',
    'Приёмы пищи: el desayuno (завтрак), el almuerzo (обед), la cena (ужин). Como la ensalada — Я ем салат.',
    'té — чай, refresco — газировка. Quiero un té, por favor — Я хочу чай, пожалуйста.',
  ] },
  55: { points: [
    'Посуда: el plato (тарелка), el vaso (стакан), la taza (чашка), el tenedor (вилка), la cuchara (ложка).',
    'Техника: la nevera (холодильник), el horno (духовка). El plato está sucio — Тарелка грязная.',
    'Дом: la sala (зал), el jardín (сад), la pared (стена), el suelo (пол), la escalera (лестница).',
  ] },
  56: { points: [
    'Направления: a la derecha (направо), a la izquierda (налево), todo recto (прямо).',
    'Gire a la derecha y siga todo recto — Поверните направо и идите прямо.',
    'Учреждения: el museo (музей), la biblioteca (библиотека), el correo (почта), el cine (кинотеатр), la plaza (площадь).',
  ] },
  57: { points: [
    'Профессии II: el cocinero (повар), el camarero (официант), el abogado (юрист), el enfermero/la enfermera (медбрат/медсестра).',
    'Soy cocinero — Я повар (без артикля после ser). El jefe trabaja aquí — Начальник работает здесь.',
    'vendedor — продавец, conductor — водитель, dueño — владелец, empleado — сотрудник.',
  ] },
  58: { points: [
    'Тело II: la boca (рот), la nariz (нос), el pelo (волосы), la cara (лицо), el dedo (палец), el cuello (шея).',
    'Tengo tos — У меня кашель; Tengo gripe — У меня грипп (как «Tengo fiebre» — без артикля).',
    'pastilla — таблетка, receta — рецепт, cita — запись: Hacer una cita — Записаться к врачу.',
  ] },
  59: { points: [
    'taxi и metro — с артиклем: el taxi, el metro. Voy en taxi — Я еду на такси.',
    'В поездке: la maleta (чемодан), el mapa (карта), el pasaporte (паспорт), el vuelo (рейс).',
    '¿Dónde está mi maleta? — Где мой чемодан? Mi vuelo sale a las ocho — Мой рейс в восемь.',
  ] },
  60: { points: [
    'Одежда II: la falda (юбка), la blusa (блузка), el suéter (свитер), los calcetines (носки), el cinturón (ремень).',
    'lentes — очки (только мн.ч., как по-русски): Mis lentes son nuevos — Мои очки новые.',
    'Talla уже есть из урока 46: ¿Tiene la falda en talla grande? — Есть юбка большого размера?',
  ] },
  61: { points: [
    'Me gusta el fútbol — Мне нравится футбол (gustar + el/la + вещь).',
    'Досуг: el partido (матч), el concierto (концерт), la fiesta (вечеринка), el paseo (прогулка).',
    'las vacaciones — каникулы/отпуск (только мн.ч.): Voy de vacaciones — Я еду в отпуск.',
  ] },
  62: { points: [
    'Характер с ser: Es simpático — Он приятный; Es serio — Он серьёзный.',
    'Состояния с estar: Está enojado — Он злится; Está nervioso — Он нервничает.',
    'listo двусмысленно: Es listo — Он умный (ser), Está listo — Он готов (estar).',
  ] },
  63: { points: [
    'Escucho música — Я слушаю музыку; Miro la televisión — Я смотрю телевизор.',
    'manejar — водить (Латинская Америка): Manejo el carro — Я вожу машину.',
    'tomar — широкий глагол: tomar café (пить), tomar medicina (принимать), tomar una foto (сделать фото).',
  ] },
  64: { points: [
    'Olvidé la llave — Я забыл ключ (indefinido). Enseño español — Я учу испанскому.',
    'reír — смеяться (río, ríes, ríe), sonreír — улыбаться (sonrío).',
    'Dibujo un perro — Я рисую собаку; Pinto la puerta — Я крашу дверь.',
  ] },
  65: { points: [
    'Школа: el cuaderno (тетрадь), la mochila (рюкзак), el examen (экзамен), la universidad (университет).',
    'Работа: la empresa (фирма), el sueldo (зарплата), el jefe (начальник), el colega (коллега).',
    'Связь: el mensaje (сообщение), internet (без артикля), la página (страница).',
  ] },
  66: { points: [
    'Порядковые: primero → primer перед сущ. м.р.: el primer día — первый день; tercero → tercer.',
    'Время II: el mediodía (полдень), la madrugada (раннее утро), el fin (конец), el principio (начало).',
    'al principio — в начале, al final — в конце.',
  ] },
  67: { points: [
    'Soy de México — Я из Мексики; ¿De dónde eres? — Откуда ты?',
    'Национальность — существительное без артикля: Soy cubano — Я кубинец; Es colombiana — Она колумбийка.',
    'Voy a México, Voy a Cuba — в страны едет без артикля (но: Voy a Estados Unidos).',
  ] },
  68: { points: [
    'Насекомые — тоже animal: la mosca, el mosquito. Hay una cucaracha en la cocina — на кухне таракан.',
    'На Кубе против комаров — repelente: ¡Los mosquitos son terribles!',
    'Кубизмы: попугай — cotorra, змея — culebra (урок 52): regionalismo важнее «учебного» слова.',
  ] },
  69: { points: [
    'Фрукты — еда: без артикля в заказе — Quiero mango, compro piña (масса, не «один фрукт»).',
    'На Кубе папайя — lechosa, а limón (урок 54) — зелёный лайм.',
    'Оценка вкуса: ¡Está dulce! — сладкая; muy maduro — очень спелый.',
  ] },
  70: { points: [
    'yuca, malanga, boniato — «viandas» — корневые гарниры Кубы: их едят каждый день.',
    'ajo + cebolla (урок 54) — база софрито: без них на Кубе не готовят.',
    'Напитки: batido de mamey — надо попробовать; refresco (54) — газировка.',
  ] },
  71: { points: [
    'langosta — лобстер/лангуст, главное блюдо кубинских ресторанов: Quiero una langosta.',
    'pez (урок 52) — живая рыба; camarones, cangrejos, calamar — уже еда: Como camarones.',
    'atún и sardina — консервы бодеги: ¿Tiene atún? — У вас есть тунец?',
  ] },
  72: { points: [
    'Посуда — вещь: la olla (кастрюля), la sartén (сковорода); приборы уже в уроке 55 — el tenedor, la cuchara.',
    'la olla a presión — скороварка: сердце кубинской кухни; el pilón — ступка для чеснока.',
    'Dame una cuchara, por favor — Дай ложку, пожалуйста (imperativo урока 33 работает и здесь).',
  ] },
  73: { points: [
    'Куда ходят за едой: la bodega (по карточке la libreta), el agromercado (рынок), la panadería (пекарня).',
    'Меры на рынке: la libra (фунт) и la docena (дюжина): media libra de carne, una docena de huevos.',
    'Вопрос цены: ¿Cuál es el precio? (урок 65) — и вежливо: ¿A cómo los aguacates? — почём авокадо?',
  ] },
  74: { points: [
    'Perfecto compuesto = haber в настоящем + причастие: he comido, has vivido, ha trabajado. «Недавнее» прошедшее: результат уже налицо.',
    'Причастие: -ar → -ado (trabajado), -er/-ir → -ido (comido, vivido); неправильные — учим как слова: visto, hecho, dicho, escrito, puesto, abierto, vuelto, leído.',
    'Маркеры недавнего: hoy, esta semana, esta mañana, ya — «Hoy he comido paella» — Сегодня я (уже) поел паэлью.',
    'Отличие от indefinido (урок 40): «сегодня/на этой неделе» — perfecto (he comido hoy), «вчера/давно» — indefinido (comí ayer).',
  ] },

  // ============================================================
  // A2, волна 4 (75): контраст двух прошедших — фон (imperfecto)
  // + эпизод (indefinido) в одной фразе. Без новых глаголов.
  // ============================================================
  75: { points: [
    'Фон + эпизод: длительное действие — imperfecto, вторгающееся — indefinido: Mientras yo trabajaba, ella llegó — Пока я работал, она приехала.',
    'mientras = «пока», cuando = «когда»: оба открывают фон в imperfecto — Mientras comía, él salió — Пока я ел, он вышел.',
    'de niño = «в детстве» — маркер imperfecto: De niño yo jugaba — В детстве я играл (многократно). Сравните: Ayer jugué — Вчера я играл (один эпизод, indefinido).',
    'Одно и то же действие в двух временах: Antes yo trabajaba — Раньше я работал, ahora yo trabajo — теперь я работаю. «Раньше» — hablaba, «вчера» — hablé.',
    'Маркеры помогают выбрать время: antes, de niño, normalmente, todos los días → imperfecto; ayer, anoche, la semana pasada → indefinido.',
  ] },

  // ============================================================
  // A2, волна 5 (76–77): чередование корня («правило сапога»)
  // и condicional — «мягкая» модальность «бы».
  // ============================================================
  76: { points: [
    '«Правило сапога»: гласный корня меняется ТОЛЬКО под ударением — в формах yo/tú/usted/ellos; nosotros сохраняет основу: cierro — cerramos, cuento — contamos, duermo — dormimos.',
    'Три типа чередования: e→ie (quiero, cierro, entiendo, pienso, pierdo, prefiero), o→ue (puedo, duermo, vuelvo, cuesta, cuento, encuentro), e→i (pido, sigo, sirvo).',
    'Это не набор исключений — самые частые глаголы языка живут по одному правилу. Окончания обычные (-ar/-er/-ir): меняется только гласный корня.',
    'Особые случаи: juego (u→ue, единственный частый) и río (e→í с ударением: reír). В indefinido чередования нет: cerré, conté — но durmió/prefirió (e→i или o→u в 3-м лице, как pedir).',
    'Новые глаголы урока — все по правилу сапога: prefiero (предпочитаю), encuentro (нахожу), cuento (рассказываю), almuerzo (обедаю).',
  ] },
  77: { points: [
    'Condicional = инфинитив + -ía: hablaría (я говорил бы), comería, viviría. Ударение на í.',
    'Неправильные основы те же, что в futuro: podría, tendría, haría, saldría, diría, querría, sabría, vendría.',
    'По-русски — «бы» + прошедшее: trabajaría → «работал бы». Поэтому словарь здесь — готовые конструкции, а не парадигма.',
    'Три задачи: вежливая просьба (¿Podrías ayudarme? — Не мог бы ты помочь?), желание (Me gustaría viajar — Я хотел бы путешествовать), совет (Deberías descansar — Тебе следовало бы отдохнуть).',
    'Развитие формул урока 39 (¿Podría pagar?, me gustaría): теперь условное работает с любым глаголом.',
  ] },

  // ============================================================
  // A2, волна 5, завершение (78): imperativo II — запреты
  // («наоборот»: -ar → -es, -er/-ir → -as) и приглашение
  // «vamos a + инфинитив» («Давай…»)
  // ============================================================
  78: { points: [
    'Запрет = форма «наоборот»: утверждение почти совпадает с формой «он» (habla, come, duerme), запрет — с формой «ты» настоящего: hables (-ar → -es), comas, duermas (-er/-ir → -as). Окончания менять не надо — просто «наоборот».',
    'Формы запретов частых глаголов уже были в уроке 33 как чанки: no vengas (не приходи), no hagas (не делай), no pongas (не клади), no digas (не говори), no vayas (не ходи). Теперь они собираются в правило.',
    'Главная фраза выживания: No hables tan rápido — Не говори так быстро (tan rápido = «так быстро»); No hables así — Не говори так (así = «так»). Место и смягчение работают как раньше: No esperes aquí — Не жди здесь; No comas rápido, por favor.',
    'Местоимения в запрете разделяются (no me digas — не говори мне), в утверждении приклеиваются (dime — скажи мне) — это уже было в уроке 33.',
    'Приглашение и план: Vamos a + инфинитив = «Давай…» (Vamos a comer — Давай поедим; ¿Vamos a bailar? — Давай потанцуем?). Это форма «мы» конструкции ir a из урока 7 — но с новой задачей: не «мы будем», а «давай».',
  ] },

  // ============================================================
  // A2, волна 6 (79): imperativo III — приглашение с направлением
  // («vamos a» + место) и вежливый запрет (usted-формы Imperativo I)
  // ============================================================
  79: { points: [
    'Приглашение с направлением: Vamos a + место = «Давай в…» (Vamos al cine — Давай в кино; ¿Vamos a la playa? — Давай на пляж?). То же «vamos a» урока 78, но вместо действия — место.',
    'Контракция: a + el = al (al cine, al centro, al mercado), но a + la не сливается (a la playa, a la fiesta). Дом — без артикля: Vamos a casa — Давай домой.',
    'Русский падеж не проблема: направление берётся из словаря — «в кино», «в парк», «на пляж», «на рынок», «домой». Новое место урока: el centro — центр (Vamos al centro — Давай в центр).',
    'Вежливый запрет: у «usted» утверждение и запрет — одна форма: hable / No hable (coma / No coma). Правило «наоборот» (-es/-as) работает только на «ты»: hables, comas.',
    'Множественное «вы» — ustedes: та же вежливая форма + «-n»: hablen / No hablen, coman / No coman (форма совпадает с формой «они» настоящего). В дрилле «Спряжения» ось «Императив: вы» спрашивает именно её: ustedes hablen — «говорите».',
    'Главная фраза выживания на «вы»: No hable tan rápido, por favor — Не говорите так быстро, пожалуйста (к незнакомому, старшему, чиновнику). Рядом: No hable así — Не говорите так.',
  ] },

  // ============================================================
  // A2, волна 7 (80): три прошедших — выбор времени по маркеру
  // (perfecto vs indefinido) и «ещё не»
  // ============================================================
  80: { points: [
    'Маркер решает время: период НЕ закрыт к моменту речи (hoy, esta semana, esta mañana) → he trabajado; период закрыт (ayer, anoche, la semana pasada, el otro día) → trabajé.',
    'Русский не помогает: «работал» переводит и trabajaba, и trabajé, и he trabajado. Выбор делает не вид глагола, а маркер времени — поэтому контраст тренируется парой в одной фразе: Esta semana he descansado, ayer trabajé — На этой неделе я отдыхал, вчера работал.',
    'Сводка трёх прошедших: фон и привычка (antes, de niño, normalmente, todos los días) → trabajaba; разовый факт в закрытом периоде (ayer, anoche, el otro día) → trabajé; результат к моменту речи (hoy, ya, esta semana) → he trabajado.',
    'Фраза выживания: Todavía no he comido — Я ещё не ел (ответ на «Vamos a comer?» урока 78 и на «¿Ya has comido?»). Пара «уже / ещё не» — Ya he comido / Todavía no he comido — держит семантику результата.',
    'Новые маркеры: el otro día — на днях (закрытый, но недавний период → indefinido: El otro día trabajé — На днях я работал); todavía no — ещё не (результата нет → he + причастие: Todavía no he dormido — Я ещё не спал).',
  ] },

  // ============================================================
  // B1 (81–120): subjuntivo — форма «желаемого мира», условные
  // фразы, коннекторы, por/para + тематическая лексика порогового
  // уровня. Русского subjuntivo нет: его функции делят «чтобы» +
  // прошедшее, «бы» и будущее время.
  // ============================================================
  81: { points: [
    'Subjuntivo — не время, а «режим» глагола: факт → indicativo (hablo español), желание/сомнение/эмоция → subjuntivo (quiero que hables). Русский передаёт это через «чтобы» + прошедшее: quiero que hables = «хочу, чтобы ты говорил».',
    'Образование — из формы «yo»: убираем -o и меняем гласную на противоположную. -ar → e/es/e/emos/éis/en: hablar → hable, hables, hable, hablemos, habléis, hablen. -er/-ir → a/as/a/amos/áis/an: comer → coma, vivir → viva.',
    'Нерегулярная форма «yo» сохраняется целиком: tener → tengo → tenga, hacer → hago → haga, venir → vengo → venga, conocer → conozco → conozca, decir → digo → diga.',
    'Полностью особые: ser → sea, estar → esté, ir → vaya, dar → dé, saber → sepa, haber → haya. Их стоит выучить как стишок — они нужны в каждой второй фразе subjuntivo.',
    'Ojalá — «дай бог / хоть бы»: всегда + subjuntivo: Ojalá llueva — Дай бог, дождь пойдёт.',
  ] },
  82: { points: [
    'Желание о другом человеке = que + subjuntivo: Quiero que me llames — Я хочу, чтобы ты позвонил. Форма меняется по ЛИЦУ того, о ком речь: quiero que venga — хочу, чтобы он пришёл.',
    'Формула: quiero/necesito/espero que + subjuntivo. Русский перевод: «хочу, чтобы + прошедшее», «надеюсь, что + будущее»: Espero que vengas — Надеюсь, ты придёшь.',
    'Важно: quiero + инфинитив (без que), если подлежащее одно: Quiero comer — Я хочу есть. Quiero QUE comas — хочу, чтобы ТЫ ел. que появляется только при смене действующего лица.',
    'Приказ вежливо и не очень: Necesito que me ayudes — Мне нужно, чтобы ты помог; Espero que trabajes mañana — Надеюсь, ты поработаешь завтра.',
  ] },
  83: { points: [
    'Эмоции = subjuntivo после que: Me alegra que estés aquí — Меня радует, что ты здесь; Siento que no puedas venir — Мне жаль, что ты не можешь прийти.',
    'Me molesta que… — «меня раздражает, что…»: Me molesta que llegues tarde — Меня раздражает, что ты приходишь поздно.',
    'Страх: Tengo miedo de que llueva — Боюсь, что дождь пойдёт (de que + subjuntivo). Одно слово урока: el miedo — страх.',
    'Время и вид: presente de subjuntivo — о настоящем И будущем. По-русски несовершенный глагол — настоящее («Me alegra que descanses» — «Меня радует, что ты отдыхаешь»), совершенный — будущее («que vengas» — «что ты придёшь»). Прошедшее — только imperfecto de subjuntivo («отдыхал») или перфект haya + причастие («отдохнул»); шпаргалка — в Справочнике, тема «Me alegra que…».',
    'Перфект после эмоций: Me alegra que hayas venido — Меня радует, что ты пришёл (haya + причастие — «уже случилось»).',
  ] },
  84: { points: [
    'Сомнение и неверие = subjuntivo: Dudo que sea verdad — Сомневаюсь, что это правда; No creo que llueva — Не думаю, что дождь пойдёт.',
    'Контраст уверенности: Creo que tiene razón (уверен → обычное время) vs No creo que tenga razón (не уверен → subjuntivo). Creo que sí — думает; No creo que sea… — сомневается.',
    'Es posible que… — «возможно, что…»: Es posible que llegue tarde — Возможно, он придёт поздно. Так же: es importante que, es necesario que.',
    'Estar seguro — быть уверенным: Estoy seguro de que vendrá — Я уверен, что он придёт (уверенность = обычное время).',
  ] },
  85: { points: [
    '«Когда» о будущем = subjuntivo: Cuando llegues, hablamos — Когда придёшь, поговорим. О настоящем/прошлом — обычное время: Cuando llego, como — Когда я прихожу, я ем.',
    'Формула «событие ещё не случилось → subjuntivo»: когда БУДЕТ — subjuntivo, когда УЖЕ было — обычная форма: Cuando tenías tiempo, viajábamos — Когда у тебя было время, мы путешествовали.',
    'En cuanto — «как только»: En cuanto tenga tiempo, te llamo — Как только будет время, позвоню (+ subjuntivo).',
    'Antes de que — «прежде чем»: Antes de que salgas, cierra la ventana — Прежде чем ты уйдёшь, закрой окно (+ subjuntivo).',
  ] },
  86: { points: [
    'Человек, которого ещё нет = subjuntivo: Busco un vecino que hable ruso — Ищу соседа, который говорит по-русски (соседа пока нет — он существует только в желании).',
    'Контраст: Conozco a un vecino que habla ruso — Я знаю соседа, который говорит по-русски (сосед ЕСТЬ → обычное время).',
    'Так же с предметами: Necesito un carro que gaste poco — Нужна машина, которая расходует мало.',
    'alguien que + subjuntivo: Busco a alguien que me ayude — Ищу того, кто мне поможет.',
  ] },
  87: { points: [
    'Imperfecto de subjuntivo — тот же subjuntivo, но в прошлом/нереальном: hablar → hablara (вариант hablase). Основа берётся из 3-го лица мн.ч. indefinido: hablaron → hablara, dijeron → dijera, tuvieron → tuviera.',
    'Окончания: -ara/-aras/-ara/-áramos/-arais/-aran (comiera, comieras…). Нерегулярные идут от сильного прошедшего: fuera, tuviera, pudiera, quisiera, hiciera, viniera.',
    'Фраза-визитка: Si yo fuera tú… — Если бы я был тобой… (Ser → fuera — самая частая форма испанского языка в советах).',
    'Como si + imperfecto de subjuntivo: Habla como si fuera el jefe — Он говорит, как будто бы он начальник.',
  ] },
  88: { points: [
    'Нереальное условие: Si + imperfecto de subjuntivo → condicional: Si tuviera tiempo, viajaría — Если бы было время, я бы поехал.',
    'Контраст с реальным (A2 урок 77): Si tengo tiempo, viajaré — Если будет время, поеду (реальный план). Tuviera — времени НЕТ, это мечта.',
    'Вторая часть — condicional из урока 77: viajaría, comería, sería. Первая — всегда imperfecto de subjuntivo (никогда не будущее!).',
    'Тема урока — мечты: sueño (мечта), riqueza (богатство), pobreza (бедность): Si tuviéramos más dinero… — Если бы у нас было больше денег…',
  ] },
  89: { points: [
    'Aunque — «хотя / даже если»: хотя факт → обычное время (Aunque llueve, salgo — Хотя идёт дождь, я выхожу); хотя только предполагается → subjuntivo (Aunque llueva, salgo — Даже если дождь пойдёт, я выйду).',
    'A pesar de + существительное: A pesar de la lluvia, salimos — Несмотря на дождь, мы вышли. A pesar de que + фраза: a pesar de que llueve.',
    'Sin embargo — «тем не менее»: строит контраст между предложениями: Quiero ir; sin embargo, no tengo tiempo.',
    'Разговорные связки: por supuesto — конечно, por ejemplo — например.',
  ] },
  90: { points: [
    'por — причина, обмен, «благодаря»: Gracias por tu ayuda — Спасибо за помощь; pagué por el pan — заплатил за хлеб; por eso — поэтому.',
    'para — цель, адресат, «для»: Este regalo es para ti — Этот подарок для тебя; estudio para aprender — учу, чтобы научиться.',
    'Быстрая проверка: «за что/почему» → por; «для кого/зачем» → para.',
    'Para que + subjuntivo — «чтобы» (цель о другом человеке): Te lo doy para que lo leas — Я даю тебе это, чтобы ты прочитал. Если лицо одно — para + инфинитив: Voy para comer.',
  ] },
  91: { points: [
    'Три времени как существительные: el pasado — прошлое, el presente — настоящее, el futuro — будущее: El pasado no vuelve — Прошлое не возвращается.',
    'época — пора, эпоха: en mi época — в моё время; siglo — век: el siglo pasado — в прошлом веке; década — десятилетие.',
    'destino — судьба (и «пункт назначения» в путешествиях): ¿Cuál es su destino? — Какой пункт назначения?',
    'Слова работают во всех временах курса: el futuro es incierto — будущее неопределённо.',
  ] },
  92: { points: [
    'Мнение: En mi opinión… — По моему мнению…; ¿Qué te parece? — Как тебе кажется? (parecer — казаться: Me parece bien — Мне кажется, хорошо).',
    'Согласие: Estoy de acuerdo — Я согласен (с estar!); No estoy de acuerdo — не согласен. De acuerdo con alguien — согласен с кем-то.',
    'Discutir — чаще «обсуждать», чем «ссориться»: Discutimos el precio — Мы обсуждаем цену. Спор с эмоциями — pelear (урок 102).',
    'La opinión — мнение; dar mi opinión — высказать своё мнение.',
  ] },
  93: { points: [
    'Собеседование: la entrevista de trabajo — собеседование; el currículum — резюме; la experiencia — опыт: Tengo cinco años de experiencia.',
    'Должность: el puesto — должность, рабочее место; el contrato — договор: Firmar un contrato — Подписать договор.',
    'Три стороны найма: contratar — нанимать (начальник нанимает), despedir — увольнять (уволить кого-то), renunciar — уволиться самому (по своему желанию).',
    'el candidato — кандидат; capacitado — квалифицированный (в Лат. Ам. часто calificado).',
  ] },
  94: { points: [
    'Аренда: el alquiler — аренда, квартплата: El alquiler es caro — Аренда дорогая. Кто сдаёт — el casero, кто снимает — el inquilino.',
    'Соседи и шум: el vecino — сосед; el ruido — шум: El vecino hace ruido — Сосед шумит; quejarse del ruido — жаловаться на шум (урок 96).',
    'Me mudo — Я переезжаю (mudarse); la mudanza — переезд (событие и процесс): La mudanza es el sábado — Переезд в субботу.',
    'El piso — этаж: en el segundo piso — на втором этаже. Прилагательные: ruidoso — шумный, silencioso — тихий.',
  ] },
  95: { points: [
    'ahorrar — копить и экономить: Quiero ahorrar dinero — Я хочу копить деньги; ahorrar tiempo — экономить время. Существительное: el ahorro — экономия, накопления.',
    'La factura — квитанция, счёт за услуги (за свет, за воду); el presupuesto — бюджет: Mi presupuesto es pequeño — Мой бюджет маленький.',
    'Invertir en… — вкладывать во что-то: invertir en un negocio — вложиться в дело; чередование как в querer: invierto — invertimos.',
    'La cuenta bancaria — банковский счёт (у кафе счёт — la cuenta из урока 39).',
  ] },
  96: { points: [
    'El carro está roto — Машина сломана: roto — «сломанный», причастие romper с estar. La avería — поломка; la reparación — ремонт.',
    'El taller — мастерская: Llevo el carro al taller — Везу машину в мастерскую. arreglar — починить: ¿Puedes arreglar la nevera?',
    'Жалоба: quejarse DE algo — жаловаться НА что-то: Me quejo del ruido — Я жалуюсь на шум.',
    'La herramienta — инструмент (мн.ч. herramientas — «инструменты, инструменталы»).',
  ] },
  97: { points: [
    'La salud — здоровье (с estar нельзя: La salud es importante): estar sano — быть здоровым (о человеке), la comida sana — здоровая еда.',
    'На приёме: el síntoma — симптом; el análisis — анализ (un análisis de sangre — анализ крови); la vacuna — прививка; el médico me recetó una medicina — врач выписал лекарство.',
    'Неотложка: la urgencia: Voy a urgencias — Я иду в неотложку.',
    'Выздороветь: curarse: Ya me curé — Я уже вылечился (curar без -se — лечить кого-то).',
  ] },
  98: { points: [
    'Бронь: la reserva — бронь; reservar — бронировать: reservar una mesa / un vuelo — бронировать столик / рейс.',
    'Граница и таможня: la frontera — граница; cruzar la frontera — пересекать границу (c → qu в прошлом: crucé); la aduana — таможня.',
    'El alojamiento — жильё, ночлег (любое: отель, хостел, квартира); la excursión — экскурсия.',
    'Все существительные-места дают русские падежи в фразах: на таможне, на границе, на экскурсии.',
  ] },
  99: { points: [
    'Гроза: la tormenta — гроза; el trueno — гром; el relámpago — молния. Логика погоды из урока 38 продолжается: Llega una tormenta — Приближается гроза.',
    'Сезон Кубы: el huracán — ураган (июнь–ноябрь); la alerta — тревога, оповещение: alerta de huracán — штормовое предупреждение.',
    'Последствия: la inundación — наводнение; la sequía — засуха; el daño — ущерб; el temblor — толчок (землетрясение).',
    'evacuar — эвакуировать(ся): Evacuaron la zona — Зону эвакуировали.',
  ] },
  100: { points: [
    'На заправке: No hay gasolina — Нет бензина. Права: la licencia (по-русски только мн.ч. — «права»): ¿Tienes licencia?',
    'Авария: el accidente — авария, несчастный случай; chocar con… — столкнуться с…: Chocó con el carro — Он столкнулся с машиной.',
    'Колесо: la llanta (Лат. Ам.) / el neumático — шина. el señal? Нет — LA señal — знак, сигнал (знаки дорожные — las señales).',
    'Парковка: estacionar (Лат. Ам. часто parquear): No puedes parquear aquí — Нельзя парковаться здесь. La velocidad — скорость.',
  ] },
  101: { points: [
    'Все эмоции урока — с tener: Tengo celos — Я ревную (по-испански только мн.ч.!); Tengo vergüenza — Мне стыдно (Me da vergüenza — мне стыдно за…).',
    'Положительные: la confianza — доверие; el orgullo — гордость; la esperanza — надежда: Tengo esperanza — У меня есть надежда.',
    'Тяжёлые: la envidia — зависть; el alivio — облегчение: ¡Qué alivio! — Какое облегчение!',
    'Слова дружат с subjuntivo урока 83: Me alegra que…, Tengo miedo de que….',
  ] },
  102: { points: [
    'Свадьба: la boda — свадьба: La boda es en junio — Свадьба в июне. el anillo — кольцо; el beso — поцелуй (besar — целовать, урок 64).',
    'Ссора: la pelea — ссора, драка: Tuvimos una pelea — У нас была ссора. el divorcio — развод; el compromiso — обязательство, помолвка.',
    'Телефон и переписка: bloquear — заблокировать: Bloqueé su número — Я заблокировал его номер; enviar — отправить: enviar un mensaje.',
    'enviar спрягается с ударением: envío — я отправляю, pero «отправить» — enviar без ударения.',
  ] },
  103: { points: [
    'Характер через ser: Es muy responsable — Он очень ответственный; Es generoso — Он щедрый; Es terco — Он упрямый.',
    'Поведение: puntual — пунктуальный (Siempre llega puntual — всегда приходит вовремя); cuidadoso — осторожный; valiente — смелый.',
    'Люди: sincero — искренний; humilde — скромный; tímido — застенчивый; amable — добрый, любезный (muy amable — очень любезно, в ответ на услугу).',
    'maduro — зрелый (и «спелый» о фруктах): Es muy maduro para su edad — Он очень зрелый для своего возраста.',
  ] },
  104: { points: [
    'Скучать (Лат. Ам.): extrañar + a + человек: Extraño a mi familia — Я скучаю по семье. В Испании — echar de menos.',
    'Беспокоиться: preocuparse → но чаще безлично: Me preocupa el examen — Меня беспокоит экзамен («проявление» глагола preocupar).',
    'Злиться: enfadarse (Исп.) / enojarse (Лат. Ам., урок 62 — enojado): No te enfades — Не сердись.',
    'Влюбиться: enamorarse: Se enamoraron — Они влюбились; enamorado de… — влюблённый в… (урок 62). Веселиться: divertirse: ¡Diviértete! — Веселись! Осмелиться: atreverse a….',
  ] },
  105: { points: [
    '¡Buena suerte! — Удачи! la suerte — удача; tener suerte — быть везучим. El éxito — успех; tener éxito — иметь успех. El fracaso — неудача; fracasar — провалиться.',
    'La oportunidad — возможность, шанс: Es una buena oportunidad — Это хорошая возможность. El riesgo — риск: Es un riesgo — Это риск; arriesgar — рисковать.',
    'Lograr — добиться, суметь: Logró su meta — Он достиг своей цели (meta — цель).',
    'Пары успеха: éxito ↔ fracaso, lograr ↔ fracasar.',
  ] },
  106: { points: [
    'Язык офиса: la ley — закон (Es la ley — Таков закон); el permiso — разрешение (Con permiso — с разрешения); la multa — штраф: Me pusieron una multa — Мне выписали штраф.',
    'Документы: el formulario — бланк, анета; la firma — подпись; firmar — подписать: Firma aquí — Подпишите здесь.',
    'Официальные глаголы: solicitar — подать заявку (сolicitud); tramitar — оформить ( tramitar un pasaporte); exigir — требовать (exijo — g→j).',
    'Запрет: prohibir — запрещать: Prohibido fumar — Курить запрещено (причастие запрещения — Prohibido).',
  ] },
  107: { points: [
    'Новости: la noticia — новость (мн.ч. las noticias — новости как выпуск); el periódico — газета; la prensa — пресса; la revista — журнал.',
    'Эфир: el canal — канал; el programa — программа, шоу. Реклама: el anuncio — объявление, реклама.',
    'Глаголы: anunciar — объявлять; publicar — публиковать: Publicó una foto — Он опубликовал фото (c → qu в прошлом: publiqué).',
    'Ver las noticias — смотреть новости; leer el periódico — читать газету.',
  ] },
  108: { points: [
    'Среда: la basura — мусор; reciclar — перерабатывать (сортировать): Reciclamos la basura; la contaminación — загрязнение; la energía — энергия.',
    'Общество: el desempleo — безработица; el derecho — право (los derechos humanos — права человека); el ciudadano — гражданин; el gobierno — правительство.',
    'Votar — голосовать: votamos en las elecciones — мы голосуем на выборах.',
    'El gobierno decidió — Правительство решило (decidir — решить, урок 109).',
  ] },
  109: { points: [
    'Выбор и решение: elegir — выбирать (e→i: elijo — eligió); decidir — решить (на что-то): Decidí irme — Я решил уйти; resolver — решать (задачу, проблему): Resolvimos el problema.',
    'Достать: conseguir — достать, добывать: Conseguí el boleto — Я достал билет (e→i: consigo — consiguió).',
    'Предложение и поддержка: proponer — предлагать (как poner: propongo — propuse); apoyar — поддерживать: Te apoyo — Я тебя поддерживаю.',
    'Принять или отклонить: aceptar — принимать (принял); rechazar — отклонять: Rechazó la oferta — Он отклонил предложение.',
  ] },
  110: { points: [
    'Обещание и признание: prometer — обещать (Te prometo que sí); admitir — признавать: Admitió su error; negar — отрицать (Lo niego — Я это отрицаю; g→gu в прошлом: negué).',
    'Советы: recomendar — рекомендовать (чередование как в recordar: recomiendo); sugerir — подсказывать (sugiero).',
    'Осторожность: evitar — избегать: Evito el tráfico — Я избегаю пробок; lamentar — сожалеть (официально-вежливо: Lamento mucho…).',
    'Настаивать: insistir EN algo: Insistió en pagar — Он настоял на том, чтобы заплатить.',
  ] },
  111: { points: [
    'Язык диалога: mencionar — упоминать: Mencionó un problema; explicar — объяснять: Explícame otra vez (c→qu в прошлом: expliqué).',
    'Перевод: traducir — переводить (спрягается как decir: traduzco — tradujo): Traduzco del español — Я перевожу с испанского.',
    'Болтовня: charlar — болтать: Charlamos un rato — Мы поболтали немного; conversar — беседовать (более спокойно, с con).',
    'Уверенность: asegurar — утверждать, заверять: Aseguró que estaba bien; confirmar — подтверждать: Confirmo la reserva.',
  ] },
  112: { points: [
    'Оценки через ser: Es útil — Это полезно; Es necesario — Это необходимо; Es posible — Это возможно; Es imposible — Это невозможно.',
    'Порядок: ordenado — аккуратный, организованный; desordenado — неаккуратный: Mi cuarto está ordenado — Моя комната аккуратна.',
    'Вежливость: cortés — вежливый (мн.ч. corteses); conveniente — удобный, подходящий: Es conveniente para mí.',
    'Полезные связки: es necesario que + subjuntivo — необходимо, чтобы… (урок 84).',
  ] },
  113: { points: [
    'Решения: la decisión — решение: Tomé una decisión — Я принял решение; la solución — решение (выход): No hay solución.',
    'Совет и желание: el consejo — совет: Dame un consejo — Дай мне совет; el deseo — желание: ¡Con mis mejores deseos!',
    'Мелочи быта: el cambio — и «перемена», и «сдача» (¿Tiene cambio? — У вас есть сдача?); la disculpa — извинение; el aumento — повышение (el aumento del sueldo — повышение зарплаты).',
    'El error — ошибка: Cometí un error — Я допустил ошибку.',
  ] },
  114: { points: [
    'Вход и выход: la entrada — вход (и билет!); la salida — выход: La salida es por aquí — Выход здесь.',
    'В городе: la parada — остановка (la parada del guagua — остановка автобуса); el camino — путь, дорога; la zona — зона, район.',
    'Расстояние и направление: la distancia — расстояние; la dirección — адрес и направление: ¿Cuál es tu dirección? — Какой твой адрес?',
    'Дружит с por/para (урок 90): camino al trabajo — по дороге на работу.',
  ] },
  115: { points: [
    'Большинство и меньшинство: la mayoría — большинство (ед.ч. по-испански!); la minoría — меньшинство: La mayoría está de acuerdo — Большинство согласно.',
    'Остальное: el resto — остальное, остальные: El resto viene mañana — Остальные придут завтра.',
    'Количество разговорно: un montón de… — куча…: un montón de gente — куча народу; una serie de… — ряд…: una serie de problemas.',
    'La población — население; la banda — музыкальная группа (одна из opcий для «группа»).',
  ] },
  116: { points: [
    'На дороге: el tráfico — движение (на дорогах): Hay mucho tráfico — Много движения; el atasco — пробка: Estamos en un atasco — Мы стоим в пробке.',
    'Деньги города: la tarifa — тариф; el descuento — скидка: Hay un descuento — Есть скидка; la propina — чаевые (по-русски только мн.ч.): Dejé una propina.',
    'Парковка: el aparcamiento — парковка (в Лат. Ам. часто el parqueo).',
    'El peatón — пешеход (мн.ч. peatones): Los peatones cruzan aquí — Пешеходы переходят здесь.',
  ] },
  117: { points: [
    'Косвенная речь: чужие слова пересказываются формой прошлого. «Estoy cansado» → Dijo que estaba cansado — Он сказал, что он устал (present → imperfecto!).',
    'Формула сдвига на шаг назад: present → imperfecto (soy → era), indefinido/perfecto → тот же indefinido (vine → vino (пришёл)), futuro → condicional (vendré → vendría).',
    'Русский проще: «сказал, что + прошедшее» работает почти всегда: Dijo que no tenía tiempo — Он сказал, что у него нет времени.',
    'Вместо dijo — любые глаголы речи урока 111: Aseguró que estaba bien; me preguntó que (спросил).',
  ] },
  118: { points: [
    'Косвенный да/нет-вопрос: si — «ли»: ¿Tienes tiempo? → Me preguntó si tenía tiempo — Он спросил меня, есть ли у меня время.',
    'Косвенный вопрос со словом: ¿Dónde vives? → Me preguntó dónde vivía — Он спросил меня, где я живу.',
    'Ответ на si-вопрос: Dijo que sí / Dijo que no — Он сказал, что да / что нет.',
    'Ключ к пониманию: и вопрос, и ответ в косвенной речи стоят в прошлом — «сдвиг на шаг назад» урока 117.',
  ] },
  119: { points: [
    'Цели: la meta — цель: Mi meta es viajar — Моя цель — путешествовать; el objetivo — цель, задача; el proyecto — проект; el plan — план: ¿Cuál es el plan?',
    'Мечта о будущем = subjuntivo урока 82–84: Espero que el proyecto funcione — Надеюсь, проект заработает.',
    'Перфект в subjuntivo (итог B1): Ojalá haya llegado — Дай бог, он уже приехал (haya + причастие).',
    'Metas и plans любят глаголы урока 109: lograr la meta — достичь цели; cumplir el plan — выполнить план.',
  ] },
  120: { points: [
    'Безличный пассив: кто делает — неважно. Формула: se + глагол в 3-м лице: Se habla español aquí — Здесь говорят по-испански.',
    'Согласование с подлежащим: Se vende casa — Продаётся дом (один); Se venden carros — Продаются машины (несколько).',
    'Объявления: Se alquila apartamento — Сдаётся квартира; Se busca cocinero — Ищется повар; Se necesita ayuda — Нужна помощь.',
    'По-русски — «безлично»: «продаётся», «говорят», «ищется». Подлежащего-человека в испанской фразе нет и по-русски не появляется.',
  ] },  // =========================================================
  // УРОВЕНЬ B2 (121–160): перфектные формы haber, коннекторы,
  // глаголы с предлогами, se accidental, идиомы, аргументация
  // =========================================================
  121: { points: [
    'Condicional compuesto: habría + причастие — то, что случилось бы РАНЬШЕ, если бы всё сложилось иначе: Yo habría terminado el informe — Я бы уже закончил отчёт.',
    'Механика как в perfecto (he trabajado), но haber в condicional: habría, habrías, habría, habríamos, habrían. Причастие не меняется: habría hablado, habrían hablado.',
    'Русский перевод — «бы» + совершенный вид: habría terminado — «закончил бы (уже)»; «habría hablado» — «поговорил бы».',
    'Часто в паре с условием прошлого (урок 122): Si hubiera tenido tiempo, habría viajado.',
  ] },
  122: { points: [
    'Нереальное условие в ПРОШЛОМ: Si + hubiera + причастие → habría + причастие: Si hubiera tenido tiempo, habría viajado — Если бы у меня было время, я бы поехал.',
    'Два шага назад: обе части о прошлом, которого не было. Не было времени — и не поехал.',
    'Сравни с уроком 88: Si tuviera tiempo, viajaría — о НАСТОЯЩЕМ («если бы сейчас было»); Si hubiera tenido…, habría viajado — о ПРОШЛОМ.',
    'По-русски обе части — «если бы + прошедшее» и «бы» + совершенный вид: не различают глубину, испанская форма точнее.',
  ] },
  123: { points: [
    'Futuro perfecto: habré + причастие — действие будет ЗАВЕРШЕНО к моменту: Para el viernes habré terminado todo — К пятнице я закончу всё.',
    'haber в futuro: habré, habrás, habrá, habremos, habrán. Причастие неизменно.',
    'Маркеры момента: para el viernes (к пятнице), antes de las ocho (до восьми), cuando llegues (когда придёшь).',
    'По-русски — просто совершенное будущее: «закончу», «уеду». Испанская форма добавляет «к сроку».',
  ] },
  124: { points: [
    'Догадка о прошлом: habré/habrán + причастие = «наверное, уже…»: Seguramente habrá llegado — Наверное, он уже приехал.',
    'Это НЕ будущее: «он приехал» — так я предполагаю, глядя на пустой дом. Habrán perdido el tren — Наверное, они опоздали на поезд.',
    'Seguramente — скорее всего; al parecer — по-видимому (урок 157).',
    'По-русски: «наверное, уже + прошедшее». Испанская догадка звучит уверенно — это её шутка: ¡Ya habrás oído esta historia!',
  ] },
  125: { points: [
    'Коннекторы рассуждения: Además — кроме того, к тому же (добавляем аргумент); por lo tanto — следовательно (вывод).',
    'No obstante — тем не менее (книжный синоним sin embargo, урок 89): No obstante, seguiré — Тем не менее я продолжу.',
    'Каждый коннектор стоит в НАЧАЛЕ предложения и отделяется запятой: Además, es barato — К тому же это дёшево.',
    'Эти слова делают речь взрослой: без них монолог — список предложений, с ними — рассуждение.',
  ] },
  126: { points: [
    'Поясняем сказанное: es decir — то есть (нейтрально); o sea — то есть, иначе говоря (разговорно): O sea, que no vendrá — То есть он не придёт.',
    'De todos modos — в любом случае (что бы ни случилось): De todos modos, gracias — В любом случае, спасибо.',
    'Es decir вводит перефразирование: Mañana, es decir, el sábado — Завтра, то есть в субботу.',
    'o sea часто слышится в разговоре как «ну то есть»: O sea, ¿me explicas otra vez? — То есть ты мне ещё раз объяснишь?',
  ] },
  127: { points: [
    'Глагол просит СВОЙ предлог — как в русском «зависеть ОТ», «доверять КОМУ»: depender DE — Depende de ti — Зависит от тебя.',
    'confiar EN — доверять: Confío en ti — Я тебе доверяю. recurrir A — обращаться (за помощью): Recurro a mi familia.',
    'Предлог нельзя выбрать по-русски и перевести: учим глагол СРАЗУ с предлогом, как одно слово: «depender de», «confiar en».',
    'После предлога — существительное или глагол-существительное: Depende del tiempo — Зависит от погоды.',
  ] },
  128: { points: [
    'Возвратные с предлогами: ocuparse DE — заниматься: Me ocupo de los niños — Я занимаюсь детьми.',
    'casarse CON — жениться/выходить замуж НА: Se casa con María — Он женится на Марии.',
    'soñar CON — мечтать О, видеть во сне: Sueño con viajar — Мечтаю путешествовать; Soñé contigo — Ты мне приснился.',
    'Все три — «свой предлог»: смена лица не меняет его: Me ocupo del problema; Se casan en junio.',
  ] },
  129: { points: [
    'Причины и следствия: la causa — причина (почему случилось); el motivo — мотив (для чего); la consecuencia — следствие, последствие.',
    'Como consecuencia… — Как следствие… (вывод о последствиях); ¿Cuál es el motivo? — Какая причина? (для чего ты это сделал).',
    'Относительные с предлогом: el motivo POR EL QUE… — причина, ПО КОТОРОЙ…: Este es el motivo por el que llamé — Вот причина, по которой я позвонил.',
    'Предлог + el que / la que: la casa EN LA QUE vivo — дом, В КОТОРОМ я живу. Предлог остаётся перед que.',
  ] },
  130: { points: [
    'Ni siquiera — даже не (усиление отрицания): Ni siquiera me llamó — Он даже не позвонил.',
    'Apenas — едва, почти не (уже с урока 26): Apenas duermo — Я почти не сплю.',
    'Desgraciadamente — к сожалению: Desgraciadamente, no puedo — К сожалению, я не могу. Felizmente — к счастью.',
    'Двойное отрицание усиливает: No llamó ni siquiera una vez — Не позвонил даже один раз.',
  ] },
  131: { points: [
    'Карьера: el ascenso — повышение: Recibí un ascenso — Я получил повышение; la jubilación — пенсия, выход на пенсию.',
    'la huelga — забастовка: Están en huelga — Они бастуют.',
    'dimitir — уволиться по своему решению (dimitió с í): Dimitió del puesto — Он сам ушёл с должности.',
    'reunirse — собираться: La familia se reúne en diciembre — Семья собирается в декабре.',
  ] },
  132: { points: [
    'Бизнес: el acuerdo — соглашение, договор: Llegamos a un acuerdo — Мы пришли к соглашению. Estar de acuerdo — быть согласным (урок 92) — та же основа.',
    'el trato — сделка: Cerramos el trato — Мы закрыли сделку. También: buen trato — хорошее обращение.',
    'negociar — вести переговоры, обговаривать: Negociamos el precio — Мы обговариваем цену (negocié — с é).',
    'rentable — прибыльный: El negocio es rentable — Бизнес прибыльный. la inversión — вложение, инвестиция.',
  ] },
  133: { points: [
    'Деньги в долг: el préstamo — заём, кредит: Pedir un préstamo — Взять кредит (pedir — просить).',
    'la deuda — долг: Tengo muchas deudas — У меня много долгов. la hipoteca — ипотека.',
    'interés — false friend: el interés del préstamo — ПРОЦЕНТ по кредиту; me interesa — мне интересно. Одно слово — два смысла.',
    'prestar — давать взаймы: Presto mi carro — Я даю машину взаймы. Библиотека presta libros — выдаёт книги.',
  ] },
  134: { points: [
    'Происшествия: el incendio — пожар: Hubo un incendio — Был пожар. Los bomberos apagan el fuego — Пожарные тушат огонь.',
    'el robo — кража: Denuncié el robo — Я заявил о краже. el ladrón — вор.',
    'robar — красть, грабить: Robaron mi teléfono — У меня украли телефон.',
    'arrestar — арестовывать; escapar — убегать, сбегать: El ladrón escapó — Вор сбежал.',
  ] },
  135: { points: [
    'las elecciones — выборы: Las elecciones son en abril — Выборы в апреле. По-русски всегда мн.ч.',
    'el voto — голос, голосование: Mi voto es secreto — Мой голос тайный. Votar — голосовать (урок 108).',
    'la campaña — кампания: la campaña electoral — избирательная кампания. la democracia — демократия.',
    'gobernar — управлять, править (boot-глагол: gobierna): El presidente gobierna el país — Президент управляет страной.',
  ] },
  136: { points: [
    'contaminar — загрязнять: Las fábricas contaminan el agua — Заводы загрязняют воду (el agua — ж.р. с артиклем el!).',
    'proteger — защищать (yo protejo, protegió): Protejo la naturaleza — Я защищаю природу.',
    'las especies en peligro — виды в опасности; los recursos naturales — природные ресурсы; el cambio climático — изменение климата.',
    'sostenible — устойчивый (экологически): el desarrollo sostenible — устойчивое развитие.',
  ] },
  137: { points: [
    'Aprobar — сдать (экзамен), одобрить (boot: aprueba): Aprobé el examen — Я сдал экзамен. Antónimo: suspender — завалить.',
    'Suspender ещё значит «отменять»: suspender el vuelo — отменить рейс.',
    'la beca — стипендия: Tengo una beca — У меня стипендия. la carrera — специальность (и «карьера»): Estudio la carrera de medicina.',
    'el título — диплом (и «название»); la nota — оценка: Saqué una buena nota — Получил хорошую оценку.',
  ] },
  138: { points: [
    'descargar — скачивать: Descargo la aplicación — Я скачиваю приложение. (cargar — загружать, «весить»).',
    'actualizar — обновлять: Actualizo la aplicación — Я обновляю приложение (actualicé — c→z).',
    'la contraseña — пароль: Cambiar la contraseña — Сменить пароль. el dispositivo — устройство; la pantalla — экран.',
    'copiar — копировать, списывать: Copio la tarea — Я списываю задание (и копирую файл — одинаково).',
  ] },
  139: { points: [
    'la obra — произведение: Una obra de arte — Произведение искусства (так же: las obras — стройка, работы).',
    'la exposición — выставка: Voy a la exposición — Иду на выставку. el escenario — сцена (в театре).',
    'actuar — выступать: La banda actúa hoy — Группа выступает сегодня. la actuación — выступление: La actuación fue genial.',
    'la actriz — актриса, el actor — актёр. el público — публика, зрители: El público aplaude — Публика аплодирует.',
  ] },
  140: { points: [
    'el empate — ничья: El partido terminó en empate — Матч закончился ничьей (от empatar — свести вничью).',
    'el árbitro — арбитр, судья (на поле). Судья в суде — el juez (урок 142): разные слова!',
    'el campeonato — чемпионат. la vuelta — круг (и «прогулка»): Dar una vuelta — Прогуляться.',
    'entrenar — тренировать(ся): Entreno todos los días — Я тренируюсь каждый день (el entrenador — тренер).',
  ] },
  141: { points: [
    'freír — жарить, особый глагол: yo frío, tú fríes, nosotros freímos; прошедшее frió (ударная í), причастие freído.',
    'frito — жареный (прилагательное): Huevo frito — Яичница. Различай: frío — холодный (без ударения на -o).',
    'crudo — сырой: La carne está cruda — Мясо сырое. sabroso — вкусный, сдобный; picante — острый.',
    'el vinagre — уксус; las especias — специи (pimienta — перец, уже в A1–A2).',
  ] },
  142: { points: [
    'el delito — преступление: Cometió un delito — Он совершил преступление (cometer — совершать).',
    'el juez — судья, М.Р. (la jueza — женщина-судья): ловушка для русского уха — «судья» звучит по-женски, а слово мужское.',
    'la prisión — тюрьма: Está en la prisión — Он в тюрьме. el culpable — виновный; el testigo — свидетель.',
    'condenar — приговорить, осудить: El juez lo condenó a cinco años — Судья его приговорил к пяти годам.',
  ] },
  143: { points: [
    'el visado — виза: Necesito un visado — Мне нужна виза (в Латаме чаще la visa).',
    'la residencia — вид на жительство: la tarjeta de residencia — карта резидента. residir — проживать: Resido en La Habana.',
    'el extranjero — заграница (иностранец): Vivo en el extranjero — Я живу за границей; un extranjero — иностранец.',
    'el trámite — оформление, процедура: Los trámites del visado — Оформление визы (скучно, но нужно).',
  ] },
  144: { points: [
    'criticar — критиковать (critiqué): Criticó mi decisión — Он раскритиковал моё решение.',
    'defender — защищать, отстаивать (boot: defiende): Defiendo mi opinión — Я отстаиваю своё мнение.',
    'reconocer — признавать И узнавать (reconozco): Reconozco mi error — Признаю ошибку; Reconozco su voz — Узнаю голос.',
    'advertir — предупреждать (advierte, advirtió): Te advierto del peligro — Предупреждаю об опасности (advirtió с í!).',
  ] },
  145: { points: [
    'reducir — сокращать (reduzco, reduje): Reduzco el gasto — Я сокращаю расходы. Сильное прошедшее как у -ucir: reduje.',
    'mejorar ↔ empeorar — улучшать ↔ ухудшать: El servicio mejoró — Сервис улучшился; La situación empeora — Ситуация ухудшается.',
    'ocurrir — происходить (yo ocurro): ¿Qué ocurre? — Что происходит? Happen — безлично.',
    'surgir — возникать (surjo): Surgió un problema — Возникла проблема (внезапно, само).',
  ] },
  146: { points: [
    'complejo ↔ sencillo — сложный ↔ простой: Un problema complejo, una explicación sencilla.',
    'fiable — надёжный (от fiar — доверять): Un carro fiable — Надёжная машина.',
    'conocido ↔ desconocido — известный ↔ неизвестный (и «знакомый/незнакомый»). grave — серьёзный, тяжёлый: Un error grave.',
    'preciso — точный (и «необходимый»): Un dato preciso; detallado — подробный: Una explicación detallada.',
  ] },
  147: { points: [
    'ventaja ↔ desventaja — плюс/преимущество ↔ минус/недостаток: Las ventajas y desventajas — Плюсы и минусы.',
    'el propósito — намерение, цель: Con el propósito de ayudar — С целью помочь.',
    'el efecto — эффект, воздействие: El efecto del clima — Влияние климата; en efecto — действительно.',
    'la influencia — влияние; el enfoque — подход, фокус: Un nuevo enfoque — Новый подход; el ámbito — сфера: En el ámbito laboral — в работе.',
  ] },
  148: { points: [
    'la angustia — тоска, тревога (глубже preocupación): La angustia de la espera — Тоска ожидания.',
    'el asombro — удивление: Con asombro — С удивлением (от asombrarse — удивляться).',
    'la ternura — нежность; el cariño — привязанность, нежность: Con cariño — с нежностью (подпись).',
    'el rencor — обида, злоба (долго не уходит): Sin rencor — Без обиды. la soledad — одиночество; el desprecio — пренебрежение.',
  ] },
  149: { points: [
    'atento — внимательный К ЛЮДЯМ (услужливый): Es muy atento con los clientes.',
    'atrevido — дерзкий, смелый: Una pregunta atrevida — Дерзкий вопрос. ambicioso — амбициозный.',
    'hipócrita — лицемерный (не меняется по родам): Es una persona hipócrita.',
    'sensible — чувствительный (НЕ «разумный»! разумный — sensato): Un tema sensible. honesto — честный; severo — строгий.',
  ] },
  150: { points: [
    'el consumo — потребление: El consumo de energía — Потребление энергии (consumir — потреблять).',
    'la desigualdad — неравенство: La desigualdad social — Социальное неравенство.',
    'el beneficio — польза, прибыль: El beneficio del negocio — прибыль бизнеса.',
    'la carga — нагрузка, груз: La carga de trabajo — Рабочая нагрузка. el impuesto — налог: Los impuestos suben — Налоги растут.',
  ] },
  151: { points: [
    'Se accidental: действие «случилось само», вины не видно: Se me olvidaron las llaves — Ключи «забылись» (я забыл — но нечаянно).',
    'Формула: se + косвенное местоимение (me/te/le/nos…) + глагол + подлежащее-вещь: Se me olvidó el cumpleaños — Я забыл про день рождения.',
    'Число глагола — по вещи: Se me olvida la contraseña (пароль) — Se me olvidan las contraseñas (пароли).',
    'По-русски — обычное «я забыл»: испанская форма добавляет «само собой» — лёгкое оправдание.',
  ] },
  152: { points: [
    'Se dice que… — «Говорят, что…»: источник не назван — говорят вообще, все: Se dice que va a llover.',
    'Это пассив урока 120 в роли молвы: Se dice que el gobierno va a subir los impuestos — Говорят, правительство поднимет налоги.',
    'Варианты: dicen que… (говорят, что — без se), se cree que… — считается, что.',
    'По-русски тоже безлично: «говорят». Подлежащего нет ни там, ни там.',
  ] },
  153: { points: [
    'Aunque sea — «хотя бы»: соглашаюсь на минимум: Iré aunque sea por una hora — Пойду, хотя бы на час.',
    'sea — subjuntivo от ser (урок 81): «даже если это БУДЕТ всего лишь час» — желание с усилием.',
    'То же с другими глаголами: aunque sea tarde — хотя бы поздно; aunque sea un poco — хотя бы чуть-чуть.',
    'Сравни с aunque (урок 89): Aunque llueve, salgo — хотя идёт дождь (факт); aunque sea por una hora — хотя бы на час (уступка минимуму).',
  ] },
  154: { points: [
    'Pluscuamperfecto de subjuntivo: hubiera + причастие — действие ещё РАНЬШЕ нереального: Si hubiera sabido la verdad, habría dicho algo.',
    'Структура: Si hubiera + причастие → habría + причастие. Обе части о прошлом, но часть с hubiera — ещё раньше.',
    'hubiera/hubieras/hubiera/hubiéramos/hubieran — imperfecto de subjuntivo от haber (урок 87).',
    'По-русски обе части одинаково: «если бы знал — сказал бы». Испанская форма точна, как документ.',
  ] },
  155: { points: [
    'meter la pata — «вставить лапу» = сел в лужу, сказал неловкость: Metí la pata delante del jefe — Я сел в лужу перед начальником.',
    'echar de menos — скучать (Испания): Echo de menos a mi familia — Скучаю по семье. В Латаме — extrañar (урок 104).',
    'dar igual — быть всё равно: Me da igual — Мне всё равно (дословно: «делает равным»).',
    'Идиомы не переводятся слово в слово: учим целиком, как вежливость — по-русски «сесть в лужу» тоже не про лужу.',
  ] },
  156: { points: [
    'darse cuenta DE — осознать, заметить: No me di cuenta del error — Я не заметил ошибки (di cuenta — прошедшее от dar).',
    'echar a perder — испортить: La lluvia echó a perder el viaje — Дождь испортил поездку.',
    'tomar el pelo — «тянуть за волос» = разыгрывать, дурачить: ¡Me tomas el pelo! — Ты меня разыгрываешь!',
    'Возвратные идиомы меняются по лицам: Te diste cuenta — Ты заметил; Me tomas — ты меня….',
  ] },
  157: { points: [
    'Косвенная речь III: будущее → condicional (сдвиг на шаг назад, урок 117 продолжается): «vendré» → Dijo que VENDRÍA — сказал, что придёт.',
    'Сдвиг: present → imperfecto (soy → era), futuro → condicional (vendrá → vendría), perfecto → pluscuamperfecto (he ido → había ido).',
    'Al parecer, — по-видимому: Al parecer, todo salió bien — По-видимому, всё прошло хорошо.',
    'el discurso — речь, выступление: Dio un discurso — Он произнёс речь (косвенная речь любит чужие слова).',
  ] },
  158: { points: [
    'Аргументация: Por un lado…, por otro lado… — С одной стороны…, с другой стороны…',
    'Порядок: por un lado + аргумент ЗА, por otro lado + аргумент ПРОТИВ, потом вывод (por lo tanto, урок 125).',
    'el argumento — аргумент (и «сюжет» фильма): Un buen argumento — Хороший аргумент.',
    'Связки делают спор честным: обе стороны услышаны — так спорят по-испански взрослые.',
  ] },
  159: { points: [
    'Ojalá + hubiera + причастие — сожаление о прошлом: Ojalá hubiera estudiado antes — Хоть бы я учился раньше!',
    'Это урок 81+154 вместе: ojalá (дай бог) + плюсcuamperfecto (уже не изменить) = «дай бог, было бы…» о том, чего не вернуть.',
    'По-русски: «хоть бы… раньше», «жаль, что не…»: Ojalá hubiera viajado con ellos — Жаль, что не поехал с ними.',
    'Сравни с уроком 119: Ojalá haya llegado — Надеюсь, приехал (ещё можно исправить) ↔ Ojalá hubiera llegado — уже не изменить.',
  ] },
  160: { points: [
    'el logro — достижение: Cada logro cuenta — Каждое достижение важно (от lograr — достигать, урок 105).',
    'el recuerdo — воспоминание (и «сувенир»): Un buen recuerdo — Хорошее воспоминание. recordar — помнить.',
    'la amistad — дружба (от amigo): La amistad es importante.',
    '¡Felicidades por tu logro! — Поздравляю с твоим достижением! (por — причина, урок 90). Курс B2 пройден — ¡Felicidades!',
  ] },
}

/** Все номера уроков с теорией */
export function theoryOf(lesson: number): LessonTheory | undefined {
  return LESSON_THEORY[lesson]
}
