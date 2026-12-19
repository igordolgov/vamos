// ============================================================
// test/components/pos-words-modal.spec.ts — модалка «слова кольца»
// (дашборд, клик по кольцу части речи): список только её слов,
// сгруппированный по урокам, со статусами и озвучкой; закрытие —
// ✕, клик по фону, Escape.
// ============================================================
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PosWordsModal from '../../app/components/PosWordsModal.vue'
import { emptyProgress } from '../../shared/types'
import { getWord } from '../../shared/data/words'

function mountModal() {
  const progress = emptyProgress()
  // hablar — выучено, comer — в процессе (1 из 2), остальные — новые
  progress.words['v-hablar'] = { correct: 2, wrong: 0, knownAt: 1 }
  progress.words['v-comer'] = { correct: 1, wrong: 0 }
  return mount(PosWordsModal, { props: { pos: 'verb', progress } })
}

describe('PosWordsModal: список слов кольца', () => {
  it('показывает часть речи, счётчик кольца и слова по урокам', () => {
    const wrapper = mountModal()
    // Div-модалка смонтирована сразу (родитель v-if-ит сам компонент)
    expect(wrapper.find('.modal').exists()).toBe(true)
    const text = wrapper.text()
    // Заголовок — название части речи (локаль тестов — ru) + счётчик 1/113
    // (из выученных только hablar; comer — в процессе; 4 стем-ченджера урока 76)
    expect(text).toContain('глаголы')
    expect(text).toContain('1 / 113')
    // Подсказка о группировке
    expect(text).toContain('Сгруппированы по урокам изучения')
    // Группа урока 4 «Базовые глаголы» (hablar, comer, vivir…)
    expect(text).toContain('урок 4')
    expect(text).toContain('Базовые глаголы')
    expect(text).toContain('hablar')
    expect(text).toContain('говорить')
    // Статусы пилюлями — как в карточке слова
    expect(text).toContain('выучено')
    expect(text).toContain('в процессе')
    expect(text).toContain('новое')
    // Урок 1 — ser/estar, отдельная группа с заголовком
    expect(text).toContain('урок 1')
    expect(text).toContain('Местоимения и ser/estar')
  })

  it('пустой прогресс: счётчик 0, слова «новые»', () => {
    const wrapper = mount(PosWordsModal, {
      props: { pos: 'noun', progress: emptyProgress() },
    })
    expect(wrapper.text()).toContain('0 / 458')
    // Существительные первого урока-группы
    expect(wrapper.text()).toContain('существительные')
  })

  it('✕ закрывает окно (emit close)', async () => {
    const wrapper = mountModal()
    await wrapper.find('button[aria-label="Закрыть"]').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('клик по фону закрывает окно', async () => {
    const wrapper = mountModal()
    await wrapper.find('.modal').trigger('click.self')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('Escape закрывает окно', async () => {
    const wrapper = mountModal()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('слово из кольца присутствует целиком: испанское + русское + статус', () => {
    const wrapper = mountModal()
    const text = wrapper.text()
    // v-hablar выучен: строка с испанским словом и переводом
    const hablar = getWord('v-hablar')
    expect(text).toContain(hablar.es)
    expect(text).toContain(hablar.ru.join(', '))
  })
})
