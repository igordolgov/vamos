// ============================================================
// test/unit/prepositions.spec.ts — регрессия аудита предлогов
// (соответствие ES ↔ RU):
// — страны: «Я из с Кубы» нет, «Я с Кубы» / «Я из России» есть;
// — sobre × поверхности: «говорю на столе» нет (sobre = «о …»);
// — entrar en: направление («вхожу в комнату», не «в комнате»);
// — жить/работать: только естественные места;
// — «о/об»: «об Испании», «об Аргентине», «об острове».
// ============================================================
import { describe, expect, it } from 'vitest'
import { allTemplates } from '../../shared/phrases/templates'
import { countTemplate, enumerateTemplate, nounMatchesPrep } from '../../shared/phrases/engine'
import { getWord, ALL_WORDS } from '../../shared/data/words'

const KNOWN = new Set(ALL_WORDS.map((w) => w.id))

/** Все фразы шаблона (движок детерминирован — перечисление полное);
 *  подсказки артиклей «(той самой)/(какой-то)» вырезаны */
function allPhrases(templateId: string): { es: string; ru: string }[] {
  const t = allTemplates().find((x) => x.id === templateId)
  if (!t) throw new Error(`нет шаблона ${templateId}`)
  const total = countTemplate(t, KNOWN)
  return enumerateTemplate(t, KNOWN, 0, total).phrases.map((p) => ({
    es: p.es,
    ru: p.ru.replace(/\s*\((?:известн|[а-яё ]*сам[а-яё]*|как)[^)]*\)/g, ''),
  }))
}

describe('Аудит предлогов: страны', () => {
  it('«из с Кубы» нет — остров: «Я с Кубы», «Ты с Кубы?»', () => {
    const ru = [...allPhrases('t-pais-ser-de'), ...allPhrases('t-pais-de')].map((p) => p.ru)
    for (const s of ru) expect(s.includes('из с'), s).toBe(false)
    expect(ru).toContain('Я с Кубы')
    expect(ru).toContain('Ты с Кубы?')
  })

  it('у всех стран есть «из …» — «Я из Россия» нет', () => {
    const ru = allPhrases('t-pais-ser-de').map((p) => p.ru)
    expect(ru).toContain('Я из России')
    expect(ru).toContain('Я из США')
    expect(ru).not.toContain('Я из Россия')
  })

  it('«Voy a Rusia» → «в Россию» (полный набор ruCases)', () => {
    const ru = allPhrases('t-pais-ir').map((p) => p.ru)
    expect(ru).toContain('Я еду в Россию')
    expect(ru).toContain('Я еду на Кубу')
  })
})

describe('Аудит предлогов: sobre — только тема «о …»', () => {
  it('поверхности не сочетаются с sobre («говорю на столе» нет)', () => {
    for (const id of ['n-mesa', 'n-silla', 'n-cama', 'n-bolsa', 'n-papel']) {
      expect(nounMatchesPrep(getWord('prep-sobre'), getWord(id), 'v-hablar')).toBe(false)
    }
  })

  it('в перечислении verb+prep нет «говорю/думаю на столе»', () => {
    const ru = allPhrases('t-pron-v-prep-np').map((p) => p.ru)
    for (const s of ru) {
      expect(/(?:говорю|думаю) на (?:столе|стуле|кровати|сумке|бумаге)/.test(s), s).toBe(false)
    }
  })

  it('тема — «о/об …»: «о Испании» нет, «об Испании» есть', () => {
    expect(getWord('n-espana').ruCases?.sobre).toBe('об Испании')
    expect(getWord('n-argentina').ruCases?.sobre).toBe('об Аргентине')
    expect(getWord('n-isla').ruCases?.sobre).toBe('об острове')
    expect(getWord('n-oficina').ruCases?.sobre).toBe('об офисе')
    expect(getWord('n-bosque').ruCases?.sobre).toBe('о лесу')
    expect(getWord('n-jardin').ruCases?.sobre).toBe('о саду')
    expect(getWord('n-universidad').ruCases?.sobre).toBe('об университете')
  })
})

describe('Аудит предлогов: entrar en — направление', () => {
  it('русский ключ «a»: «вхожу в комнату», casa запрещена («вхожу домой»)', () => {
    expect(nounMatchesPrep(getWord('prep-en'), getWord('n-cuarto'), 'v-entrar')).toBe(true)
    expect(nounMatchesPrep(getWord('prep-en'), getWord('n-casa'), 'v-entrar')).toBe(false)
    expect(nounMatchesPrep(getWord('prep-en'), getWord('n-escuela'), 'v-entrar')).toBe(true)
  })

  it('в перечислении нет «вхожу в комнате / вхожу дома»', () => {
    const ru = allPhrases('t-pron-v-prep-np').map((p) => p.ru)
    for (const s of ru) {
      expect(/вхожу в [а-яё]+(?:е|и)\b/.test(s), s).toBe(false)
      expect(s.includes('вхожу дома'), s).toBe(false)
    }
  })
})

