// ============================================================
// shared/data/curriculum.ts — порядок изучения слов.
//
// Уроки собраны не по частям речи, а по частотности и разговорной
// полезности: сначала местоимения и ser/estar, на 3-м уроке —
// вопросительные слова (сразу можно спрашивать «¿Qué es?»,
// «¿Dónde está?», «¿Cómo estás?»), затем глаголы, семьи, числа,
// время — и дальше тематические блоки по убыванию частотности.
//
// Этот файл — единственный источник порядка уроков: index.ts
// назначает словам lesson по этим спискам и проверяет полноту.
// ============================================================

/** Слова каждого урока, в порядке изучения (индекс + 1 = номер урока) */
export const LESSON_WORDS: string[][] = [
  // 1. Местоимения + ser/estar: кто делает и «быть» + первые
  // приветствия — с них начинается реальный разговор
  [
    'p-yo', 'p-tu', 'p-usted', 'p-el', 'p-ella', 'p-nosotros', 'p-ustedes', 'p-ellos', 'p-ellas',
    'v-ser', 'v-estar', 'adv-no',
    'cstr-hola', 'cstr-buenos-dias', 'cstr-gracias', 'cstr-por-favor', 'cstr-adios',
  ],
  // 2. Артикли и количество + первые существительные: «Es un libro» —
  // сборка фраз работает со второго урока (P4, аудит: урок 1–2 без фраз).
  // casa/mesa — дом, libro/llave — вещи: переносим из уроков 13/15,
  // остальные слова этих уроков остаются на месте
  [
    'd-el', 'd-la', 'd-los', 'd-las', 'd-un', 'd-una', 'd-unos', 'd-unas', 'd-mucho', 'd-poco',
    'n-casa', 'n-mesa', 'n-libro', 'n-llave',
  ],
  // 3. Первые вопросы + оценки + вежливость: ¿Qué es? ¿Dónde está? — Muy bien
  [
    'qw-que', 'qw-quien', 'qw-donde', 'qw-como', 'qw-cuando', 'qw-por-que',
    'adv-muy', 'adv-tambien', 'adv-bien', 'adv-mal',
    'cstr-buenas-tardes', 'cstr-buenas-noches', 'cstr-hasta-luego', 'cstr-perdon',
    'cstr-disculpe', 'cstr-de-nada', 'cstr-lo-siento', 'cstr-mucho-gusto', 'cstr-salud',
  ],
  // 4. Базовые глаголы
  [
    'v-hablar', 'v-comer', 'v-vivir', 'v-trabajar', 'v-estudiar', 'v-aprender', 'v-leer', 'v-escribir',
  ],
  // 5. Слова-связки и числа 0–10: y, o, pero + cero — diez.
  // Числа раньше на 7 уроков (P5, аудит A1–A2): цены, время и возраст
  // («dos cafés», «Tengo treinta años») доступны с первых занятий —
  // практическая польза с первого спринта, то, чего ждёт аудитория
  [
    'c-y', 'c-o', 'c-pero', 'c-porque', 'c-que', 'c-si', 'c-cuando', 'c-aunque', 'c-entonces',
    'num-cero', 'num-uno', 'num-dos', 'num-tres', 'num-cuatro', 'num-cinco', 'num-seis',
    'num-siete', 'num-ocho', 'num-nueve', 'num-diez',
  ],
  // 6. Ключевые глаголы
  [
    'v-tener', 'v-hacer', 'v-ir', 'v-poder', 'v-querer', 'v-saber', 'v-ver', 'v-dar',
  ],
  // 7. «Мне нравится» и конструкции: Me gusta..., Hay..., Voy a..., Tengo que...
  [
    'v-gustar', 'p-me', 'p-te', 'p-le', 'p-les', 'p-nos',
    'cstr-hay', 'cstr-hay-que', 'cstr-ir-a', 'cstr-tener-que',
  ],
  // 8. Семья
  [
    'n-padre', 'n-madre', 'n-hijo', 'n-hija', 'n-hermano', 'n-hermana', 'n-familia',
    'n-amigo', 'n-amiga', 'n-nino', 'n-nina',
  ],
  // 9. Притяжательные и указательные: mi hermano, este libro
  [
    'p-mi', 'p-tu-pos', 'p-su', 'p-nuestro', 'p-este', 'p-ese',
  ],
  // 10. Люди и профессии
  [
    'n-hombre', 'n-mujer', 'n-persona', 'n-senor', 'n-maestro', 'n-maestra', 'n-medico', 'n-medica', 'n-estudiante',
  ],
  // 11. Время: hoy, mañana, hace dos años
  [
    'n-dia', 'n-noche', 'n-manana', 'n-tarde', 'n-ano', 'n-mes', 'n-semana',
    'n-hora', 'n-minuto', 'n-tiempo', 'n-momento', 'n-vida',
  ],
  // 12. «Сколько» и «который»: ¿Cuántos años tienes?
  // (числа 0–10 переехали в урок 5 — P5; 11–100 — урок 34)
  [
    'qw-cuanto', 'qw-cual',
  ],
  // 13. Дом (casa/mesa переехали в урок 2 — P4: первые существительные)
  [
    'n-cuarto', 'n-cocina', 'n-silla', 'n-puerta', 'n-ventana', 'n-cama', 'n-bano',
  ],
  // 14. Места в городе
  [
    'n-escuela', 'n-trabajo', 'n-ciudad', 'n-calle', 'n-tienda', 'n-restaurante', 'n-mercado',
    'n-parque', 'n-playa', 'n-hotel', 'n-banco', 'n-hospital',
  ],
  // 15. Вещи I (libro/llave переехали в урок 2 — P4: первые существительные)
  [
    'n-telefono', 'n-computadora', 'n-dinero', 'n-reloj',
    'n-ropa', 'n-camisa', 'n-zapato', 'n-bolsa',
  ],
  // 16. Вещи II
  [
    'n-pelicula', 'n-musica', 'n-cancion', 'n-foto', 'n-regalo', 'n-carta',
    'n-papel', 'n-lapiz', 'n-pluma', 'n-carro',
  ],
  // 17. Прилагательные I: Eres alto
  [
    'a-bueno', 'a-malo', 'a-grande', 'a-pequeno', 'a-nuevo', 'a-viejo', 'a-joven',
    'a-bonito', 'a-feo', 'a-alto', 'a-bajo',
  ],
  // 18. Состояния (с estar)
  [
    'a-cansado', 'a-contento', 'a-triste', 'a-feliz', 'a-enfermo', 'a-ocupado',
    'a-libre', 'a-tranquilo', 'a-caliente', 'a-frio',
  ],
  // 19. Прилагательные II
  [
    'a-facil', 'a-dificil', 'a-importante', 'a-interesante', 'a-rapido', 'a-lento',
    'a-caro', 'a-barato', 'a-limpio', 'a-sucio',
  ],
  // 20. Цвета и вкусы
  [
    'a-blanco', 'a-negro', 'a-rojo', 'a-verde', 'a-azul', 'a-amarillo',
    'a-gris', 'a-marron', 'a-rosa', 'a-morado', 'a-anaranjado',
    'a-rico', 'a-pobre', 'a-famoso', 'a-dulce', 'a-delicioso',
  ],
  // 21. Еда и напитки I
  [
    'n-agua', 'n-comida', 'n-pan', 'n-leche', 'n-queso', 'n-huevo', 'n-carne',
    'n-pollo', 'n-pescado', 'n-arroz', 'n-fruta',
  ],
  // 22. Еда и напитки II
  [
    'n-manzana', 'n-platano', 'n-tomate', 'n-cafe', 'n-cerveza', 'n-jugo', 'n-vino', 'n-azucar', 'n-sal',
  ],
  // 23. Предлоги: ¿De dónde eres? Voy a la escuela
  [
    'prep-a', 'prep-de', 'prep-en', 'prep-con', 'prep-para', 'prep-por', 'prep-sin',
    'prep-sobre', 'prep-entre', 'prep-desde', 'prep-hasta',
    // слитые местоимения с con: Ven conmigo — Иди со мной (теория урока)
    'p-conmigo', 'p-contigo',
  ],
  // 24. Предлоги-фразы
  [
    'prep-antes-de', 'prep-despues-de', 'prep-cerca-de', 'prep-lejos-de',
  ],
  // 25. Наречия места и времени
  [
    'adv-aqui', 'adv-alli', 'adv-ahora', 'adv-hoy', 'adv-manana', 'adv-ayer',
    'adv-siempre', 'adv-nunca', 'adv-tampoco',
  ],
  // 26. Наречия II
  [
    'adv-ya', 'adv-todavia', 'adv-casi', 'adv-apenas', 'adv-juntos', 'adv-despacio',
    'adv-rapido', 'adv-temprano', 'adv-tarde', 'adv-mas',
  ],
  // 27. Глаголы II
  [
    'v-beber', 'v-abrir', 'v-cerrar', 'v-empezar', 'v-terminar', 'v-entender',
    'v-recordar', 'v-ayudar', 'v-necesitar', 'v-buscar', 'v-esperar',
  ],
  // 28. Глаголы III
  [
    'v-usar', 'v-llevar', 'v-dejar', 'v-pasar', 'v-creer', 'v-pensar',
    'v-llegar', 'v-salir', 'v-volver', 'v-pagar', 'v-llamar',
  ],
  // 29. Неправильные глаголы
  [
    'v-decir', 'v-venir', 'v-poner', 'v-dormir', 'v-pedir', 'v-seguir', 'v-conocer',
  ],
  // 30. Дополнения и неопределённые: lo veo, algo, nada
  [
    'p-lo', 'p-la', 'p-los', 'p-las', 'p-algo', 'p-nada', 'p-alguien', 'p-nadie', 'p-todo',
  ],
  // 31. Абстрактные понятия
  [
    'n-mundo', 'n-amor', 'n-problema', 'n-pregunta', 'n-respuesta', 'n-palabra', 'n-nombre',
    'n-cosa', 'n-lugar', 'n-parte', 'n-manera', 'n-razon', 'n-verdad', 'n-idea', 'n-historia',
  ],
  // 32. Конструкции II и языки: ¿Hablas español?
  [
    'cstr-acabar-de', 'cstr-hace-tiempo', 'cstr-estar-gerundio',
    'n-espanol', 'n-ruso', 'n-ingles',
  ],
  // 33. Спасательные фразы: попросить и остановить — dame, dime, mira, oye, espera;
  // те же просьбы на «вы» (deme, dígame, mire, oiga, espere);
  // бытовые просьбы: prender/apagar (включи/выключи) + luz
  // (televisión уже в уроке 61 — шаблон «включи/выключи» доберёт её сам)
  [
    'cstr-dame', 'cstr-dime', 'cstr-mira', 'cstr-oye', 'cstr-espera',
    'cstr-deme', 'cstr-digame', 'cstr-mire', 'cstr-oiga', 'cstr-espere',
    'v-prender', 'v-apagar', 'n-luz',
  ],
  // 34. Числа 11–100: 21–29 — одно слово (veintidós), дальше десяток + y + единица
  [
    'num-once', 'num-doce', 'num-trece', 'num-catorce', 'num-quince',
    'num-dieciseis', 'num-diecisiete', 'num-dieciocho', 'num-diecinueve',
    'num-veinte', 'num-veintiuno', 'num-veintidos', 'num-veintitres', 'num-veinticuatro',
    'num-veinticinco', 'num-veintiseis', 'num-veintisiete', 'num-veintiocho', 'num-veintinueve',
    'num-treinta', 'num-cuarenta', 'num-cincuenta', 'num-sesenta', 'num-setenta',
    'num-ochenta', 'num-noventa', 'num-cien',
  ],
  // 35. Дни недели: el lunes = в понедельник, los lunes = по понедельникам
  [
    'n-lunes', 'n-martes', 'n-miercoles', 'n-jueves', 'n-viernes', 'n-sabado', 'n-domingo',
  ],
  // 36. Месяцы и день рождения: en mayo = в мае
  [
    'n-enero', 'n-febrero', 'n-marzo', 'n-abril', 'n-mayo', 'n-junio',
    'n-julio', 'n-agosto', 'n-septiembre', 'n-octubre', 'n-noviembre', 'n-diciembre',
    'n-cumpleanos',
  ],
  // 37. Цены: ¿Cuánto cuesta? — Cuesta veinte pesos
  [
    'v-costar', 'n-peso', 'n-dolar',
  ],
  // 38. Погода: ¿Qué tiempo hace? — Hace frío, llueve, está nublado
  [
    'n-clima', 'n-calor', 'n-frio', 'n-sol', 'n-viento', 'n-fresco',
    'n-lluvia', 'n-nieve', 'n-nube', 'n-grado',
    'v-llover', 'v-nevar',
    'a-nublado', 'a-despejado',
  ],
  // 39. В кафе и магазине: Quiero un café, ¿Tiene…?, La cuenta por favor
  // (сам заказ — еда/напитки из прошлых уроков: café, agua, pan…)
  // + вежливые формы P4: ¿Podría pagar? / ¿Me trae la cuenta?
  [
    'n-cuenta', 'n-menu',
    'cstr-podria-pagar', 'cstr-trae-cuenta',
  ],

  // ============================================================
  // УРОВЕНЬ A2 (уроки 40–47) — включается переключателем «A2»
  // на странице уроков. Прошедшее время (indefinido), сравнения,
  // тело и здоровье, транспорт, одежда, большие числа.
  // ============================================================

  // 40. Прошедшее I: estuve/fui + маркеры времени — Anoche estuve en casa,
  // La semana pasada trabajé (маркеры — одна плитка: «la semana pasada»)
  [
    'adv-anoche', 'adv-semana-pasada', 'adv-mes-pasado', 'adv-ano-pasado',
    'v-caminar', 'v-descansar',
  ],
  // 41. Прошедшее II: правильные глаголы — trabajé, comí, compró pan,
  // Leí el libro; новые действия дня
  [
    'v-comprar', 'v-cocinar', 'v-limpiar', 'v-bailar', 'v-cantar',
    'v-correr', 'v-nadar', 'v-ganar', 'v-perder',
  ],
  // 42. Прошедшее III: неправильные — tuve/hice/pude/quise/dije/vine,
  // jugué (g→gu), traje, oyó; Tuve un problema, Hice la tarea
  [
    'v-jugar', 'v-traer', 'v-oir', 'n-tarea', 'n-juego', 'n-ayuda',
  ],
  // 43. Сравнения: más caro que, mejor/peor — El café es más caro que el té,
  // El libro es mejor que la película
  [
    'adv-menos', 'a-mejor', 'a-peor', 'a-corto', 'a-largo', 'a-fuerte', 'a-debil',
  ],
  // 44. Тело и здоровье: Me duele la cabeza, Tengo fiebre,
  // Voy a la farmacia — части тела (класс body: только «Me duele…»)
  [
    'n-cabeza', 'n-garganta', 'n-estomago', 'n-espalda', 'n-ojo', 'n-mano',
    'n-pie', 'n-diente', 'n-pierna', 'n-dolor', 'n-fiebre', 'n-medicina',
    'n-farmacia', 'n-dentista',
  ],
  // 45. Транспорт и поездки: Voy en guagua, ¿Cuánto cuesta el boleto? —
  // транспорт (класс transport), поездки и билеты
  [
    'n-bus', 'n-tren', 'n-avion', 'n-bicicleta', 'n-moto', 'n-boleto',
    'n-estacion', 'n-aeropuerto', 'v-viajar',
  ],
  // 46. Одежда: Llevo una camiseta nueva, ¿Puedo probar el vestido?
  [
    'n-camiseta', 'n-pantalon', 'n-vestido', 'n-chaqueta', 'n-abrigo',
    'n-sombrero', 'n-talla', 'v-probar',
  ],
  // 47. Большие числа и цены: doscientos… mil — El boleto costó
  // quinientos pesos, ¿Cuánto costó?
  [
    'num-doscientos', 'num-trescientos', 'num-cuatrocientos', 'num-quinientos',
    'num-seiscientos', 'num-setecientos', 'num-ochocientos', 'num-novecientos',
    'num-mil', 'num-millon',
  ],

  // ============================================================
  // УРОВЕНЬ A2, ВОЛНА 2 (уроки 48–50) — возвратные глаголы
  // (мой день), Pretérito imperfecto, Futuro simple.
  // Грамматика учится на глаголах прошлых уроков (формы imp/fut),
  // новые слова — маркеры времени и сами возвратные глаголы.
  // ============================================================

  // 48. Мой день: возвратные глаголы — Me levanto a las siete,
  // Me ducho por la mañana, ¿A qué hora te acuestas?
  // + возвратные с частью тела: Me cepillo los dientes (артикль вместо «мои»)
  [
    'v-levantarse', 'v-despertarse', 'v-ducharse', 'v-afeitarse',
    'v-maquillarse', 'v-acostarse',
    'v-cepillarse', 'v-lavarse',
    'adv-por-manana', 'adv-por-tarde', 'adv-por-noche',
  ],
  // 49. Прошедшее (imperfecto): привычное и повторявшееся —
  // Antes yo trabajaba, Normalmente dormía bien (маркеры habitual)
  [
    'adv-antes', 'adv-normalmente', 'adv-todos-los-dias',
  ],
  // 50. Будущее (futuro simple): неправильные основы tendré/haré/saldré,
  // правильные comeré/vivirás — Mañana yo trabajaré, Esta noche comeré pizza
  [
    'adv-esta-noche', 'adv-pronto',
  ],

  // ============================================================
  // УРОВЕНЬ A2, ВОЛНА 3 (уроки 51–67): расширение словаря до
  // полного покрытия A1–A2. Грамматика уже изучена (уроки 40–50) —
  // новая лексика сразу работает во всех временах и шаблонах.
  // ============================================================

  // 51. Семья II: бабушка и дедушка, дяди и тёти, парень/жених
  [
    'n-abuelo', 'n-abuela', 'n-tio', 'n-tia', 'n-primo', 'n-prima', 'n-esposo', 'n-esposa',
    'n-marido', 'n-novio', 'n-novia', 'n-nieto', 'n-nieta', 'n-sobrino', 'n-sobrina', 'n-gente', 'n-pareja', 'n-bebe',
  ],
  // 52. Животные и птицы: домашние и дикие — Tengo un perro, Veo un gato,
  // el gallo поёт, la lagartija бегает по стене
  [
    'n-perro', 'n-gato', 'n-pajaro', 'n-caballo', 'n-vaca', 'n-cerdo', 'n-oveja', 'n-pez',
    'n-oso', 'n-leon', 'n-raton', 'n-tortuga', 'n-gallina', 'n-mono', 'n-conejo', 'n-serpiente', 'n-lobo',
    'n-gallo', 'n-pato', 'n-paloma', 'n-loro', 'n-cabra', 'n-lagartija',
  ],
  // 53. Природа: Voy al mar, Está en el bosque
  [
    'n-arbol', 'n-flor', 'n-mar', 'n-montana', 'n-rio', 'n-lago', 'n-bosque',
    'n-cielo', 'n-luna', 'n-estrella', 'n-campo', 'n-planta', 'n-isla',
  ],
  // 54. Еда и напитки II: фрукты, овощи, приёмы пищи — Me gusta el pastel
  [
    'n-naranja', 'n-limon', 'n-fresa', 'n-papa', 'n-cebolla', 'n-lechuga', 'n-zanahoria',
    'n-sopa', 'n-ensalada', 'n-pastel', 'n-helado', 'n-chocolate', 'n-mantequilla',
    'n-aceite', 'n-pimienta', 'n-te', 'n-refresco', 'n-galleta', 'n-jamon', 'n-tortilla',
    'n-desayuno', 'n-almuerzo', 'n-cena', 'n-maiz', 'n-frijol',
  ],
  // 55. Дом и кухня: посуда и техника — La nevera está limpia
  [
    'n-sala', 'n-jardin', 'n-pared', 'n-suelo', 'n-nevera', 'n-horno', 'n-plato', 'n-vaso',
    'n-taza', 'n-cuchara', 'n-tenedor', 'n-cuchillo', 'n-toalla', 'n-jabon', 'n-espejo',
    'n-lampara', 'n-sofa', 'n-escalera', 'n-garaje', 'n-alfombra', 'n-apartamento', 'n-estufa',
  ],
  // 56. Город II и направления: Girar a la derecha, Todo recto
  [
    'n-museo', 'n-iglesia', 'n-biblioteca', 'n-oficina', 'n-fabrica', 'n-correo', 'n-plaza',
    'n-supermercado', 'n-bar', 'n-cine', 'n-teatro', 'n-puente', 'n-gasolinera',
    'adv-derecha', 'adv-izquierda', 'adv-recto', 'n-esquina', 'n-semaforo',
    'adv-arriba', 'adv-abajo', 'adv-delante', 'adv-detras', 'adv-enfrente', 'adv-quizas',
  ],
  // 57. Профессии II: El cocinero trabaja en el restaurante
  [
    'n-cocinero', 'n-camarero', 'n-policia', 'n-ingeniero', 'n-abogado', 'n-enfermera',
    'n-vendedor', 'n-taxista', 'n-conductor', 'n-jefe', 'n-empleado', 'n-peluquero', 'n-dueno',
  ],
  // 58. Тело II и здоровье II: Me duele el cuello, Tengo gripe
  [
    'n-boca', 'n-nariz', 'n-oreja', 'n-pelo', 'n-cara', 'n-dedo', 'n-brazo', 'n-cuello',
    'n-rodilla', 'n-hombro', 'n-corazon', 'n-piel', 'n-labio', 'n-unna', 'n-sheka',
    'n-resfriado', 'n-tos', 'n-gripe', 'n-pastilla', 'n-receta', 'n-cita', 'n-jarabe', 'n-aspirina',
  ],
  // 59. Транспорт II и поездки: Taxi, metro, maleta, pasaporte
  [
    'n-taxi', 'n-metro', 'n-camion', 'n-barco', 'n-maleta', 'n-mapa', 'n-pasaporte', 'n-vuelo',
  ],
  // 60. Одежда II: Necesito una bufanda, Los calcetines son nuevos
  [
    'n-falda', 'n-blusa', 'n-sueter', 'n-calcetin', 'n-cinturon', 'n-bota', 'n-pijama',
    'n-lentes', 'n-guante', 'n-bufanda', 'n-bolsillo', 'n-boton',
  ],
  // 61. Спорт и отдых: Me gusta el fútbol, Vamos al concierto
  [
    'n-futbol', 'n-deporte', 'n-partido', 'n-equipo', 'n-concierto', 'n-fiesta', 'n-baile',
    'n-guitarra', 'n-piano', 'n-paseo', 'n-vacaciones', 'n-juguete', 'n-radio', 'n-television', 'n-camara',
  ],
  // 62. Эмоции и характер: Está enojado, Es muy simpático
  [
    'a-enojado', 'a-nervioso', 'a-simpatico', 'a-antipatico', 'a-serio', 'a-listo',
    'a-inteligente', 'a-guapo', 'a-gordo', 'a-delgado', 'a-casado', 'a-soltero',
    'a-aburrido', 'a-sorprendido', 'a-enamorado', 'a-lleno', 'a-vacio', 'a-abierto',
    'a-cerrado', 'a-comodo', 'a-peligroso', 'a-seco', 'a-mojado', 'a-pesado', 'a-ligero', 'a-tonto',
  ],
  // 63. Глаголы IV: escuchar, mirar, manejar, tomar…
  [
    'v-escuchar', 'v-mirar', 'v-preguntar', 'v-responder', 'v-manejar', 'v-vender', 'v-gastar',
    'v-amar', 'v-odiar', 'v-lavar', 'v-cepillar', 'v-visitar', 'v-entrar', 'v-servir',
    'v-deber', 'v-tomar',
  ],
  // 64. Глаголы V: olvidar, enseñar, dibujar, reír…
  [
    'v-olvidar', 'v-ensenar', 'v-dibujar', 'v-pintar', 'v-pasear', 'v-regresar', 'v-llorar',
    'v-gritar', 'v-invitar', 'v-ofrecer', 'v-cambiar', 'v-reir', 'v-sonreir', 'v-besar', 'v-abrazar', 'v-alquilar',
  ],
  // 65. Школа, работа и связь: examen, empresa, mensaje, internet
  [
    'n-cuaderno', 'n-mochila', 'n-clase', 'n-leccion', 'n-examen', 'n-universidad',
    'n-empresa', 'n-sueldo', 'n-colega', 'n-precio', 'n-tarjeta', 'n-moneda',
    'n-internet', 'n-mensaje', 'n-pagina', 'n-reunion', 'n-efectivo', 'n-video',
  ],
  // 66. Порядковые и время II: primero, mediodía, madrugada
  [
    'a-primero', 'a-segundo', 'a-tercero', 'a-ultimo', 'a-medio',
    'n-mediodia', 'n-madrugada', 'n-fin', 'n-principio', 'n-mitad',
  ],
  // 67. Страны и национальности: ¿De dónde eres? — Soy de México
  [
    'n-pais', 'n-mexico', 'n-espana', 'n-estados-unidos', 'n-colombia', 'n-argentina',
    'n-cuba', 'n-peru', 'n-chile', 'n-rusia',
    'n-mexicano', 'n-colombiano', 'n-argentino', 'n-cubano', 'n-peruano', 'n-americano',
    'n-nacionalidad', 'n-ruso-nac',
  ],

  // ============================================================
  // УРОВЕНЬ A2, ВОЛНА 3, ПРОДОЛЖЕНИЕ (уроки 68–73): «то, что нужно
  // говорить на Кубе» — насекомые, фрукты и viandas, морская еда,
  // посуда, покупки. Классы автоматически попадают в пулы движка;
  // курируемые списки — в collocations.ts (TENER, FOOD_DRINK).
  // ============================================================

  // 68. Насекомые: комар кусает, таракан бегает — repelente!
  [
    'n-mosca', 'n-mosquito', 'n-abeja', 'n-mariposa', 'n-arana', 'n-hormiga', 'n-cucaracha',
  ],
  // 69. Фрукты Кубы: mango, piña, papaya (lechosa), mamey — ¡Está dulce!
  [
    'n-mango', 'n-pina', 'n-papaya', 'n-guayaba', 'n-mamey', 'n-aguacate', 'n-sandia', 'n-uva',
  ],
  // 70. Овощи, viandas и продукты: юка/маланга/батат — гарниры Кубы;
  // чеснок/лук — база софрито; чёрная фасоль уже в уроке 54
  [
    'n-ajo', 'n-pepino', 'n-repollo', 'n-pimiento', 'n-calabaza',
    'n-yuca', 'n-malanga', 'n-boniato',
    'n-garbanzo', 'n-lenteja', 'n-salchicha', 'n-caramelo', 'n-miel', 'n-batido',
  ],
  // 71. Рыба и морепродукты: langosta — главное блюдо кубинских ресторанов;
  // pez — живая рыба (урок 52), здесь — на тарелке
  [
    'n-langosta', 'n-camaron', 'n-cangrejo', 'n-pulpo', 'n-calamar', 'n-caracol',
    'n-atun', 'n-sardina',
  ],
  // 72. Посуда и кухня Кубы: la olla a presión — сердце кубинской кухни,
  // pilón — ступка для чеснока
  [
    'n-olla', 'n-sarten', 'n-colador', 'n-botella', 'n-jarra', 'n-copa', 'n-servilleta', 'n-pilon',
  ],
  // 73. За покупками на Кубе: бодега по карточкам (la libreta), агрорынок;
  // меры рынка — media libra de carne, una docena de huevos
  [
    'n-bodega', 'n-panaderia', 'n-agromercado', 'n-carniceria', 'n-docena', 'n-libra', 'n-kilo',
  ],

  // ============================================================
  // УРОВЕНЬ A2, ВОЛНА 3, ЗАВЕРШЕНИЕ (урок 74): pretérito perfecto
  // compuesto (he comido) — «недавнее» прошедшее с маркерами
  // hoy / ya / esta semana. Грамматика учится на глаголах прошлых
  // уроков (haber + participio, причастие считается в es.ts)
  // ============================================================

  // 74. Прошедшее: недавнее (perfecto compuesto) — Hoy he comido,
  // Ya he visto la película; маркеры недавнего прошлого
  [
    'adv-esta-semana', 'adv-esta-manana',
  ],

  // ============================================================
  // УРОВЕНЬ A2, ГРАММАТИЧЕСКАЯ ВОЛНА 4 (урок 75): контраст двух
  // прошедших — indefinido vs imperfecto. Самая частая ошибка
  // русскоговорящих (вид глагола мапится неточно), поэтому —
  // отдельный урок БЕЗ новых глаголов: контраст тренируется на
  // уже известных действиях. Новые слова — только маркеры:
  // de niño (imperfecto, «в детстве») и mientras (фон, «пока»);
  // cuando — союз урока 5 (22) — тоже работает в оси фона.
  // ============================================================

  // 75. Два прошедших: фон (imperfecto) + эпизод (indefinido) —
  // Mientras yo trabajaba, ella llegó — Пока я работал, она приехала;
  // De niño yo jugaba — В детстве я играл; Antes… ahora — до/теперь
  [
    'adv-de-nino', 'c-mientras',
  ],

  // ============================================================
  // УРОВЕНЬ A2, ГРАММАТИЧЕСКАЯ ВОЛНА 5 (уроки 76–78): систематизация
  // грамматики на уже знакомом материале. 76 — чередование корня
  // («правило сапога»): e→ie / o→ue / e→i меняются только под
  // ударением, nosotros сохраняет основу. 77 — condicional:
  // «мягкая» модальность podría / me gustaría / debería. 78 —
  // imperativo II: запреты «наоборот» и приглашение «vamos a».
  // ============================================================

  // 76. Чередование корня (boot verbs): prefiero (e→ie), encuentro,
  // cuento (o→ue), almuerzo (o→ue). Паттерн уже известен по
  // quiero/puedo/cierro/duermo/pido — урок собирает его в правило
  [
    'v-preferir', 'v-encontrar', 'v-contar', 'v-almorzar',
  ],

  // 77. Condicional: вежливая просьба, желание и совет через «бы» —
  // ¿Podrías ayudarme? (не мог бы ты помочь?), Me gustaría viajar
  // (хотел бы путешествовать), Deberías descansar (следовало бы отдохнуть)
  [
    'cstr-podria', 'cstr-me-gustaria', 'cstr-deberia',
  ],

  // ============================================================
  // УРОВЕНЬ A2, ГРАММАТИЧЕСКАЯ ВОЛНА 5, ЗАВЕРШЕНИЕ (урок 78):
  // imperativo II — запреты и приглашение. Формы запретов (impNeg)
  // уже хранятся у глаголов урока 33 (hables, comas, vengas) —
  // урок собирает их в правило «наоборот»: -ar → -es, -er/-ir → -as.
  // Приглашение «vamos a + инфинитив» — форма «мы» конструкции
  // ir a (урок 7) с новой коммуникативной задачей: «Давай…»
  // ============================================================

  // 78. Imperativo II: запреты и «давай» — No hables tan rápido
  // (не говори так быстро — главная фраза выживания ученика),
  // No hables así (не говори так), Vamos a comer (давай поедим)
  [
    'adv-tan-rapido', 'adv-asi', 'cstr-vamos-a',
  ],

  // ============================================================
  // УРОВЕНЬ A2, ГРАММАТИЧЕСКАЯ ВОЛНА 6 (урок 79): imperativo III —
  // приглашение с направлением. «vamos a» урока 78 принимает
  // МЕСТО вместо инфинитива: Vamos al cine — «Давай в кино».
  // Контракция a + el = al видна на живых местах курса (уроки 9/56),
  // русское направление («в кино», «на пляж», «домой») уже хранится
  // в ruCases.a — новая лексика минимальна: el centro и гейт.
  // Вторая половина урока — вежливый запрет: usted-формы
  // Imperativo I (урок 33: hable, coma) в задаче запрета урока 78 —
  // «No hable tan rápido, por favor» (impU у глаголов уже хранится)
  // ============================================================

  // 79. Imperativo III: «vamos a» с местом и вежливый запрет —
  // Vamos al cine (давай в кино), ¿Vamos a la playa? (давай на пляж?),
  // Vamos a casa (давай домой — без артикля); No hable tan rápido,
  // por favor (не говорите так быстро, пожалуйста — «вы»-версия
  // фразы урока 78; у usted утверждение и запрет — одна форма)
  [
    'cstr-vamos-place', 'n-centro',
  ],

  // ============================================================
  // УРОВЕНЬ A2, ГРАММАТИЧЕСКАЯ ВОЛНА 7 (урок 80): три прошедших —
  // выбор времени по маркеру. Система прошедших замыкается:
  // perfecto (74), indefinido (40–42) и imperfecto (49) собираются
  // в одно правило — отрезок НЕ закрыт к моменту речи (hoy, esta
  // semana) → he trabajado; отрезок закрыт (ayer, la semana pasada)
  // → trabajé; фон и привычка (antes, de niño) → trabajaba.
  // Русский вид не различает («работал» — и там и там): выбор
  // делает МАРКЕР, не перевод. Новых глаголов нет: контраст
  // тренируется на уже известных действиях, новые слова — только
  // маркеры (el otro día — закрытый, но недавний период; todavía
  // no — «ещё не», результат налицо отсутствует)
  // ============================================================

  // 80. Три прошедших: выбор по маркеру — Esta semana he descansado,
  // ayer trabajé (маркер решает время); Todavía no he comido
  // (ещё не — ответ на «¿Ya has comido?» и «Vamos a comer?»);
  // el otro día — на днях (закрытый период → indefinido)
  [
    'adv-otro-dia', 'adv-todavia-no',
  ],

  // ============================================================
  // УРОВЕНЬ B1 (уроки 81–120) — включается переключателем «B1»
  // на странице уроков. Грамматическое ядро — subjuntivo
  // (уроки 81–88), коннекторы и por/para (89–90), затем
  // тематическая лексика порогового уровня (91–118) и финал:
  // косвенная речь, цели и пассив «se» (117–120).
  // Грамматика учится на глаголах прошлых уроков; subjunctive
  // формы нерегулярных глаголов хранятся в es.ts (SUBJ_IRREGULAR),
  // у правильных вычисляются по форме «yo» (es.subjunctiveOf).
  // ============================================================

  // 81. Presente de subjuntivo — образование: от формы «yo» убираем
  // -o и меняем гласную: hablo → hable, como → coma, vivo → viva;
  // tengo → tenga, hago → haga, vengo → venga, conozco → conozca
  [
    'adv-ojala',
  ],
  // 82. Quiero que…: subjuntivo после желания и приказа —
  // Quiero que me llames, Espero que vengas, Necesito que me ayudes
  [
    'cstr-quiere-que', 'cstr-espero-que', 'cstr-necesito-que',
  ],
  // 83. Me alegra que…: subjuntivo после эмоций —
  // Me alegra que hayas venido, Siento que estés enfermo;
  // miedo — «Tengo miedo de que llueva»
  [
    'cstr-me-alegra-que', 'cstr-siento-que', 'cstr-me-molesta-que', 'n-miedo',
  ],
  // 84. Dudo que…: subjuntivo после сомнения —
  // Dudo que sea verdad, No creo que llueva, Es posible que tenga razón;
  // seguro — «estar seguro de que» (уверен, что…)
  [
    'cstr-dudo-que', 'cstr-no-creo-que', 'cstr-es-posible-que',
    'a-seguro', 'n-posibilidad',
  ],
  // 85. Cuando + subjuntivo: будущее после «когда» —
  // Cuando llegues, hablamos; En cuanto tenga tiempo; Antes de que salgas
  [
    'adv-en-cuanto', 'cstr-antes-de-que',
  ],
  // 86. Busco alguien que…: относительные с subjuntivo —
  // Busco un vecino que hable ruso; профессии для поиска
  [
    'n-secretario', 'n-traductor', 'n-contador', 'n-programador',
  ],
  // 87. Imperfecto de subjuntivo — hablara/hablase; Si yo fuera tú…
  // (основа — из indefinido: hablaron → hablara, dijeron → dijera)
  [
    'cstr-como-si',
  ],
  // 88. Si + imperfecto de subjuntivo — Si tuviera tiempo, viajaría
  // («если бы… то бы»); мечта и богатство как темы нереального
  [
    'n-sueno', 'n-riqueza', 'n-pobreza',
  ],
  // 89. Хотя и вопреки — aunque + subj/ind, a pesar de, sin embargo;
  // разговорные связки por supuesto, por ejemplo
  [
    'cstr-a-pesar-de', 'adv-sin-embargo', 'adv-por-supuesto', 'adv-por-ejemplo',
  ],
  // 90. Por и para — причина (por) vs цель/адресат (para):
  // Gracias por todo, Este regalo es para ti, por eso, para que
  [
    'adv-por-eso', 'cstr-para-que', 'cstr-gracias-por',
  ],

  // --- B1, лексическая волна (91–116): темы порогового уровня ---

  // 91. Прошлое, настоящее, будущее — три времени одним взглядом:
  // el pasado, el presente, el futuro + época, siglo, década, destino
  [
    'n-pasado', 'n-presente', 'n-futuro', 'n-epoca', 'n-siglo', 'n-decada', 'n-destino',
  ],
  // 92. Мнение и согласие — En mi opinión, Estoy de acuerdo,
  // ¿Qué te parece?; discutir — и обсуждать, и спорить
  [
    'v-parecer', 'n-opinion', 'v-discutir', 'cstr-de-acuerdo',
  ],
  // 93. Работа: собеседование — entrevista, currículum, contrato,
  // puesto, experiencia; contratar/despedir/renunciar — три стороны найма
  [
    'n-entrevista', 'n-curriculum', 'n-contrato', 'n-puesto', 'n-experiencia',
    'n-candidato', 'a-capacitado', 'v-contratar', 'v-despedir', 'v-renunciar',
  ],
  // 94. Квартира и соседи — alquiler, vecino, ruido, mudarse;
  // inquilino/casero — кто и с кем живёт; piso — этаж
  [
    'n-alquiler', 'n-vecino', 'n-ruido', 'v-mudarse', 'n-inquilino', 'n-casero',
    'n-piso', 'n-mudanza', 'a-ruidoso', 'a-silencioso',
  ],
  // 95. Деньги: экономить и вкладывать — ahorrar, factura,
  // presupuesto, invertir, банковский счёт
  [
    'v-ahorrar', 'n-ahorro', 'n-factura', 'v-invertir', 'n-presupuesto', 'n-cuenta-bancaria',
  ],
  // 96. Услуги и ремонты — taller, arreglar, quejarse;
  // roto — «сломанный» (причастие как прилагательное)
  [
    'n-taller', 'v-arreglar', 'n-averia', 'v-quejarse', 'n-reparacion',
    'a-roto', 'n-herramienta',
  ],
  // 97. Клиника — salud, sano, análisis, vacuna, recetar, síntoma,
  // urgencia, curarse
  [
    'n-salud', 'a-sano', 'n-analisis', 'n-vacuna', 'v-recetar', 'n-sintoma',
    'n-urgencia', 'v-curarse',
  ],
  // 98. Путешествия II — reserva/reservar, excursión, frontera,
  // cruzar, aduana, alojamiento
  [
    'n-reserva', 'v-reservar', 'n-excursion', 'n-frontera', 'v-cruzar',
    'n-aduana', 'n-alojamiento',
  ],
  // 99. Стихии — tormenta, trueno, relámpago, huracán (сезон
  // ураганов на Кубе), inundación, sequía, alerta, daño, temblor
  [
    'n-tormenta', 'n-trueno', 'n-relampago', 'n-huracan', 'n-inundacion',
    'n-sequia', 'n-alerta', 'n-dano', 'n-temblor',
  ],
  // 100. Автомобиль и дорога — gasolina, licencia, accidente, chocar,
  // neumático, estacionar (parquear — Латам), señal, velocidad
  [
    'n-gasolina', 'n-licencia', 'n-accidente', 'v-chocar', 'n-neumatico',
    'v-estacionar', 'n-senal', 'n-velocidad',
  ],
  // 101. Эмоции II — celos, confianza, vergüenza, alivio, orgullo,
  // envidia, esperanza
  [
    'n-celos', 'n-confianza', 'n-verguenza', 'n-alivio', 'n-orgullo',
    'n-envidia', 'n-esperanza',
  ],
  // 102. Отношения — pelea, boda, divorcio, compromiso, beso, anillo;
  // bloquear — «заблокировать» (телефон/чат), enviar — отправить
  [
    'n-pelea', 'n-boda', 'n-divorcio', 'n-compromiso', 'n-beso', 'n-anillo',
    'v-bloquear', 'v-enviar',
  ],
  // 103. Характер — responsable, puntual, generoso, valiente,
  // cuidadoso, sincero, humilde, terco, maduro, tímido, amable
  [
    'a-responsable', 'a-puntual', 'a-generoso', 'a-valiente', 'a-cuidadoso',
    'a-sincero', 'a-humilde', 'a-terco', 'a-maduro', 'a-timido', 'a-amable',
  ],
  // 104. Глаголы чувств — extrañar (скучать — Латам), preocuparse,
  // enfadarse, enamorarse, divertirse, atreverse
  [
    'v-extranar', 'v-preocuparse', 'v-enfadarse', 'v-enamorarse',
    'v-divertirse', 'v-atreverse',
  ],
  // 105. Успех и риск — éxito, fracaso, suerte, oportunidad, riesgo;
  // lograr/fracasar/arriesgar — глаголы результата
  [
    'n-exito', 'n-fracaso', 'n-suerte', 'n-oportunidad', 'n-riesgo',
    'v-lograr', 'v-fracasar', 'v-arriesgar',
  ],
  // 106. Правила и документы — ley, permiso, multa, formulario,
  // firma; solicitar/tramitar/exigir/prohibir/firmar — язык офиса
  [
    'n-ley', 'n-permiso', 'n-multa', 'n-formulario', 'n-firma', 'v-firmar',
    'v-solicitar', 'v-tramitar', 'v-exigir', 'v-prohibir',
  ],
  // 107. Новости и медиа — noticia, periódico, prensa, anuncio,
  // programa, canal, revista; anunciar/publicar
  [
    'n-noticia', 'n-periodico', 'n-prensa', 'n-anuncio', 'n-programa',
    'n-canal', 'n-revista', 'v-anunciar', 'v-publicar',
  ],
  // 108. Общество и среда — basura, reciclar, contaminación, energía,
  // desempleo, derecho, ciudadano, gobierno, votar
  [
    'n-basura', 'v-reciclar', 'n-contaminacion', 'n-energia', 'n-desempleo',
    'n-derecho', 'n-ciudadano', 'n-gobierno', 'v-votar',
  ],
  // 109. Глаголы B1 I: выбор и решение — conseguir, elegir, resolver,
  // proponer, decidir, apoyar, aceptar, rechazar
  [
    'v-conseguir', 'v-elegir', 'v-resolver', 'v-proponer', 'v-decidir',
    'v-apoyar', 'v-aceptar', 'v-rechazar',
  ],
  // 110. Глаголы B1 II: обещания и советы — evitar, lamentar, negar,
  // admitir, prometer, insistir, sugerir, recomendar
  [
    'v-evitar', 'v-lamentar', 'v-negar', 'v-admitir', 'v-prometer',
    'v-insistir', 'v-sugerir', 'v-recomendar',
  ],
  // 111. Глаголы речи — mencionar, explicar, traducir, conversar,
  // charlar, asegurar, confirmar
  [
    'v-mencionar', 'v-explicar', 'v-traducir', 'v-conversar', 'v-charlar',
    'v-asegurar', 'v-confirmar',
  ],
  // 112. Прилагательные B1 — ordenado, desordenado, cortés, útil,
  // conveniente, necesario, posible, imposible
  [
    'a-ordenado', 'a-desordenado', 'a-cortes', 'a-util', 'a-conveniente',
    'a-necesario', 'a-posible', 'a-imposible',
  ],
  // 113. Абстрактные B1 — decisión, deseo, consejo, solución, cambio,
  // disculpa, aumento, error
  [
    'n-decision', 'n-deseo', 'n-consejo', 'n-solucion', 'n-cambio',
    'n-disculpa', 'n-aumento', 'n-error',
  ],
  // 114. Место и пространство — entrada, salida, distancia, dirección,
  // parada, camino, zona
  [
    'n-entrada', 'n-salida', 'n-distancia', 'n-direccion', 'n-parada',
    'n-camino', 'n-zona',
  ],
  // 115. Группы и количество — población, mayoría, minoría, resto,
  // montón, serie, banda
  [
    'n-poblacion', 'n-mayoria', 'n-minoria', 'n-resto', 'n-monton',
    'n-serie', 'n-banda',
  ],
  // 116. Городская жизнь — tráfico, atasco, aparcamiento (parqueo),
  // tarifa, propina, descuento, peatón
  [
    'n-trafico', 'n-atasco', 'n-aparcamiento', 'n-tarifa', 'n-propina',
    'n-descuento', 'n-peaton',
  ],

  // --- B1, финальная грамматическая волна (117–120) ---

  // 117. Косвенная речь I: dijo que + прошедшее —
  // Dijo que estaba cansado (чужие слова пересказываются прошлым)
  [
    'cstr-dijo-que',
  ],
  // 118. Косвенная речь II: вопросы — Me preguntó si tenía tiempo
  [
    'cstr-pregunto-si',
  ],
  // 119. Цели и планы — meta, plan, proyecto, objetivo;
  // Ojalá haya llegado — perfecto de subjuntivo на живом примере
  [
    'n-meta', 'n-plan', 'n-proyecto', 'n-objetivo',
  ],
  // 120. Пассив с se — Se habla español aquí, Se vende casa,
  // Se busca cocinero (кто делает — неважно)
  [
    'cstr-se-vende', 'cstr-se-alquila', 'cstr-se-busca',
  ],

  // ============================================================
  // УРОВЕНЬ B2 (уроки 121–160) — включается переключателем «B2».
  // Грамматическое ядро — перфектные формы haber (121–124):
  // condicional compuesto, si + pluscuamperfecto, futuro perfecto
  // и предположение о прошлом; коннекторы аргументации и глаголы
  // с предлогами (125–130); тематическая лексика верхнего уровня
  // (131–150); финал: se accidental, se dice que, идиомы и
  // аргументация (151–160).
  // ============================================================

  // 121. Condicional compuesto — habría + причастие: то, что
  // случилось бы РАНЬШЕ, если бы…: Habría terminado el informe
  // (Я бы уже закончил отчёт)
  [
    'cstr-habria',
  ],
  // 122. Si hubiera…, habría… — нереальное условие в ПРОШЛОМ:
  // Si hubiera tenido tiempo, habría viajado (не было и не поехал)
  [
    'cstr-si-hubiera',
  ],
  // 123. Futuro perfecto — habré + причастие: действие будет
  // ЗАВЕРШЕНО к моменту: Para el viernes habré terminado todo
  [
    'cstr-habre',
  ],
  // 124. Предположение о прошлом — habré/habrán как догадка:
  // Seguramente habrá llegado (наверное, уже приехал)
  [
    'adv-seguramente',
  ],
  // 125. Además y por lo tanto — коннекторы рассуждения I:
  // кроме того, следовательно, тем не менее
  [
    'c-ademas', 'c-por-lo-tanto', 'c-no-obstante',
  ],
  // 126. Es decir, o sea — коннекторы рассуждения II:
  // то есть, иначе говоря, в любом случае
  [
    'c-es-decir', 'c-o-sea', 'adv-de-todos-modos',
  ],
  // 127. Verbo + preposición I — depender de, confiar en,
  // recurrir a: глагол просит СВОЙ предлог
  [
    'v-depender', 'v-confiar', 'v-recurrir',
  ],
  // 128. Verbo + preposición II — ocuparse de, casarse con,
  // soñar con: возвратные и мечтания со «своими» предлогами
  [
    'v-ocuparse', 'v-casarse', 'v-sonar',
  ],
  // 129. Мотив и следствие — motivo, causa, consecuencia:
  // el motivo por el que… (причина, по которой…)
  [
    'n-motivo', 'n-causa', 'n-consecuencia',
  ],
  // 130. Ni siquiera — усиление отрицания: даже не;
  // desgraciadamente — к сожалению (mientras/apenas — уже в A1–A2)
  [
    'adv-ni-siquiera', 'adv-desgraciadamente',
  ],

  // --- B2, лексическая волна (131–150): темы верхнего уровня ---

  // 131. Карьера: повышение и пенсия — ascenso, jubilación,
  // huelga; reunirse (собраться), dimitir (уволиться по-своему;
  // solicitar — уже в B1)
  [
    'n-ascenso', 'n-jubilacion', 'n-huelga', 'v-reunirse', 'v-dimitir',
  ],
  // 132. Бизнес и переговоры — acuerdo, trato, inversión;
  // negociar (обговорить цену), rentable
  [
    'n-acuerdo', 'n-trato', 'n-inversion', 'v-negociar', 'a-rentable',
  ],
  // 133. Кредит и долги — préstamo, deuda, hipoteca, interés
  // (false friend: и «процент», и «интерес»)
  [
    'n-prestamo', 'n-deuda', 'n-hipoteca', 'n-interes', 'v-prestar',
  ],
  // 134. Происшествия — incendio, robo, ladrón, bombero;
  // robar, arrestar, escapar
  [
    'n-incendio', 'n-robo', 'n-bombero', 'n-ladron', 'v-robar', 'v-arrestar', 'v-escapar',
  ],
  // 135. Политика — elección (по-русски «выборы»), voto,
  // campaña, democracia; gobernar (gobierna)
  [
    'n-eleccion', 'n-voto', 'n-campana', 'n-democracia', 'v-gobernar',
  ],
  // 136. Экология II — contaminar, proteger (protejo,
  // protegió), especie, recursos, cambio climático; sostenible
  // (bosque — уже в A2)
  [
    'v-contaminar', 'v-proteger', 'n-especie', 'n-recursos', 'n-cambio-climatico', 'a-sostenible',
  ],
  // 137. Образование — beca, carrera, título, nota, semestre;
  // aprobar (сдать) ↔ suspender (завалить)
  [
    'n-beca', 'n-carrera', 'n-titulo', 'n-nota', 'n-semestre', 'v-aprobar', 'v-suspender',
  ],
  // 138. Технологии — dispositivo, aplicación, contraseña,
  // pantalla; descargar, actualizar, copiar
  [
    'n-dispositivo', 'n-aplicacion', 'n-contrasena', 'n-pantalla', 'v-descargar', 'v-actualizar', 'v-copiar',
  ],
  // 139. Искусство — obra, exposición, actuación, escenario,
  // actriz, público; actuar
  [
    'n-obra', 'n-exposicion', 'n-actuacion', 'n-escenario', 'n-actriz', 'n-publico', 'v-actuar',
  ],
  // 140. Спорт — empate (ничья), árbitro, campeonato, vuelta;
  // entrenar
  [
    'n-empate', 'n-arbitro', 'n-campeonato', 'n-vuelta', 'v-entrenar',
  ],
  // 141. Готовка и вкус — freír (frío/freímos, причастие
  // freído), frito, sabroso, crudo, picante; vinagre, especia
  // (pimienta/aceite — уже в A1–A2)
  [
    'v-freir', 'a-frito', 'a-sabroso', 'a-crudo', 'a-picante', 'n-vinagre', 'n-especia',
  ],
  // 142. Закон — delito, juez (судья — м.р.!), prisión,
  // culpable, testigo; condenar
  [
    'n-delito', 'n-juez', 'n-prision', 'n-culpable', 'n-testigo', 'v-condenar',
  ],
  // 143. Документы и переезд — visado, residencia, extranjero,
  // trámite; residir
  [
    'n-visado', 'n-residencia', 'n-extranjero', 'n-tramite', 'v-residir',
  ],
  // 144. Глаголы B2 I: оценка — criticar (critiqué),
  // defender (defiende), reconocer (reconozco), advertir
  // (advierte/advirtió), observar
  [
    'v-criticar', 'v-defender', 'v-reconocer', 'v-advertir', 'v-observar',
  ],
  // 145. Глаголы B2 II: изменения — reducir (reduje),
  // mejorar ↔ empeorar, ocurrir, surgir (surjo)
  [
    'v-reducir', 'v-mejorar', 'v-empeorar', 'v-ocurrir', 'v-surgir',
  ],
  // 146. Прилагательные B2 — complejo ↔ sencillo, fiable,
  // conocido ↔ desconocido, grave, preciso, detallado
  [
    'a-complejo', 'a-sencillo', 'a-fiable', 'a-conocido', 'a-desconocido', 'a-grave', 'a-preciso', 'a-detallado',
  ],
  // 147. Абстрактные B2 — ventaja ↔ desventaja, propósito,
  // efecto, influencia, enfoque, ámbito
  [
    'n-ventaja', 'n-desventaja', 'n-proposito', 'n-efecto', 'n-influencia', 'n-enfoque', 'n-ambito',
  ],
  // 148. Эмоции III — angustia, asombro, ternura, rencor,
  // soledad, cariño, desprecio
  [
    'n-angustia', 'n-asombro', 'n-ternura', 'n-rencor', 'n-soledad', 'n-carino', 'n-desprecio',
  ],
  // 149. Характер II — ambicioso, atento, hipócrita, atrevido,
  // sensible, honesto, severo
  [
    'a-ambicioso', 'a-atento', 'a-hipocrita', 'a-atrevido', 'a-sensible', 'a-honesto', 'a-severo',
  ],
  // 150. Общество II — consumo, desigualdad, beneficio,
  // carga, impuesto
  [
    'n-consumo', 'n-desigualdad', 'n-beneficio', 'n-carga', 'n-impuesto',
  ],

  // --- B2, финальная грамматическая волна (151–160) ---

  // 151. Se accidental — se me olvidó / se me olvidaron:
  // «само забылось» — нечаянность без вины
  [
    'cstr-se-me-olvido',
  ],
  // 152. Se dice que… — безличная молва: Se dice que va a llover
  [
    'cstr-se-dice-que',
  ],
  // 153. Aunque sea — уступка с subjuntivo: Iré aunque sea
  // por una hora (хотя бы на час)
  [
    'cstr-aunque-sea',
  ],
  // 154. Pluscuamperfecto de subjuntivo — si hubiera sabido…
  // habría dicho…: действие ещё РАНЬШЕ нереального
  [
    'cstr-hubiera-sabido',
  ],
  // 155. Идиомы I — meter la pata (сел в лужу), echar de menos
  // (скучать), dar igual (всё равно)
  [
    'cstr-meter-la-pata', 'cstr-echar-de-menos', 'cstr-dar-igual',
  ],
  // 156. Идиомы II — darse cuenta (осознать), echar a perder
  // (испортить), tomar el pelo (разыгрывать)
  [
    'cstr-darse-cuenta', 'cstr-echar-a-perder', 'cstr-tomar-el-pelo',
  ],
  // 157. Косвенная речь III: будущее → condicional — Dijo que
  // vendría (futuro меняется на «бы»); al parecer, discurso
  // (mensaje — уже в A2)
  [
    'adv-al-parecer', 'n-discurso',
  ],
  // 158. Аргументация — por un lado… por otro lado…, argumento
  [
    'adv-por-un-lado', 'adv-por-otro-lado', 'n-argumento',
  ],
  // 159. Ojalá hubiera… — сожаление о прошлом: Ojalá hubiera
  // estudiado antes (уже не изменить)
  [
    'cstr-ojala-hubiera',
  ],
  // 160. Финал: достижения и воспоминания — logro, recuerdo,
  // amistad; ¡Felicidades por tu logro!
  [
    'n-logro', 'n-recuerdo', 'n-amistad', 'cstr-felicidades',
  ],
]
