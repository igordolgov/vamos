// ============================================================
// shared/data/words/index.ts — сводный словарь приложения.
//
// Экспортирует все слова и быстрые индексы-словари для движка
// фраз, страниц и статистики.
// ============================================================

import type { PartOfSpeech, Word } from '../../types'
import { LESSON_WORDS } from '../curriculum'
import { ADJECTIVES } from './adjectives'
import { CONJUNCTIONS, CONSTRUCTIONS, NUMBERS, ADVERBS, PREPOSITIONS, QUESTIONS } from './preps-adverbs-etc'
import { DETERMINERS, PRONOUNS } from './pronouns-determiners'
import { NOUNS } from './nouns'
import { VERBS } from './verbs'
import { EXPANSION_ADJECTIVES, EXPANSION_ADVERBS, EXPANSION_CONSTRUCTIONS, EXPANSION_NOUNS, EXPANSION_VERBS } from './expansion'

/**
 * Все слова приложения (уровень A1: 39 уроков; A2: уроки 40–47 —
 * включаются переключателем). Порядок уроков задаёт curriculum.ts
 * (частотность, не части речи): здесь назначаем словам номера уроков
 * по учебному плану и проверяем, что план покрывает словарь целиком —
 * без пропусков и дублей.
 */
function buildAllWords(): Word[] {
  const lessonOf = new Map<string, number>()
  LESSON_WORDS.forEach((ids, i) => {
    for (const id of ids) {
      if (lessonOf.has(id)) throw new Error(`curriculum.ts: слово ${id} в уроках ${lessonOf.get(id)} и ${i + 1}`)
      lessonOf.set(id, i + 1)
    }
  })
  const raw: Word[] = [
    ...PRONOUNS,
    ...DETERMINERS,
    ...VERBS,
    ...NOUNS,
    ...ADJECTIVES,
    ...PREPOSITIONS,
    ...ADVERBS,
    ...QUESTIONS,
    ...CONJUNCTIONS,
    ...NUMBERS,
    ...CONSTRUCTIONS,
    // Расширение A1–A2 (уроки 51–67 + этикет в уроках 1/3 + цвета в 20)
    ...EXPANSION_NOUNS,
    ...EXPANSION_VERBS,
    ...EXPANSION_ADJECTIVES,
    ...EXPANSION_ADVERBS,
    ...EXPANSION_CONSTRUCTIONS,
  ]
  return raw.map((w) => {
    const lesson = lessonOf.get(w.id)
    if (!lesson) throw new Error(`curriculum.ts: слово ${w.id} не входит ни в один урок`)
    return lesson !== w.lesson ? { ...w, lesson } : w
  })
}

export const ALL_WORDS: Word[] = buildAllWords()

/** Количество слов в словаре (для статистики и дашборда) */
export const WORD_COUNT = ALL_WORDS.length

/** Быстрый поиск слова по идентификатору */
export const WORDS_BY_ID: Readonly<Record<string, Word>> = Object.fromEntries(
  ALL_WORDS.map((w) => [w.id, w]),
)

/** Получить слово по id (с проверкой существования) */
export function getWord(id: string): Word {
  const w = WORDS_BY_ID[id]
  if (!w) throw new Error(`Неизвестный идентификатор слова: ${id}`)
  return w
}

/** Безопасный поиск по id (возвращает undefined, если слова нет) */
export function findWord(id: string): Word | undefined {
  return WORDS_BY_ID[id]
}

/** Слова по частям речи (для страницы «Слова» и статистики) */
export function wordsByPos(pos: PartOfSpeech): Word[] {
  return ALL_WORDS.filter((w) => w.pos === pos)
}

/** Слова конкретного урока в исходном порядке */
export function wordsByLesson(lesson: number): Word[] {
  return ALL_WORDS.filter((w) => w.lesson === lesson)
}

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
