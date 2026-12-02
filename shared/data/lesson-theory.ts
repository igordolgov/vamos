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
    'Числа 0–10 и сколько: ¿Cuántos años tienes? — согласование: cuántos с мн.ч.',
    'cuál = «какой/который»: ¿Cuál es tu nombre?',
    'С числительным 2+ существительное во мн.ч.: dos libros.',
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
    'Транспорт: «идти на автобусе» = ir en bus, ir en coche — en, не «a».',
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
    'Мой день: levantarse (вставать), ducharse (душиться), acostarse (ложиться).',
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
}

/** Все номера уроков с теорией */
export function theoryOf(lesson: number): LessonTheory | undefined {
  return LESSON_THEORY[lesson]
}
