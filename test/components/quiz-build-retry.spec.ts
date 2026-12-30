// ============================================================
// test/components/quiz-build-retry.spec.ts — «попробуй ещё раз» в
// «Сборке фразы» (QuizBuild; сводный план п.6.2, продуктивный провал):
// 1) первая ошибка сборки НЕ раскрывает эталон: зона сборки краснеет,
//    показывается призыв попробовать ещё раз (+ целевая подсказка),
//    плитки остаются на месте; answered(false) уже отправлен —
//    ошибка записана (честная статистика);
// 2) после перестановки на верную сборку — ✓ и «Дальше», повторный
//    answered НЕ отправляется (страница уже записала промах);
// 3) вторая ошибка — эталон раскрывается как раньше («Верный ответ:»);
// 4) экзамен (strict) и поэтапный режим — попытка одна: сразу эталон;
// 5) errorRules шаблона: после раскрытия показывается микро-объяснение
//    по типу ошибки (detectErrorKind → t.errorRules).
// Модуль diff-hint замокан: компонент грузит его ЛЕНИВЫМ динамическим
// импортом (чанк практики), который в тестовой среде не резолвится —
// детерминированный мок проверяет ЛОГИКУ компонента; сама
// классификация detectErrorKind покрыта в unit/review.spec.
// ============================================================
import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import QuizBuild from '../../app/components/QuizBuild.vue'

// Мок ленивого модуля подсказок: targetedHint — детерминированный текст,
// detectErrorKind — мини-классификатор (порядок / не то слово), как в
// реальном diff-hint (упрощённо, только для этого спека)
vi.mock('#shared/phrases/diff-hint', () => ({
  targetedHint: (built: string[], answer: string[]) => {
    const b = built.map((s) => s.trim().toLowerCase())
    const a = answer.map((s) => s.trim().toLowerCase())
    if (b.join(' ') === a.join(' ')) return null
    const same = [...b].sort().join(' ') === [...a].sort().join(' ')
    return same ? 'Слова все верные, но порядок другой.' : 'Не тот глагол: сравните ser и estar.'
  },
  detectErrorKind: (built: string[], answer: string[]) => {
    const b = built.map((s) => s.trim().toLowerCase())
    const a = answer.map((s) => s.trim().toLowerCase())
    if (b.join(' ') === a.join(' ')) return 'other'
    if ([...b].sort().join(' ') === [...a].sort().join(' ')) return 'wrongOrder'
    return 'wrongVerbForm'
  },
}))

const CHECK = 'button.btn.text-lg'

function checkButton(w: ReturnType<typeof mount>) {
  return w.find(CHECK)
}

/** Клик по плиткам пула в порядке списка (текст плитки) */
async function pickTiles(w: ReturnType<typeof mount>, words: string[]) {
  for (const word of words) {
    const tile = w.findAll('button.word-tile').find((b) => b.text().trim() === word)
    expect(tile, `плитка «${word}» в пуле`).toBeDefined()
    await tile!.trigger('click')
  }
}

const BASE = {
  tiles: ['yo', 'es', 'cansado', 'está', 'libro'],
  answerTiles: ['yo', 'está', 'cansado'],
  hint: 'Я устал (сейчас)',
  altAnswers: ['está cansado'],
}

