// ============================================================
// test/components/game-level-strip.spec.ts — компактная полоса
// уровня и XP в верху дашборда (мобильные): уровень, полоса,
// накопленный XP, остаток до следующего уровня (близость цели),
// приветственный курс новичка (endowed progress).
// ============================================================
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import GameLevelStrip from '../../app/components/GameLevelStrip.vue'
import { emptyProgress } from '../../shared/types'
import { WELCOME_XP } from '../../shared/gamify'

describe('GameLevelStrip: уровень и XP первым экраном', () => {
  it('новичок: полоса на 20%, накопленный XP числом, приветственный курс', () => {
    const w = mount(GameLevelStrip, { props: { progress: emptyProgress() } })
    expect(w.text()).toContain('Уровень 1')
    // Накопленный XP виден числом — жалоба «нет показа XP»
    expect(w.text()).toContain(`${WELCOME_XP} XP`)
    expect(w.text()).toContain('Приветственный курс пройден: +40 XP')
    // Полоса заполнена на 20% (endowed progress)
    expect(w.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('20')
  })

  it('уровень 3 (600 XP): остаток до 4-го, без приветственной строки', () => {
    const p = emptyProgress()
    p.xp = 600
    const w = mount(GameLevelStrip, { props: { progress: p } })
    expect(w.text()).toContain('Уровень 3')
    expect(w.text()).toContain('600 XP')
    expect(w.text()).toContain('600 XP до уровня 4')
    expect(w.text()).not.toContain('Приветственный курс')
    expect(w.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('0')
  })

  it('после ответа (+5 XP) полоса пересчитывается: 45 XP, остаток 155', () => {
    const p = emptyProgress()
    p.xp = WELCOME_XP + 5
    const w = mount(GameLevelStrip, { props: { progress: p } })
    expect(w.text()).toContain('45 XP')
    expect(w.text()).toContain('155 XP до уровня 2')
    expect(w.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('23')
  })
})
