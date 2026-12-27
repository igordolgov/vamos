// ============================================================
// shared/data/words/b2.ts — словарь уровня B2 (уроки 121–160):
// перфектные формы haber (condicional compuesto, futuro
// perfecto, pluscuamperfecto de subjuntivo), коннекторы
// аргументации, глаголы с предлогами, se accidental, se dice
// que, идиомы и тематические блоки верхнего уровня (карьера,
// бизнес, происшествия, политика, экология, образование,
// технологии, искусство, спорт, кухня, закон, документы).
//
// Глаголы живут в b2-verbs.ts. Как и в b1.ts: слова с nounClass
// автоматически попадают в тематические пулы движка фраз;
// русские роды-ловушки — в RU_GENDER, множественные-only —
// в RU_PLURAL_ONLY, места назначения — в RU_CASES.
// ============================================================

import type { RuCaseKey, Word } from '../../types'
import { a, adv, conj, cstr, invA, n, regA } from './helpers'
import { B2_VERBS } from './b2-verbs'

/**
 * Русский род перевода, когда механическое правило по окончанию
 * ошибается: судья — м.р. (хотя кончается на «-я»)…
 */
const RU_GENDER: Record<string, 'm' | 'f' | 'n'> = {
  'n-juez': 'm', // судья — м.р. живое (нарушает «-я → ж.р.»)
}

/** По-русски только мн.ч.: las elecciones → «выборы», los recursos → «ресурсы» */
const RU_PLURAL_ONLY = new Set([
  'n-eleccion', // выборы — мн.ч. (по-испански las elecciones)
  'n-recursos', // ресурсы — мн.ч. (los recursos); без пометки механика
                // давала «ресурсыи/ресурсыа» (аудит форм)
])

/**
 * Русские падежные формы для переводов с предлогами:
 * «Voy a la exposición» → «иду на выставку», «en la cárcel» → «в тюрьме».
 */
const RU_CASES: Record<string, Partial<Record<RuCaseKey, string>>> = {
  'n-prision': { a: 'в тюрьму', en: 'в тюрьме', de: 'из тюрьмы', sobre: 'о тюрьме' },
  'n-exposicion': { a: 'на выставку', en: 'на выставке', de: 'с выставки', sobre: 'о выставке' },
  'n-extranjero': { a: 'за границу', en: 'за границей', de: 'из-за границы', sobre: 'о загранице' },
}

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
  }))
}

// ============================================================
// Уроки 121–126: перфектные формы haber, коннекторы аргументации
// ============================================================

