// ============================================================
// test/components/quiz-build-self-explain.spec.ts — микровопрос
// self-explanation (Chi) в «Сборке фразы» (QuizBuild): после ВЕРНОЙ
// сборки на триггере (1-й/3-й/7-й верной сборке шаблона) приходит
// selfExplain — карточка «почему так?» с вариантами; выбор подсвечивает
// верный зелёным, ошибочный красным и раскрывает объяснение. Ответ
// статистику не пишет (emit нет); после НЕверной сборки карточки нет —
// рефлексия только после успеха.
// ============================================================
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import QuizBuild from '../../app/components/QuizBuild.vue'

const CHECK = 'button.btn.text-lg'

const SE = {
  q: '«Está cansado» — почему estar, а не ser?',
  options: ['Разницы нет, это стиль', 'cansado всегда с estar', 'Состояние на сейчас — временное'],
  correct: 2,
  why: 'состояние «устал сейчас» — временное → estar. Постоянная черта — ser',
}

const BASE = {
  tiles: ['quiero', 'grande', 'yo'],
  answerTiles: ['yo', 'quiero'],
  hint: 'Я хочу говорить',
}

async function buildCorrect(w: ReturnType<typeof mount>) {
  const pool = w.findAll('button.word-tile')
  await pool[2]!.trigger('click') // yo
  await pool[0]!.trigger('click') // quiero
  await w.find(CHECK).trigger('click') // Проверить
}

/** Карточка self-explanation — по тексту вопроса (кнопки SRL-строки
 *  тоже btn-xs — скоупим внутри карточки) */
function seCard(w: ReturnType<typeof mount>) {
  return w.findAll('.rounded-xl').find((el) => el.text().includes(SE.q))!
}

describe('QuizBuild: self-explanation после верной сборки', () => {
  it('без пропа карточки нет (экзамен и шаблоны без вопросов)', async () => {
    const w = mount(QuizBuild, { props: { ...BASE } })
    await buildCorrect(w)
    expect(w.text()).not.toContain('Проверь себя')
  })

  it('верная сборка с пропом: вопрос, 3 варианта, выбор без подсветки до клика', async () => {
    const w = mount(QuizBuild, { props: { ...BASE, selfExplain: SE } })
    await buildCorrect(w)
    expect(w.text()).toContain('Проверь себя')
    expect(w.text()).toContain(SE.q)
    const opts = seCard(w).findAll('button')
    expect(opts.length).toBe(3)
    expect(opts[2]!.text()).toBe(SE.options[2])
    // до выбора ни один вариант не подсвечен успехом/ошибкой
    for (const o of opts) {
      expect(o.classes()).not.toContain('btn-success')
      expect(o.classes()).not.toContain('btn-error')
    }
  })

  it('неверный выбор: он красный, верный зелёный, объяснение раскрыто', async () => {
    const w = mount(QuizBuild, { props: { ...BASE, selfExplain: SE } })
    await buildCorrect(w)
    const opts = seCard(w).findAll('button')
    await opts[1]!.trigger('click')
    expect(opts[1]!.classes()).toContain('btn-error')
    expect(opts[2]!.classes()).toContain('btn-success')
    expect(w.text()).toContain(SE.why)
  })

  it('верный выбор: зелёная подсветка и объяснение', async () => {
    const w = mount(QuizBuild, { props: { ...BASE, selfExplain: SE } })
    await buildCorrect(w)
    const opts = seCard(w).findAll('button')
    await opts[2]!.trigger('click')
    expect(opts[2]!.classes()).toContain('btn-success')
    expect(w.text()).toContain(SE.why)
  })

  it('после НЕверной сборки карточки нет — рефлексия только после успеха', async () => {
    const w = mount(QuizBuild, {
      props: { ...BASE, selfExplain: SE, strict: true },
    })
    const pool = w.findAll('button.word-tile')
    // Неверный порядок: quiero → yo (верный yo → quiero)
    await pool[0]!.trigger('click')
    await pool[2]!.trigger('click')
    await w.find(CHECK).trigger('click')
    expect(w.text()).not.toContain('Проверь себя')
  })
})
