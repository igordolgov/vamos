// ============================================================
// shared/phrases/concept.ts — адаптивные схемы концептов
// (сводный план, слой C, п.4.3: образная поддержка по Mayer).
//
// Каждой контрастной группе шаблонов соответствует одна схема:
// ser/estar — «ядро/оболочка», три прошедших — «линия времени»,
// gustar — «источник → поток → получатель». Схема показывается
// в разборе ошибки, когда сработал триггер «2 ошибки подряд в
// шаблоне» (shouldShowConceptSchema в review.ts): картинка
// догоняет то, что не дошло словами.
//
// Рисует схему компонент ConceptSchema.vue (SVG по id);
// здесь — реестр и резолверы (лёгкий модуль: только типы).
// ============================================================

import type { Template } from './schema'

/** Схема концепта: образ + подписи (ru/es, как PHRASE_FUNCTIONS) */
export interface ConceptSchemaDef {
  /** id схемы — по нему ConceptSchema.vue выбирает SVG */
  id: string
  /** Контрастная группа, к которой схема применима по умолчанию */
  group: string
  /** Заголовок схемы */
  ru: string
  es: string
  /** Как читать образ (подпись под картинкой) */
  noteRu: string
  noteEs: string
}

/**
 * Схемы всех контрастных групп корпуса. Новый contrastGroup без
 * схемы здесь — ошибка покрытия: test/unit/concept.spec проверяет,
 * что у каждой группы в шаблонах есть схема.
 */
export const CONCEPT_SCHEMAS: ConceptSchemaDef[] = [
  {
    id: 'core-shell',
    group: 'ser-estar',
    ru: 'Ядро и оболочка',
    es: 'Núcleo y cáscara',
    noteRu: 'ser — ядро: кем человек или предмет ЯВЛЯЕТСЯ всегда (профессия, качество). estar — оболочка: состояние и место — то, что меняется сейчас',
    noteEs: 'ser — el núcleo: lo que algo ES siempre. estar — la cáscara: estado y lugar, lo que cambia ahora',
  },
  {
    id: 'owner-exist',
    group: 'tener-haber',
    ru: 'У кого-то или вообще есть',
    es: 'Tener o haber',
    noteRu: 'tener — предмет У кого-то (конкретный владелец). hay — предмет вообще существует, без владельца (впервые упомянут)',
    noteEs: 'tener — el objeto pertenece a alguien. hay — el objeto simplemente existe',
  },
  {
    id: 'exist-locate',
    group: 'hay-estar',
    ru: 'Есть (где-то) и находится (где именно)',
    es: 'Hay o está',
    noteRu: 'hay — предмет появляется в разговоре впервые («на улице есть какой-то банк»). está — конкретный, знакомый предмет на своём месте («банк — вот он»)',
    noteEs: 'hay — algo existe por primera vez en la conversación. está — algo concreto en su lugar',
  },
  {
    id: 'future-path',
    group: 'ir-futuro',
    ru: 'Два пути в будущее',
    es: 'Dos caminos al futuro',
    noteRu: 'ir a + инфинитив — короткая дорога: план, ближайшее будущее. futuro (comeré) — длинная: прогноз, обещание, далёкое время',
    noteEs: 'ir a — el camino corto: plan, futuro cercano. futuro simple — el camino largo: predicción, promesa',
  },
  {
    id: 'process-fact',
    group: 'gerund-present',
    ru: 'Процесс или факт',
    es: 'Proceso o hecho',
    noteRu: 'estar + герундий — процесс прямо сейчас (смотрю на него и вижу: он ест). presente — факт, привычка (он ест обычно/каждый день)',
    noteEs: 'estar + gerundio — proceso ahora mismo. presente — hecho, costumbre',
  },
  {
    id: 'backdrop-point',
    group: 'imperf-indef',
    ru: 'Фон и точка',
    es: 'Fondo y punto',
    noteRu: 'imperfecto — фон: что происходило «вообще», без конца и начала. indefinido — точка: событие с началом и концом («вчера»)',
    noteEs: 'imperfecto — el fondo: qué pasaba en general. indefinido — el punto: un evento terminado',
  },
  {
    id: 'open-closed',
    group: 'perf-indef',
    ru: 'Окно открыто или закрыто',
    es: 'Ventana abierta o cerrada',
    noteRu: 'perfecto — окно от прошлого до СЕЙЧАС открыто (сегодня/на этой неделе: «ya he comido»). indefinido — окно закрыто: «ayer» отрезано от настоящего',
    noteEs: 'perfecto — la ventana llega hasta ahora (hoy, esta semana). indefinido — la ventana está cerrada (ayer)',
  },
  {
    id: 'real-wish',
    group: 'subj-indic',
    ru: 'Реальный и желаемый мир',
    es: 'Mundo real y deseado',
    noteRu: 'indicativo — сплошной контур: факт, о котором говорят как о реальном. subjuntivo — пунктирный: желание, сомнение, ещё не существующее («quiero que sea…»)',
    noteEs: 'indicativo — contorno sólido: hecho real. subjuntivo — contorno punteado: deseo, duda',
  },
  {
    id: 'direct-soft',
    group: 'quiero-gustaria',
    ru: 'Прямое желание и мягкое пожелание',
    es: 'Deseo directo o suave',
    noteRu: 'quiero — прямая жирная стрелка: прямо говорю, что хочу. gustaría — тонкая волнистая: смягчённо, вежливо («хотелось бы»)',
    noteEs: 'quiero — flecha directa. gustaría — flecha suave, cortés',
  },
  {
    id: 'object-recipient',
    group: 'lo-le',
    ru: 'Что и кому',
    es: 'Qué y a quién',
    noteRu: 'lo — ЧТО (прямой объект: вещь, которую дают). le — КОМУ (получатель). По-русски оба «его/ей»: «Даю его ей» → «Se lo doy»',
    noteEs: 'lo — QUÉ (objeto directo). le — A QUIÉN (destinatario)',
  },
]

export function schemaById(id: string): ConceptSchemaDef | null {
  return CONCEPT_SCHEMAS.find((s) => s.id === id) ?? null
}

/**
 * Схема шаблона: явный conceptId (если когда-нибудь разметим шаблон
 * отдельно от группы) или схема его контрастной группы. null —
 * у шаблона нет контрастной группы (нет и схемы).
 */
export function schemaForTemplate(
  t: Pick<Template, 'conceptId' | 'contrastGroup'> | undefined,
): ConceptSchemaDef | null {
  if (!t) return null
  if (t.conceptId) return schemaById(t.conceptId)
  if (!t.contrastGroup) return null
  return CONCEPT_SCHEMAS.find((s) => s.group === t.contrastGroup) ?? null
}