const B2_CONSTRUCTIONS: Word[] = [
  cstr('cstr-habria', 'habría + participio', ['сделал бы (уже)'], 121, {
    pattern: 'fixed',
    ru: 'Condicional compuesto: habría + причастие — то, что случилось бы раньше, если бы…: Yo habría terminado el informe — Я бы уже закончил отчёт.',
    fixedEs: 'Yo habría terminado el informe.',
    fixedRu: 'Я бы уже закончил отчёт.',
  }),
  cstr('cstr-si-hubiera', 'si hubiera…, habría…', ['если бы… то бы (о прошлом)'], 122, {
    pattern: 'fixed',
    ru: 'Нереальное условие в прошлом: Si hubiera tenido tiempo, habría viajado — Если бы у меня было время, я бы поехал (но не было и не поехал).',
    fixedEs: 'Si hubiera tenido tiempo, habría viajado.',
    fixedRu: 'Если бы у меня было время, я бы поехал.',
  }),
  cstr('cstr-habre', 'habré + participio', ['закончу к моменту'], 123, {
    pattern: 'fixed',
    ru: 'Futuro perfecto: habré + причастие — действие будет ЗАВЕРШЕНО к моменту: Para el viernes habré terminado todo — К пятнице я закончу всё.',
    fixedEs: 'Para el viernes habré terminado todo.',
    fixedRu: 'К пятнице я закончу всё.',
  }),
  cstr('cstr-aunque-sea', 'aunque sea…', ['хотя бы'], 153, {
    pattern: 'fixed',
    ru: 'Уступка с subjuntivo: Iré aunque sea por una hora — Пойду, хотя бы на час (соглашаюсь на минимум).',
    fixedEs: 'Iré aunque sea por una hora.',
    fixedRu: 'Пойду, хотя бы на час.',
  }),
  cstr('cstr-hubiera-sabido', 'si hubiera + participio…', ['если бы (сделал) раньше'], 154, {
    pattern: 'fixed',
    ru: 'Pluscuamperfecto de subjuntivo: Si hubiera sabido la verdad, habría dicho algo — Если бы я знал правду, я бы что-нибудь сказал (действие ещё раньше нереального).',
    fixedEs: 'Si hubiera sabido la verdad, habría dicho algo.',
    fixedRu: 'Если бы я знал правду, я бы что-нибудь сказал.',
  }),
  cstr('cstr-se-me-olvido', 'se me olvidó', ['нечаянно забыл'], 151, {
    pattern: 'fixed',
    ru: 'Se accidental: se me olvidó / se me olvidaron — «само забылось»: действие нечаянное, вины не видно. Se me olvidaron las llaves — Я забыл ключи.',
    fixedEs: 'Se me olvidaron las llaves.',
    fixedRu: 'Я нечаянно забыл ключи.',
  }),
  cstr('cstr-se-dice-que', 'se dice que…', ['говорят, что…'], 152, {
    pattern: 'fixed',
    ru: 'Безличная молва: se dice que + факт — «Говорят, что…»: Se dice que va a llover. Кто говорит — неважно, источник не назван.',
    fixedEs: 'Se dice que va a llover.',
    fixedRu: 'Говорят, что будет дождь.',
  }),
  cstr('cstr-ojala-hubiera', 'ojalá hubiera…', ['хоть бы (сделал) раньше'], 159, {
    pattern: 'fixed',
    ru: 'Сожаление о прошлом: Ojalá hubiera estudiado antes — Хоть бы я учился раньше! (уже не изменить).',
    fixedEs: 'Ojalá hubiera estudiado antes.',
    fixedRu: 'Хоть бы я учился раньше!',
  }),
  cstr('cstr-meter-la-pata', 'meter la pata', ['сел в лужу', 'ляпнул невпопад'], 155, {
    pattern: 'fixed',
    ru: 'Разговорное: meter la pata — «вставить лапу» = сел в лужу, сказал неловкость: Metí la pata delante del jefe.',
    fixedEs: 'Metí la pata delante del jefe.',
    fixedRu: 'Я сел в лужу перед начальником.',
  }),
  cstr('cstr-echar-de-menos', 'echar de menos', ['скучать (по-испански)'], 155, {
    pattern: 'fixed',
    ru: 'Echar de menos — скучать (Испания); в Латаме чаще extrañar (урок 104): Echo de menos a mi familia — Скучаю по семье.',
    fixedEs: 'Echo de menos a mi familia.',
    fixedRu: 'Я скучаю по семье.',
  }),
  cstr('cstr-dar-igual', 'dar igual', ['быть всё равно'], 155, {
    pattern: 'fixed',
    ru: 'Me da igual — Мне всё равно (обе возможности равны); то же: no importa.',
    fixedEs: 'Me da igual.',
    fixedRu: 'Мне всё равно.',
  }),
  cstr('cstr-darse-cuenta', 'darse cuenta', ['осознать', 'заметить'], 156, {
    pattern: 'fixed',
    ru: 'Darse cuenta de — осознать, заметить: No me di cuenta del error — Я не заметил ошибки (возвратный + de).',
    fixedEs: 'No me di cuenta del error.',
    fixedRu: 'Я не заметил ошибки.',
  }),
  cstr('cstr-echar-a-perder', 'echar a perder', ['испортить'], 156, {
    pattern: 'fixed',
    ru: 'Echar a perder — испортить: La lluvia echó a perder el viaje — Дождь испортил поездку.',
    fixedEs: 'La lluvia echó a perder el viaje.',
    fixedRu: 'Дождь испортил поездку.',
  }),
  cstr('cstr-tomar-el-pelo', 'tomar el pelo', ['морочить голову', 'разыгрывать'], 156, {
    pattern: 'fixed',
    ru: 'Разговорное: tomar el pelo — «тянуть за волос» = разыгрывать: ¡Me tomas el pelo! — Ты меня разыгрываешь!',
    fixedEs: '¡Me tomas el pelo!',
    fixedRu: 'Ты меня разыгрываешь!',
  }),
  cstr('cstr-felicidades', '¡felicidades…!', ['поздравляю!'], 160, {
    pattern: 'fixed',
    ru: 'Финал курса: ¡Felicidades por tu logro! — Поздравляю с твоим достижением! (por — причина).',
    fixedEs: '¡Felicidades por tu logro!',
    fixedRu: 'Поздравляю с твоим достижением!',
  }),
]

