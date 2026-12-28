// ============================================================
// shared/data/words/b1.ts — словарь уровня B1 (уроки 81–120):
// subjuntivo-конструкции, коннекторы, por/para и тематические
// блоки порогового уровня (работа, деньги, клиника, стихии,
// эмоции II, характер, общество, косвенная речь, пассив «se»).
//
// Глаголы живут в b1-verbs.ts. Как и в expansion.ts: слова с
// nounClass автоматически попадают в тематические пулы движка
// фраз; русские роды-ловушки — в RU_GENDER; места назначения —
// в RU_CASES («Voy a la aduana» → «иду на таможню»).
// ============================================================

import type { RuCaseKey, Word } from '../../types'
import { a, adv, invA, n, cstr, regA } from './helpers'
import { B1_VERBS } from './b1-verbs'

/**
 * Русский род перевода, когда механическое правило по окончанию
 * ошибается (см. expansion.ts): salud — с.р., ley — м.р., celos —
 * ж.р. (ревность), relámpago — ж.р. (молния)…
 */
const RU_GENDER: Record<string, 'm' | 'f' | 'n'> = {
  // subjuntivo и сомнение (81–88)
  'n-miedo': 'm',        // страх — м.р. (правило даёт м.р., для ясности)
  'n-posibilidad': 'f',  // возможность — ж.р.
  // время (91)
  'n-epoca': 'f',        // пора — ж.р.
  'n-decada': 'n',       // десятилетие — с.р. (нарушает «а → ж.р.»)
  'n-destino': 'f',      // судьба — ж.р.
  // мнение (92)
  'n-opinion': 'n',      // мнение — с.р.
  // работа (93)
  'n-curriculum': 'n',   // резюме — с.р. (несклоняемое)
  'n-puesto': 'f',       // должность — ж.р. (ru[0] «должность»)
  'n-experiencia': 'm',  // опыт — м.р. (нарушает «я → ж.р.»)
  'n-candidato': 'm',    // кандидат — м.р.
  // квартира (94)
  'n-alquiler': 'f',     // аренда — ж.р.
  'n-inquilino': 'm',    // квартирант — м.р.
  'n-casero': 'm',       // домовладелец — м.р.
  'n-mudanza': 'm',      // переезд — м.р. (было «f» — испанский род)
  // деньги (95)
  'n-ahorro': 'f',       // экономия — ж.р.
  'n-factura': 'f',      // квитанция — ж.р.
  'n-cuenta-bancaria': 'm', // счёт — м.р.
  // услуги (96)
  'n-taller': 'f',       // мастерская — ж.р. (мн.ч. — исключение «мастерские»)
  'n-averia': 'f',       // поломка — ж.р.
  'n-reparacion': 'm',   // ремонт — м.р. (нарушает «я → ж.р.»)
  'n-herramienta': 'm',  // инструмент — м.р. (нарушает «а → ж.р.»)
  // клиника (97)
  'n-salud': 'n',        // здоровье — с.р. (нарушает «ь → ж.р.»)
  'n-analisis': 'm',     // анализ — м.р.
  'n-vacuna': 'f',       // прививка — ж.р.
  'n-sintoma': 'm',      // симптом — м.р.
  'n-urgencia': 'f',     // неотложка — ж.р.
  // путешествия (98)
  'n-reserva': 'f',      // бронь — ж.р.
  'n-excursion': 'f',    // экскурсия — ж.р.
  'n-frontera': 'f',     // граница — ж.р.
  'n-aduana': 'f',       // таможня — ж.р.
  'n-alojamiento': 'n',  // жильё — с.р.
  // стихии (99)
  'n-tormenta': 'f',     // гроза — ж.р.
  'n-trueno': 'm',       // гром — м.р.
  'n-relampago': 'f',    // молния — ж.р. (нарушает «о → с.р.»)
  'n-huracan': 'm',      // ураган — м.р.
  'n-inundacion': 'n',   // наводнение — с.р.
  'n-sequia': 'f',       // засуха — ж.р.
  'n-alerta': 'f',       // тревога — ж.р.
  'n-dano': 'm',         // ущерб — м.р.
  'n-temblor': 'm',      // толчок (землетрясение) — м.р.
  // автомобиль (100)
  'n-gasolina': 'm',     // бензин — м.р. (нарушает «а → ж.р.»)
  'n-accidente': 'f',    // авария — ж.р. (нарушает «т → м.р.»)
  'n-neumatico': 'f',    // шина — ж.р.
  'n-senal': 'm',        // знак — м.р. (было «f» — испанский род)
  'n-velocidad': 'f',    // скорость — ж.р.
  // эмоции II (101)
  'n-celos': 'f',        // ревность — ж.р. (по-испански только мн.ч.)
  'n-confianza': 'n',    // доверие — с.р.
  'n-verguenza': 'm',    // стыд — м.р.
  'n-alivio': 'n',       // облегчение — с.р.
  'n-orgullo': 'f',      // гордость — ж.р.
  'n-envidia': 'f',      // зависть — ж.р.
  'n-esperanza': 'f',    // надежда — ж.р.
  // отношения (102)
  'n-pelea': 'f',        // ссора — ж.р.
  'n-boda': 'f',         // свадьба — ж.р.
  'n-compromiso': 'n',   // обязательство — с.р.
  'n-beso': 'm',         // поцелуй — м.р.
  'n-anillo': 'n',       // кольцо — с.р.
  // успех (105)
  'n-exito': 'm',        // успех — м.р. (не «выход»! false friend)
  'n-fracaso': 'm',      // неудача — м.р.
  'n-suerte': 'f',       // удача — ж.р.
  'n-oportunidad': 'm',  // шанс (ru[0]) — м.р. (было «f» — испанский род)
  'n-riesgo': 'm',       // риск — м.р.
  // правила (106)
  'n-ley': 'm',          // закон — м.р. (нарушает «ь → ж.р.»)
  'n-permiso': 'n',      // разрешение — с.р.
  'n-multa': 'm',        // штраф — м.р. (нарушает «а → ж.р.»)
  'n-formulario': 'm',   // бланк — м.р.
  'n-firma': 'f',        // подпись — ж.р.
  // медиа (107)
  'n-noticia': 'f',      // новость — ж.р.
  'n-periodico': 'f',    // газета — ж.р.
  'n-prensa': 'f',       // пресса — ж.р.
  'n-anuncio': 'n',      // объявление — с.р.
  'n-programa': 'f',     // программа — ж.р. (нарушает «а → м.р. по греч.»)
  'n-canal': 'm',        // канал — м.р.
  'n-revista': 'm',      // журнал — м.р. (нарушает «а → ж.р.»)
  // общество (108)
  'n-basura': 'm',       // мусор — м.р. (нарушает «а → ж.р.»)
  'n-contaminacion': 'n',// загрязнение — с.р. (было «f» — испанский род)
  'n-energia': 'f',      // энергия — ж.р.
  'n-desempleo': 'f',    // безработица — ж.р.
  'n-derecho': 'n',      // право — с.р.
  'n-ciudadano': 'm',    // гражданин — м.р.
  'n-gobierno': 'n',     // правительство — с.р.
  // абстрактные (113)
  'n-decision': 'n',     // решение — с.р.
  'n-deseo': 'n',        // желание — с.р.
  'n-consejo': 'm',      // совет — м.р.
  'n-solucion': 'n',     // решение — с.р. (было «f» — испанский род)
  'n-cambio': 'f',       // сдача — ж.р. (ru[0] «перемена», для сдачи тоже ж.р.)
  'n-disculpa': 'n',     // извинение — с.р.
  'n-aumento': 'n',      // повышение — с.р.
  'n-error': 'f',        // ошибка — ж.р. (нарушает «р → м.р.»)
  // место (114)
  'n-entrada': 'm',      // вход — м.р.
  'n-salida': 'm',       // выход — м.р.
  'n-distancia': 'n',    // расстояние — с.р.
  'n-direccion': 'm',    // адрес — м.р.
  'n-parada': 'f',       // остановка — ж.р.
  'n-camino': 'm',       // путь — м.р.
  'n-zona': 'f',         // зона — ж.р.
  // группы (115)
  'n-poblacion': 'n',    // население — с.р.
  'n-mayoria': 'n',      // большинство — с.р.
  'n-minoria': 'n',      // меньшинство — с.р.
  'n-resto': 'm',        // остаток (ru[0]) — м.р. (было «n» — испанский смысл «остальное»)
  'n-monton': 'f',       // куча — ж.р.
  'n-serie': 'm',        // ряд — м.р. (нарушает «е → с.р.»)
  'n-banda': 'f',        // группа (музыкальная) — ж.р.
  // город (116)
  'n-trafico': 'n',      // движение (на дорогах) — с.р. (tráfico м.р.)
  'n-atasco': 'f',       // пробка — ж.р.
  'n-aparcamiento': 'f', // парковка — ж.р.
  'n-tarifa': 'm',       // тариф — м.р.
  'n-descuento': 'f',    // скидка — ж.р.
  'n-peaton': 'm',       // пешеход — м.р.
  // цели (119)
  'n-meta': 'f',         // цель — ж.р.
  'n-plan': 'm',         // план — м.р.
  'n-proyecto': 'm',     // проект — м.р.
  'n-objetivo': 'm',     // цель — м.р.
}

