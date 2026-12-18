// ============================================================
// test/components/phrase-colored-text.spec.ts — раскраска слов
// В ТЕКСТЕ фраз (PhraseColoredText + проп colored в тесте-выборе):
// colored=false → обычный текст; colored=true → слова в спанах
// .ruw--{pos}, текст не искажён, пробелы между словами сохранены.
// Зеркало davai (там красится русский — язык курса).
// ============================================================
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PhraseColoredText from '../../app/components/PhraseColoredText.vue'
import QuizChoice from '../../app/components/QuizChoice.vue'

describe('PhraseColoredText', () => {
  it('colored=false (по умолчанию) — обычный текст без спанов ролей', () => {
    const w = mount(PhraseColoredText, { props: { text: '¿Dónde está?' } })
    expect(w.text()).toBe('¿Dónde está?')
    expect(w.findAll('.ruw')).toHaveLength(0)
  })

  it('colored=true — каждое слово в спане, роли из словаря', () => {
    const w = mount(PhraseColoredText, { props: { text: '¿Dónde está?', colored: true } })
    const spans = w.findAll('.ruw')
    expect(spans.length).toBeGreaterThanOrEqual(2)
    // Текст фразы не искажён: слова и пробелы на месте
    expect(w.text()).toBe('¿Dónde está?')
    // «está» — глагол
    const classes = spans.map((s) => s.classes().join(' '))
    expect(classes.some((c) => c.includes('ruw--verb'))).toBe(true)
  })
})

describe('QuizChoice: раскраска испанских вариантов', () => {
  const baseProps = {
    questionRu: 'Где работа?',
    options: ['el trabajo', 'la casa', 'la calle', 'la escuela'],
    answerIndex: 0,
  }

  it('RU → ES: colored=true — испанские варианты красятся по словам', () => {
    const w = mount(QuizChoice, { props: { ...baseProps, colored: true } })
    expect(w.findAll('.ruw--noun').length).toBeGreaterThanOrEqual(3)
  })

  it('RU → ES: colored=false — варианты без раскраски', () => {
    const w = mount(QuizChoice, { props: baseProps })
    expect(w.findAll('.ruw')).toHaveLength(0)
  })

  it('ES → RU: испанский вопрос красится, русские варианты — нет', () => {
    const w = mount(QuizChoice, {
      props: {
        questionEs: '¿Dónde está el banco?',
        options: ['банк', 'дом', 'улица', 'школа'],
        answerIndex: 0,
        colored: true,
      },
    })
    // Вопрос — раскрашенный (банко — существительное)
    expect(w.findAll('.ruw--noun').length).toBeGreaterThanOrEqual(1)
  })
})