const B2_ADVERBS_CONNECTORS: Word[] = [
  // 124: предположение о прошлом
  adv('adv-seguramente', 'seguramente', ['скорее всего'], 124, {}, { ruHint: 'Seguramente llegó a casa — Наверное, он уже домой приехал; с futuro perfecto — догадка' }),
  // 126: пояснение и уступка
  adv('adv-de-todos-modos', 'de todos modos', ['в любом случае'], 126, {}, { ruHint: 'De todos modos, gracias — В любом случае, спасибо' }),
  // 130: усиление отрицания и сожаление
  adv('adv-ni-siquiera', 'ni siquiera', ['даже не'], 130, {}, { ruHint: 'Ni siquiera me llamó — Он даже не позвонил' }),
  adv('adv-desgraciadamente', 'desgraciadamente', ['к сожалению'], 130, {}, { ruHint: 'Desgraciadamente, no puedo — К сожалению, я не могу (felizmente — к счастью)' }),
  // 157–158: аргументация
  adv('adv-al-parecer', 'al parecer', ['по-видимому'], 157, {}, { ruHint: 'Al parecer, todo salió bien — По-видимому, всё прошло хорошо' }),
  adv('adv-por-un-lado', 'por un lado', ['с одной стороны'], 158, {}, { ruHint: 'Por un lado… por otro lado… — С одной стороны… с другой стороны…' }),
  adv('adv-por-otro-lado', 'por otro lado', ['с другой стороны'], 158, {}),
  // 125: коннекторы-союзы
  conj('c-ademas', 'además', ['кроме того', 'к тому же'], 125, { ruHint: 'Además, es barato — К тому же это дёшево' }),
  conj('c-por-lo-tanto', 'por lo tanto', ['следовательно'], 125, { ruHint: 'Por lo tanto, no puedo ir — Следовательно, я не могу пойти' }),
  conj('c-no-obstante', 'no obstante', ['тем не менее (книжн.)'], 125, { ruHint: 'No obstante, seguiré — Тем не менее я продолжу (книжное sin embargo)' }),
  // 126
  conj('c-es-decir', 'es decir', ['то есть'], 126, { ruHint: 'Es decir, mañana — То есть завтра (поясняем сказанное)' }),
  conj('c-o-sea', 'o sea', ['иначе говоря'], 126, { ruHint: 'O sea, que no vendrá — То есть он не придёт; разговорнее, чем es decir' }),
]

// ============================================================
// Уроки 129–150: тематическая лексика B2
// ============================================================

