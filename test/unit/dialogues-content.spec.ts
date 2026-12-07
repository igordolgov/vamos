// ============================================================
// test/unit/dialogues-content.spec.ts — целостность контента
// мини-диалогов (волна 3): структура ходов, варианты ответов,
// уникальность текстов. Контент кураторский — проверяем форму,
// чтобы опечатка/пропуск не сломали плеер.
// ============================================================
import { describe, it, expect } from 'vitest'
import { DIALOGUES, getDialogue } from '#shared/dialogues'

describe('мини-диалоги: контент', () => {
  it('диалогов достаточно для раздела и id уникальны', () => {
    expect(DIALOGUES.length).toBeGreaterThanOrEqual(5)
    const ids = DIALOGUES.map((d) => d.id)
    expect(new Set(ids).size).toBe(DIALOGUES.length)
  })

  it('getDialogue находит по id и не находит мусор', () => {
    expect(getDialogue(DIALOGUES[0]!.id)).toBe(DIALOGUES[0])
    expect(getDialogue('no-such')).toBeUndefined()
  })

  it('список охватывает все три уровня сложности', () => {
    const levels = new Set(DIALOGUES.map((d) => d.level))
    expect(levels).toEqual(new Set([1, 2, 3]))
  })

  for (const d of DIALOGUES) {
    describe(d.id, () => {
      it('заголовок, сценка, имя партнёра и уровень заполнены', () => {
        expect(d.title.trim()).toBeTruthy()
        expect(d.scene.trim()).toBeTruthy()
        expect(d.partner.trim()).toBeTruthy()
        expect([1, 2, 3]).toContain(d.level)
      })

      it('диалог начинается с реплики партнёра, есть обе стороны', () => {
        expect(d.turns[0]!.who).toBe('partner')
        const partner = d.turns.filter((t) => t.who === 'partner')
        const me = d.turns.filter((t) => t.who === 'me')
        expect(partner.length).toBeGreaterThanOrEqual(3)
        expect(me.length).toBeGreaterThanOrEqual(3)
      })

      it('реплики партнёра: текст и перевод не пустые', () => {
        for (const t of d.turns) {
          if (t.who !== 'partner') continue
          expect(t.text.trim()).toBeTruthy()
          expect(t.gloss.trim()).toBeTruthy()
        }
      })

      it('ход учащегося: задание, ровно 2 отвлекающих, все фразы уникальны', () => {
        for (const t of d.turns) {
          if (t.who !== 'me') continue
          expect(t.task.trim()).toBeTruthy()
          expect(t.wrong.length).toBe(2)
          expect(t.correct.gloss.trim()).toBeTruthy()
          const texts = [t.correct.text, ...t.wrong.map((w) => w.text)]
          expect(new Set(texts).size).toBe(3)
          for (const w of t.wrong) {
            expect(w.text.trim()).toBeTruthy()
            expect(w.gloss.trim()).toBeTruthy()
            // отвлекающий — не то же самое по-русски (иначе выбора нет)
            expect(w.gloss).not.toBe(t.correct.gloss)
          }
        }
      })

      it('последний ход — прощание или ответ, диалог конечен', () => {
        expect(d.turns.length).toBeGreaterThanOrEqual(7)
        expect(d.turns[d.turns.length - 1]!.who).toBe('me')
      })

      it('альтернативные формулировки партнёра заполнены и отличаются', () => {
        for (const t of d.turns) {
          if (t.who !== 'partner' || !t.alt) continue
          expect(t.alt.length).toBeGreaterThan(0)
          for (const a of t.alt) {
            expect(a.text.trim()).toBeTruthy()
            expect(a.gloss.trim()).toBeTruthy()
            expect(a.text).not.toBe(t.text)
          }
        }
      })

      it('у каждой реплики есть альтернативная формулировка (разнообразие повторов)', () => {
        for (const t of d.turns) expect(t.alt).toBeTruthy()
      })

      it('альтернативные формулировки хода учащегося — согласованы и отличаются', () => {
        for (const t of d.turns) {
          if (t.who !== 'me' || !t.alt) continue
          expect(t.alt.length).toBeGreaterThan(0)
          // верные ответы всех вариантов хода различны — повтор реально другой
          const correctTexts = [t.correct.text, ...t.alt.map((a) => a.correct.text)]
          expect(new Set(correctTexts).size).toBe(correctTexts.length)
          for (const a of t.alt) {
            expect(a.task.trim()).toBeTruthy()
            expect(a.correct.gloss.trim()).toBeTruthy()
            expect(a.wrong.length).toBe(2)
            const texts = [a.correct.text, ...a.wrong.map((w) => w.text)]
            expect(new Set(texts).size).toBe(3)
            for (const w of a.wrong) {
              expect(w.text.trim()).toBeTruthy()
              expect(w.gloss.trim()).toBeTruthy()
              expect(w.gloss).not.toBe(a.correct.gloss)
            }
          }
        }
      })
    })
  }
})