/** Русские переводы, существующие только во мн.ч. */
const RU_PLURAL_ONLY = new Set([
  'n-licencia', // права (водительские) — только мн.ч.
  'n-propina',  // чаевые — только мн.ч.
])

/** Существительные с «Tengo/Necesito», не попадающие в пулы
 *  предметов: состояния и абстракции, у которых «Veo la suerte»
 *  не говорят (аналог HEALTH_ABSTRACT_IDS в templates.ts) */
export const B1_TENER_ONLY_IDS: ReadonlySet<string> = new Set([
  'n-miedo', 'n-suerte', 'n-celos', 'n-verguenza', 'n-confianza',
  'n-alivio', 'n-orgullo', 'n-envidia', 'n-esperanza', 'n-salud',
  'n-exito', 'n-fracaso', 'n-riesgo', 'n-opinion', 'n-sueno',
  'n-riqueza', 'n-pobreza', 'n-destino', 'n-error', 'n-disculpa',
])

/**
 * Русские падежные формы для переводов с предлогами:
 * «Voy a la aduana» → «иду на таможню», «en la parada» → «на остановке».
 */
const RU_CASES: Record<string, Partial<Record<RuCaseKey, string>>> = {
  // --- Уроки 96–98: сервис и поездки ---
  'n-taller': { a: 'в мастерскую', en: 'в мастерской', de: 'из мастерской', sobre: 'о мастерской' },
  'n-urgencia': { a: 'в неотложку', en: 'в неотложке', de: 'из неотложки' },
  'n-aduana': { a: 'на таможню', en: 'на таможне', de: 'с таможни', sobre: 'о таможне' },
  'n-frontera': { a: 'к границе', en: 'на границе', de: 'от границы', sobre: 'о границе' },
  'n-excursion': { a: 'на экскурсию', en: 'на экскурсии', de: 'с экскурсии', sobre: 'об экскурсии' },
  // --- Урок 114: место и пространство ---
  'n-entrada': { a: 'ко входу', en: 'у входа', de: 'от входа', sobre: 'о входе' },
  'n-salida': { a: 'к выходу', en: 'у выхода', de: 'с выхода', sobre: 'о выходе' },
  'n-parada': { a: 'к остановке', en: 'на остановке', de: 'с остановки', sobre: 'об остановке' },
  'n-camino': { a: 'на путь', en: 'на пути', de: 'с пути', sobre: 'о пути' },
  'n-zona': { a: 'в зону', en: 'в зоне', de: 'из зоны', sobre: 'о зоне' },
}