const B2_NOUNS: Word[] = withRuMeta([
  // --- 129. Мотив и следствие ---
  n('n-motivo', 'motivo', 'm', 'motivos', ['мотив', 'причина'], 129, 'abstract', { ruHint: '¿Cuál es el motivo? — Какая причина?; el motivo por el que… — причина, по которой…' }),
  n('n-causa', 'causa', 'f', 'causas', ['причина (что вызвало)'], 129, 'abstract'),
  n('n-consecuencia', 'consecuencia', 'f', 'consecuencias', ['следствие', 'последствие'], 129, 'abstract', { ruHint: 'Como consecuencia — Как следствие; la consecuencia de… — последствие чего-то' }),
  // --- 131. Карьера ---
  n('n-ascenso', 'ascenso', 'm', 'ascensos', ['повышение (по службе)'], 131, 'abstract', { ruHint: 'Recibí un ascenso — Я получил повышение' }),
  n('n-jubilacion', 'jubilación', 'f', 'jubilaciones', ['пенсия', 'выход на пенсию'], 131, 'abstract', { ruHint: 'La jubilación a los sesenta — Пенсия в шестьдесят' }),
  n('n-huelga', 'huelga', 'f', 'huelgas', ['забастовка'], 131, 'abstract', { ruHint: 'Están en huelga — Они бастуют' }),
  // --- 132. Бизнес ---
  n('n-acuerdo', 'acuerdo', 'm', 'acuerdos', ['соглашение', 'договор'], 132, 'abstract', { ruHint: 'Llegamos a un acuerdo — Мы пришли к соглашению; estar de acuerdo — быть согласным (урок 92)' }),
  n('n-trato', 'trato', 'm', 'tratos', ['сделка'], 132, 'abstract', { ruHint: 'Cerramos el trato — Мы закрыли сделку; también: trato — обращение (buen trato)' }),
  n('n-inversion', 'inversión', 'f', 'inversiones', ['инвестиция', 'вложение'], 132, 'abstract', { ruHint: 'La inversión en educación — Вложение в образование' }),
  // --- 133. Кредит и долги ---
  n('n-prestamo', 'préstamo', 'm', 'préstamos', ['заём', 'кредит'], 133, 'abstract', { ruHint: 'Pedir un préstamo — Взять кредит (pedir, не preguntar)' }),
  n('n-deuda', 'deuda', 'f', 'deudas', ['долг'], 133, 'abstract', { ruHint: 'Tengo muchas deudas — У меня много долгов' }),
  n('n-hipoteca', 'hipoteca', 'f', 'hipotecas', ['ипотека'], 133, 'abstract'),
  n('n-interes', 'interés', 'm', 'intereses', ['процент', 'интерес'], 133, 'abstract', { ruHint: 'El interés del préstamo — Процент по кредиту; false friend: не только «интерес»' }),
  // --- 134. Происшествия ---
  n('n-incendio', 'incendio', 'm', 'incendios', ['пожар'], 134, 'abstract', { ruHint: 'Hubo un incendio — Был пожар' }),
  n('n-robo', 'robo', 'm', 'robos', ['кража'], 134, 'abstract', { ruHint: 'Denuncié el robo — Я заявил о краже' }),
  n('n-bombero', 'bombero', 'm', 'bomberos', ['пожарный'], 134, 'person'),
  n('n-ladron', 'ladrón', 'm', 'ladrones', ['вор'], 134, 'person'),
  // --- 135. Политика ---
  n('n-eleccion', 'elección', 'f', 'elecciones', ['выборы'], 135, 'abstract', { ruHint: 'Las elecciones son en abril — Выборы в апреле (по-русски мн.ч.)' }),
  n('n-voto', 'voto', 'm', 'votos', ['голос', 'голосование'], 135, 'abstract', { ruHint: 'Mi voto es secreto — Мой голос тайный' }),
  n('n-campana', 'campaña', 'f', 'campañas', ['кампания'], 135, 'abstract', { ruHint: 'La campaña electoral — Избирательная кампания' }),
  n('n-democracia', 'democracia', 'f', 'democracias', ['демократия'], 135, 'abstract'),
  // --- 136. Экология II ---
  n('n-especie', 'especie', 'f', 'especies', ['вид (животных)', 'сорт'], 136, 'abstract', { ruHint: 'Las especies en peligro — Виды в опасности' }),
  n('n-recursos', 'recursos', 'm', 'recursos', ['ресурсы', 'средства'], 136, 'abstract', { ruHint: 'Los recursos naturales — Природные ресурсы' }),
  n('n-cambio-climatico', 'cambio climático', 'm', 'cambios climáticos', ['изменение климата'], 136, 'abstract', { ruHint: 'El cambio climático — глобальная проблема; составное слово' }),
  // --- 137. Образование ---
  n('n-beca', 'beca', 'f', 'becas', ['стипендия'], 137, 'abstract', { ruHint: 'Tengo una beca — У меня стипендия' }),
  n('n-carrera', 'carrera', 'f', 'carreras', ['специальность', 'карьера'], 137, 'abstract', { ruHint: 'Estudio la carrera de medicina — Учусь на врача (специальность)' }),
  n('n-titulo', 'título', 'm', 'títulos', ['диплом'], 137, 'thing', { ruHint: 'El título universitario — Диплом университета; también: название книги' }),
  n('n-nota', 'nota', 'f', 'notas', ['оценка', 'отметка'], 137, 'abstract', { ruHint: 'Saqué una buena nota — Получил хорошую оценку' }),
  n('n-semestre', 'semestre', 'm', 'semestres', ['семестр'], 137, 'abstract'),
  // --- 138. Технологии ---
  n('n-dispositivo', 'dispositivo', 'm', 'dispositivos', ['устройство'], 138, 'thing', { ruHint: 'Un dispositivo móvil — Мобильное устройство' }),
  n('n-aplicacion', 'aplicación', 'f', 'aplicaciones', ['приложение'], 138, 'thing', { ruHint: 'Una aplicación para aprender — Приложение для учёбы' }),
  n('n-contrasena', 'contraseña', 'f', 'contraseñas', ['пароль'], 138, 'thing', { ruHint: 'Cambiar la contraseña — Сменить пароль' }),
  n('n-pantalla', 'pantalla', 'f', 'pantallas', ['экран'], 138, 'thing'),
  // --- 139. Искусство ---
  n('n-obra', 'obra', 'f', 'obras', ['произведение', 'работа'], 139, 'thing', { ruHint: 'Una obra de arte — Произведение искусства; las obras — и стройка, и работы' }),
  n('n-exposicion', 'exposición', 'f', 'exposiciones', ['выставка'], 139, 'place', { ruHint: 'Voy a la exposición — Иду на выставку' }),
  n('n-actuacion', 'actuación', 'f', 'actuaciones', ['выступление'], 139, 'abstract', { ruHint: 'La actuación fue genial — Выступление было классное' }),
  n('n-escenario', 'escenario', 'm', 'escenarios', ['сцена'], 139, 'place'),
  n('n-actriz', 'actriz', 'f', 'actrices', ['актриса'], 139, 'person', { ruHint: 'actor — актёр, actriz — актриса' }),
  n('n-publico', 'público', 'm', 'públicos', ['публика', 'зрители'], 139, 'abstract', { ruHint: 'El público aplaude — Публика аплодирует; también: публичный' }),
  // --- 140. Спорт ---
  n('n-empate', 'empate', 'm', 'empates', ['ничья'], 140, 'abstract', { ruHint: 'El partido terminó en empate — Матч закончился ничьей' }),
  n('n-arbitro', 'árbitro', 'm', 'árbitros', ['арбитр', 'судья'], 140, 'person'),
  n('n-campeonato', 'campeonato', 'm', 'campeonatos', ['чемпионат'], 140, 'abstract'),
  n('n-vuelta', 'vuelta', 'f', 'vueltas', ['круг', 'прогулка'], 140, 'abstract', { ruHint: 'Dar una vuelta — Прогуляться (сделать круг)' }),
  // --- 141. Готовка и вкус ---
  n('n-vinagre', 'vinagre', 'm', 'vinagres', ['уксус'], 141, 'food'),
  n('n-especia', 'especia', 'f', 'especias', ['специя'], 141, 'food'),
  // --- 142. Закон ---
  n('n-delito', 'delito', 'm', 'delitos', ['преступление'], 142, 'abstract', { ruHint: 'Cometió un delito — Он совершил преступление' }),
  n('n-juez', 'juez', 'm', 'jueces', ['судья'], 142, 'person', { ruHint: 'La jueza — судья (женщина); по-русски «судья» м.р. живое' }),
  n('n-prision', 'prisión', 'f', 'prisiones', ['тюрьма'], 142, 'place'),
  n('n-culpable', 'culpable', 'm', 'culpables', ['виновный'], 142, 'person', { ruHint: 'El culpable — виновный; también: вина (es mi culpa)' }),
  n('n-testigo', 'testigo', 'm', 'testigos', ['свидетель'], 142, 'person'),
  // --- 143. Документы и переезд ---
  n('n-visado', 'visado', 'm', 'visados', ['виза'], 143, 'thing', { ruHint: 'Necesito un visado — Мне нужна виза' }),
  n('n-residencia', 'residencia', 'f', 'residencias', ['вид на жительство'], 143, 'abstract', { ruHint: 'La tarjeta de residencia — Карта резидента' }),
  n('n-extranjero', 'extranjero', 'm', 'extranjeros', ['заграница', 'иностранец'], 143, 'place', { ruHint: 'Vivo en el extranjero — Я живу за границей; un extranjero — иностранец' }),
  n('n-tramite', 'trámite', 'm', 'trámites', ['оформление', 'процедура'], 143, 'abstract', { ruHint: 'Los trámites del visado — Оформление визы' }),
  // --- 147. Абстрактные B2 ---
  n('n-ventaja', 'ventaja', 'f', 'ventajas', ['плюс', 'преимущество'], 147, 'abstract', { ruHint: 'Las ventajas y desventajas — Плюсы и минусы' }),
  n('n-desventaja', 'desventaja', 'f', 'desventajas', ['минус', 'недостаток'], 147, 'abstract'),
  n('n-proposito', 'propósito', 'm', 'propósitos', ['намерение', 'цель'], 147, 'abstract', { ruHint: 'Con el propósito de ayudar — С целью помочь' }),
  n('n-efecto', 'efecto', 'm', 'efectos', ['эффект', 'воздействие'], 147, 'abstract', { ruHint: 'El efecto del clima — Влияние климата; en efecto — действительно' }),
  n('n-influencia', 'influencia', 'f', 'influencias', ['влияние'], 147, 'abstract'),
  n('n-enfoque', 'enfoque', 'm', 'enfoques', ['подход', 'фокус'], 147, 'abstract', { ruHint: 'Un nuevo enfoque — Новый подход' }),
  n('n-ambito', 'ámbito', 'm', 'ámbitos', ['сфера', 'область'], 147, 'abstract', { ruHint: 'En el ámbito laboral — В профессиональной сфере' }),
  // --- 148. Эмоции III ---
  n('n-angustia', 'angustia', 'f', 'angustias', ['тоска', 'тревога'], 148, 'abstract', { ruHint: 'La angustia de la espera — Тоска ожидания' }),
  n('n-asombro', 'asombro', 'm', 'asombros', ['удивление'], 148, 'abstract', { ruHint: 'Con asombro — С удивлением; asombrarse — удивляться' }),
  n('n-ternura', 'ternura', 'f', 'ternuras', ['нежность'], 148, 'abstract'),
  n('n-rencor', 'rencor', 'm', 'rencore', ['обида', 'злоба'], 148, 'abstract', { ruHint: 'Sin rencor — Без обиды' }),
  n('n-soledad', 'soledad', 'f', 'soledades', ['одиночество'], 148, 'abstract'),
  n('n-carino', 'cariño', 'm', 'cariños', ['привязанность', 'нежность'], 148, 'abstract', { ruHint: 'Con cariño — С любовью (подпись в письме)' }),
  n('n-desprecio', 'desprecio', 'm', 'desprecios', ['пренебрежение'], 148, 'abstract'),
  // --- 150. Общество II ---
  n('n-consumo', 'consumo', 'm', 'consumos', ['потребление'], 150, 'abstract', { ruHint: 'El consumo de energía — Потребление энергии' }),
  n('n-desigualdad', 'desigualdad', 'f', 'desigualdades', ['неравенство'], 150, 'abstract'),
  n('n-beneficio', 'beneficio', 'm', 'beneficios', ['польза', 'прибыль'], 150, 'abstract', { ruHint: 'El beneficio de la duda — сомнение в пользу обвиняемого; también: прибыль бизнеса' }),
  n('n-carga', 'carga', 'f', 'cargas', ['нагрузка', 'груз'], 150, 'abstract', { ruHint: 'La carga de trabajo — Рабочая нагрузка' }),
  n('n-impuesto', 'impuesto', 'm', 'impuestos', ['налог'], 150, 'abstract', { ruHint: 'Los impuestos suben — Налоги растут' }),
  // --- 157–160: речь и финал ---
  n('n-argumento', 'argumento', 'm', 'argumentos', ['аргумент'], 158, 'abstract', { ruHint: 'Un buen argumento — Хороший аргумент; también: сюжет фильма' }),
  n('n-discurso', 'discurso', 'm', 'discursos', ['речь', 'выступление'], 157, 'abstract', { ruHint: 'Dio un discurso — Он произнёс речь (косвенная речь любит чужие слова)' }),
  n('n-logro', 'logro', 'm', 'logros', ['достижение'], 160, 'abstract', { ruHint: 'Cada logro cuenta — Каждое достижение важно' }),
  n('n-recuerdo', 'recuerdo', 'm', 'recuerdos', ['воспоминание'], 160, 'abstract', { ruHint: 'Un buen recuerdo — Хорошее воспоминание; recordar — помнить' }),
  n('n-amistad', 'amistad', 'f', 'amistades', ['дружба'], 160, 'abstract', { ruHint: 'La amistad es importante — Дружба важна' }),
])

