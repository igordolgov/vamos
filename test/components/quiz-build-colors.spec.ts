// ============================================================
// test/components/quiz-build-colors.spec.ts — цветовое кодирование
// плиток «Construir frases» (QuizBuild) в VAMOS:
// 1) переключатель цвета (colorTiles) красит плитки по РОЛИ слова;
// 2) НЕРАСкрашенная плитка пула (цветной режим выключен или роль
//    неизвестна: прилагательные, вопросительные, числительные,
//    союзы…) получает СЕРУЮ обводку (.word-tile--none) —
//    просьба пользователя;
// 3) собранная фраза без роли — нейтрально серая (.word-tile--plain).
// ============================================================
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import QuizBuild from '../../app/components/QuizBuild.vue'

const BASE = {
  tiles: ['quiero', 'grande', 'yo'],
  answerTiles: ['yo', 'quiero'],
  hint: 'Я хочу говорить',
  tileWords: { quiero: 'verb', yo: 'pronoun' },
} as const

describe('QuizBuild: цвет по роли и серая обводка нераскрашенных', () => {
  it('переключатель ВКЛ: роль красит плитку', () => {
    const w = mount(QuizBuild, { props: { ...BASE, colorTiles: true } })
    const pool = w.findAll('button.word-tile')
    expect(pool.length).toBe(3)
    expect(pool[0]!.classes()).toContain('word-tile--verb') // quiero
    expect(pool[2]!.classes()).toContain('word-tile--pronoun') // yo
  })

  it('переключатель ВКЛ: плитка без роли — серая обводка word-tile--none', () => {
    const w = mount(QuizBuild, { props: { ...BASE, colorTiles: true } })
    const pool = w.findAll('button.word-tile')
    // grande — прилагательное: в VAMOS без ролевого цвета → серая обводка
    expect(pool[1]!.classes()).toContain('word-tile--none')
    expect(pool[1]!.classes()).not.toContain('word-tile--verb')
  })

  it('переключатель ВЫКЛ: все плитки пула — серая обводка word-tile--none', () => {
    const w = mount(QuizBuild, { props: { ...BASE, colorTiles: false } })
    const pool = w.findAll('button.word-tile')
    expect(pool.length).toBe(3)
    for (const b of pool) {
      expect(b.classes()).toContain('word-tile--none')
      expect(b.classes()).not.toContain('word-tile--verb')
      expect(b.classes()).not.toContain('word-tile--pronoun')
    }
  })

  it('собранная фраза без роли — нейтрально серая (.word-tile--plain)', async () => {
    const w = mount(QuizBuild, {
      props: { tiles: ['grande'], answerTiles: ['grande'], hint: '', colorTiles: true },
    })
    // Выбираем плитку из пула — она переходит в собранную зону (data-pos)
    await w.findAll('button.word-tile')[0]!.trigger('click')
    const built = w.find('[data-pos]')
    expect(built.exists()).toBe(true)
    expect(built.classes()).toContain('word-tile--plain')
    expect(built.classes()).not.toContain('word-tile--none')
  })
})
