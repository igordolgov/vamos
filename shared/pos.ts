// ============================================================
// shared/pos.ts — подписи частей речи (лёгкий модуль).
// Выделен из data/words: нужен на дашборде и карточках слов,
// а весь словарь в стартовый бандл тянуть нельзя.
// ============================================================

import type { PartOfSpeech } from './types'

/** Человеческое название части речи (для интерфейса) */

export const POS_LABELS: Record<PartOfSpeech, { ru: string; es: string; icon: string }> = {
  pronoun: { ru: 'местоимения', es: 'pronombres', icon: 'user' },
  determiner: { ru: 'артикли', es: 'artículos', icon: 'case-upper' },
  verb: { ru: 'глаголы', es: 'verbos', icon: 'activity' },
  noun: { ru: 'существительные', es: 'sustantivos', icon: 'package' },
  adjective: { ru: 'прилагательные', es: 'adjetivos', icon: 'palette' },
  preposition: { ru: 'предлоги', es: 'preposiciones', icon: 'compass' },
  adverb: { ru: 'наречия', es: 'adverbios', icon: 'clock' },
  question: { ru: 'вопросы', es: 'preguntas', icon: 'circle-question-mark' },
  conjunction: { ru: 'союзы', es: 'conjunciones', icon: 'link' },
  number: { ru: 'числа', es: 'números', icon: 'hash' },
  construction: { ru: 'конструкции', es: 'construcciones', icon: 'hammer' },
}
