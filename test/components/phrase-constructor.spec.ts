// ============================================================
// test/components/phrase-constructor.spec.ts — компоненты
// «Конструктора фраз» (ТЗ v2.0): плитки типа предложения,
// плитки шаблонов, вид готовой фразы, подсветка слотов.
// ============================================================

import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SentenceTypeTiles from '../../app/components/SentenceTypeTiles.vue'
import TemplateTiles from '../../app/components/TemplateTiles.vue'
import TemplateTitle from '../../app/components/TemplateTitle.vue'
import GeneratedPhraseView from '../../app/components/GeneratedPhraseView.vue'
import SlotHighlighter from '../../app/components/SlotHighlighter.vue'
import { constructorPools, countOfKind, generateRandomPhrase, emptyBuffers, type ConstructorTile } from '../../shared/phrases/constructor'
import { ALL_WORDS } from '../../shared/data/words'

const known = new Set(ALL_WORDS.filter((w) => w.lesson <= 20).map((w) => w.id))

describe('SentenceTypeTiles', () => {
  const counts = { statement: 12, question: 0, negative: 7 }

  it('три плитки с подписями и счётчиками шаблонов', () => {
    const w = mount(SentenceTypeTiles, { props: { counts } })
    const buttons = w.findAll('button')
    expect(buttons.length).toBe(3)
    expect(w.text()).toContain('Повествовательное')
    expect(w.text()).toContain('Вопросительное')
    expect(w.text()).toContain('Отрицательное')
    expect(w.text()).toContain('12')
  })

  it('тип без шаблонов — плитка disabled с замком и подсказкой', () => {
    const w = mount(SentenceTypeTiles, { props: { counts } })
    const buttons = w.findAll('button')
    expect(buttons[0]!.attributes('disabled')).toBeUndefined()
    expect(buttons[1]!.attributes('disabled')).toBeDefined()
    expect(w.text()).toContain('Появится')
  })

  it('клик по доступной плитке — emit pick, по замку — нет', async () => {
    const w = mount(SentenceTypeTiles, { props: { counts } })
    await w.findAll('button')[0]!.trigger('click')
    await w.findAll('button')[1]!.trigger('click')
    const picked = w.emitted('pick')
    expect(picked?.length).toBe(1)
    expect(picked?.[0]).toEqual(['statement'])
  })
})

describe('TemplateTiles', () => {
  it('плитки шаблонов: группа, счётчик фраз, грамотное название конструкции', () => {
    const pools = constructorPools('a1', known)
    const tiles: ConstructorTile[] = pools.statement.slice(0, 3).map((tpl) => ({
      template: tpl,
      count: countOfKind(tpl, known, 'aff'),
    }))
    const w = mount(TemplateTiles, { props: { tiles, title: 'Выберите шаблон' } })
    expect(w.text()).toContain('Выберите шаблон')
    expect(w.findAll('button.card').length).toBe(3)
    expect(w.text()).toContain('фраз:')
    // название конструкции первого шаблона на месте (пилюлями: текст
    // разбит на спаны — сравниваем без пробелов; зазоры — CSS, не текст)
    expect(w.text().replace(/\s+/g, '')).toContain(tiles[0]!.template.title.replace(/\s+/g, ''))
  })

  it('клики: выбор шаблона и назад', async () => {
    const pools = constructorPools('a1', known)
    const tpl = pools.statement[0]!
    const tiles: ConstructorTile[] = [{ template: tpl, count: 5 }]
    const w = mount(TemplateTiles, { props: { tiles, title: 'Шаблоны' } })
    await w.find('button.card').trigger('click')
    expect(w.emitted('pick')?.[0]).toEqual([tpl])
    await w.findAll('button')[0]!.trigger('click') // кнопка «←»
    expect(w.emitted('back')).toBeDefined()
  })
})

