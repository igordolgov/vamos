// ============================================================
// shared/totals.ts — «вес» корпуса константами (лёгкий модуль).
//
// Раньше футер импортировал весь словарь и все шаблоны фраз
// только ради трёх цифр — это раздувало стартовый бандл каждой
// страницы. Теперь значения вычислены из данных и захардкожены;
// тест test/unit/totals.spec.ts проверяет совпадение с данными —
// константы и данные не разъедутся.
// ============================================================

/** Слов в словаре */
export const WORD_TOTAL = 1276

/** Шаблонов фраз (169-й — t-subj-ojala «Ojalá vengas»: subjuntivo
 *  в «Сборке фразы» урока 81, у которого кроме слова ojalá не было
 *  ни одного урочного шаблона — практика по уроку показывала только
 *  обзор) */
export const TEMPLATE_TOTAL = 169

/** Миллионы комбинаций фраз (формат футера: «5199,7»).
 *  5199,7 — волна 9 (уровень B2, уроки 121–160): перфектные формы
 *  haber (t-condperf «Yo habría terminado el informe», t-futperf
 *  «Para el viernes habré terminado», t-suppose-perf «Seguramente
 *  habrá llegado», t-si-hubiera «Si hubiera tenido tiempo,
 *  habría viajado», t-ojala-hubiera «Ojalá hubiera estudiado»),
 *  se accidental (t-se-me-olvido «Se me olvidan las llaves»),
 *  безличная молва (t-se-dice-que «Se dice que llegará») и
 *  косвенная речь III (t-indirect-futuro «Dijo que vendría») +
 *  162 слова B2 (36 глаголов, 78 существительных, 21 прилагательное)
 *  в осях существующих шаблонов; одновременно аудит «съесть еду»
 *  (comer × comida — таутология исключена). Ранее 2223,0 — волна 8
 *  (уровень B1, уроки 81–120): subjuntivo
 *  («Quiero que me llames», «Me alegra que vengas», «Dudo que sea
 *  verdad», «Cuando llegues, hablamos», «Si tuviera tiempo,
 *  viajaría»), косвенная речь («Dijo que estaba cansado», «Me
 *  preguntó si tenía tiempo»), пассив «se» («Se vende casa», «Se
 *  busca cocinero», «Se alquila apartamento») и +243 слова B1 в
 *  осях существительных/глаголов/прилагательных; одновременно аудит
 *  сочетаемости: семантические классы 25 новых прилагательных
 *  (характер — только о людях: «искренняя еда» больше не говорят) и
 *  точные списки дополнений 14 новых глаголов («обсуждает стол»,
 *  «подписывает телефон» исключены) — минус ~4 млрд абсурдных
 *  комбинаций, за пределом точности 0,1 млн. Ранее 678,2 — волна 7
 *  (урок 80): три прошедших — выбор времени по маркеру (пара «Esta
 *  semana he descansado, ayer trabajé» на 3×6×6 осях и «Todavía no
 *  he comido» на 8 действиях) + маркеры el otro día и todavía no.
 *  Ранее 678,2 — волна 6 (урок 79): imperativo III — приглашение с
 *  направлением и вежливый запрет. Ранее 678,2 — волна 5 (уроки
 *  76–78): чередование корня, condicional и imperativo II.
 *  Ранее 642,9 — волна 4 (урок 75): контраст двух прошедших */
export const PHRASES_MLN = '5199,6'
