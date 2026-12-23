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
}

/** Все номера уроков с теорией */
export function theoryOf(lesson: number): LessonTheory | undefined {
  return LESSON_THEORY[lesson]
}