describe('GeneratedPhraseView', () => {
  const pools = constructorPools('a1', known)
  const tpl = pools.statement.find((t) => t.id === 't-noun-v-do') ?? pools.statement[0]!
  const phrase = generateRandomPhrase(tpl, known, 'aff', emptyBuffers())!

  it('фраза токенами, перевод, озвучка и кнопка «Случайная сборка»', () => {
    const w = mount(GeneratedPhraseView, { props: { phrase } })
    expect(w.text()).toContain(phrase.ru)
    // все токены фразы отрисованы (пробелы между чипами не в тексте)
    for (const tok of phrase.tokens) expect(w.text()).toContain(tok.text)
    expect(w.text()).toContain('Случайная сборка')
    expect(w.text()).toContain('Другой шаблон')
    // слот-подписи сверху
    for (const slot of phrase.slots) expect(w.text()).toContain(slot)
  })

  it('эміты кнопок: random / other / back', async () => {
    const w = mount(GeneratedPhraseView, { props: { phrase } })
    const btn = (label: string) => w.findAll('button').find((b) => b.text().includes(label))!
    await btn('Случайная сборка').trigger('click')
    await btn('Другой шаблон').trigger('click')
    await w.findAll('button')[0]!.trigger('click') // «←»
    expect(w.emitted('random')).toBeDefined()
    expect(w.emitted('other')).toBeDefined()
    expect(w.emitted('back')).toBeDefined()
  })

  it('принимает задел quizSlot (ТЗ п. 17.8) без изменения рендера', () => {
    const w = mount(GeneratedPhraseView, { props: { phrase, quizSlot: 'subject' } })
    expect(w.text()).toContain(phrase.ru)
  })

  it('смена фразы перемонтирует блок (ключ по id)', async () => {
    const w = mount(GeneratedPhraseView, { props: { phrase } })
    const p2 = generateRandomPhrase(tpl, known, 'aff', emptyBuffers())
    if (p2 && p2.id !== phrase.id) {
      await w.setProps({ phrase: p2 })
      expect(w.text()).toContain(p2.ru)
    }
  })
})

describe('TemplateTitle', () => {
  it('части речи — пилюли word-tile--*, слот — серая пунктиром, слова — без пилюли', () => {
    const w = mount(TemplateTitle, { props: { title: 'существит. + estar + en + место' } })
    const pills = w.findAll('span.word-tile')
    expect(pills.length).toBe(2)
    expect(pills[0]!.classes()).toContain('word-tile--noun')
    expect(pills[0]!.text()).toBe('существит.')
    expect(pills[1]!.classes()).toContain('word-tile--plain')
    expect(pills[1]!.text()).toBe('место')
    expect(pills[1]!.attributes('style')).toContain('dashed')
    // фиксированные слова и «+» — без пилюли
    expect(w.text()).toContain('estar')
    expect(w.text()).toContain('en')
    expect(w.text()).toContain('+')
  })

  it('ряд всегда в одну строку: nowrap и масштаб подгонки в стиле', () => {
    const w = mount(TemplateTitle, { props: { title: 'местоимение + ser + прилагат.' } })
    const row = w.findAll('span').find((s) => s.classes().includes('whitespace-nowrap'))
    expect(row).toBeDefined()
    // в jsdom ResizeObserver нет — остаётся scale(1); в браузере fit() ужмёт
    expect(row!.attributes('style')).toContain('scale(1)')
    expect(w.text()).toContain('местоимение')
  })

  it('смена title перерисовывает пилюли', async () => {
    const w = mount(TemplateTitle, { props: { title: 'существит. + estar + en + место' } })
    expect(w.text()).toContain('место')
    await w.setProps({ title: 'местоимение + ser + профессия' })
    expect(w.text()).toContain('профессия')
    expect(w.text().replace(/\s+/g, '')).toContain('местоимение+ser+профессия')
  })
})

describe('SlotHighlighter', () => {
  it('токены с ролевыми классами word-tile--*', () => {
    const w = mount(SlotHighlighter, {
      props: {
        tokens: [
          { text: 'Yo', cls: 'word-tile--pronoun' },
          { text: 'no', cls: '' },
          { text: 'como', cls: 'word-tile--verb' },
        ],
      },
    })
    const spans = w.findAll('span.word-tile')
    expect(spans.length).toBe(3)
    expect(spans[0]!.classes()).toContain('word-tile--pronoun')
    // пустой класс роли → серая обводка word-tile--none
    expect(spans[1]!.classes()).toContain('word-tile--none')
    expect(spans[2]!.classes()).toContain('word-tile--verb')
  })
})
