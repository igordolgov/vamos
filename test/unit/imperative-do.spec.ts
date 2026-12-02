// Новая грамматика в генераторе фраз: императив (спасательные фразы),
// прямое дополнение-местоимение (lo/la/los/las), alguien/nadie.
// Проверяются рендеры, русский перевод, полнота перечисления и то,
// что «так не говорят» не генерируется
import { describe, expect, it } from 'vitest'
import { allTemplates } from '../../shared/phrases/templates'
import { walkFills, templateReady } from '../../shared/phrases/engine'
import { ALL_WORDS } from '../../shared/data/words/index'

const KNOWN = new Set(ALL_WORDS.map((w) => w.id))

function tpl(id: string) {
  const t = allTemplates().find((x) => x.id === id)
  expect(t, `шаблон ${id} не найден`).toBeDefined()
  return t!
}

/** Все пары «es ⇄ ru» шаблона (ограничение листьев — защита от комбинаторного взрыва) */
function pairs(id: string, maxLeaves = 50_000): Array<{ kind: string; es: string; ru: string }> {
  const t = tpl(id)
  const out: Array<{ kind: string; es: string; ru: string }> = []
  walkFills(t, KNOWN, (fill, kind) => {
    out.push({ kind, es: t.render(fill, kind), ru: t.ru(fill, kind) })
  }, { maxLeaves })
  return out
}

describe('императив: спасательные фразы', () => {
  it('t-imp-bare: «Espera» / «Жди», «Ven» / «Иди»', () => {
    const ps = pairs('t-imp-bare')
    expect(ps.length).toBeGreaterThanOrEqual(5)
    const es = new Set(ps.map((p) => p.es))
    for (const must of ['Espera', 'Ven', 'Lee', 'Abre', 'Llama']) expect(es, must).toContain(must)
    const ru = new Set(ps.map((p) => p.ru))
    for (const must of ['Жди', 'Иди', 'Читай', 'Открой', 'Звони']) expect(ru, must).toContain(must)
  })

  it('t-imp-place: «Espera aquí» / «Жди здесь», запрет «No vengas aquí» / «Не приходи сюда»', () => {
    const ps = pairs('t-imp-place')
    const byEs = (s: string) => ps.find((p) => p.es === s)
    const waitHere = byEs('Espera aquí')
    expect(waitHere).toBeDefined()
    expect(waitHere!.ru).toBe('Жди здесь')
    const comeHere = byEs('Ven aquí')
    expect(comeHere).toBeDefined()
    expect(comeHere!.ru).toBe('Иди сюда')
    const noCome = byEs('No vengas aquí')
    expect(noCome).toBeDefined()
    expect(noCome!.ru).toBe('Не приходи сюда')
    const noWait = byEs('No esperes aquí')
    expect(noWait).toBeDefined()
    expect(noWait!.ru).toBe('Не жди здесь')
    // «Иди туда» — ven allí
    const comeThere = byEs('Ven allí')
    expect(comeThere).toBeDefined()
    expect(comeThere!.ru).toBe('Иди туда')
  })

  it('t-imp-manner: «Habla despacio, por favor» / «Говори медленнее, пожалуйста»', () => {
    const ps = pairs('t-imp-manner')
    const es = new Set(ps.map((p) => p.es))
    expect(es, 'Habla despacio, por favor').toContain('Habla despacio, por favor')
    expect(es, 'Come despacio, por favor').toContain('Come despacio, por favor')
    const hablo = ps.find((p) => p.es === 'Habla despacio, por favor')!
    expect(hablo.ru).toBe('Говори медленнее, пожалуйста')
    const come = ps.find((p) => p.es === 'Come despacio, por favor')!
    expect(come.ru).toBe('Ешь медленно, пожалуйста')
  })

  it('t-dame-np: «Dame un café, por favor» / «Дай мне (какой-то) кофе, пожалуйста»', () => {
    const ps = pairs('t-dame-np')
    expect(ps.length).toBeGreaterThan(5)
    const cafe = ps.find((p) => p.es === 'Dame un café, por favor')
    expect(cafe).toBeDefined()
    // hint «(какой-то)» — система приложения: un/una в плитках обязателен (как в «Я хочу (какой-то) кофе»)
    expect(cafe!.ru).toBe('Дай мне (какой-то) кофе, пожалуйста')
    // только утверждения, все с por favor и без el/la
    for (const p of ps) {
      expect(p.es).toContain('por favor')
      expect(p.es.startsWith('Dame')).toBe(true)
      expect(/^Dame (el|la|los|las) /.test(p.es), p.es).toBe(false)
    }
  })

  it('t-dime-np: «Dime la verdad» / «Скажи мне (известную) правду»', () => {
    const ps = pairs('t-dime-np')
    const verdad = ps.find((p) => p.es === 'Dime la verdad')
    expect(verdad).toBeDefined()
    // hint «(известная)» — подсказка определённого артикля (как в сравнениях: «дороже (известного) кофе»)
    expect(verdad!.ru).toBe('Скажи мне (известную) правду')
    // только определённый артикль: «Dime una verdad» не генерируется
    for (const p of ps) {
      expect(/^Dime (el|la) /.test(p.es), p.es).toBe(true)
    }
  })
})