/** Род русского слова в падежной форме, когда она другого слова
 *  (см. expansion.ts) — у B1 таких ловушек нет */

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
// Урок 81–90: subjuntivo-конструкции, коннекторы, por/para
// ============================================================

const B1_ADVERBS_CONNECTORS: Word[] = [
  adv('adv-ojala', 'ojalá', ['хоть бы', 'дай бог'], 81, {}, { ruHint: 'ojalá + subjuntivo: Ojalá llueva — Дай бог, дождь пойдёт. Слово пришло из арабского' }),
  adv('adv-en-cuanto', 'en cuanto', ['как только'], 85, {}, { ruHint: 'En cuanto tenga tiempo, te llamo — Как только будет время, позвоню (+ subjuntivo)' }),
  adv('adv-por-eso', 'por eso', ['поэтому'], 90, { preVerb: true }, { ruHint: 'por — причина: Por eso no voy — Поэтому я не иду' }),
  adv('adv-sin-embargo', 'sin embargo', ['тем не менее', 'однако'], 89, { preVerb: true }, { ruHint: 'Sin embargo, no quiero — Тем не менее, не хочу' }),
  adv('adv-por-supuesto', 'por supuesto', ['конечно', 'разумеется'], 89, {}, { ruHint: 'por supuesto — само собой разумеется' }),
  adv('adv-por-ejemplo', 'por ejemplo', ['например'], 89, {}, { ruHint: 'por ejemplo — вводная фраза, выделяется запятыми' }),
]