describe('QuizBuild: «попробуй ещё раз» (продуктивный провал)', () => {
  it('первая ошибка: эталон не раскрыт, баннер повтора, зона красная, answered(false) уже отправлен', async () => {
    const w = mount(QuizBuild, { props: { ...BASE, allowRetry: true } })
    await flushPromises()
    await pickTiles(w, ['yo', 'es', 'cansado'])
    await checkButton(w).trigger('click')
    await flushPromises()

    // Ошибка уже записана — честная статистика
    expect(w.emitted('answered')!.map((e) => e[0])).toEqual([false])

    // Эталон НЕ раскрыт: нет «Верный ответ:», кнопка осталась «Проверить»
    expect(w.text()).not.toContain('Верный ответ')
    expect(checkButton(w).text()).toContain('Проверить')

    // Состояние повтора: призыв + целевая подсказка + красная зона
    expect(w.text()).toContain('Проверь сборку и попробуй ещё раз')
    expect(w.text()).toContain('Не тот глагол')
    const zone = w.find('[aria-label="Собранная фраза"]')
    expect(zone.classes()).toContain('border-error')

    // Плитки остались на месте — можно переставить
    expect(w.findAll('[data-pos]').map((b) => b.text())).toEqual(['yo', 'es', 'cansado'])

    // Пул не задизейблен: плитки можно возвращать и переставлять
    const pool = w.findAll('button.word-tile')
    expect(pool.filter((b) => !b.attributes('disabled')).length).toBeGreaterThan(0)
  })

  it('повтор удачный: ✓ и «Дальше», повторный answered НЕ отправляется', async () => {
    const w = mount(QuizBuild, { props: { ...BASE, allowRetry: true } })
    await flushPromises()
    await pickTiles(w, ['yo', 'es', 'cansado'])
    await checkButton(w).trigger('click')
    expect(w.emitted('answered')!.map((e) => e[0])).toEqual([false])

    // Переставляем на верный порядок: снять «es» и «cansado», собрать заново
    await w.findAll('[data-pos]')[1]!.trigger('click') // «es» → пул
    await w.findAll('[data-pos]')[1]!.trigger('click') // «cansado» → пул
    await pickTiles(w, ['está', 'cansado'])
    await checkButton(w).trigger('click')
    await flushPromises()

    // Успех: ✓ (похвала-вариации — любая), «Дальше», баннер повтора исчез
    expect(w.text()).toContain('✓')
    expect(checkButton(w).text()).toContain('Дальше')
    expect(w.text()).not.toContain('Проверь сборку и попробуй ещё раз')
    expect(w.find('[aria-label="Собранная фраза"]').classes()).not.toContain('border-error')

    // Второй emit запрещён: страница уже записала промах на первой попытке
    expect(w.emitted('answered')!.map((e) => e[0])).toEqual([false])
  })

  it('retrying: сигнал состояния повтора — true при ошибке, false после второй проверки', async () => {
    // Запрос пользователя: «переставлю слова в правильном порядке —
    // происходит мгновенный переход на сборку другой фразы». Страница
    // гасит свайп-«Дальше», пока плитки в состоянии перестановки
    // (retrying=true), и включает обратно после второй проверки
    const w = mount(QuizBuild, { props: { ...BASE, allowRetry: true } })
    await flushPromises()

    // ВЕРНАЯ сборка с первой попытки — retrying не отправляется вовсе
    await pickTiles(w, ['yo', 'está', 'cansado'])
    await checkButton(w).trigger('click')
    await flushPromises()
    expect(w.emitted('retrying')).toBeUndefined()
    w.unmount()

    // Первая ошибка: retrying(true) — свайп-«Дальше» выключен
    const w2 = mount(QuizBuild, { props: { ...BASE, allowRetry: true } })
    await flushPromises()
    await pickTiles(w2, ['yo', 'es', 'cansado'])
    await checkButton(w2).trigger('click')
    await flushPromises()
    expect(w2.emitted('retrying')!.map((e) => e[0])).toEqual([true])

    // Вторая ошибка (раскрытие эталона): retrying(false) — свайп снова работает
    await checkButton(w2).trigger('click')
    await flushPromises()
    expect(w2.emitted('retrying')!.map((e) => e[0])).toEqual([true, false])
    w2.unmount()
  })

  it('вторая ошибка: эталон раскрывается («Верный ответ:») как раньше', async () => {
    const w = mount(QuizBuild, { props: { ...BASE, allowRetry: true } })
    await flushPromises()
    await pickTiles(w, ['yo', 'es', 'cansado'])
    await checkButton(w).trigger('click')
    // Вторая попытка — снова мимо
    await checkButton(w).trigger('click')
    await flushPromises()

    expect(w.text()).toContain('Верный ответ')
    expect(w.text()).toContain('yo está cansado')
    expect(checkButton(w).text()).toContain('Дальше')
    // Повторный emit не дублируется
    expect(w.emitted('answered')!.map((e) => e[0])).toEqual([false])
  })

  it('экзамен (strict): попытка одна — эталон сразу', async () => {
    const w = mount(QuizBuild, { props: { ...BASE, strict: true } })
    await flushPromises()
    await pickTiles(w, ['yo', 'es', 'cansado'])
    await checkButton(w).trigger('click')
    await flushPromises()

    expect(w.text()).toContain('Верный ответ')
    expect(w.emitted('answered')!.map((e) => e[0])).toEqual([false])
    expect(w.text()).not.toContain('Проверь сборку и попробуй ещё раз')
  })

  it('поэтапный режим (stages): попытка одна — эталон сразу', async () => {
    const w = mount(QuizBuild, {
      props: {
        tiles: ['yo', 'es', 'cansado', 'está'],
        answerTiles: ['yo', 'está', 'cansado'],
        hint: 'Я устал',
        stages: [
          ['yo', 'tú'],
          ['está', 'es'],
          ['cansado', 'contento'],
        ],
      },
    })
    await flushPromises()
    // Собираем неверно по шагам
    await w.findAll('button.word-tile').find((b) => b.text() === 'yo')!.trigger('click')
    await w.findAll('button.word-tile').find((b) => b.text() === 'es')!.trigger('click')
    await w.findAll('button.word-tile').find((b) => b.text() === 'cansado')!.trigger('click')
    await checkButton(w).trigger('click')
    await flushPromises()

    expect(w.text()).toContain('Верный ответ')
    expect(w.emitted('answered')!.map((e) => e[0])).toEqual([false])
    expect(w.text()).not.toContain('Проверь сборку и попробуй ещё раз')
  })

  it('errorRules: после раскрытия показано микро-объяснение шаблона по типу ошибки', async () => {
    const w = mount(QuizBuild, {
      props: {
        ...BASE,
        allowRetry: true,
        errorRules: {
          wrongVerbForm: 'Здесь нужен estar: состояние — то, что сейчас («устал сейчас»). Постоянная черта («симпатичный вообще») — это ser',
        },
      },
    })
    await flushPromises()
    await pickTiles(w, ['yo', 'es', 'cansado'])
    await checkButton(w).trigger('click')
    await checkButton(w).trigger('click') // вторая ошибка → раскрытие
    await flushPromises()
    await nextTick()

    // Micro-объяснение «Здесь нужен estar…» показано (es→está — wrongVerbForm)
    expect(w.text()).toContain('Здесь нужен estar')
    expect(w.text()).toContain('Верный ответ')
  })

  it('линия времени: ошибка формы глагола + t.tense — шкала с подсветкой времени шаблона', async () => {
    const w = mount(QuizBuild, {
      props: { ...BASE, allowRetry: true, tense: ['indefinido'] },
    })
    await flushPromises()
    await pickTiles(w, ['yo', 'es', 'cansado']) // es→está — wrongVerbForm в моке
    await checkButton(w).trigger('click')
    await checkButton(w).trigger('click')
    await flushPromises()
    await nextTick()

    expect(w.text()).toContain('Линия времени')
    // метка значения показывается только у подсвеченных времен
    expect(w.text()).toContain('сделал (вчера)')
    expect(w.text()).not.toContain('делал вообще')
    w.unmount()
  })

  it('линия времени: другая ошибка (порядок) или нет t.tense — шкалы нет', async () => {
    // wrongOrder: слова те же, порядок другой (мок вернёт wrongOrder)
    const w1 = mount(QuizBuild, { props: { ...BASE, allowRetry: true, tense: ['indefinido'] } })
    await flushPromises()
    await pickTiles(w1, ['está', 'yo', 'cansado'])
    await checkButton(w1).trigger('click')
    await checkButton(w1).trigger('click')
    await flushPromises()
    await nextTick()
    expect(w1.text()).not.toContain('Линия времени')
    w1.unmount()

    // ошибка формы есть, но шаблон вне шкалы (subjuntivo) — линии нет
    const w2 = mount(QuizBuild, { props: { ...BASE, allowRetry: true } })
    await flushPromises()
    await pickTiles(w2, ['yo', 'es', 'cansado'])
    await checkButton(w2).trigger('click')
    await checkButton(w2).trigger('click')
    await flushPromises()
    await nextTick()
    expect(w2.text()).not.toContain('Линия времени')
    w2.unmount()
  })
})
