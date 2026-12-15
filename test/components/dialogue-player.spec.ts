// ============================================================
// test/components/dialogue-player.spec.ts — проигрывание
// мини-диалога (волна 3, переписка в WhatsApp):
// 1) шапка чата: имя партнёра; партнёрская реплика видна с переводом;
// 2) активный ход показывает задание и 3 варианта;
// 3) промах: без «done», +1 ошибка, перевод варианта («это значит»);
// 4) верный выбор: зелёная реплика учащегося справа (пузырь
//    с галочками и кнопкой озвучки), диалог движется;
// 5) в конце — итог и «Ещё раз» сбрасывает состояние;
// 6) варианты формулировок (alt): выбор базового/альтернативного
//    варианта детерминирован Math.random (заглушка); «Ещё раз»
//    пересобирает проигрывание.
// ============================================================
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import DialoguePlayer from '../../app/components/DialoguePlayer.vue'
import type { Dialogue } from '../../shared/dialogues'

const DIALOGUE: Dialogue = {
  id: 'd-test',
  title: 'Тест',
  scene: 'Сценка для теста',
  partner: 'Мария',
  level: 1,
  turns: [
    { who: 'partner', text: '¡Hola!', gloss: 'Привет!' },
    {
      who: 'me',
      task: 'Скажи, что всё хорошо.',
      correct: { text: 'Bien, gracias', gloss: 'Хорошо, спасибо' },
      wrong: [
        { text: 'Adiós', gloss: 'Пока' },
        { text: 'Gracias', gloss: 'Спасибо' },
      ],
    },
    { who: 'partner', text: 'Adiós', gloss: 'Пока!' },
    {
      who: 'me',
      task: 'Попрощайся.',
      correct: { text: 'Hasta luego', gloss: 'До встречи' },
      wrong: [
        { text: 'Buenos días', gloss: 'Добрый день' },
        { text: 'Perdón', gloss: 'Извините' },
      ],
    },
  ],
}

/** Кнопки-варианты активного хода (контейнер .dlg-options) */
function optionButtons(w: ReturnType<typeof mount>) {
  const wrap = w.find('.dlg-options')
  expect(wrap.exists()).toBe(true)
  return wrap.findAll('button')
}