const B1_CONSTRUCTIONS: Word[] = [
  cstr('cstr-quiere-que', 'quiero que…', ['хочу, чтобы…'], 82, {
    pattern: 'fixed',
    ru: 'Желание с subjuntivo: Quiero que me llames — Я хочу, чтобы ты позвонил. После quiero, necesito, espero — «que» + subjuntivo («чтобы» + прошедшее).',
    fixedEs: 'Quiero que me llames.',
    fixedRu: 'Я хочу, чтобы ты позвонил.',
  }),
  cstr('cstr-espero-que', 'espero que…', ['надеюсь, что…'], 82, {
    pattern: 'fixed',
    ru: 'Надежда с subjuntivo: Espero que vengas — Надеюсь, ты придёшь. По-русски — «что + будущее», по-испански — subjuntivo.',
    fixedEs: 'Espero que vengas mañana.',
    fixedRu: 'Надеюсь, ты придёшь завтра.',
  }),
  cstr('cstr-necesito-que', 'necesito que…', ['мне нужно, чтобы…'], 82, {
    pattern: 'fixed',
    ru: 'Необходимость с subjuntivo: Necesito que me ayudes — Мне нужно, чтобы ты мне помог.',
    fixedEs: 'Necesito que me ayudes.',
    fixedRu: 'Мне нужно, чтобы ты мне помог.',
  }),
  cstr('cstr-me-alegra-que', 'me alegra que…', ['меня радует, что…'], 83, {
    pattern: 'fixed',
    ru: 'Радость с subjuntivo: Me alegra que hayas venido — Меня радует, что ты пришёл.',
    fixedEs: 'Me alegra que estés aquí.',
    fixedRu: 'Меня радует, что ты здесь.',
  }),
  cstr('cstr-siento-que', 'siento que…', ['мне жаль, что…'], 83, {
    pattern: 'fixed',
    ru: 'Сожаление с subjuntivo: Siento que estés enfermo — Мне жаль, что ты болен.',
    fixedEs: 'Siento que no puedas venir.',
    fixedRu: 'Мне жаль, что ты не можешь прийти.',
  }),
  cstr('cstr-me-molesta-que', 'me molesta que…', ['меня раздражает, что…'], 83, {
    pattern: 'fixed',
    ru: 'Раздражение с subjuntivo: Me molesta que hables así — Меня раздражает, что ты так говоришь.',
    fixedEs: 'Me molesta que llegues tarde.',
    fixedRu: 'Меня раздражает, что ты приходишь поздно.',
  }),
  cstr('cstr-dudo-que', 'dudo que…', ['сомневаюсь, что…'], 84, {
    pattern: 'fixed',
    ru: 'Сомнение с subjuntivo: Dudo que sea verdad — Сомневаюсь, что это правда.',
    fixedEs: 'Dudo que tenga tiempo.',
    fixedRu: 'Сомневаюсь, что у него есть время.',
  }),
  cstr('cstr-no-creo-que', 'no creo que…', ['не думаю, что…'], 84, {
    pattern: 'fixed',
    ru: 'Неверие с subjuntivo: No creo que llueva — Не думаю, что дождь пойдёт. А вот «Creo que llueve» — обычное время: уверенность изъявительное.',
    fixedEs: 'No creo que sea posible.',
    fixedRu: 'Не думаю, что это возможно.',
  }),
  cstr('cstr-es-posible-que', 'es posible que…', ['возможно, что…'], 84, {
    pattern: 'fixed',
    ru: 'Вероятность с subjuntivo: Es posible que tenga razón — Возможно, он прав.',
    fixedEs: 'Es posible que llegue tarde.',
    fixedRu: 'Возможно, он придёт поздно.',
  }),
  cstr('cstr-antes-de-que', 'antes de que…', ['прежде чем…'], 85, {
    pattern: 'fixed',
    ru: '«До того как» с subjuntivo: Antes de que salgas, cierra la ventana — Прежде чем ты уйдёшь, закрой окно.',
    fixedEs: 'Antes de que salgas, cierra la ventana.',
    fixedRu: 'Прежде чем ты уйдёшь, закрой окно.',
  }),
  cstr('cstr-como-si', 'como si…', ['как будто бы…'], 87, {
    pattern: 'fixed',
    ru: 'Сравнение с несбыточным: imperfecto de subjuntivo после como si: Habla como si fuera el jefe — Он говорит, как будто бы он начальник.',
    fixedEs: 'Habla como si fuera el jefe.',
    fixedRu: 'Он говорит, как будто бы он начальник.',
  }),
  cstr('cstr-a-pesar-de', 'a pesar de', ['несмотря на'], 89, {
    pattern: 'fixed',
    ru: 'Уступка: A pesar de la lluvia, salimos — Несмотря на дождь, мы вышли; a pesar de que llueve — несмотря на то, что идёт дождь.',
    fixedEs: 'A pesar de la lluvia, salimos.',
    fixedRu: 'Несмотря на дождь, мы вышли.',
  }),
  cstr('cstr-para-que', 'para que…', ['чтобы (цель)…'], 90, {
    pattern: 'fixed',
    ru: 'Цель с subjuntivo, если подлежащие разные: Te lo doy para que lo leas — Я даю это тебе, чтобы ты это прочитал.',
    fixedEs: 'Te lo doy para que lo leas.',
    fixedRu: 'Я даю это тебе, чтобы ты это прочитал.',
  }),
  cstr('cstr-gracias-por', 'gracias por…', ['спасибо за…'], 90, {
    pattern: 'fixed',
    ru: 'Причина через por: Gracias por todo — Спасибо за всё; Gracias por tu ayuda — Спасибо за твою помощь.',
    fixedEs: 'Gracias por tu ayuda.',
    fixedRu: 'Спасибо за твою помощь.',
  }),
  cstr('cstr-de-acuerdo', 'estoy de acuerdo', ['я согласен'], 92, {
    pattern: 'fixed',
    ru: 'Согласие: Estoy de acuerdo contigo — Я согласен с тобой. Отрицание: No estoy de acuerdo — Я не согласен.',
    fixedEs: 'Estoy de acuerdo contigo.',
    fixedRu: 'Я согласен с тобой.',
  }),
  cstr('cstr-dijo-que', 'dijo que…', ['он сказал, что…'], 117, {
    pattern: 'fixed',
    ru: 'Косвенная речь: чужие слова пересказываются прошедшим: «Estoy cansado» → Dijo que estaba cansado.',
    fixedEs: 'Dijo que estaba cansado.',
    fixedRu: 'Он сказал, что он устал.',
  }),
  cstr('cstr-pregunto-si', 'me preguntó si…', ['он спросил меня, … ли'], 118, {
    pattern: 'fixed',
    ru: 'Косвенный вопрос: ¿Tienes tiempo? → Me preguntó si tenía tiempo — Он спросил меня, есть ли у меня время.',
    fixedEs: 'Me preguntó si tenía tiempo.',
    fixedRu: 'Он спросил меня, есть ли у меня время.',
  }),
  cstr('cstr-se-vende', 'se vende', ['продаётся'], 120, {
    pattern: 'noun',
    ru: 'Безличный пассив: Se vende casa — Продаётся дом; кто продаёт — неважно. Глагол согласуется с подлежащим: Se venden carros — Продаются машины.',
    fixedEs: 'Se vende casa.',
    fixedRu: 'Продаётся дом.',
  }),
  cstr('cstr-se-alquila', 'se alquila', ['сдаётся'], 120, {
    pattern: 'noun',
    ru: 'Безличный пассив: Se alquila apartamento — Сдаётся квартира.',
    fixedEs: 'Se alquila apartamento.',
    fixedRu: 'Сдаётся квартира.',
  }),
  cstr('cstr-se-busca', 'se busca', ['ищется'], 120, {
    pattern: 'noun',
    ru: 'Безличный пассив: Se busca cocinero — Ищется повар (объявление о вакансии).',
    fixedEs: 'Se busca cocinero.',
    fixedRu: 'Ищется повар.',
  }),
]

// ============================================================
// Урок 84–119: существительные B1
// ============================================================

