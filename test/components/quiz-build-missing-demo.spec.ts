// ============================================================
// test/components/quiz-build-missing-demo.spec.ts — демо «не хватает
// слова» в «Сборке фразы» (QuizBuild): если собраны только верные
// слова, но часть ответа отсутствует (или слово заменено другим
// верным), после проверки на местах недостающих слов плавно
// появляются плитки-фантомы, висят ~2,5 с, плавно гаснут и
// появляются снова, пока открыт ответ. Собранные плитки зелёные;
// при неверном порядке — доезжают в верный (в тестовом окружении
// rect нулевые — FLIP вырождается, порядок меняется сразу).
// Лишнее/чужое слово — демо не запускается.
// ============================================================
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import QuizBuild from '../../app/components/QuizBuild.vue'

const CHECK = 'button.btn.text-lg'

function checkButton(w: ReturnType<typeof mount>) {
  return w.find(CHECK)
}

describe('QuizBuild: демо «не хватает слова»', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('не хватает слова: фантом появляется на своём месте, гаснет и появляется снова', async () => {
    vi.useFakeTimers()
    const w = mount(QuizBuild, {
      props: {
        // Демо ждёт финального раскрытия (после «Попробовать ещё раз», план
        // Фазы 1): strict ведёт прямо по пути раскрытия — путь демо тот же
        strict: true,
        tiles: ['quiero', 'agua', 'hoy'],
        answerTiles: ['yo', 'quiero', 'agua'],
        hint: 'Я хочу воду',
      },
    })
    const pool = w.findAll('button.word-tile')
    await pool[0]!.trigger('click') // quiero
    await pool[1]!.trigger('click') // agua
    await checkButton(w).trigger('click') // Проверить: не хватает «yo»

    // Собранные плитки зелёные и на своих местах; фантом «yo» —
    // на месте подлежащего, в потоке зоны сборки (не кнопка)
    let tiles = w.findAll('[data-pos]')
    expect(tiles.map((b) => b.text())).toEqual(['quiero', 'agua'])
    expect(tiles[0]!.classes()).toContain('btn-success')
    expect(tiles[1]!.classes()).toContain('btn-success')
    let ghosts = w.findAll('.ghost-tile')
    expect(ghosts.map((g) => g.text())).toEqual(['yo'])
    expect(ghosts[0]!.element.tagName).toBe('SPAN')
    // Фантом появился: класс видимости включён (trigger ждёт nextTick —
    // кадр прозрачности до него не продержался бы и в браузере)
    await nextTick()
    expect(w.find('.ghost-tile').classes()).toContain('ghost-tile--on')

    // Держится 420+2600 мс → плавно гаснет (класс off)…
    await vi.advanceTimersByTimeAsync(420 + 2600)
    await nextTick()
    expect(w.find('.ghost-tile').classes()).not.toContain('ghost-tile--on')
    // …и после 420+900 мс паузы появляется снова (цикл)
    await vi.advanceTimersByTimeAsync(420 + 900)
    await nextTick()
    expect(w.find('.ghost-tile').classes()).toContain('ghost-tile--on')

    // Цикл продолжается, пока открыт ответ
    await vi.advanceTimersByTimeAsync(420 + 2600)
    await nextTick()
    expect(w.find('.ghost-tile').classes()).not.toContain('ghost-tile--on')
    await vi.advanceTimersByTimeAsync(420 + 900)
    await nextTick()
    expect(w.find('.ghost-tile').classes()).toContain('ghost-tile--on')
    w.unmount()
  })

  it('не хватает нескольких слов: фантомы на всех недостающих местах', async () => {
    vi.useFakeTimers()
    const w = mount(QuizBuild, {
      props: {
        // Демо ждёт финального раскрытия (после «Попробовать ещё раз», план
        // Фазы 1): strict ведёт прямо по пути раскрытия — путь демо тот же
        strict: true,
        tiles: ['quiero', 'ver', 'la'],
        answerTiles: ['quiero', 'ver', 'la', 'tele'],
        hint: 'Я хочу смотреть телевизор',
      },
    })
    const pool = w.findAll('button.word-tile')
    await pool[0]!.trigger('click') // quiero
    await pool[1]!.trigger('click') // ver
    await checkButton(w).trigger('click') // не хватает «la tele»

    expect(w.findAll('[data-pos]').map((b) => b.text())).toEqual(['quiero', 'ver'])
    expect(w.findAll('.ghost-tile').map((g) => g.text())).toEqual(['la', 'tele'])
    await nextTick()
    expect(w.findAll('.ghost-tile')[0]!.classes()).toContain('ghost-tile--on')
    w.unmount()
  })

  it('слово заменено другим верным: фантом появляется МЕЖДУ собранными плитками', async () => {
    vi.useFakeTimers()
    const w = mount(QuizBuild, {
      props: {
        // Демо ждёт финального раскрытия (после «Попробовать ещё раз», план
        // Фазы 1): strict ведёт прямо по пути раскрытия — путь демо тот же
        strict: true,
        tiles: ['yo', 'agua', 'quiero'],
        answerTiles: ['yo', 'quiero', 'agua'],
        hint: 'Я хочу воду',
      },
    })
    const pool = w.findAll('button.word-tile')
    await pool[0]!.trigger('click') // yo
    await pool[1]!.trigger('click') // agua
    await checkButton(w).trigger('click') // «yo agua»: пропущено «quiero»

    // Плитки на местах эталона (yo … agua), фантом «quiero» между ними
    expect(w.findAll('[data-pos]').map((b) => b.text())).toEqual(['yo', 'agua'])
    expect(w.findAll('[data-pos]')[0]!.classes()).toContain('btn-success')
    expect(w.findAll('[data-pos]')[1]!.classes()).toContain('btn-success')
    expect(w.findAll('.ghost-tile').map((g) => g.text())).toEqual(['quiero'])
    w.unmount()
  })

  it('неверный порядок + не хватает слова: плитки переставляются в верный порядок, фантом появляется', async () => {
    vi.useFakeTimers()
    const w = mount(QuizBuild, {
      props: {
        // Демо ждёт финального раскрытия (после «Попробовать ещё раз», план
        // Фазы 1): strict ведёт прямо по пути раскрытия — путь демо тот же
        strict: true,
        tiles: ['quiero', 'yo', 'agua'],
        answerTiles: ['yo', 'quiero', 'agua'],
        hint: 'Я хочу воду',
      },
    })
    const pool = w.findAll('button.word-tile')
    await pool[0]!.trigger('click') // quiero
    await pool[1]!.trigger('click') // yo
    await checkButton(w).trigger('click') // «quiero yo»: порядок + не хватает «agua»

    // Список демо — эталон: плитки переставлены, «agua» — фантом;
    // rect нулевые → FLIP вырожден, без inline-трансформаций
    await nextTick()
    await nextTick()
    expect(w.findAll('[data-pos]').map((b) => b.text())).toEqual(['yo', 'quiero'])
    expect(w.findAll('[data-pos]')[0]!.classes()).toContain('btn-success')
    expect(w.findAll('.ghost-tile').map((g) => g.text())).toEqual(['agua'])
    expect(w.findAll('[data-pos]')[0]!.attributes('style') ?? '').not.toContain('transform')

    // После перестановки цикл фантома продолжается
    await vi.advanceTimersByTimeAsync(420 + 2600)
    await nextTick()
    expect(w.find('.ghost-tile').classes()).not.toContain('ghost-tile--on')
    w.unmount()
  })

  it('лишнее слово — демо не запускается: фантомов нет, плитки не меняются', async () => {
    vi.useFakeTimers()
    const w = mount(QuizBuild, {
      props: {
        // Демо ждёт финального раскрытия (после «Попробовать ещё раз», план
        // Фазы 1): strict ведёт прямо по пути раскрытия — путь демо тот же
        strict: true,
        tiles: ['quiero', 'agua', 'hoy'],
        answerTiles: ['yo', 'quiero'],
        hint: 'Я хочу',
      },
    })
    const pool = w.findAll('button.word-tile')
    await pool[0]!.trigger('click') // quiero
    await pool[1]!.trigger('click') // agua — лишнее
    await checkButton(w).trigger('click')

    expect(w.findAll('.ghost-tile').length).toBe(0)
    expect(w.findAll('[data-pos]').map((b) => b.text())).toEqual(['quiero', 'agua'])
    await vi.advanceTimersByTimeAsync(6000)
    await nextTick()
    expect(w.findAll('.ghost-tile').length).toBe(0)
    expect(w.findAll('[data-pos]').map((b) => b.text())).toEqual(['quiero', 'agua'])
    w.unmount()
  })

  it('верный полный ответ — без фантомов (демо не запускается)', async () => {
    vi.useFakeTimers()
    const w = mount(QuizBuild, {
      props: {
        // Демо ждёт финального раскрытия (после «Попробовать ещё раз», план
        // Фазы 1): strict ведёт прямо по пути раскрытия — путь демо тот же
        strict: true,
        tiles: ['quiero', 'agua', 'yo'],
        answerTiles: ['yo', 'quiero', 'agua'],
        hint: 'Я хочу воду',
      },
    })
    const pool = w.findAll('button.word-tile')
    await pool[2]!.trigger('click') // yo
    await pool[0]!.trigger('click') // quiero
    await pool[1]!.trigger('click') // agua
    await checkButton(w).trigger('click')

    expect(w.findAll('.ghost-tile').length).toBe(0)
    await vi.advanceTimersByTimeAsync(6000)
    expect(w.findAll('.ghost-tile').length).toBe(0)
    w.unmount()
  })

  it('дубли в эталоне: один экземпляр собран, второй — фантом', async () => {
    vi.useFakeTimers()
    const w = mount(QuizBuild, {
      props: {
        // Демо ждёт финального раскрытия (после «Попробовать ещё раз», план
        // Фазы 1): strict ведёт прямо по пути раскрытия — путь демо тот же
        strict: true,
        tiles: ['da', 'la'],
        answerTiles: ['da', 'da', 'la'],
        hint: 'Дай-ка',
      },
    })
    const pool = w.findAll('button.word-tile')
    await pool[0]!.trigger('click') // da
    await checkButton(w).trigger('click')

    // Первый «da» — плитка, второй — фантом; «la» — фантом
    expect(w.findAll('[data-pos]').map((b) => b.text())).toEqual(['da'])
    expect(w.findAll('.ghost-tile').map((g) => g.text())).toEqual(['da', 'la'])
    w.unmount()
  })

  it('reduced-motion: фантом появляется сразу и остаётся до «Дальше»', async () => {
    vi.useFakeTimers()
    const mq = vi.spyOn(window, 'matchMedia').mockImplementation(
      (q: string) =>
        ({
          matches: q === '(prefers-reduced-motion: reduce)',
          media: q,
          addEventListener() {},
          removeEventListener() {},
        }) as MediaQueryList,
    )
    try {
      const w = mount(QuizBuild, {
        props: {
          // Демо ждёт финального раскрытия (после «Попробовать ещё раз», план
          // Фазы 1): strict ведёт прямо по пути раскрытия — путь демо тот же
          strict: true,
          tiles: ['quiero', 'agua'],
          answerTiles: ['yo', 'quiero', 'agua'],
          hint: 'Я хочу воду',
        },
      })
      const pool = w.findAll('button.word-tile')
      await pool[0]!.trigger('click') // quiero
      await pool[1]!.trigger('click') // agua
      await checkButton(w).trigger('click')

      // Виден сразу (без кадра прозрачности)…
      expect(w.find('.ghost-tile').classes()).toContain('ghost-tile--on')
      // …и не гаснет: цикла нет
      await vi.advanceTimersByTimeAsync(6000)
      await nextTick()
      expect(w.find('.ghost-tile').classes()).toContain('ghost-tile--on')
      w.unmount()
    } finally {
      mq.mockRestore()
    }
  })
})