const B2_ADJECTIVES: Word[] = [
  // 132
  a('a-rentable', 'rentable', ['прибыльный', 'выгодный'], 132, invA('rentable', 'rentables')),
  // 136
  a('a-sostenible', 'sostenible', ['устойчивый (экологически)'], 136, invA('sostenible', 'sostenibles'), false, { ruHint: 'El desarrollo sostenible — Устойчивое развитие' }),
  // 141
  a('a-frito', 'frito', ['жареный'], 141, regA('frito'), false, { ruHint: 'Huevo frito — Яичница (жареное яйцо)' }),
  a('a-sabroso', 'sabroso', ['вкусный (сдобный)'], 141, regA('sabroso'), false, { ruHint: 'Una comida sabrosa — Вкусная еда' }),
  a('a-crudo', 'crudo', ['сырой'], 141, regA('crudo'), false, { ruHint: 'La carne está cruda — Мясо сырое' }),
  a('a-picante', 'picante', ['острый (о еде)'], 141, invA('picante', 'picantes'), false, { ruHint: 'La salsa es picante — Соус острый (не меняется по родам)' }),
  // 146
  a('a-complejo', 'complejo', ['сложный', 'комплексный'], 146, regA('complejo'), false, { ruHint: 'Un problema complejo — Сложная проблема' }),
  a('a-sencillo', 'sencillo', ['простой', 'несложный'], 146, regA('sencillo'), false, { ruHint: 'Una explicación sencilla — Простое объяснение' }),
  a('a-fiable', 'fiable', ['надёжный'], 146, invA('fiable', 'fiables'), false, { ruHint: 'Un carro fiable — Надёжная машина' }),
  a('a-conocido', 'conocido', ['известный', 'знакомый'], 146, regA('conocido'), false, { ruHint: 'Un actor conocido — Известный актёр' }),
  a('a-desconocido', 'desconocido', ['неизвестный', 'незнакомый'], 146, regA('desconocido')),
  a('a-grave', 'grave', ['серьёзный (тяжёлый)'], 146, invA('grave', 'graves'), false, { ruHint: 'Un error grave — Серьёзная ошибка; el estado es grave — состояние тяжёлое' }),
  a('a-preciso', 'preciso', ['точный'], 146, regA('preciso'), false, { ruHint: 'Un dato preciso — Точная информация' }),
  a('a-detallado', 'detallado', ['подробный'], 146, regA('detallado'), false, { ruHint: 'Una explicación detallada — Подробное объяснение' }),
  // 149
  a('a-ambicioso', 'ambicioso', ['амбициозный'], 149, regA('ambicioso')),
  a('a-atento', 'atento', ['внимательный (к людям)'], 149, regA('atento'), false, { ruHint: 'Es muy atento con los clientes — Он очень внимателен с клиентами' }),
  a('a-hipocrita', 'hipócrita', ['лицемерный'], 149, invA('hipócrita', 'hipócritas')),
  a('a-atrevido', 'atrevido', ['дерзкий', 'смелый'], 149, regA('atrevido'), false, { ruHint: 'Una pregunta atrevida — Дерзкий вопрос' }),
  a('a-sensible', 'sensible', ['чувствительный'], 149, invA('sensible', 'sensibles'), false, { ruHint: 'Un tema sensible — Чувствительная тема' }),
  a('a-honesto', 'honesto', ['честный'], 149, regA('honesto')),
  a('a-severo', 'severo', ['строгий'], 149, regA('severo')),
]

export const B2_WORDS: Word[] = [
  ...B2_ADVERBS_CONNECTORS,
  ...B2_CONSTRUCTIONS,
  ...B2_NOUNS,
  ...B2_VERBS,
  ...B2_ADJECTIVES,
]
