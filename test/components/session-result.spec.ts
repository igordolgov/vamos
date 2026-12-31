// ============================================================
// test/components/session-result.spec.ts — итог сессии:
// проценты и кнопки; свайп справа налево по карточке = «Ещё
// сессия» (дубль основной кнопки); короткий жест — не срабатывает.
// Кнопка «Слушать в дороге» замыкает цикл практика → плеер (/listen).
// ============================================================
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SessionResult from '../../app/components/SessionResult.vue'

// NuxtLink — автоимпорт Nuxt (вне приложения не резолвится):
const STUBS = { NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } }

function result() {
  return mount(SessionResult, {
    props: { correct: 7, wrong: 3, newWords: [{ es: 'casa', ru: ['дом'] }] },
    global: { stubs: STUBS },
  })
}

describe('SessionResult', () => {
  it('показывает процент, новые слова, кнопки и подсказку свайпа', () => {
    const w = result()
    expect(w.text()).toContain('70%')
    expect(w.text()).toContain('casa — дом')
    expect(w.text()).toContain('Ещё сессия')
    expect(w.text()).toContain('Выбор Практики')
    expect(w.text()).toContain('Свайп справа налево')
  })

  it('кнопки: «Ещё сессия» emits again, «Выбор Практики emits finish', async () => {
    const w = result()
    await w.findAll('button').find((b) => b.text() === 'Ещё сессия')!.trigger('click')
    await w.findAll('button').find((b) => b.text() === 'Выбор Практики')!.trigger('click')
    expect(w.emitted('again')).toHaveLength(1)
    expect(w.emitted('finish')).toHaveLength(1)
  })

  it('кнопка «Слушать в дороге» ведёт в /listen — цикл практика → плеер', () => {
    const w = result()
    const link = w.find('a[href="/listen"]')
    expect(link.exists()).toBe(true)
    expect(link.text()).toContain('Слушать в дороге')
  })

  it('свайп справа налево по карточке = «Ещё сессия»', async () => {
    const w = result()
    await w.trigger('pointerdown', { clientX: 250, clientY: 120 })
    await w.trigger('pointerup', { clientX: 160, clientY: 124 })
    expect(w.emitted('again')).toHaveLength(1)
    expect(w.emitted('finish')).toBeUndefined()
  })

  it('короткий жест ничего не перезапускает', async () => {
    const w = result()
    await w.trigger('pointerdown', { clientX: 250, clientY: 120 })
    await w.trigger('pointerup', { clientX: 230, clientY: 122 })
    expect(w.emitted('again')).toBeUndefined()
  })

  it('XP сессии: «+45 XP» под кольцом; без пропа строки нет', () => {
    const w = mount(SessionResult, {
      props: { correct: 7, wrong: 3, newWords: [], xp: 45 },
      global: { stubs: STUBS },
    })
    expect(w.text()).toContain('+45 XP')
    // Без пропа xp (старые вызовы) строка не рисуется
    const plain = result()
    expect(plain.text()).not.toContain('+45 XP')
    expect(plain.text()).not.toContain('XP')
  })

  it('слева направо на итогах не срабатывает — жест только справа налево', async () => {
    const w = result()
    await w.trigger('pointerdown', { clientX: 160, clientY: 120 })
    await w.trigger('pointerup', { clientX: 250, clientY: 124 })
    expect(w.emitted('again')).toBeUndefined()
  })
})

describe('SessionResult: сундук (переменное подкрепление)', () => {
  it('сундук не показывается, когда сессия его не заслужила', () => {
    const w = mount(SessionResult, {
      props: { correct: 3, wrong: 1, newWords: [] },
      global: { stubs: STUBS },
    })
    expect(w.text()).not.toContain('Открыть сундук')
  })

  it('клик по сундуку открывает случайную награду (XP/бустер/заморозка)', async () => {
    const w = mount(SessionResult, {
      props: { correct: 7, wrong: 3, newWords: [], chest: true },
      global: { stubs: STUBS },
    })
    const chest = w.findAll('button').find((b) => b.text().includes('Открыть сундук'))
    expect(chest).toBeDefined()
    await chest!.trigger('click')
    // Закрытый сундук сменился карточкой награды: одна из трёх наград
    const text = w.text()
    const rewarded =
      text.includes('бонус сундука') || text.includes('×2 XP на') || text.includes('Заморозка серии')
    expect(rewarded).toBe(true)
    // Кнопки сессии на месте
    expect(text).toContain('Ещё сессия')
  })

  it('повторный клик по открытому сундуку не перевыбирает награду', async () => {
    const w = mount(SessionResult, {
      props: { correct: 7, wrong: 3, newWords: [], chest: true },
      global: { stubs: STUBS },
    })
    await w.findAll('button').find((b) => b.text().includes('Открыть сундук'))!.trigger('click')
    const after = w.text()
    // Открытого сундука больше нет — кнопка сменилась наградой
    expect(w.findAll('button').find((b) => b.text().includes('Открыть сундук'))).toBeUndefined()
    // Карточка награды остаётся на месте
    expect(
      after.includes('бонус сундука') ||
        after.includes('×2 XP на') ||
        after.includes('Заморозка серии'),
    ).toBe(true)
  })

  it('открытие анимированное: крышка откинута, искры, одна из фраз сундука', async () => {
    const w = mount(SessionResult, {
      props: { correct: 7, wrong: 3, newWords: [], chest: true },
      global: { stubs: STUBS },
    })
    await w.findAll('button').find((b) => b.text().includes('Открыть сундук'))!.trigger('click')
    // Открытый сундук: блок с откинутой крышкой и шестью искрами
    expect(w.find('.chest--open').exists()).toBe(true)
    expect(w.findAll('.chest-spark')).toHaveLength(6)
    // Одна из шести мотивирующих/поясняющих фраз (i18n RU)
    const text = w.text()
    const anyPhrase = [
      'Каждая сессия — шаг к цели',
      'Постоянство сильнее рывков',
      'Пять минут сегодня',
      'Бонус сундука случаен',
      'Бустер ×2 удваивает',
      'Заморозка спасёт серию',
    ].some((s) => text.includes(s))
    expect(anyPhrase).toBe(true)
  })

  it('под наградой — пояснение, что она значит (запрос пользователя)', async () => {
    const w = mount(SessionResult, {
      props: { correct: 7, wrong: 3, newWords: [], chest: true },
      global: { stubs: STUBS },
    })
    await w.findAll('button').find((b) => b.text().includes('Открыть сундук'))!.trigger('click')
    // Пояснение конкретно для выпавшего вида награды (одна из трёх)
    const hint = w.find('.chest-hint').text()
    const anyHint = [
      'вдвое больше XP', // бустер ×2: «Следующие N ответов…»
      'добавлен к общему счёту', // бонус XP: «уже зачислен»
      'серия не сгорит', // заморозка: «серия не сгорит сама»
    ].some((s) => hint.includes(s))
    expect(anyHint).toBe(true)
  })
})