describe('Аудит предлогов: жить/работать — естественные места', () => {
  it('белые списки: ресторан/пляж не живут, пляж не работает', () => {
    expect(nounMatchesPrep(getWord('prep-en'), getWord('n-restaurante'), 'v-vivir')).toBe(false)
    expect(nounMatchesPrep(getWord('prep-en'), getWord('n-playa'), 'v-trabajar')).toBe(false)
    expect(nounMatchesPrep(getWord('prep-en'), getWord('n-casa'), 'v-vivir')).toBe(true)
    expect(nounMatchesPrep(getWord('prep-en'), getWord('n-fabrica'), 'v-trabajar')).toBe(true)
  })

  it('в перечислении нет «живу в ресторане / работаю на пляже»', () => {
    const ru = allPhrases('t-pron-v-prep-np').map((p) => p.ru)
    for (const s of ru) {
      expect(/живу (?:в|на) (?:ресторане|магазине|рынке|пляже|банке|больнице)/.test(s), s).toBe(false)
      expect(/работаю (?:в|на) (?:парке|пляже|церкви)/.test(s), s).toBe(false)
    }
  })

  it('естественные фразы остаются: «живу на улице», «работаю на заводе»', () => {
    const ru = allPhrases('t-pron-v-prep-np').map((p) => p.ru)
    expect(ru.some((s) => s.startsWith('Я живу на улице'))).toBe(true)
    expect(ru.some((s) => s.startsWith('Я работаю на заводе'))).toBe(true)
  })
})

describe('Аудит предлогов: con — сопровождение', () => {
  it('«con» у людей — «с + тв.»: «с другом», «с мамой»', () => {
    const ru = allPhrases('t-pron-v-prep-np').map((p) => p.ru)
    expect(ru.some((s) => s.includes('говорю с другом'))).toBe(true)
    expect(ru.some((s) => s.includes('говорю с мамой'))).toBe(true)
    // инструментального «con + вещь» в словаре нет и не генерируется
    const es = allPhrases('t-pron-v-prep-np').map((p) => p.es)
    expect(es.some((s) => /con (?:la |el |un |una )?(?:cuchara|cuchillo|tenedor|boligrafo|lápiz)/.test(s))).toBe(false)
  })
})

describe('Аудит предлогов: conmigo/contigo (урок 23)', () => {
  it('«Yo voy contigo» → «Я иду с тобой»; «Tú vienes conmigo» → «Ты приходишь со мной»', () => {
    const t = allTemplates().find((x) => x.id === 't-via-con-pron')
    expect(t, 'шаблон t-via-con-pron').toBeTruthy()
    const f = { s: getWord('p-yo'), v: getWord('v-ir'), o: getWord('p-contigo') }
    expect(t!.render(f, 'aff')).toBe('Yo voy contigo')
    expect(t!.ru(f, 'aff')).toBe('Я иду с тобой')
    const f2 = { s: getWord('p-tu'), v: getWord('v-venir'), o: getWord('p-conmigo') }
    expect(t!.render(f2, 'aff')).toBe('Tú vienes conmigo')
    expect(t!.ru(f2, 'aff')).toBe('Ты приходишь со мной')
    expect(t!.render(f2, 'yesno')).toBe('¿Tú vienes conmigo?')
    expect(t!.ru(f2, 'yesno')).toBe('Ты приходишь со мной?')
  })

  it('«Мы … с тобой» есть, «мы/я … со мной» и «ты … с тобой» не собираются', () => {
    const ru = allPhrases('t-via-con-pron').map((p) => p.ru)
    expect(ru.some((s) => s.startsWith('Мы ') && s.includes('с тобой'))).toBe(true)
    for (const s of ru) {
      expect(/^(Я|Мы) .*со мной/.test(s), s).toBe(false)
      expect(/^Ты .*с тобой/.test(s), s).toBe(false)
      // мн. «Вы» и «они» не сочетаются с единственным «с тобой»
      expect(/^(Вы|Они|Он|Она) .*с тобой/.test(s), s).toBe(false)
    }
    expect(ru.some((s) => s.startsWith('Ты ') && s.includes('со мной'))).toBe(true)
  })

  it('эвфония «со мной» (не «с мной») во всех фразах', () => {
    for (const p of allPhrases('t-via-con-pron')) {
      expect(/с мной/.test(p.ru), p.ru).toBe(false)
    }
  })

  it('отрицания нет (русское отрицание движения требует вида)', () => {
    const ru = allPhrases('t-via-con-pron').map((p) => p.ru)
    for (const s of ru) expect(s.includes('не '), s).toBe(false)
  })
})