describe('DialoguePlayer', () => {
  it('шапка чата: имя партнёра; реплика партнёра видна с переводом; ход — задание и 3 варианта', () => {
    const w = mount(DialoguePlayer, { props: { dialogue: DIALOGUE } })
    const text = w.text()
    // шапка чата как в WhatsApp: контакт и статус
    expect(text).toContain('Мария')
    expect(w.find('.wa-header').exists()).toBe(true)
    expect(w.find('.wa-avatar').exists()).toBe(true)
    // реплика партнёра в белом пузыре слева
    expect(w.find('.wa-bubble-in').exists()).toBe(true)
    expect(text).toContain('¡Hola!')
    expect(text).toContain('Привет!')
    expect(text).toContain('Скажи, что всё хорошо.')
    expect(optionButtons(w).length).toBe(3)
    // второй шаг диалога пока скрыт
    expect(text).not.toContain('Попрощайся.')
    // без каскада anim-pop (мелькает при каждом ходе) и с полупрозрачной
    // обводкой вариантов (.btn-soft-outline), как у плиток «Сборки фразы»
    expect(w.find('.anim-pop').exists()).toBe(false)
    for (const b of optionButtons(w)) expect(b.classes()).toContain('btn-soft-outline')
  })

  it('промах: без done, ошибка +1, показан перевод выбранного варианта', async () => {
    const w = mount(DialoguePlayer, { props: { dialogue: DIALOGUE } })
    // находим кнопку с заведомо неверным вариантом
    const wrong = optionButtons(w).find((b) => b.text() === 'Adiós')
    expect(wrong).toBeTruthy()
    await wrong!.trigger('click')
    expect(w.emitted('done')).toBeUndefined()
    expect(w.text()).toContain('Это значит: Пока')
    // выбор всё ещё активен
    expect(optionButtons(w).length).toBe(3)
  })

  it('верный выбор: зелёная реплика справа с галочками, диалог идёт дальше', async () => {
    const w = mount(DialoguePlayer, { props: { dialogue: DIALOGUE } })
    const right = optionButtons(w).find((b) => b.text() === 'Bien, gracias')
    expect(right).toBeTruthy()
    await right!.trigger('click')
    // ответ учащегося «отправлен» в чат: зелёный пузырь справа
    // с двойными галочками; партнёр ответил
    const out = w.find('.wa-bubble-out')
    expect(out.exists()).toBe(true)
    expect(out.text()).toContain('Bien, gracias')
    expect(out.text()).toContain('Хорошо, спасибо')
    expect(out.find('.wa-ticks').exists()).toBe(true)
    expect(w.find('.wa-bubble-in').exists()).toBe(true)
    expect(w.text()).toContain('Попрощайся.')
  })

  it('последний верный выбор: done с числом ошибок и итог', async () => {
    const w = mount(DialoguePlayer, { props: { dialogue: DIALOGUE } })
    // ход 1
    await optionButtons(w).find((b) => b.text() === 'Bien, gracias')!.trigger('click')
    // ход 2
    const btns = optionButtons(w)
    expect(btns.length).toBe(3)
    await btns.find((b) => b.text() === 'Buenos días')!.trigger('click') // промах
    await btns.find((b) => b.text() === 'Hasta luego')!.trigger('click')
    expect(w.emitted('done')).toBeTruthy()
    expect(w.emitted('done')![0]).toEqual([1])
    expect(w.text()).toContain('Диалог пройден!')
    expect(w.text()).toContain('Ошибок при выборе: 1')
  })

  it('«Ещё раз» сбрасывает диалог к началу', async () => {
    const w = mount(DialoguePlayer, { props: { dialogue: DIALOGUE } })
    await optionButtons(w).find((b) => b.text() === 'Bien, gracias')!.trigger('click')
    await optionButtons(w).find((b) => b.text() === 'Hasta luego')!.trigger('click')
    expect(w.emitted('done')).toBeTruthy()
    const retry = w.findAll('button').find((b) => b.text() === 'Ещё раз')
    expect(retry).toBeTruthy()
    await retry!.trigger('click')
    // снова первый ход: итог исчез, второй партнёр недоступен
    expect(w.text()).not.toContain('Попрощайся.')
    expect(optionButtons(w).length).toBe(3)
    expect(w.emitted('done')!.length).toBe(1) // новый круг ещё не завершён
  })

  it('свайп справа налево по пройденному диалогу = «Ещё раз»; посреди диалога жест не работает', async () => {
    const w = mount(DialoguePlayer, { props: { dialogue: DIALOGUE } })
    // посреди диалога ход выбирается вариантом, не листанием
    await w.trigger('pointerdown', { clientX: 250, clientY: 100 })
    await w.trigger('pointerup', { clientX: 150, clientY: 104 })
    expect(optionButtons(w).length).toBe(3)
    expect(w.emitted('done')).toBeUndefined()
    // доходим до конца: итоговый блок, кнопка «Ещё раз»;
    // подсказка о свайпе УДАЛЕНА (дубль кнопки — просьба пользователя)
    await optionButtons(w).find((b) => b.text() === 'Bien, gracias')!.trigger('click')
    await optionButtons(w).find((b) => b.text() === 'Hasta luego')!.trigger('click')
    expect(w.emitted('done')).toBeTruthy()
    expect(w.text()).not.toContain('Свайп справа налево')
    expect(w.findAll('button').some((b) => b.text() === 'Ещё раз')).toBe(true)
    // свайп = «Ещё раз»: снова первый ход (жест остался скрытым дублем)
    await w.trigger('pointerdown', { clientX: 250, clientY: 100 })
    await w.trigger('pointerup', { clientX: 150, clientY: 104 })
    expect(w.text()).not.toContain('Попрощайся.')
    expect(optionButtons(w).length).toBe(3)
    expect(w.emitted('done')!.length).toBe(1)
  })

  it('варианты формулировок: random=0 — базовый текст, random→1 — альтернативный', () => {
    const WITH_ALT: Dialogue = {
      id: 'd-alt',
      title: 'С вариантами',
      scene: 'Сценка с alt-вариантами',
      partner: 'Мария',
      level: 1,
      turns: [
        { who: 'partner', text: '¡Hola! ¿Qué tal?', gloss: 'Привет!', alt: [{ text: '¡Buenas! ¿Cómo estás?', gloss: 'Привет! Как ты?' }] },
        {
          who: 'me',
          task: 'Скажи, что всё хорошо.',
          correct: { text: 'Bien, gracias', gloss: 'Хорошо, спасибо' },
          wrong: [
            { text: 'Adiós', gloss: 'Пока' },
            { text: 'Gracias', gloss: 'Спасибо' },
          ],
          alt: [{
            task: 'Скажи, что всё отлично.',
            correct: { text: 'Muy bien, gracias', gloss: 'Всё отлично, спасибо' },
            wrong: [
              { text: 'Adiós', gloss: 'Пока' },
              { text: 'Gracias', gloss: 'Спасибо' },
            ],
          }],
        },
      ],
    }
    const spy = vi.spyOn(Math, 'random')
    // random = 0: базовые формулировки
    spy.mockReturnValue(0)
    const w1 = mount(DialoguePlayer, { props: { dialogue: WITH_ALT } })
    expect(w1.text()).toContain('¡Hola! ¿Qué tal?')
    expect(w1.text()).toContain('Скажи, что всё хорошо.')
    expect(optionButtons(w1).find((b) => b.text() === 'Bien, gracias')).toBeTruthy()
    // random → 1: альтернативные формулировки
    spy.mockReturnValue(0.999999)
    const w2 = mount(DialoguePlayer, { props: { dialogue: WITH_ALT } })
    expect(w2.text()).toContain('¡Buenas! ¿Cómo estás?')
    expect(w2.text()).toContain('Скажи, что всё отлично.')
    expect(optionButtons(w2).find((b) => b.text() === 'Muy bien, gracias')).toBeTruthy()
    expect(w2.text()).not.toContain('¡Hola! ¿Qué tal?')
    spy.mockRestore()
  })

  it('«Ещё раз» пересобирает варианты: random→1 даёт альтернативные реплики', async () => {
    const WITH_ALT: Dialogue = {
      id: 'd-alt2',
      title: 'С вариантами 2',
      scene: 'Сценка с alt-вариантами',
      partner: 'Луис',
      level: 1,
      turns: [
        { who: 'partner', text: '¡Hola!', gloss: 'Привет!', alt: [{ text: '¡Buenas!', gloss: 'Здравствуйте!' }] },
        {
          who: 'me',
          task: 'Попрощайся.',
          correct: { text: 'Hasta luego', gloss: 'До встречи' },
          wrong: [
            { text: 'Buenos días', gloss: 'Добрый день' },
            { text: 'Perdón', gloss: 'Извините' },
          ],
        },
      ],
    }
    const spy = vi.spyOn(Math, 'random')
    spy.mockReturnValue(0)
    const w = mount(DialoguePlayer, { props: { dialogue: WITH_ALT } })
    expect(w.text()).toContain('¡Hola!')
    await optionButtons(w).find((b) => b.text() === 'Hasta luego')!.trigger('click')
    expect(w.emitted('done')).toBeTruthy()
    spy.mockReturnValue(0.999999)
    await w.findAll('button').find((b) => b.text() === 'Ещё раз')!.trigger('click')
    // новый круг — теперь альтернативная формулировка партнёра
    expect(w.text()).toContain('¡Buenas!')
    expect(w.text()).not.toContain('¡Hola!')
    spy.mockRestore()
  })
})
