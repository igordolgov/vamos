// ============================================================
// faq.spec.ts — целостность ЧаВо (shared/data/faq.ts) и его
// i18n-обвязки. Данные читает человек, а числа в ответах должны
// совпадать с корпусом: правки словаря (слова, фразы, бейджи)
// обязаны сопровождаться правкой соответствующего ответа —
// тест напоминает о ключевых константах.
// ============================================================
import { describe, expect, it } from 'vitest'
import { ALL_FAQ_ITEMS, FAQ_GROUPS } from '#shared/data/faq'
import { isAppIcon } from '~/utils/appIcons'
import { RU } from '#shared/i18n/ru'
import { ES } from '#shared/i18n/es'

/** Маршруты приложения: все страницы app/pages (для ссылок «Открыть раздел») */
const KNOWN_ROUTES = [
  '/',
  '/progress',
  '/lessons',
  '/words',
  '/phrases',
  '/practice',
  '/review',
  '/reference',
  '/thoughts',
  '/dialogues',
  '/exam',
  '/opportunities',
  '/achievements',
  '/faq',
  '/settings',
]

/** Ключевые константы корпуса, названные в ответах (shared/totals.ts, контент) */
const NUMERIC_FACTS: Array<{ re: RegExp; why: string }> = [
  { re: /\+5/, why: 'XP за верный ответ' },
  { re: /\+1/, why: 'XP за неверный ответ' },
  { re: /50 уровней/, why: 'уровней XP' },
  { re: /27/, why: 'диалогов' },
  { re: /30 (встреченных|бейджей)/, why: 'порог экзамена и число достижений' },
  { re: /80%/, why: 'проходной балл экзамена' },
  { re: /1, 2, 4, 8, 16, 32/, why: 'интервалы Лейтнера' },
]

describe('faq: данные', () => {
  it('групп достаточно для «краткой инструкции», id уникальны', () => {
    expect(FAQ_GROUPS.length).toBeGreaterThanOrEqual(8)
    const ids = FAQ_GROUPS.map((g) => g.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('вопросов заметно меньше, чем в полной инструкции, ответы короткие', () => {
    // Полная инструкция — 15 разделов, ~90 вопросов; краткая — компактная выжимка
    expect(ALL_FAQ_ITEMS.length).toBeGreaterThanOrEqual(30)
    expect(ALL_FAQ_ITEMS.length).toBeLessThanOrEqual(50)
    for (const item of ALL_FAQ_ITEMS) {
      expect(item.a.length).toBeGreaterThanOrEqual(1)
      for (const par of item.a) {
        // Краткая версия: один абзац ответа — не статья
        expect(par.length, item.id).toBeLessThanOrEqual(400)
        expect(par.length, item.id).toBeGreaterThan(0)
      }
    }
  })

  it('у каждого вопроса непустой текст, id и вопросы уникальны', () => {
    const ids = ALL_FAQ_ITEMS.map((i) => i.id)
    const qs = ALL_FAQ_ITEMS.map((i) => i.q.trim())
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(qs).size).toBe(qs.length)
    for (const item of ALL_FAQ_ITEMS) {
      expect(item.q.length).toBeGreaterThan(5)
      expect(item.id).toMatch(/^[a-z0-9-]+$/)
    }
  })

  it('иконки групп — из реестра appIcons', () => {
    for (const g of FAQ_GROUPS) expect(isAppIcon(g.icon), g.id).toBe(true)
  })

  it('ссылки «Открыть раздел» ведут на существующие страницы', () => {
    const links = ALL_FAQ_ITEMS.filter((i) => i.to)
    expect(links.length).toBeGreaterThanOrEqual(10)
    for (const item of links) expect(KNOWN_ROUTES, item.id).toContain(item.to)
  })

  it('в ответах названы ключевые константы корпуса', () => {
    const all = ALL_FAQ_ITEMS.map((i) => [i.q, ...i.a].join(' ')).join(' ')
    for (const { re, why } of NUMERIC_FACTS) {
      expect(re.test(all), why).toBe(true)
    }
  })

  it('решение проблем покрывает самые частые ситуации', () => {
    const data = FAQ_GROUPS.find((g) => g.id === 'data')
    expect(data).toBeDefined()
    const text = data!.items.map((i) => i.q + ' ' + i.a.join(' ')).join(' ')
    for (const theme of ['экспорт', 'инкогнито', 'голос', 'микрофон', 'Обновить']) {
      expect(text.includes(theme), theme).toBe(true)
    }
  })
})

describe('faq: i18n', () => {
  const FAQ_KEYS = [
    'faq.title',
    'faq.subtitle',
    'faq.search',
    'faq.empty',
    'faq.open',
    'faq.fullHint',
    'faq.full',
    'nav.faq',
    'set.faq',
    'set.faqHint',
  ] as const

  it('RU и ES словари содержат все ключи ЧаВо', () => {
    const ru = RU as unknown as Record<string, string>
    const es = ES as unknown as Record<string, string>
    for (const key of FAQ_KEYS) {
      expect(ru[key], key).toBeTruthy()
      expect(es[key], key).toBeTruthy()
    }
  })

  it('ES-перевод отличается от RU (не забыли перевести)', () => {
    const ru = RU as unknown as Record<string, string>
    const es = ES as unknown as Record<string, string>
    for (const key of FAQ_KEYS) expect(es[key]).not.toBe(ru[key])
  })
})
