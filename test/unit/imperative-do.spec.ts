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

  it('t-dime-np: «Dime la verdad» / «Скажи мне правду»', () => {
    const ps = pairs('t-dime-np')
    const verdad = ps.find((p) => p.es === 'Dime la verdad')
    expect(verdad).toBeDefined()
    // la — без подсказки: голое существительное = известный предмет
    expect(verdad!.ru).toBe('Скажи мне правду')
    // только определённый артикль: «Dime una verdad» не генерируется
    for (const p of ps) {
      expect(/^Dime (el|la) /.test(p.es), p.es).toBe(true)
    }
  })

  it('t-impU-place: «Espere aquí» / «Подождите здесь», запрет «No venga aquí» / «Не приходите сюда»', () => {
    const ps = pairs('t-impU-place')
    const byEs = (s: string) => ps.find((p) => p.es === s)
    const waitHere = byEs('Espere aquí')
    expect(waitHere).toBeDefined()
    expect(waitHere!.ru).toBe('Подождите здесь')
    const comeHere = byEs('Venga aquí')
    expect(comeHere).toBeDefined()
    expect(comeHere!.ru).toBe('Приходите сюда')
    const noWait = byEs('No espere aquí')
    expect(noWait).toBeDefined()
    // вежливый запрет — несовершенный вид: «Не ждите», не «Не подождите»
    expect(noWait!.ru).toBe('Не ждите здесь')
    const noCome = byEs('No venga aquí')
    expect(noCome).toBeDefined()
    expect(noCome!.ru).toBe('Не приходите сюда')
    const waitThere = byEs('Espere allí')
    expect(waitThere).toBeDefined()
    expect(waitThere!.ru).toBe('Подождите там')
    // только usted-формы: «ты»-формы (espera, ven) не просачиваются
    for (const p of ps) {
      const first = p.es.replace(/^No /, '').split(' ')[0]!
      expect(['espera', 'ven'], p.es).not.toContain(first)
    }
  })

  it('t-impU-manner: «Hable despacio, por favor» / «Говорите медленнее, пожалуйста»', () => {
    const ps = pairs('t-impU-manner')
    const es = new Set(ps.map((p) => p.es))
    expect(es, 'Hable despacio, por favor').toContain('Hable despacio, por favor')
    expect(es, 'Coma despacio, por favor').toContain('Coma despacio, por favor')
    const hable = ps.find((p) => p.es === 'Hable despacio, por favor')!
    expect(hable.ru).toBe('Говорите медленнее, пожалуйста')
    const coma = ps.find((p) => p.es === 'Coma despacio, por favor')!
    expect(coma.ru).toBe('Ешьте медленно, пожалуйста')
    // только usted-формы
    for (const p of ps) {
      expect(p.es.startsWith('Habla ') || p.es.startsWith('Come '), p.es).toBe(false)
    }
  })

  it('t-deme-np: «Deme un café, por favor» / «Дайте мне (какой-то) кофе, пожалуйста»', () => {
    const ps = pairs('t-deme-np')
    expect(ps.length).toBeGreaterThan(5)
    const cafe = ps.find((p) => p.es === 'Deme un café, por favor')
    expect(cafe).toBeDefined()
    expect(cafe!.ru).toBe('Дайте мне (какой-то) кофе, пожалуйста')
    // только утверждения, все с por favor и без el/la
    for (const p of ps) {
      expect(p.es).toContain('por favor')
      expect(p.es.startsWith('Deme')).toBe(true)
      expect(/^Deme (el|la|los|las) /.test(p.es), p.es).toBe(false)
    }
  })

  it('t-digame-np: «Dígame la verdad» / «Скажите мне правду»', () => {
    const ps = pairs('t-digame-np')
    const verdad = ps.find((p) => p.es === 'Dígame la verdad')
    expect(verdad).toBeDefined()
    expect(verdad!.ru).toBe('Скажите мне правду')
    for (const p of ps) {
      expect(/^Dígame (el|la) /.test(p.es), p.es).toBe(true)
    }
  })

  it('t-abre-obj: «Abre la puerta» / «Открой дверь», «Cierra la ventana» / «Закрой окно»', () => {
    const ps = pairs('t-abre-obj')
    const byEs = (s: string) => ps.find((p) => p.es === s)
    const abre = byEs('Abre la puerta')
    expect(abre).toBeDefined()
    expect(abre!.ru).toBe('Открой дверь')
    const cierra = byEs('Cierra la ventana')
    expect(cierra).toBeDefined()
    expect(cierra!.ru).toBe('Закрой окно')
    // определённый артикль во всех фразах
    for (const p of ps) {
      expect(/^(\w+) la (puerta|ventana)$/.test(p.es), p.es).toBe(true)
    }
  })

  it('t-abre-objU: «Abra la puerta» / «Откройте дверь», «Cierre la ventana» / «Закройте окно»', () => {
    const ps = pairs('t-abre-objU')
    const byEs = (s: string) => ps.find((p) => p.es === s)
    const abra = byEs('Abra la puerta')
    expect(abra).toBeDefined()
    expect(abra!.ru).toBe('Откройте дверь')
    const cierre = byEs('Cierre la ventana')
    expect(cierre).toBeDefined()
    expect(cierre!.ru).toBe('Закройте окно')
    // только usted-формы
    for (const p of ps) {
      expect(/^(abre|cierra) /.test(p.es), p.es).toBe(false)
    }
  })

  it('t-prende-obj: «Prende la luz» / «Включи свет», «Apaga la computadora» / «Выключи компьютер»', () => {
    const ps = pairs('t-prende-obj')
    const byEs = (s: string) => ps.find((p) => p.es === s)
    const prende = byEs('Prende la luz')
    expect(prende).toBeDefined()
    expect(prende!.ru).toBe('Включи свет')
    const apaga = byEs('Apaga la computadora')
    expect(apaga).toBeDefined()
    expect(apaga!.ru).toBe('Выключи компьютер')
    const tele = byEs('Apaga la televisión')
    expect(tele).toBeDefined()
    expect(tele!.ru).toBe('Выключи телевизор')
    // только свет/экраны/приборы: дверь глаголам включения не достаётся
    for (const p of ps) {
      expect(/^(prende|apaga) la (luz|computadora|televisión)$/i.test(p.es), p.es).toBe(true)
    }
  })

  it('t-prende-objU: «Prenda la luz» / «Включите свет», «Apague la computadora» / «Выключите компьютер»', () => {
    const ps = pairs('t-prende-objU')
    const byEs = (s: string) => ps.find((p) => p.es === s)
    const prenda = byEs('Prenda la luz')
    expect(prenda).toBeDefined()
    expect(prenda!.ru).toBe('Включите свет')
    const apague = byEs('Apague la computadora')
    expect(apague).toBeDefined()
    expect(apague!.ru).toBe('Выключите компьютер')
    for (const p of ps) {
      expect(/^(prende|apaga) /.test(p.es), p.es).toBe(false)
    }
  })

  it('t-pon-place: «Pon el libro en la mesa» / «Положи книгу на стол», деньги — мн.ч.', () => {
    const ps = pairs('t-pon-place')
    const byEs = (s: string) => ps.find((p) => p.es === s)
    const libro = byEs('Pon el libro en la mesa')
    expect(libro).toBeDefined()
    expect(libro!.ru).toBe('Положи книгу на стол')
    const libroCama = byEs('Pon el libro en la cama')
    expect(libroCama).toBeDefined()
    expect(libroCama!.ru).toBe('Положи книгу на кровать')
    // деньги — русское plural-only: «положи деньги», не «положи деньги (какие-то)»
    const dinero = byEs('Pon el dinero en la silla')
    expect(dinero).toBeDefined()
    expect(dinero!.ru).toBe('Положи деньги на стул')
  })

  it('t-pon-placeU: «Ponga el libro en la mesa» / «Положите книгу на стол»', () => {
    const ps = pairs('t-pon-placeU')
    const libro = ps.find((p) => p.es === 'Ponga el libro en la mesa')
    expect(libro).toBeDefined()
    expect(libro!.ru).toBe('Положите книгу на стол')
    for (const p of ps) {
      expect(p.es.startsWith('Pon '), p.es).toBe(false)
      expect(p.ru.startsWith('Положи '), p.ru).toBe(false)
    }
  })

  it('шаблоны урока 33 «вы» и бытовых просьб активны и входят в общее перечисление', () => {
    for (const id of [
      't-deme-np', 't-digame-np', 't-impU-place', 't-impU-manner',
      't-abre-obj', 't-abre-objU', 't-prende-obj', 't-prende-objU',
      't-pon-place', 't-pon-placeU',
    ]) {
      const t = tpl(id)
      expect(templateReady(t, KNOWN), id).toBe(true)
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
