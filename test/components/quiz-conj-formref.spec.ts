// ============================================================
// test/components/quiz-conj-formref.spec.ts — «Спряжения» (QuizConj):
// (1) справка о форме — чип оси под заданием кликабелен, открывает
//     модалку с темой справочника про эту форму (запрос пользователя:
//     «при нажатии на неё открывалась модальное окно со справкой об
//     этой форме»); (2) ось «Императив: вы» показывает подлежащее
//     «ustedes» — дрилл спрашивает множественную вежливую форму
//     «hablen/lean» (запрос пользователя «lean/hablen»)
// ============================================================
import { describe, expect, it, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import QuizConj from '../../app/components/QuizConj.vue'
import { resetProgress } from '../../app/composables/useProgress'

const BASE = {
  questionEs: 'hablar',
  questionRu: 'говорить',
  typeAnswer: 'habla',
  answerEs: 'habla',
}

function mountConj(extra: Record<string, unknown> = {}) {
  return mount(QuizConj, { props: { ...BASE, ...extra } })
}

function badgeButton(w: ReturnType<typeof mount>, label: string) {
  const btn = w.findAll('button').find((b) => b.text().includes(label))
  expect(btn, `чип оси «${label}» не найден`).toBeTruthy()
  return btn!
}

describe('QuizConj: справка о форме и «ustedes»', () => {
  beforeEach(() => resetProgress())

  it('клик по чипу оси открывает модалку с темой справочника', async () => {
    const w = mountConj({ conjAxis: 'present' })
    await badgeButton(w, 'Настоящее').trigger('click')
    const dialog = w.find('dialog')
    expect(dialog.exists()).toBe(true)
    // Тема справочника «Настоящее время»: таблица спряжения внутри
    expect(dialog.text()).toContain('Настоящее время')
    expect(dialog.text()).toContain('hablamos')
    expect(dialog.text()).toContain('hablan')
  })

  it('оси прошедших ведут в свои темы справочника (imperfecto)', async () => {
    const w = mountConj({ conjAxis: 'imperfecto', typeAnswer: 'hablaba', answerEs: 'hablaba' })
    await badgeButton(w, 'Imperfecto').trigger('click')
    expect(w.find('dialog').text()).toContain('Imperfecto')
  })

  it('закрытие модалки возвращает скролл страницы', async () => {
    const w = mountConj({ conjAxis: 'present' })
    await badgeButton(w, 'Настоящее').trigger('click')
    // Открытие блокирует скролл фона (как на /reference)
    expect(document.documentElement.style.overflow).toBe('hidden')
    // Крест в липкой шапке — первая кнопка модалки
    await w.find('dialog').find('button')!.trigger('click')
    expect(document.documentElement.style.overflow).toBe('')
    expect(w.find('dialog').text()).not.toContain('hablamos')
  })

  it('ось «Императив: вы» показывает подлежащее «ustedes» (форма «hablen»)', () => {
    const w = mountConj({ conjAxis: 'impU', typeAnswer: 'hablen', answerEs: 'hablen' })
    const text = w.text()
    expect(text).toContain('ustedes')
    expect(text).toContain('hablar')
  })
})
