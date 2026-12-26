// ============================================================
// test/components/ui.spec.ts — рендер ключевых компонентов.
// ============================================================

import { beforeAll, describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// Целевая подсказка QuizBuild — ленивый импорт diff-hint:
// прогреваем кеш до mount(), чтобы import() компонента
// резолвился мгновенно
beforeAll(async () => {
  await import('../../shared/phrases/diff-hint')
  await import('../../shared/practice')
})
import WordCard from '../../app/components/WordCard.vue'
import StatRing from '../../app/components/StatRing.vue'
import BadgeCard from '../../app/components/BadgeCard.vue'
import EmptyState from '../../app/components/EmptyState.vue'
import PhraseRow from '../../app/components/PhraseRow.vue'
import QuizChoice from '../../app/components/QuizChoice.vue'
import QuizBuild from '../../app/components/QuizBuild.vue'
import Flashcard from '../../app/components/Flashcard.vue'
import StreakWidget from '../../app/components/StreakWidget.vue'
import { getWord } from '../../shared/data/words'
import { ACHIEVEMENTS } from '../../shared/achievements'
import { PRAISES } from '../../shared/progress-core'

/** Похвала-вариации (Полиглот): верный ответ показывает одно из
 *  междометий — asserting на любое из набора */
function anyPraise(): string[] {
  return [...PRAISES]
}

describe('WordCard', () => {
  it('показывает испанское слово и перевод', () => {
    const wrapper = mount(WordCard, {
      props: { word: getWord('n-casa'), status: 'new' },
    })
    expect(wrapper.text()).toContain('casa')
    expect(wrapper.text()).toContain('дом')
  })

  it('показывает спряжение глагола', () => {
    const wrapper = mount(WordCard, {
      props: { word: getWord('v-hablar'), status: 'known' },
    })
    const text = wrapper.text()
    expect(text).toContain('hablo')
    expect(text).toContain('hablamos')
    expect(text).toContain('hablan')
    // латиноамериканская парадигма: слот 2p хранится в данных,
    // но на карточке НЕ показывается (запрос пользователя)
    expect(text).not.toContain('habláis')
    expect(text).not.toContain('vosotros')
  })

  it('грамматика (спряжение) свёрнута в details: закрыта по умолчанию, открывается одним кликом (аудит UI/UX)', () => {
    const wrapper = mount(WordCard, {
      props: { word: getWord('v-hablar'), status: 'new' },
    })
    const det = wrapper.find('details')
    expect(det.exists()).toBe(true)
    // Закрыт по умолчанию: полная парадигма не должна встречать слово
    expect(det.attributes('open')).toBeUndefined()
    // Заголовок сворачивашего блока + формы остаются в DOM
    // (textContent): поиск и скринридеры их видят
    expect(det.find('summary').text()).toContain('Грамматика')
    expect(det.text()).toContain('hablamos')
    // У существительного details нет: короткая строка рода остаётся
    // на поверхности (артикль el/la нужен всегда)
    const noun = mount(WordCard, { props: { word: getWord('n-casa'), status: 'new' } })
    expect(noun.find('details').exists()).toBe(false)
    expect(noun.text()).toContain('ж.р. (la)')
  })

  it('статусы: выучено / в процессе / новое', () => {
    const known = mount(WordCard, { props: { word: getWord('v-ser'), status: 'known' } })
    expect(known.text()).toContain('выучено')
    const fresh = mount(WordCard, { props: { word: getWord('v-ser'), status: 'new' } })
    expect(fresh.text()).toContain('новое')
  })

  it('проекция «выучишь — узнаешь» отображается', () => {
    const wrapper = mount(WordCard, {
      props: { word: getWord('n-casa'), status: 'new', unlock: 999 },
    })
    expect(wrapper.text()).toContain('999')
  })

  it('кнопка «Уже знал»: клик emits toggle-star, состояние — aria-pressed', async () => {
    const wrapper = mount(WordCard, { props: { word: getWord('n-casa'), status: 'new' } })
    const btn = wrapper.findAll('button').find((b) => b.text().includes('Уже знал'))
    expect(btn, 'кнопка «Уже знал» есть на карточке').toBeTruthy()
    expect(btn!.attributes('aria-pressed')).toBe('false')
    await btn!.trigger('click')
    expect(wrapper.emitted('toggle-star')).toHaveLength(1)
    // помеченное состояние: aria-pressed=true, подсветка успеха
    const starred = mount(WordCard, { props: { word: getWord('n-casa'), starred: true } })
    const sBtn = starred.findAll('button').find((b) => b.text().includes('Уже знал'))!
    expect(sBtn.attributes('aria-pressed')).toBe('true')
    expect(sBtn.classes()).toContain('btn-success')
  })

  it('у выученного слова кнопки «Уже знал» нет — пилюля статуса справа (жалоба)', () => {
    const known = mount(WordCard, { props: { word: getWord('n-casa'), status: 'known' } })
    expect(known.findAll('button').some((b) => b.text().includes('Уже знал'))).toBe(false)
    expect(known.text()).toContain('выучено')
  })
})

describe('StatRing', () => {
  it('считает процент и показывает подпись', () => {
    const wrapper = mount(StatRing, {
      props: { value: 3, total: 10, label: 'глаголы', emoji: '🏃' },
    })
    expect(wrapper.text()).toContain('30%')
    expect(wrapper.text()).toContain('глаголы')
    expect(wrapper.text()).toContain('3 / 10')
  })
  it('нулевое деление не ломает компонент', () => {
    const wrapper = mount(StatRing, { props: { value: 0, total: 0, label: 'x' } })
    expect(wrapper.text()).toContain('0%')
  })
})

describe('BadgeCard', () => {
  const ach = ACHIEVEMENTS.find((a) => a.id === 'first-word')!

  it('полученное — с бейджем «Получено»', () => {
    const wrapper = mount(BadgeCard, { props: { achievement: ach, unlocked: true } })
    expect(wrapper.text()).toContain('Первое слово')
    expect(wrapper.text()).toContain('Получено')
  })

  it('неполученное — с бейджем «Не получено»', () => {
    const wrapper = mount(BadgeCard, { props: { achievement: ach, unlocked: false } })
    expect(wrapper.text()).toContain('Не получено')
  })

  it('компактный (главная) — бейдж статуса не показывается', () => {
    const wrapper = mount(BadgeCard, { props: { achievement: ach, unlocked: true, compact: true } })
    expect(wrapper.text()).toContain('Первое слово')
    expect(wrapper.text()).not.toContain('Получено')
    expect(wrapper.text()).not.toContain('Не получено')
  })
})

describe('EmptyState', () => {
  it('показывает текст заглушки', () => {
    const wrapper = mount(EmptyState, { props: { text: 'Ничего не найдено' } })
    expect(wrapper.text()).toContain('Ничего не найдено')
  })
})

describe('PhraseRow', () => {
  it('фраза + перевод + бейдж варианта', () => {
    const wrapper = mount(PhraseRow, {
      props: { es: 'Yo soy maestro.', ru: 'Я — учитель', kind: 'aff' },
    })
    expect(wrapper.text()).toContain('Yo soy maestro.')
    expect(wrapper.text()).toContain('Я — учитель')
  })
})

describe('QuizChoice', () => {
  it('клик по верному варианту → emitted answered(true)', async () => {
    const wrapper = mount(QuizChoice, {
      props: { questionEs: 'casa', options: ['дом', 'еда', 'книга', 'ночь'], answerIndex: 0 },
    })
    const buttons = wrapper.findAll('button')
    await buttons[0].trigger('click')
    expect(wrapper.emitted('answered')![0]).toEqual([true])
  })

  it('неверный ответ: пояснение варианта и зелёная подсветка верного', async () => {
    const wrapper = mount(QuizChoice, {
      props: {
        questionEs: 'casa',
        options: ['дом', 'еда', 'книга', 'ночь'],
        answerIndex: 0,
        optionNotes: { еда: 'это «comida»' },
      },
    })
    const buttons = wrapper.findAll('button')
    await buttons[1].trigger('click')
    expect(wrapper.emitted('answered')![0]).toEqual([false])
    // пояснение выбранного неверного варианта: что он на самом деле означает
    const fb = wrapper.find('.animate-feedback')
    expect(fb.text()).toContain('еда» — это «comida»')
    // верный вариант подсвечен зелёным — ответ виден в списке вариантов
    expect(buttons[0].classes()).toContain('btn-success')
    expect(buttons[1].classes()).toContain('btn-error')
    // повторный клик игнорируется после раскрытия
    await buttons[2].trigger('click')
    expect(wrapper.emitted('answered')!.length).toBe(1)
  })

  it('озвучка отображается для испанского вопроса', () => {
    const wrapper = mount(QuizChoice, {
      props: { questionEs: 'hola', options: ['a', 'b', 'c', 'd'], answerIndex: 1 },
    })
    expect(wrapper.text()).toContain('hola')
  })

  it('после ответа в карточке появляются результат и «Дальше» (emits next)', async () => {
    const wrapper = mount(QuizChoice, {
      props: { questionEs: 'casa', options: ['дом', 'еда', 'книга', 'ночь'], answerIndex: 0 },
    })
    const buttons = wrapper.findAll('button')
    await buttons[0].trigger('click')
    expect(wrapper.emitted('answered')![0]).toEqual([true])
    // результат + «Дальше» под вариантами (похвала — одно из междометий)
    expect(anyPraise().some((p) => wrapper.text().includes(p))).toBe(true)
    expect(wrapper.find('.animate-feedback').exists()).toBe(true)
    // после верного ответа ниже «Дальше» есть ряд честной метки —
    // кнопку ищем по тексту, не «последнюю в карточке»
    const next = wrapper.findAll('button').find((b) => b.text() === 'Дальше')!
    expect(next).toBeTruthy()
    await next.trigger('click')
    expect(wrapper.emitted('next')).toBeTruthy()
  })

  it('SRL-мониторинг: после верного ответа метка «Догадался» emits guessed, ряд исчезает', async () => {
    const wrapper = mount(QuizChoice, {
      props: { questionEs: 'casa', options: ['дом', 'еда', 'книга', 'ночь'], answerIndex: 0 },
    })
    await wrapper.findAll('button')[0].trigger('click')
    const guessed = wrapper.findAll('button').find((b) => b.text() === 'Догадался')
    expect(guessed, 'метка появляется только после верного ответа').toBeTruthy()
    await guessed!.trigger('click')
    expect(wrapper.emitted('guessed')).toBeTruthy()
    // один ответ — ряд сворачивается
    expect(wrapper.findAll('button').some((b) => b.text() === 'Догадался')).toBe(false)
  })

  it('«Знал» — без события guessed (ряд просто сворачивается)', async () => {
    const wrapper = mount(QuizChoice, {
      props: { questionEs: 'casa', options: ['дом', 'еда', 'книга', 'ночь'], answerIndex: 0 },
    })
    await wrapper.findAll('button')[0].trigger('click')
    const knew = wrapper.findAll('button').find((b) => b.text() === 'Знал')!
    await knew.trigger('click')
    expect(wrapper.emitted('guessed')).toBeFalsy()
    expect(wrapper.findAll('button').some((b) => b.text() === 'Знал')).toBe(false)
  })

  it('экзамен (strict): честной метки нет — измерение, а не учёба', async () => {
    const wrapper = mount(QuizChoice, {
      props: { questionEs: 'casa', options: ['дом', 'еда', 'книга', 'ночь'], answerIndex: 0, strict: true },
    })
    await wrapper.findAll('button')[0].trigger('click')
    expect(wrapper.findAll('button').some((b) => b.text() === 'Догадался')).toBe(false)
  })

  it('вопрос RU→ES: скобочные подсказки («вы (вежл.)») серым', () => {
    const wrapper = mount(QuizChoice, {
      props: {
        questionRu: 'вы (вежл.)',
        options: ['usted', 'ustedes', 'él', 'ella'],
        answerIndex: 0,
      },
    })
    // части подсказки рендерятся отдельным span с приглушённым цветом
    const spans = wrapper.findAll('p span')
    const hint = spans.find((s) => s.text() === '(вежл.)')
    expect(hint, 'подсказка «(вежл.)» отдельным span').toBeTruthy()
    expect(hint!.classes()).toContain('text-base-content/50')
    // обычный текст — без подсказочного класса
    const main = spans.find((s) => s.text().includes('вы'))
    expect(main).toBeTruthy()
    expect(main!.classes()).not.toContain('text-base-content/50')
  })

  it('зона результата зарезервирована до ответа — карточка не меняет размер', () => {
    const wrapper = mount(QuizChoice, {
      props: { questionEs: 'casa', options: ['дом', 'еда', 'книга', 'ночь'], answerIndex: 0 },
    })
    // зона фидбека существует и до ответа (пустая, постоянной высоты)
    expect(wrapper.find('.min-h-10').exists()).toBe(true)
    expect(wrapper.find('.animate-feedback').exists()).toBe(false)
    // «Дальше» уже в DOM (держит своё место), но невидима до ответа
    const next = wrapper.findAll('button').at(-1)!
    expect(next.text()).toBe('Дальше')
    expect(next.classes()).toContain('invisible')
    // клик по невидимой кнопке до ответа всё равно ведёт дальше (безвредно),
    // а после ответа кнопка становится видимой
  })

  it('без мелькания: варианты без каскада, обводка полупрозрачная, tip не сдвигает «Дальше»', async () => {
    const wrapper = mount(QuizChoice, {
      props: {
        questionEs: 'casa',
        options: ['дом', 'еда', 'книга', 'ночь'],
        answerIndex: 0,
        tip: { why: 'Путают дом и еду.', hack: 'Лайфхак запоминания.', ex: { es: 'La casa', ru: 'Дом' } },
      },
    })
    // каскад anim-pop убран: варианты появляются мгновенно (запрос:
    // анимация при каждом новом упражнении выглядела как мелькание)
    expect(wrapper.find('.anim-pop').exists()).toBe(false)
    // обводка вариантов до ответа — полупрозрачная (.btn-soft-outline),
    // как у плиток «Сборки фразы»; у «Дальше» её нет
    const options = wrapper.findAll('button').filter((b) => !b.text().includes('Дальше'))
    expect(options.length).toBe(4)
    for (const b of options) expect(b.classes()).toContain('btn-soft-outline')
    // неверный ответ: объяснение ошибки — ПОСЛЕ кнопки «Дальше»
    // (появляясь, tip не сдвигает кнопку вниз)
    await options[1]!.trigger('click')
    expect(wrapper.emitted('answered')![0]).toEqual([false])
    const nextBtn = wrapper.findAll('button').at(-1)!
    expect(nextBtn.text()).toBe('Дальше')
    // сосед кнопки снизу — блок объяснения (tip), а не что-то между ними
    const tipSibling = nextBtn.element.nextElementSibling
    expect(tipSibling, 'после «Дальше» идёт блок объяснения').toBeTruthy()
    expect(tipSibling!.querySelector('.rounded-xl')).toBeTruthy()
    // и объяснение ниже кнопки в порядке документа
    expect(!!(nextBtn.element.compareDocumentPosition(tipSibling!) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true)
  })
})

describe('Flashcard — карточка «Повторения»', () => {
  it('лицо — русский перевод; испанского слова и кнопок оценки до переворота нет', () => {
    const w = mount(Flashcard, { props: { word: getWord('n-casa') } })
    expect(w.text()).toContain('дом')
    expect(w.text()).not.toContain('casa')
    expect(w.text()).not.toContain('Знаю')
    // без anim-pop: каждая новая карточка появляется мгновенно —
    // «выпрыгивание» при каждой карточке выглядело мельканием (запрос пользователя)
    expect(w.find('.anim-pop').exists()).toBe(false)
  })

  it('переворот по клику: испанское слово + перевод + кнопки самооценки', async () => {
    const w = mount(Flashcard, { props: { word: getWord('n-casa') } })
    await w.find('[role="button"]').trigger('click')
    expect(w.text()).toContain('casa')
    expect(w.text()).toContain('дом')
    expect(w.text()).toContain('Знаю')
    expect(w.text()).toContain('Учить ещё')
  })

  it('подсказки в скобках на лице — серым («Вы (вежл.)»)', () => {
    const w = mount(Flashcard, { props: { word: getWord('p-usted') } })
    const spans = w.findAll('span')
    const hint = spans.find((s) => s.text() === '(вежл.)')
    expect(hint, 'подсказка отдельным span').toBeTruthy()
    expect(hint!.classes()).toContain('text-base-content/50')
  })

  it('самооценка: «Учить ещё» → rate(false), «Знаю» → rate(true)', async () => {
    vi.useFakeTimers()
    const w = mount(Flashcard, { props: { word: getWord('n-casa') } })
    await w.find('[role="button"]').trigger('click')
    const findBtn = (txt: string) => w.findAll('button').find((b) => b.text().includes(txt))!
    await findBtn('Учить ещё').trigger('click')
    vi.advanceTimersByTime(200)
    expect(w.emitted('rate')![0]).toEqual([false])
    await findBtn('Знаю').trigger('click') // rated уже true — второго emit нет (защита от двойной оценки)
    expect(w.emitted('rate')!.length).toBe(1)
    vi.useRealTimers()
  })

  // Свайп: до порога — возврат, за порогом — оценка.
  // Влево — «Знаю» (rate(true)), вправо — «Учить ещё» (rate(false)).
  const SWIPE = 120 // дальше порога 80px
  async function swipeTo(wrapper: ReturnType<typeof mount>, dx: number) {
    const card = wrapper.find('.touch-pan-y')
    await card.trigger('pointerdown', { pointerId: 1, clientX: 200, clientY: 200 })
    await card.trigger('pointermove', { pointerId: 1, clientX: 200 + dx, clientY: 200 })
    await card.trigger('pointerup', { pointerId: 1, clientX: 200 + dx, clientY: 200 })
  }

  it('свайп влево за порог — «Знаю» (rate(true)), карточка улетает', async () => {
    vi.useFakeTimers()
    const w = mount(Flashcard, { props: { word: getWord('n-casa') } })
    await w.find('[role="button"]').trigger('click')
    await swipeTo(w, -SWIPE)
    // улёт длится 170 мс — оценка приходит таймером
    vi.advanceTimersByTime(200)
    expect(w.emitted('rate')![0]).toEqual([true])
    vi.useRealTimers()
  })

  it('свайп вправо за порог — «Учить ещё» (rate(false))', async () => {
    vi.useFakeTimers()
    const w = mount(Flashcard, { props: { word: getWord('n-casa') } })
    await w.find('[role="button"]').trigger('click')
    await swipeTo(w, SWIPE)
    vi.advanceTimersByTime(200)
    expect(w.emitted('rate')![0]).toEqual([false])
    vi.useRealTimers()
  })

  it('короткий свайп меньше порога — оценка не ставится', async () => {
    const w = mount(Flashcard, { props: { word: getWord('n-casa') } })
    await w.find('[role="button"]').trigger('click')
    await swipeTo(w, -40)
    expect(w.emitted('rate')).toBeUndefined()
  })

  it('вертикальный жест — это скролл, а не листание (оценки нет)', async () => {
    const w = mount(Flashcard, { props: { word: getWord('n-casa') } })
    await w.find('[role="button"]').trigger('click')
    const card = w.find('.touch-pan-y')
    await card.trigger('pointerdown', { pointerId: 1, clientX: 200, clientY: 200 })
    await card.trigger('pointermove', { pointerId: 1, clientX: 205, clientY: 320 })
    await card.trigger('pointermove', { pointerId: 1, clientX: 60, clientY: 620 })
    await card.trigger('pointerup', { pointerId: 1 })
    expect(w.emitted('rate')).toBeUndefined()
  })

  it('до переворота листание отключено (сначала вспомнить, потом оценить)', async () => {
    const w = mount(Flashcard, { props: { word: getWord('n-casa') } })
    // Лицевая сторона без обработчиков свайпа — жесты не оцениваются
    const front = w.find('[role="button"]')
    await front.trigger('pointerdown', { pointerId: 1, clientX: 200, clientY: 200 })
    await front.trigger('pointermove', { pointerId: 1, clientX: 200 - SWIPE, clientY: 200 })
    await front.trigger('pointerup', { pointerId: 1 })
    expect(w.emitted('rate')).toBeUndefined()
  })

  it('клавиши: ← «Знаю», → «Учить ещё»', async () => {
    vi.useFakeTimers()
    // В приложении карточка пересоздаётся после оценки (:key="seq"),
    // поэтому для каждой клавиши — свежий монтаж
    const w1 = mount(Flashcard, { props: { word: getWord('n-casa') } })
    await w1.find('[role="button"]').trigger('click')
    await w1.find('.touch-pan-y').trigger('keydown', { key: 'ArrowLeft' })
    vi.advanceTimersByTime(200)
    expect(w1.emitted('rate')![0]).toEqual([true])

    const w2 = mount(Flashcard, { props: { word: getWord('n-casa') } })
    await w2.find('[role="button"]').trigger('click')
    await w2.find('.touch-pan-y').trigger('keydown', { key: 'ArrowRight' })
    vi.advanceTimersByTime(200)
    expect(w2.emitted('rate')![0]).toEqual([false])
    vi.useRealTimers()
  })
})

describe('StreakWidget', () => {
  it('склонение дней: 2 дня / 5 дней / 21 день', () => {
    expect(mount(StreakWidget, { props: { streak: 2 } }).text()).toContain('2 дня')
    expect(mount(StreakWidget, { props: { streak: 5 } }).text()).toContain('5 дней')
    expect(mount(StreakWidget, { props: { streak: 21 } }).text()).toContain('21 день')
  })

  it('бейдж появляется СО ВТОРОГО дня: streak 1 — невидим, но место занято', () => {
    // Просьба пользователя: «1 день подряд» на первой странице выглядит
    // странно — серия ещё не началась. Место бейджа резервируется
    // (invisible), чтобы кольцо дневной цели не сдвигалось, когда
    // серия начинается (разметка дашборда не «прыгает»)
    const first = mount(StreakWidget, { props: { streak: 1 } })
    expect(first.find('.border').classes()).toContain('invisible')
    expect(first.find('.border').attributes('aria-hidden')).toBe('true')

    const second = mount(StreakWidget, { props: { streak: 2 } })
    expect(second.find('.border').classes()).not.toContain('invisible')
    expect(second.find('.border').attributes('aria-hidden')).toBeUndefined()
  })
})

describe('QuizBuild — сборка фразы из плиток', () => {
  const TILES = ['quiero', 'Yo', 'hablar']
  const ANSWER = ['Yo', 'quiero', 'hablar']

  /** Кнопка-плитка с данным текстом в зоне неиспользованных плиток.
   *  Невидимые плейсхолдеры (уже выбранные слова) пропускаются */
  function tileBtn(wrapper: ReturnType<typeof mount>, txt: string) {
    const btn = wrapper
      .findAll('.justify-center button')
      .find((b) => b.text() === txt && !b.classes().includes('invisible'))
    expect(btn, `видимая плитка «${txt}» должна существовать`).toBeTruthy()
    return btn!
  }

  /** Кнопка «Проверить»/«Дальше» — по тексту (не последняя в карточке:
   *  после верного ответа ниже неё стоит ряд честной метки SRL) */
  function checkBtn(wrapper: ReturnType<typeof mount>) {
    // после верного ответа ниже «Дальше» появляется ряд честной метки —
    // кнопку ищем по тексту, не «последнюю в карточке»
    return wrapper.findAll('button').find((b) => b.text() === 'Проверить' || b.text() === 'Дальше')!
  }

  it('собранная в правильном порядке фраза → answered(true)', async () => {
    const wrapper = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'Я хочу говорить' },
    })
    await tileBtn(wrapper, 'Yo').trigger('click')
    await tileBtn(wrapper, 'quiero').trigger('click')
    await tileBtn(wrapper, 'hablar').trigger('click')
    // фраза собрана в зоне ответа в правильном порядке
    const builtBtns = wrapper.findAll('[aria-label="Собранная фраза"] button').map((b) => b.text())
    expect(builtBtns).toEqual(['Yo', 'quiero', 'hablar'])
    // зона сборки заранее держит ДВЕ строки плиток (резерв 102px):
    // кнопка «Проверить/Дальше» не сдвигается, когда фраза растёт с 1 до 2 строк
    const area = wrapper.find('[aria-label="Собранная фраза"]')
    expect(area.exists()).toBe(true)
    expect(area.classes()).toContain('rounded-2xl')
    // плитки — компактные, со стандартным скруглением DaisyUI
    // (НЕ пилюли rounded-full — их трудно читать), высота 36px на
    // мобильном / 40px на sm+ (две строки = ровно резерв 94/102px),
    // паддинги меньше btn-lg
    const tile = area.findAll('button')[0]!
    expect(tile.classes()).not.toContain('rounded-full')
    expect(tile.classes()).toContain('h-9')
    expect(tile.classes()).toContain('sm:h-10')
    expect(tile.classes()).toContain('px-2.5')
    expect(tile.classes()).not.toContain('btn-lg')
    await checkBtn(wrapper).trigger('click')
    expect(wrapper.emitted('answered')![0]).toEqual([true])
  })

  it('без мелькания: плитки без каскада; объяснение ошибки — после «Дальше»', async () => {
    const wrapper = mount(QuizBuild, {
      props: {
        tiles: TILES,
        answerTiles: ANSWER,
        hint: 'Я хочу говорить',
        tip: { why: 'Порядок слов.', hack: 'Лайфхак.' },
        // В обычном режиме неверная проверка предлагает «Попробовать ещё
        // раз» (план Фазы 1), а эталон и объяснение приходят после попыток;
        // раскладка в момент раскрытия та же — strict ведёт туда сразу
        strict: true,
      },
    })
    // каскад anim-pop убран: плитки появляются мгновенно (запрос:
    // анимация при каждом новом упражнении выглядела как мелькание)
    expect(wrapper.find('.anim-pop').exists()).toBe(false)
    // неверный порядок → после проверки объяснение в DOM, но
    // «Дальше» — всё ещё последняя кнопка, а объяснение стоит ПОСЛЕ
    // неё (появление объяснения не сдвигает кнопку вниз)
    await tileBtn(wrapper, 'hablar').trigger('click')
    await tileBtn(wrapper, 'Yo').trigger('click')
    await tileBtn(wrapper, 'quiero').trigger('click')
    await checkBtn(wrapper).trigger('click')
    expect(wrapper.emitted('answered')![0]).toEqual([false])
    const all = wrapper.findAll('button')
    const nextBtn = all[all.length - 1]!
    expect(nextBtn.text()).toBe('Дальше')
    const tipSibling = nextBtn.element.nextElementSibling
    expect(tipSibling, 'после «Дальше» идёт блок объяснения').toBeTruthy()
    expect(tipSibling!.querySelector('.rounded-xl')).toBeTruthy()
    expect(!!(nextBtn.element.compareDocumentPosition(tipSibling!) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true)
  })

  it('неправильный порядок → answered(false) и показ верного ответа на месте плиток', async () => {
    const wrapper = mount(QuizBuild, {
      props: {
        tiles: TILES,
        answerTiles: ANSWER,
        hint: 'Я хочу говорить',
        // Момент раскрытия эталона: в обычном режиме — после попыток
        // «Попробовать ещё раз», strict ведёт туда сразу (раскладка та же)
        strict: true,
      },
    })
    await tileBtn(wrapper, 'hablar').trigger('click')
    await tileBtn(wrapper, 'Yo').trigger('click')
    await tileBtn(wrapper, 'quiero').trigger('click')
    await checkBtn(wrapper).trigger('click')
    expect(wrapper.emitted('answered')![0]).toEqual([false])
    // верный порядок показан в фидбеке (поверх невидимого пула плиток)
    expect(wrapper.text()).toContain('Yo quiero hablar')
    const fb = wrapper.find('.animate-feedback')
    expect(fb.exists()).toBe(true)
    // подпись «Верный ответ:» — отдельная строка, красная
    const label = fb.findAll('p')[0]!
    expect(label.classes()).toContain('text-error')
    expect(label.text()).toContain('Верный ответ:')
    // пул плиток остаётся в DOM (держит высоту для «Дальше»), но невидим
    const pool = wrapper.findAll('button.btn-outline')
    expect(pool.length).toBe(3)
    expect(pool.every((b) => b.classes().includes('invisible'))).toBe(true)
  })

  it('принимает ответ без подлежащего-местоимения («Eres alto»)', async () => {
    // Ответ «Tú eres alto»: форма eres однозначна — местоимение опускается
    const wrapper = mount(QuizBuild, {
      props: {
        tiles: ['tú', 'eres', 'alto', 'en'],
        answerTiles: ['Tú', 'eres', 'alto'],
        altAnswers: ['eres alto'],
        hint: 'Ты высокий',
      },
    })
    await tileBtn(wrapper, 'eres').trigger('click')
    await tileBtn(wrapper, 'alto').trigger('click')
    await checkBtn(wrapper).trigger('click')
    expect(wrapper.emitted('answered')![0]).toEqual([true])
  })

  it('принятый без местоимения ответ — плитки зелёные, без красной подсветки', async () => {
    // Жалоба пользователя: программа пишет «¡Correcto!», а плитки красные —
    // подсветка позиций сверялась с ПОЛНЫМ эталоном («Tú eres alto»),
    // а не с совпавшим alt-вариантом («eres alto»)
    const wrapper = mount(QuizBuild, {
      props: {
        tiles: ['tú', 'eres', 'alto', 'en'],
        answerTiles: ['Tú', 'eres', 'alto'],
        altAnswers: ['eres alto'],
        hint: 'Ты высокий',
      },
    })
    await tileBtn(wrapper, 'eres').trigger('click')
    await tileBtn(wrapper, 'alto').trigger('click')
    await checkBtn(wrapper).trigger('click')
    expect(wrapper.emitted('answered')![0]).toEqual([true])
    const builtBtns = wrapper.findAll('[aria-label="Собранная фраза"] button')
    expect(builtBtns.length).toBe(2)
    expect(builtBtns.every((b) => b.classes().includes('btn-success'))).toBe(true)
    expect(builtBtns.some((b) => b.classes().includes('btn-error'))).toBe(false)
    // Неверный ПОРЯДОК («alto eres» — перестановка alt-варианта
    // «eres alto»): слова верные, но фраза не принята — включается
    // демо «не хватает слова» (собранное — подмножество «Tú eres
    // alto»): плитки зелёные (они верные и встанут на места эталона),
    // недостающее слово показывается фантомом, красной подсветки нет
    const wrong = mount(QuizBuild, {
      props: {
        tiles: ['tú', 'eres', 'alto', 'en'],
        answerTiles: ['Tú', 'eres', 'alto'],
        altAnswers: ['eres alto'],
        hint: 'Ты высокий',
        // Демо «не хватает слова» стартует на раскрытии эталона (в обычном
        // режиме — после попыток «Попробовать ещё раз»): strict ведёт туда сразу
        strict: true,
      },
    })
    await tileBtn(wrong, 'alto').trigger('click')
    await tileBtn(wrong, 'eres').trigger('click')
    await checkBtn(wrong).trigger('click')
    expect(wrong.emitted('answered')![0]).toEqual([false])
    const wrongBtns = wrong.findAll('[aria-label="Собранная фраза"] button')
    expect(wrongBtns.length).toBe(2)
    expect(wrongBtns.every((b) => b.classes().includes('btn-success'))).toBe(true)
    expect(wrongBtns.some((b) => b.classes().includes('btn-error'))).toBe(false)
    // Не те слова (лишнее «en») — демо не запускается, обычный фидбек:
    // верные позиции зелёные («tú», «eres», «alto»), лишняя плитка
    // («en») красная
    const alien = mount(QuizBuild, {
      props: {
        tiles: ['tú', 'eres', 'alto', 'en'],
        answerTiles: ['Tú', 'eres', 'alto'],
        altAnswers: ['eres alto'],
        hint: 'Ты высокий',
      },
    })
    await tileBtn(alien, 'tú').trigger('click')
    await tileBtn(alien, 'eres').trigger('click')
    await tileBtn(alien, 'alto').trigger('click')
    await tileBtn(alien, 'en').trigger('click')
    await checkBtn(alien).trigger('click')
    expect(alien.emitted('answered')![0]).toEqual([false])
    const alienBtns = alien.findAll('[aria-label="Собранная фраза"] button')
    expect(alienBtns.length).toBe(4)
    expect(alienBtns.some((b) => b.classes().includes('btn-error'))).toBe(true)
    expect(alienBtns.some((b) => b.classes().includes('btn-success'))).toBe(true)
  })

  it('после проверки кнопка становится «Дальше» и emits next', async () => {
    const wrapper = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'x' },
    })
    await tileBtn(wrapper, 'Yo').trigger('click')
    await tileBtn(wrapper, 'quiero').trigger('click')
    await tileBtn(wrapper, 'hablar').trigger('click')
    const btn = checkBtn(wrapper)
    expect(btn.text()).toBe('Проверить')
    await btn.trigger('click')
    expect(wrapper.emitted('answered')).toBeTruthy()
    // кнопка на том же месте — теперь «Дальше»
    const next = checkBtn(wrapper)
    expect(next.text()).toBe('Дальше')
    expect(next.classes()).toContain('btn-primary')
    await next.trigger('click')
    expect(wrapper.emitted('next')).toBeTruthy()
  })

  it('фидбек после проверки — крупный, поверх пула, с анимацией', async () => {
    const wrapper = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'x' },
    })
    await tileBtn(wrapper, 'Yo').trigger('click')
    await tileBtn(wrapper, 'quiero').trigger('click')
    await tileBtn(wrapper, 'hablar').trigger('click')
    await checkBtn(wrapper).trigger('click')
    const fb = wrapper.find('.animate-feedback')
    expect(fb.find('p').classes()).toContain('text-success')
    expect(anyPraise().some((p) => fb.text().includes(p))).toBe(true)
    // фидбек лежит в absolute-контейнере поверх невидимого пула
    expect(fb.element.parentElement!.className).toContain('absolute')
  })

  it('клик по собранному слову возвращает его в плитки', async () => {
    const wrapper = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'x' },
    })
    await tileBtn(wrapper, 'Yo').trigger('click')
    expect(wrapper.findAll('[aria-label="Собранная фраза"] button')).toHaveLength(1)
    // undo из зоны ответа
    await wrapper.find('[aria-label="Собранная фраза"] button').trigger('click')
    expect(wrapper.findAll('[aria-label="Собранная фраза"] button')).toHaveLength(0)
    expect(wrapper.findAll('.justify-center button')).toHaveLength(3)
  })

  it('выбранная плитка оставляет пустое место — остальные не сдвигаются', async () => {
    const wrapper = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'x' },
    })
    await tileBtn(wrapper, 'quiero').trigger('click')
    // все кнопки на месте: выбранная стала невидимым плейсхолдером
    expect(wrapper.findAll('.justify-center button')).toHaveLength(3)
    const ph = wrapper
      .findAll('.justify-center button')
      .find((b) => b.classes().includes('invisible'))
    expect(ph, 'плейсхолдер выбранной плитки').toBeTruthy()
    expect(ph!.text()).toBe('quiero')
    expect((ph!.element as HTMLButtonElement).disabled).toBe(true)
    // undo возвращает плитку в её исходное место (плейсхолдер исчезает)
    await wrapper.find('[aria-label="Собранная фраза"] button').trigger('click')
    expect(wrapper.findAll('.justify-center button.invisible')).toHaveLength(0)
  })

  it('проверка недоступна, пока ничего не собрано', async () => {
    const wrapper = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'x' },
    })
    expect((checkBtn(wrapper).element as HTMLButtonElement).disabled).toBe(true)
    await checkBtn(wrapper).trigger('click')
    expect(wrapper.emitted('answered')).toBeUndefined()
  })

  it('ошибка-правило: целевая подсказка (🎯) вместо общего tip', async () => {
    // Собрано без артикля «la» — подсказка должна быть именно про артикль
    const wrapper = mount(QuizBuild, {
      props: {
        tiles: ['mujer', 'come', 'pan'],
        answerTiles: ['La', 'mujer', 'come', 'pan'],
        hint: 'Женщина ест хлеб',
        tip: { why: 'ОБЩИЙ РАЗБОР ШАБЛОНА', hack: 'общий лайфхак' },
      },
    })
    // Целевая подсказка (diff-hint) грузится ленивым импортом — даём
    // динамическому чанку зарезолвиться до interactions
    await flushPromises()
    await tileBtn(wrapper, 'mujer').trigger('click')
    await tileBtn(wrapper, 'come').trigger('click')
    await tileBtn(wrapper, 'pan').trigger('click')
    await checkBtn(wrapper).trigger('click')
    expect(wrapper.emitted('answered')![0]).toEqual([false])
    const text = wrapper.text()
    expect(wrapper.find('svg[data-icon="target"]').exists()).toBe(true)
    expect(text).toMatch(/артикл/i)
    expect(text).toContain('la mujer')
    // общий tip скрыт — подсказка целевая
    expect(text).not.toContain('ОБЩИЙ РАЗБОР ШАБЛОНА')
  })

  it('две ошибки: целевой подсказки нет — общий tip показывается', async () => {
    const wrapper = mount(QuizBuild, {
      props: {
        tiles: ['tengo', 'la', 'ropa', 'vieja'],
        answerTiles: ['Tengo', 'ropa'],
        hint: 'У меня есть одежда',
        tip: { why: 'ОБЩИЙ РАЗБОР ШАБЛОНА', hack: 'общий лайфхак' },
      },
    })
    await tileBtn(wrapper, 'tengo').trigger('click')
    await tileBtn(wrapper, 'la').trigger('click')
    await tileBtn(wrapper, 'ropa').trigger('click')
    await tileBtn(wrapper, 'vieja').trigger('click')
    await checkBtn(wrapper).trigger('click')
    const text = wrapper.text()
    expect(wrapper.find('svg[data-icon="target"]').exists()).toBe(false)
    expect(wrapper.find('svg[data-icon="lightbulb"]').exists()).toBe(true)
    expect(text).toContain('ОБЩИЙ РАЗБОР ШАБЛОНА')
  })

  // ============================================================
  // Перетаскивание собранных плиток до проверки: pointer-события.
  // В jsdom нет геометрии — подменяем getBoundingClientRect на
  // полосы по 100px (плитка k: left = k·100, ширина 90)
  // ============================================================
  const RECT = (k: number) => ({
    left: k * 100, top: 0, right: k * 100 + 90, bottom: 40,
    width: 90, height: 40, x: k * 100, y: 0, toJSON: () => ({}),
  }) as DOMRect

  it('перетаскивание плитки меняет порядок собранной фразы — неверный порядок исправляется', async () => {
    // attachTo: document.body — события жеста ловятся НА WINDOW
    // (pointer capture может рваться), без подключения к документу
    // пузырёк до window не доходит
    const wrapper = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'Я хочу говорить' },
      attachTo: document.body,
    })
    // собрали в неверном порядке: hablar Yo quiero
    await tileBtn(wrapper, 'hablar').trigger('click')
    await tileBtn(wrapper, 'Yo').trigger('click')
    await tileBtn(wrapper, 'quiero').trigger('click')
    const area = wrapper.find('[aria-label="Собранная фраза"]')
    let built = area.findAll('button')
    expect(built.map((b) => b.text())).toEqual(['hablar', 'Yo', 'quiero'])
    built.forEach((b, k) => {
      ;(b.element as HTMLElement).getBoundingClientRect = () => RECT(k)
    })
    // тащим «hablar» (позиция 0) на правую половину «quiero» (позиция 2)
    await built[0]!.trigger('pointerdown', { clientX: 45, clientY: 20, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 250, clientY: 20, pointerId: 1 })
    await built[0]!.trigger('pointerup', { pointerId: 1 })
    built = area.findAll('button')
    expect(built.map((b) => b.text())).toEqual(['Yo', 'quiero', 'hablar'])
    // drag подавляет click после себя: плитка не вернулась в пул
    await built[2]!.trigger('click')
    expect(area.findAll('button')).toHaveLength(3)
    // порядок теперь верный → «Проверить» даёт answered(true)
    await checkBtn(wrapper).trigger('click')
    expect(wrapper.emitted('answered')![0]).toEqual([true])
    wrapper.unmount()
  })

  it('короткий тап (без движения) по-прежнему убирает слово в пул', async () => {
    const wrapper = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'x' },
      attachTo: document.body,
    })
    await tileBtn(wrapper, 'Yo').trigger('click')
    await tileBtn(wrapper, 'quiero').trigger('click')
    const area = wrapper.find('[aria-label="Собранная фраза"]')
    const built = area.findAll('button')
    built.forEach((b, k) => {
      ;(b.element as HTMLElement).getBoundingClientRect = () => RECT(k)
    })
    // тап: pointerdown + движение меньше порога + pointerup + click
    await built[0]!.trigger('pointerdown', { clientX: 45, clientY: 20, pointerId: 1 })
    await built[0]!.trigger('pointermove', { clientX: 48, clientY: 21, pointerId: 1 })
    await built[0]!.trigger('pointerup', { pointerId: 1 })
    await built[0]!.trigger('click')
    expect(area.findAll('button').map((b) => b.text())).toEqual(['quiero'])
    wrapper.unmount()
  })

  it('плитки собранной фразы готовы к touch-перетаскиванию (touch-action: none)', async () => {
    const wrapper = mount(QuizBuild, {
      props: { tiles: TILES, answerTiles: ANSWER, hint: 'x' },
    })
    await tileBtn(wrapper, 'Yo').trigger('click')
    const tile = wrapper.find('[aria-label="Собранная фраза"] button')
    expect(tile.classes()).toContain('touch-none')
  })

  // ============================================================
  // Цветные плитки: переключатель в шапке сессии, легенда под
  // «Проверить», поэтапный режим — всегда одного цвета
  // ============================================================
  it('цветной режим (по умолчанию): плитка окрашена по роли, легенда показана', () => {
    const wrapper = mount(QuizBuild, {
      props: {
        tiles: TILES,
        answerTiles: ANSWER,
        hint: 'Я хочу говорить',
        tileWords: { yo: 'pronoun', quiero: 'verb', hablar: 'verb' },
      },
    })
    // плитка глагола — красная (word-tile--verb)
    expect(tileBtn(wrapper, 'quiero').classes()).toContain('word-tile--verb')
    // легенда под «Проверить»: какой цвет что обозначает
    const legend = wrapper.text()
    expect(legend).toContain('глагол')
    expect(legend).toContain('предмет')
    expect(legend).toContain('местоимение')
    expect(legend).toContain('наречие')
    expect(legend).toContain('предлог/артикль')
  })

  it('переключатель выключен (colorTiles: false) — все плитки одного цвета, легенды нет', async () => {
    const wrapper = mount(QuizBuild, {
      props: {
        tiles: TILES,
        answerTiles: ANSWER,
        hint: 'x',
        tileWords: { yo: 'pronoun', quiero: 'verb', hablar: 'verb' },
        colorTiles: false,
      },
    })
    const colored = wrapper.findAll('.word-tile--verb, .word-tile--noun, .word-tile--pronoun, .word-tile--adverb, .word-tile--prep')
    expect(colored).toHaveLength(0)
    expect(wrapper.text()).not.toContain('предлог/артикль')
    // собранная плитка — нейтрально серая (.word-tile--plain), без цветового класса
    await tileBtn(wrapper, 'quiero').trigger('click')
    const built = wrapper.find('[aria-label="Собранная фраза"] button')
    expect(built.classes()).toContain('word-tile--plain')
  })

  it('поэтапный режим — плитки ВСЕГДА одного цвета (цвет не выдаёт верное слово)', async () => {
    const wrapper = mount(QuizBuild, {
      props: {
        tiles: TILES,
        answerTiles: ANSWER,
        hint: 'Я хочу говорить',
        tileWords: { yo: 'pronoun', quiero: 'verb', hablar: 'verb' },
        stages: [
          ['yo', 'tú', 'él'],
          ['quiero', 'quieres', 'quierer'],
          ['hablar', 'hablo', 'llamar'],
        ],
      },
    })
    // в кандидатах шага нет ни одной цветной плитки: «quiero» (верное,
    // есть в tileWords) не выделяется среди отвлекающих
    const colored = wrapper.findAll('.word-tile--verb, .word-tile--noun, .word-tile--pronoun, .word-tile--adverb, .word-tile--prep')
    expect(colored).toHaveLength(0)
    // легенды в поэтапном режиме нет — цвет не используется
    expect(wrapper.text()).not.toContain('предлог/артикль')
    // собранная плитка тоже нецветная (нейтрально серая word-tile--plain)
    await tileBtn(wrapper, 'yo').trigger('click')
    const built = wrapper.find('[aria-label="Собранная фраза"] button')
    expect(built.classes()).toContain('word-tile--plain')
    expect(built.classes()).not.toContain('word-tile--pronoun')
  })

  it('поэтапный режим после проверки: зелёный/красный фидбек остаётся', async () => {
    const wrapper = mount(QuizBuild, {
      props: {
        tiles: TILES,
        answerTiles: ANSWER,
        hint: 'x',
        stages: [
          ['yo', 'tú', 'él'],
          ['quiero', 'quieres'],
          ['hablar', 'hablo'],
        ],
      },
    })
    await tileBtn(wrapper, 'yo').trigger('click')
    await tileBtn(wrapper, 'quiero').trigger('click')
    await tileBtn(wrapper, 'hablar').trigger('click')
    await checkBtn(wrapper).trigger('click')
    expect(wrapper.emitted('answered')![0]).toEqual([true])
    // верно собранные плитки — зелёные (фидбек, а не подсказка)
    const built = wrapper.findAll('[aria-label="Собранная фраза"] button')
    expect(built.every((b) => b.classes().includes('btn-success'))).toBe(true)
  })
})