describe('прямое дополнение: lo, la, los, las', () => {
  it('t-pron-do: «Yo lo veo» / «Я вижу его», отрицание «Yo no lo veo» / «Я его не вижу»', () => {
    const ps = pairs('t-pron-do')
    expect(ps.length).toBeGreaterThan(30)
    const aff = ps.find((p) => p.es === 'Yo lo veo')
    expect(aff).toBeDefined()
    expect(aff!.ru).toBe('Я вижу его')
    const neg = ps.find((p) => p.es === 'Yo no lo veo')
    expect(neg).toBeDefined()
    expect(neg!.ru).toBe('Я его не вижу')
    const q = ps.find((p) => p.es === '¿Tú la conoces?')
    expect(q).toBeDefined()
    expect(q!.ru).toBe('Ты её знаешь?')
    const su = ps.find((p) => p.es === 'Usted los espera')
    expect(su).toBeDefined()
    expect(su!.ru).toBe('Вы (вежл.) ждёте их')
    // русский порядок: отрицание — «его не вижу», утверждение — «вижу его»
    // (глоссы местоимений содержат пометки «(вежл.)», «(мн. ч.)», «(муж.)» — префикс проверяем свободно)
    for (const p of ps.filter((x) => x.kind === 'neg')) {
      expect(p.ru).toMatch(/не \S+$/)
      expect(p.ru.split(' не ').length, p.ru).toBe(2)
      expect(/^(Я|Ты|Вы|Он|Она|Мы|Они)/.test(p.ru), p.ru).toBe(true)
    }
  })

  it('t-pron-do: clитика стоит перед глаголом и после no', () => {
    for (const p of pairs('t-pron-do')) {
      const m = p.es.match(/^(¿?(?:Yo|Tú|Usted|Nosotros|Ustedes|Él|Ella|Ellos|Ellas) )?(no )?(lo|la|los|las) (\S+)$/)
      expect(m, p.es).not.toBeNull()
      if (p.kind === 'neg') expect(m![2], p.es).toBe('no ')
    }
  })

  it('t-pron-alguien: «Yo veo a alguien» / «Я вижу кого-то», «No veo a nadie» / «Я никого не вижу»', () => {
    const ps = pairs('t-pron-alguien')
    const aff = ps.find((p) => p.es === 'Yo veo a alguien')
    expect(aff).toBeDefined()
    expect(aff!.ru).toBe('Я вижу кого-то')
    const neg = ps.find((p) => p.es === 'Yo no veo a nadie')
    expect(neg).toBeDefined()
    expect(neg!.ru).toBe('Я никого не вижу')
    const q = ps.find((p) => p.es === '¿Tú conoces a alguien?')
    expect(q).toBeDefined()
    expect(q!.ru).toBe('Ты кого-то знаешь?')
    const negQ = ps.find((p) => p.es === '¿Tú no ves a nadie?')
    expect(negQ).toBeDefined()
    expect(negQ!.ru).toBe('Ты никого не видишь?')
    // nadie — всегда с отрицанием; alguien-утверждение — без no
    for (const p of ps) {
      if (p.es.includes('a nadie')) expect(p.es.includes('no '), p.es).toBe(true)
      if (p.es.includes('a alguien') && p.kind !== 'yesno') expect(p.es.includes('no '), p.es).toBe(false)
      if (p.ru.includes('никого')) expect(p.ru.includes(' не '), p.ru).toBe(true)
    }
  })

  it('шаблоны урока 30/33 активны и входят в общее перечисление', () => {
    for (const id of ['t-imp-bare', 't-imp-place', 't-imp-manner', 't-dame-np', 't-dime-np', 't-pron-do', 't-pron-alguien']) {
      const t = tpl(id)
      expect(templateReady(t, KNOWN), id).toBe(true)
    }
  })
})