const B1_NOUNS: Word[] = withRuMeta([
  // subjuntivo и сомнение (83–84, 86–88)
  n('n-miedo', 'miedo', 'm', 'miedos', ['страх', 'боязнь'], 83, 'abstract', { ruHint: 'Tengo miedo — Мне страшно; miedo de que + subjuntivo' }),
  n('n-posibilidad', 'posibilidad', 'f', 'posibilidades', ['возможность'], 84, 'abstract'),
  n('n-secretario', 'secretario', 'm', 'secretarios', ['секретарь'], 86, 'person'),
  n('n-traductor', 'traductor', 'm', 'traductores', ['переводчик'], 86, 'person'),
  n('n-contador', 'contador', 'm', 'contadores', ['бухгалтер'], 86, 'person', { ruHint: 'В Латинской Америке бухгалтер — el contador (в Испании — el contable)' }),
  n('n-programador', 'programador', 'm', 'programadores', ['программист'], 86, 'person'),
  n('n-sueno', 'sueño', 'm', 'sueños', ['мечта', 'сон'], 88, 'abstract', { ruHint: 'Tengo un sueño — У меня есть мечта; dormir — спать' }),
  n('n-riqueza', 'riqueza', 'f', 'riquezas', ['богатство'], 88, 'abstract'),
  n('n-pobreza', 'pobreza', 'f', 'pobrezas', ['бедность'], 88, 'abstract'),

  // время (91)
  n('n-pasado', 'pasado', 'm', 'pasados', ['прошлое'], 91, 'abstract'),
  n('n-presente', 'presente', 'm', 'presentes', ['настоящее (время)'], 91, 'abstract'),
  n('n-futuro', 'futuro', 'm', 'futuros', ['будущее'], 91, 'abstract'),
  n('n-epoca', 'época', 'f', 'épocas', ['пора', 'эпоха'], 91, 'abstract', { ruHint: 'en mi época — в моё время' }),
  n('n-siglo', 'siglo', 'm', 'siglos', ['век', 'столетие'], 91, 'abstract'),
  n('n-decada', 'década', 'f', 'décadas', ['десятилетие'], 91, 'abstract'),
  n('n-destino', 'destino', 'm', 'destinos', ['судьба'], 91, 'abstract'),

  // мнение (92)
  n('n-opinion', 'opinión', 'f', 'opiniones', ['мнение'], 92, 'abstract', { ruHint: 'En mi opinión — По моему мнению; -ón → -ones во мн.ч.' }),

  // работа (93)
  n('n-entrevista', 'entrevista', 'f', 'entrevistas', ['собеседование', 'интервью'], 93, 'abstract'),
  n('n-curriculum', 'currículum', 'm', 'currículums', ['резюме'], 93, 'abstract', { esAlt: ['currículum vitae'] }),
  n('n-contrato', 'contrato', 'm', 'contratos', ['договор', 'контракт'], 93, 'abstract'),
  n('n-puesto', 'puesto', 'm', 'puestos', ['должность', 'рабочее место'], 93, 'place'),
  n('n-experiencia', 'experiencia', 'f', 'experiencias', ['опыт'], 93, 'abstract', { ruHint: 'Tengo cinco años de experiencia — У меня пять лет опыта' }),
  n('n-candidato', 'candidato', 'm', 'candidatos', ['кандидат'], 93, 'person', { ruHint: 'la candidata — кандидат (женщина)' }),

  // квартира (94)
  n('n-alquiler', 'alquiler', 'm', 'alquileres', ['аренда'], 94, 'abstract', { ruHint: 'El alquiler es caro — Аренда дорогая' }),
  n('n-vecino', 'vecino', 'm', 'vecinos', ['сосед'], 94, 'person'),
  n('n-ruido', 'ruido', 'm', 'ruidos', ['шум'], 94, 'thing'),
  n('n-inquilino', 'inquilino', 'm', 'inquilinos', ['квартирант', 'арендатор'], 94, 'person'),
  n('n-casero', 'casero', 'm', 'caseros', ['домовладелец'], 94, 'person', { ruHint: 'el casero — тот, кто сдаёт квартиру (Лат. Ам.)' }),
  n('n-piso', 'piso', 'm', 'pisos', ['этаж'], 94, 'thing', { ruHint: 'en el segundo piso — на втором этаже; в Испании piso — ещё и «квартира»' }),
  n('n-mudanza', 'mudanza', 'f', 'mudanzas', ['переезд'], 94, 'abstract'),

  // деньги (95)
  n('n-ahorro', 'ahorro', 'm', 'ahorros', ['экономия', 'накопления'], 95, 'abstract'),
  n('n-factura', 'factura', 'f', 'facturas', ['квитанция', 'счёт (документ)'], 95, 'thing'),
  n('n-presupuesto', 'presupuesto', 'm', 'presupuestos', ['бюджет'], 95, 'abstract'),
  n('n-cuenta-bancaria', 'cuenta bancaria', 'f', 'cuentas bancarias', ['банковский счёт'], 95, 'thing'),

  // услуги (96)
  n('n-taller', 'taller', 'm', 'talleres', ['мастерская'], 96, 'place'),
  n('n-averia', 'avería', 'f', 'averías', ['поломка'], 96, 'abstract'),
  n('n-reparacion', 'reparación', 'f', 'reparaciones', ['ремонт'], 96, 'abstract'),
  n('n-herramienta', 'herramienta', 'm', 'herramientas', ['инструмент'], 96, 'thing'),

  // клиника (97)
  n('n-salud', 'salud', 'f', 'saludes', ['здоровье'], 97, 'abstract', { ruHint: 'La salud es importante — Здоровье важно; «здоровье» по-русски с.р., по-испански ж.р.' }),
  n('n-analisis', 'análisis', 'm', 'análisis', ['анализ'], 97, 'abstract', { ruHint: 'un análisis de sangre — анализ крови; форма ед.ч. и мн.ч. одинаковая' }),
  n('n-vacuna', 'vacuna', 'f', 'vacunas', ['прививка'], 97, 'abstract'),
  n('n-sintoma', 'síntoma', 'm', 'síntomas', ['симптом'], 97, 'abstract'),
  n('n-urgencia', 'urgencia', 'f', 'urgencias', ['неотложка'], 97, 'place', { ruHint: 'Voy a urgencias — Я иду в неотложку' }),

  // путешествия (98)
  n('n-reserva', 'reserva', 'f', 'reservas', ['бронь'], 98, 'abstract'),
  n('n-excursion', 'excursión', 'f', 'excursiones', ['экскурсия'], 98, 'abstract'),
  n('n-frontera', 'frontera', 'f', 'fronteras', ['граница'], 98, 'place'),
  n('n-aduana', 'aduana', 'f', 'aduanas', ['таможня'], 98, 'place'),
  n('n-alojamiento', 'alojamiento', 'm', 'alojamientos', ['жильё', 'ночлег'], 98, 'place'),

  // стихии (99)
  n('n-tormenta', 'tormenta', 'f', 'tormentas', ['гроза', 'буря'], 99, 'abstract'),
  n('n-trueno', 'trueno', 'm', 'truenos', ['гром'], 99, 'thing'),
  n('n-relampago', 'relámpago', 'm', 'relámpagos', ['молния'], 99, 'thing'),
  n('n-huracan', 'huracán', 'm', 'huracanes', ['ураган'], 99, 'abstract', { ruHint: 'Сезон ураганов на Кубе — junio a noviembre' }),
  n('n-inundacion', 'inundación', 'f', 'inundaciones', ['наводнение'], 99, 'abstract'),
  n('n-sequia', 'sequía', 'f', 'sequías', ['засуха'], 99, 'abstract'),
  n('n-alerta', 'alerta', 'f', 'alertas', ['тревога', 'оповещение'], 99, 'abstract'),
  n('n-dano', 'daño', 'm', 'daños', ['ущерб', 'вред'], 99, 'abstract'),
  n('n-temblor', 'temblor', 'm', 'temblores', ['толчок (землетрясение)'], 99, 'abstract'),

  // автомобиль (100)
  n('n-gasolina', 'gasolina', 'f', 'gasolinas', ['бензин'], 100, 'thing', { ruHint: 'No hay gasolina — Нет бензина' }),
  n('n-licencia', 'licencia', 'f', 'licencias', ['права (водительские)'], 100, 'thing', { ruHint: '¿Tienes licencia? — У тебя есть права?; по-русски только мн.ч.' }),
  n('n-accidente', 'accidente', 'm', 'accidentes', ['авария', 'несчастный случай'], 100, 'abstract'),
  n('n-neumatico', 'neumático', 'm', 'neumáticos', ['шина'], 100, 'thing', { esAlt: ['llanta'], ruHint: 'В Латинской Америке шину часто называют llanta' }),
  n('n-senal', 'señal', 'f', 'señales', ['знак', 'сигнал'], 100, 'thing'),
  n('n-velocidad', 'velocidad', 'f', 'velocidades', ['скорость'], 100, 'abstract'),

  // эмоции II (101)
  n('n-celos', 'celos', 'm', 'celos', ['ревность'], 101, 'abstract', { ruHint: 'Tengo celos — Я ревную; по-испански только мн.ч., по-русски — ед.ч.' }),
  n('n-confianza', 'confianza', 'f', 'confianzas', ['доверие'], 101, 'abstract'),
  n('n-verguenza', 'vergüenza', 'f', 'vergüenzas', ['стыд'], 101, 'abstract', { ruHint: 'Me da vergüenza — Мне стыдно' }),
  n('n-alivio', 'alivio', 'm', 'alivios', ['облегчение'], 101, 'abstract'),
  n('n-orgullo', 'orgullo', 'f', 'orgullos', ['гордость'], 101, 'abstract'),
  n('n-envidia', 'envidia', 'f', 'envidias', ['зависть'], 101, 'abstract'),
  n('n-esperanza', 'esperanza', 'f', 'esperanzas', ['надежда'], 101, 'abstract'),

  // отношения (102)
  n('n-pelea', 'pelea', 'f', 'peleas', ['ссора', 'драка'], 102, 'abstract'),
  n('n-boda', 'boda', 'f', 'bodas', ['свадьба'], 102, 'abstract'),
  n('n-divorcio', 'divorcio', 'm', 'divorcios', ['развод'], 102, 'abstract'),
  n('n-compromiso', 'compromiso', 'm', 'compromisos', ['обязательство', 'помолвка'], 102, 'abstract'),
  n('n-beso', 'beso', 'm', 'besos', ['поцелуй'], 102, 'thing', { ruHint: 'un beso — поцелуй (besar — целовать, урок 64)' }),
  n('n-anillo', 'anillo', 'm', 'anillos', ['кольцо'], 102, 'thing'),

  // успех (105)
  n('n-exito', 'éxito', 'm', 'éxitos', ['успех'], 105, 'abstract', { ruHint: 'Ловушка: éxito — это УСПЕХ, не «выход» (выход — la salida)' }),
  n('n-fracaso', 'fracaso', 'm', 'fracasos', ['неудача', 'провал'], 105, 'abstract'),
  n('n-suerte', 'suerte', 'f', 'suertes', ['удача'], 105, 'abstract', { ruHint: '¡Buena suerte! — Удачи!; tener suerte — быть везучим' }),
  n('n-oportunidad', 'oportunidad', 'f', 'oportunidades', ['шанс', 'возможность'], 105, 'abstract'),
  n('n-riesgo', 'riesgo', 'm', 'riesgos', ['риск'], 105, 'abstract'),

  // правила (106)
  n('n-ley', 'ley', 'f', 'leyes', ['закон'], 106, 'abstract'),
  n('n-permiso', 'permiso', 'm', 'permisos', ['разрешение'], 106, 'abstract', { ruHint: 'Con permiso — С разрешения (когда проходишь мимо)' }),
  n('n-multa', 'multa', 'm', 'multas', ['штраф'], 106, 'abstract'),
  n('n-formulario', 'formulario', 'm', 'formularios', ['бланк', 'анкета'], 106, 'thing'),
  n('n-firma', 'firma', 'f', 'firmas', ['подпись'], 106, 'thing'),

  // медиа (107)
  n('n-noticia', 'noticia', 'f', 'noticias', ['новость'], 107, 'abstract'),
  n('n-periodico', 'periódico', 'f', 'periódicos', ['газета'], 107, 'thing'),
  n('n-prensa', 'prensa', 'f', 'prensas', ['пресса'], 107, 'abstract'),
  n('n-anuncio', 'anuncio', 'm', 'anuncios', ['объявление', 'реклама'], 107, 'abstract'),
  n('n-programa', 'programa', 'm', 'programas', ['программа', 'шоу'], 107, 'abstract'),
  n('n-canal', 'canal', 'm', 'canales', ['канал'], 107, 'thing'),
  n('n-revista', 'revista', 'm', 'revistas', ['журнал'], 107, 'thing'),

  // общество (108)
  n('n-basura', 'basura', 'm', 'basuras', ['мусор'], 108, 'thing'),
  n('n-contaminacion', 'contaminación', 'f', 'contaminaciones', ['загрязнение'], 108, 'abstract'),
  n('n-energia', 'energía', 'f', 'energías', ['энергия'], 108, 'thing'),
  n('n-desempleo', 'desempleo', 'f', 'desempleos', ['безработица'], 108, 'abstract'),
  n('n-derecho', 'derecho', 'm', 'derechos', ['право'], 108, 'abstract', { ruHint: 'los derechos humanos — права человека; también «прямо» (todo derecho)' }),
  n('n-ciudadano', 'ciudadano', 'm', 'ciudadanos', ['гражданин'], 108, 'person'),
  n('n-gobierno', 'gobierno', 'm', 'gobiernos', ['правительство'], 108, 'abstract'),

  // абстрактные (113)
  n('n-decision', 'decisión', 'f', 'decisiones', ['решение'], 113, 'abstract', { ruHint: 'Tomé una decisión — Я принял решение' }),
  n('n-deseo', 'deseo', 'm', 'deseos', ['желание'], 113, 'abstract'),
  n('n-consejo', 'consejo', 'm', 'consejos', ['совет'], 113, 'abstract'),
  n('n-solucion', 'solución', 'f', 'soluciones', ['решение (выход)'], 113, 'abstract', { ruHint: 'No hay solución — Нет решения; -ón → -ones' }),
  n('n-cambio', 'cambio', 'f', 'cambios', ['перемена', 'сдача'], 113, 'abstract', { ruHint: 'el cambio — и «перемена», и «сдача» (в магазине)' }),
  n('n-disculpa', 'disculpa', 'f', 'disculpas', ['извинение'], 113, 'abstract'),
  n('n-aumento', 'aumento', 'm', 'aumentos', ['повышение'], 113, 'abstract'),
  n('n-error', 'error', 'f', 'errores', ['ошибка'], 113, 'abstract'),

  // место (114)
  n('n-entrada', 'entrada', 'f', 'entradas', ['вход', 'билет'], 114, 'thing', { ruHint: 'la entrada — и «вход», и «билет» (на концерт)' }),
  n('n-salida', 'salida', 'f', 'salidas', ['выход'], 114, 'thing'),
  n('n-distancia', 'distancia', 'f', 'distancias', ['расстояние'], 114, 'abstract'),
  n('n-direccion', 'dirección', 'm', 'direcciones', ['адрес', 'направление'], 114, 'thing'),
  n('n-parada', 'parada', 'f', 'paradas', ['остановка'], 114, 'place'),
  n('n-camino', 'camino', 'm', 'caminos', ['путь', 'дорога'], 114, 'place'),
  n('n-zona', 'zona', 'f', 'zonas', ['зона', 'район'], 114, 'place'),

  // группы (115)
  n('n-poblacion', 'población', 'f', 'poblaciones', ['население'], 115, 'abstract'),
  n('n-mayoria', 'mayoría', 'f', 'mayorías', ['большинство'], 115, 'abstract'),
  n('n-minoria', 'minoría', 'f', 'minorías', ['меньшинство'], 115, 'abstract'),
  n('n-resto', 'resto', 'm', 'restos', ['остаток', 'остальное'], 115, 'abstract', { ruHint: 'el resto — остальные (люди)' }),
  n('n-monton', 'montón', 'f', 'montones', ['куча'], 115, 'abstract', { ruHint: 'un montón de gente — куча народу; -ón → -ones' }),
  n('n-serie', 'serie', 'm', 'series', ['ряд', 'серия'], 115, 'abstract'),
  n('n-banda', 'banda', 'f', 'bandas', ['группа'], 115, 'thing', { ruHint: 'la banda — музыкальная группа; «Я — группа» не говорят, поэтому вне профессий' }),

  // город (116)
  n('n-trafico', 'tráfico', 'm', 'tráficos', ['движение (на дорогах)'], 116, 'abstract'),
  n('n-atasco', 'atasco', 'm', 'atascos', ['пробка'], 116, 'abstract'),
  n('n-aparcamiento', 'aparcamiento', 'm', 'aparcamientos', ['парковка'], 116, 'place', { esAlt: ['parqueo'], ruHint: 'В Латинской Америке чаще parqueo' }),
  n('n-tarifa', 'tarifa', 'm', 'tarifas', ['тариф'], 116, 'abstract'),
  n('n-propina', 'propina', 'f', 'propinas', ['чаевые'], 116, 'thing', { ruHint: 'Dejé una propina — Я оставил чаевые; по-русски только мн.ч.' }),
  n('n-descuento', 'descuento', 'm', 'descuentos', ['скидка'], 116, 'abstract'),
  n('n-peaton', 'peatón', 'm', 'peatones', ['пешеход'], 116, 'person'),

  // цели (119)
  n('n-meta', 'meta', 'f', 'metas', ['цель'], 119, 'abstract'),
  n('n-plan', 'plan', 'm', 'planes', ['план'], 119, 'abstract'),
  n('n-proyecto', 'proyecto', 'm', 'proyectos', ['проект'], 119, 'abstract'),
  n('n-objetivo', 'objetivo', 'm', 'objetivos', ['задача', 'цель'], 119, 'abstract'),
])

