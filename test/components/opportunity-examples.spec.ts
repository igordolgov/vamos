// ============================================================
// test/components/opportunity-examples.spec.ts — живые примеры
// фраз в карточках «Возможностей»: «выучишь X → сможешь сказать
// "Quiero este café"». Цифра «+N» рядом с примерами перестаёт
// быть абстракцией.
// ============================================================
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import OpportunityCard from '../../app/components/OpportunityCard.vue'
import UnlockKeyCard from '../../app/components/UnlockKeyCard.vue'
import { getWord } from '../../shared/data/words'
import type { EnumeratedPhrase } from '../../shared/phrases/engine'

// NuxtLink — автоимпорт Nuxt (вне приложения не резолвится):
// заменяем на <a>, сохраняющий слот
const STUBS = { NuxtLink: { template: '<a><slot /></a>' } }

const EXAMPLES: EnumeratedPhrase[] = [
  {
    key: 't-x|d-a|aff',
    templateId: 't-x',
    kind: 'aff',
    es: 'Quiero este café',
    ru: 'Я хочу этот кофе',
    words: [getWord('v-querer')],
  },
  {
    key: 't-x|d-b|aff',
    templateId: 't-x',
    kind: 'aff',
    es: 'Este es mi padre',
    ru: 'Это мой отец',
    words: [],
  },
]

describe('OpportunityCard — живые примеры у проекции', () => {
  it('показывает прирост и примеры «выучишь — сможешь сказать»', () => {
    const w = mount(OpportunityCard, {
      props: { word: getWord('v-querer'), newPhrases: 1234, totalAfter: 5678, examples: EXAMPLES },
      global: { stubs: STUBS },
    })
    const text = w.text()
    expect(text).toContain('querer')
    // цифра прироста и «будет доступно» (toLocaleString('ru-RU')
    // разделяет разряды неразрывным пробелом)
    expect(text).toContain('1\u00A0234')
    expect(text).toContain('5\u00A0678')
    // заголовок примеров + сами фразы (es и ru)
    expect(text).toContain('Выучишь — сможешь сказать:')
    expect(text).toContain('Quiero este café')
    expect(text).toContain('Я хочу этот кофе')
    expect(text).toContain('Este es mi padre')
    expect(text).toContain('Это мой отец')
  })

  it('без примеров блока «сможешь сказать» нет (скелетон/ошибка выборки)', () => {
    const w = mount(OpportunityCard, {
      props: { word: getWord('v-querer'), newPhrases: 10, totalAfter: 20 },
      global: { stubs: STUBS },
    })
    expect(w.text()).not.toContain('Выучишь — сможешь сказать:')
  })
})

describe('UnlockKeyCard — примеры открывающихся фраз', () => {
  const unlock = {
    words: [getWord('v-ser')],
    templates: 4,
    potential: 22000,
  }

  it('показывает ключ и примеры', () => {
    const w = mount(UnlockKeyCard, {
      props: { unlock, examples: EXAMPLES },
    })
    const text = w.text()
    expect(text).toContain('ser')
    expect(text).toContain('Выучишь — сможешь сказать:')
    expect(text).toContain('Quiero este café')
  })

  it('без примеров блока нет', () => {
    const w = mount(UnlockKeyCard, { props: { unlock } })
    expect(w.text()).not.toContain('Выучишь — сможешь сказать:')
  })
})
