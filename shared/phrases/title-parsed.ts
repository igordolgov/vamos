// ============================================================
// shared/phrases/title-parsed.ts — разбор грамматической формулы
// в названии шаблона конструктора («существит. + estar + en +
// место») на части для отрисовки пилюлями (TemplateTitle.vue).
//
// Цвета пилюль — та же легенда, что у собранной фразы
// (.word-tile--* в main.css): существительное и числительное —
// синие, местоимение — янтарная, глагол и его формы (инфинитив,
// возвратный, модальный, повелительное, причастие, герундий) —
// красные, прилагательное — фиолетовая, наречие — зелёная.
// Серые пилюли пунктиром — семантический слот, куда подставится
// слово из выученных (место, профессия, часть тела…).
// Без пилюли — фиксированные испанские слова и пометы
// (estar, en, hay que, (e → ie), ?…).
// ============================================================

export type TitlePartKind =
  | 'noun' // существит., числительное — синяя пилюля
  | 'pronoun' // местоимение — янтарная пилюля
  | 'verb' // глагол и его формы — красная пилюля
  | 'adj' // прилагат. — фиолетовая пилюля
  | 'adverb' // наречие — зелёная пилюля
  | 'slot' // подставится слово из выученных — серая пилюля пунктиром
  | 'plain' // фиксированное слово/помета — без пилюли
  | 'sep' // разделитель «+»

export interface TitlePart {
  text: string
  kind: TitlePartKind
}

/**
 * Метки частей речи. Длинные — первыми: «наречие образа
 * действия» матчится раньше, чем «наречие».
 */
const POS_LABELS: ReadonlyArray<{ label: string; kind: TitlePartKind }> = [
  { label: 'наречие образа действия', kind: 'adverb' },
  { label: 'возвратный глагол', kind: 'verb' },
  { label: 'модальный глагол', kind: 'verb' },
  { label: 'повелительное (Вы)', kind: 'verb' },
  { label: 'повелительное (ты)', kind: 'verb' },
  { label: 'числительное', kind: 'noun' },
  { label: 'местоимение', kind: 'pronoun' },
  { label: 'прилагат.', kind: 'adj' },
  { label: 'существит.', kind: 'noun' },
  { label: 'инфинитив', kind: 'verb' },
  { label: 'причастие', kind: 'verb' },
  { label: 'герундий', kind: 'verb' },
  { label: 'глагол', kind: 'verb' },
  { label: 'наречие', kind: 'adverb' },
]

const CYR = /[а-яё]/i
const LAT = /[a-z]/i

/**
 * Метка части речи в начале строки. После метки не должна идти
 * русская буква («существит.?» — метка + «?», а «глаголами» —
 * не «глагол»).
 */
function posPrefix(s: string): { label: string; kind: TitlePartKind } | null {
  for (const pos of POS_LABELS) {
    if (!s.startsWith(pos.label)) continue
    const next = s[pos.label.length]
    if (next === undefined || !CYR.test(next)) return pos
  }
  return null
}

/**
 * Один сегмент (между « + »). Метка части речи — пилюля, всё
 * что после неё в этом сегменте — помета простым текстом
 * («(e → ie)», «(заказ)», «?», «, без дополнения»). Сегмент
 * целиком из русских букв без метки — семантический слот
 * (место, профессия, часть тела…); сегмент с латиницей —
 * фиксированные испанские слова, тоже простым текстом.
 */
function parseSegment(seg: string, parts: TitlePart[]): void {
  const pos = posPrefix(seg)
  if (pos) {
    parts.push({ text: pos.label, kind: pos.kind })
    const rest = seg.slice(pos.label.length)
    if (rest.trim()) parts.push({ text: rest, kind: 'plain' })
    return
  }
  if (CYR.test(seg) && !LAT.test(seg)) {
    parts.push({ text: seg, kind: 'slot' })
  } else {
    parts.push({ text: seg, kind: 'plain' })
  }
}

/**
 * Разбор названия на части. Инвариант (проверяется тестом по
 * всем 168 шаблонам): склейка текстов частей без пробелов
 * восстанавливает исходное название — при отрисовке ничего
 * не теряется.
 */
export function parseTemplateTitle(title: string): TitlePart[] {
  const parts: TitlePart[] = []
  title.split(' + ').forEach((seg, i) => {
    if (i > 0) parts.push({ text: '+', kind: 'sep' })
    parseSegment(seg, parts)
  })
  return parts
}