// ============================================================
// Урок 93–112: прилагательные B1
// ============================================================

const B1_ADJECTIVES: Word[] = [
  a('a-seguro', 'seguro', ['уверенный', 'уверен'], 84, regA('seguro'), true, {
    ruHint: 'Estar seguro de que… — Быть уверенным в том, что…; seguro ещё «безопасный» и «страховой»',
    ruComp: 'увереннее',
  }),
  a('a-capacitado', 'capacitado', ['квалифицированный'], 93, regA('capacitado'), false, {
    esAlt: ['calificado'],
    ruHint: 'Un empleado capacitado — Квалифицированный сотрудник',
  }),
  a('a-ruidoso', 'ruidoso', ['шумный'], 94, regA('ruidoso'), false, { ruComp: 'шумнее' }),
  a('a-silencioso', 'silencioso', ['тихий'], 94, regA('silencioso'), false, { ruComp: 'тише' }),
  a('a-roto', 'roto', ['сломанный'], 96, { m: 'roto', f: 'rota', mp: 'rotos', fp: 'rotas' }, true, {
    ruHint: 'El carro está roto — Машина сломана; причастие romper как прилагательное (с estar)',
  }),
  a('a-sano', 'sano', ['здоровый'], 97, regA('sano'), true, {
    ruHint: 'Estoy sano — Я здоров; la comida sana — здоровая еда',
    ruComp: 'здоровее',
  }),
  a('a-responsable', 'responsable', ['ответственный'], 103, invA('responsable', 'responsables')),
  a('a-puntual', 'puntual', ['пунктуальный'], 103, invA('puntual', 'puntuales'), false, {
    ruHint: 'Siempre llega puntual — Он всегда приходит вовремя',
  }),
  a('a-generoso', 'generoso', ['щедрый'], 103, regA('generoso'), false, { ruComp: 'щедрее' }),
  a('a-valiente', 'valiente', ['смелый', 'храбрый'], 103, invA('valiente', 'valientes'), false, { ruComp: 'смелее' }),
  a('a-cuidadoso', 'cuidadoso', ['осторожный'], 103, regA('cuidadoso'), false, { ruComp: 'осторожнее' }),
  a('a-sincero', 'sincero', ['искренний', 'честный'], 103, regA('sincero')),
  a('a-humilde', 'humilde', ['скромный'], 103, invA('humilde', 'humildes'), false, { ruComp: 'скромнее' }),
  a('a-terco', 'terco', ['упрямый'], 103, regA('terco'), false, { ruHint: 'по-русски: упёртый как баран' }),
  a('a-maduro', 'maduro', ['зрелый'], 103, regA('maduro'), false, { ruHint: 'maduro ещё «спелый» (о фруктах)' }),
  a('a-timido', 'tímido', ['застенчивый'], 103, regA('tímido')),
  a('a-amable', 'amable', ['любезный', 'добрый'], 103, invA('amable', 'amables'), false, {
    ruHint: 'Sé amable — Будь добрым; Частое: muy amable — очень любезно (в ответ на услугу)',
  }),
  a('a-ordenado', 'ordenado', ['аккуратный', 'организованный'], 112, regA('ordenado'), false, { ruComp: 'аккуратнее' }),
  a('a-desordenado', 'desordenado', ['неаккуратный'], 112, regA('desordenado')),
  a('a-cortes', 'cortés', ['вежливый'], 112, invA('cortés', 'corteses'), false, {
    ruHint: 'Во мн.ч. corteses; аналог simpático урока 62',
  }),
  a('a-util', 'útil', ['полезный'], 112, invA('útil', 'útiles'), false, { ruComp: 'полезнее' }),
  a('a-conveniente', 'conveniente', ['подходящий', 'удобный'], 112, invA('conveniente', 'convenientes')),
  a('a-necesario', 'necesario', ['необходимый', 'нужный'], 112, regA('necesario')),
  a('a-posible', 'posible', ['возможный'], 112, invA('posible', 'posibles')),
  a('a-imposible', 'imposible', ['невозможный'], 112, invA('imposible', 'imposibles')),
]

// ============================================================
// Свод: все слова B1 (глаголы — из b1-verbs.ts, без русской
// мета: у глаголов нет родов и падежей)
// ============================================================

export const B1_WORDS: Word[] = [
  ...B1_ADVERBS_CONNECTORS,
  ...B1_CONSTRUCTIONS,
  ...B1_NOUNS,
  ...B1_VERBS,
  ...B1_ADJECTIVES,
]
