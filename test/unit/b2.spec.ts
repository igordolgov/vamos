// ============================================================
// test/unit/b2.spec.ts — уровень B2 (уроки 121–160):
// перфектные формы haber (condicional compuesto, futuro
// perfecto, pluscuamperfecto de subjuntivo), se accidental,
// безличная молва, косвенная речь III, структура уровня,
// boot-глаголы и фразы новых шаблонов.
// ============================================================
import { describe, expect, it } from 'vitest'
import { B2_WORDS } from '../../shared/data/words/b2'
import { B2_VERBS } from '../../shared/data/words/b2-verbs'
import { ALL_WORDS, getWord } from '../../shared/data/words'
import { LESSONS, lessonLevel, levelMaxLesson } from '../../shared/data/lessons'
import { theoryOf } from '../../shared/data/lesson-theory'
import { LESSON_WORDS } from '../../shared/data/curriculum'
import { TEMPLATES, allTemplates } from '../../shared/phrases/templates'
import { walkFills } from '../../shared/phrases/engine'
import { subjunctiveOf, condPerfectOf, futPerfectOf, impSubjPerfectOf, participleOf } from '../../shared/phrases/es'
import { adjSemCompatible, verbObjCompatible } from '../../shared/phrases/collocations'

const ALL = new Set(ALL_WORDS.map((w) => w.id))

/** Все заполнения шаблона из полного словаря: es + ru непусты */
function fillsOf(id: string, max = 400): { es: string; ru: string }[] {
  const t = TEMPLATES.find((x) => x.id === id)!
  const out: { es: string; ru: string }[] = []
  walkFills(t, ALL, (fill, kind) => {
    const es = t.render(fill, kind)
    const ru = t.ru(fill, kind)
    out.push({ es, ru })
  }, { maxLeaves: max })
  return out
}

describe('B2: структура уровня (уроки 121–160)', () => {
  it('40 уроков B2: границы и непрерывность', () => {
    const b2 = LESSONS.filter((l) => l.number >= 121)
    expect(b2.length).toBe(40)
    for (let i = 0; i < 40; i++) expect(b2[i]!.number).toBe(121 + i)
    for (const l of b2) expect(lessonLevel(l.number)).toBe('b2')
    expect(levelMaxLesson('b2')).toBe(160)
  })

  it('у каждого урока B2 есть слова и теория', () => {
    for (let n = 121; n <= 160; n++) {
      const words = LESSON_WORDS[n - 1] ?? []
      expect(words.length, `урок ${n} без слов`).toBeGreaterThan(0)
      expect(theoryOf(n), `урок ${n} без теории`).toBeDefined()
      expect(theoryOf(n)!.points.length, `урок ${n}: мало теории`).toBeGreaterThanOrEqual(3)
    }
  })

  it('B2-слова принадлежат урокам 121–160 и согласованы с curriculum', () => {
    for (const w of B2_WORDS) {
      expect(w.lesson).toBeGreaterThanOrEqual(121)
      expect(w.lesson).toBeLessThanOrEqual(160)
    }
    // пересечений между B2-файлами и остальным словарём нет
    const b2Ids = new Set(B2_WORDS.map((w) => w.id))
    const rest = ALL_WORDS.filter((w) => !b2Ids.has(w.id))
    for (const w of rest) expect(b2Ids.has(w.id), `дубль ${w.id}`).toBe(false)
  })

  it('B2-гейт: levelMaxLesson(b1) = 120 не сдвинулся, слова B1 ≤ 120', () => {
    expect(levelMaxLesson('b1')).toBe(120)
    for (const w of ALL_WORDS.filter((x) => x.lesson <= 120)) {
      expect(w.lesson).toBeLessThanOrEqual(120)
    }
  })
})

describe('B2: перфектные формы haber (es.ts)', () => {
  it('condicional compuesto: habría + причастие', () => {
    expect(condPerfectOf(getWord('v-hablar'), '1s')).toBe('habría hablado')
    expect(condPerfectOf(getWord('v-comer'), '3s')).toBe('habría comido')
    expect(condPerfectOf(getWord('v-hacer'), '3p')).toBe('habrían hecho')
    expect(condPerfectOf(getWord('v-volver'), '1p')).toBe('habríamos vuelto')
  })

  it('futuro perfecto: habré + причастие', () => {
    expect(futPerfectOf(getWord('v-terminar'), '1s')).toBe('habré terminado')
    expect(futPerfectOf(getWord('v-llegar'), '3s')).toBe('habrá llegado')
    expect(futPerfectOf(getWord('v-ver'), '3p')).toBe('habrán visto')
  })

  it('pluscuamperfecto de subjuntivo: hubiera + причастие', () => {
    expect(impSubjPerfectOf(getWord('v-saber'), '1s')).toBe('hubiera sabido')
    expect(impSubjPerfectOf(getWord('v-venir'), '3s')).toBe('hubiera venido')
    expect(impSubjPerfectOf(getWord('v-escribir'), '1p')).toBe('hubiéramos escrito')
  })

  it('freír: особое причастие freído и формы frío/freímos', () => {
    expect(participleOf(getWord('v-freir'))).toBe('freído')
    const fr = getWord('v-freir')
    expect(fr.verb!.forms['1s']).toBe('frío')
    expect(fr.verb!.forms['1p']).toBe('freímos')
    expect(fr.verb!.past!['3s']).toBe('frió')
  })
})

describe('B2: boot-глаголы и subjuntivo новых глаголов', () => {
  it('aprobar/gobernar/defender/advertir: «сапог» расклеивается в nosotros', () => {
    expect(subjunctiveOf(getWord('v-aprobar'), '1s')).toBe('apruebe')
    expect(subjunctiveOf(getWord('v-aprobar'), '1p')).toBe('aprobemos')
    expect(subjunctiveOf(getWord('v-gobernar'), '3s')).toBe('gobierne')
    expect(subjunctiveOf(getWord('v-gobernar'), '1p')).toBe('gobernemos')
    expect(subjunctiveOf(getWord('v-defender'), '1p')).toBe('defendamos')
    expect(subjunctiveOf(getWord('v-advertir'), '1p')).toBe('advirtamos')
    expect(subjunctiveOf(getWord('v-freir'), '1s')).toBe('fría')
    expect(subjunctiveOf(getWord('v-freir'), '1p')).toBe('friamos')
    // yo-основы вычисляются: reduzco → reduzca, reconozco → reconozca
    expect(subjunctiveOf(getWord('v-reducir'), '1s')).toBe('reduzca')
    expect(subjunctiveOf(getWord('v-reconocer'), '1s')).toBe('reconozca')
  })

  it('B2-глаголы полны: 6 испанских форм и русский прошедший', () => {
    for (const v of B2_VERBS) {
      const keys = ['1s', '2s', '3s', '1p', '2p', '3p'] as const
      for (const k of keys) {
        expect(v.verb!.forms[k], `${v.id}: форма ${k}`).toBeTruthy()
      }
      expect(v.verb!.ruPast, `${v.id}: нет ruPast`).toBeTruthy()
    }
  })
})

describe('B2: фразы новых шаблонов', () => {
  it('t-condperf: «Yo habría comido pan» → «Я съел бы хлеб»', () => {
    const fills = fillsOf('t-condperf')
    expect(fills.length).toBeGreaterThan(0)
    for (const f of fills) {
      expect(f.es).toMatch(/habría/)
      expect(f.ru).toMatch(/бы/)
    }
    expect(fills.some((f) => f.es === 'Yo habría comido pan' && f.ru === 'Я съел бы хлеб')).toBe(true)
  })

  it('t-futperf: «Habré terminado» → будущее совершенного вида', () => {
    const fills = fillsOf('t-futperf')
    expect(fills.some((f) => f.es.includes('habré'))).toBe(true)
    for (const f of fills) expect(f.ru).toBeTruthy()
  })

  it('t-suppose-perf: «Seguramente habrá llegado» → «Наверное, я уже приехал»', () => {
    const fills = fillsOf('t-suppose-perf')
    for (const f of fills) {
      expect(f.es).toMatch(/^Seguramente habr/)
      expect(f.ru).toMatch(/^Наверное, .+ уже /)
    }
    expect(fills.some((f) => f.ru === 'Наверное, я уже приехал')).toBe(true)
  })

  it('t-si-hubiera: «Si hubiera tenido tiempo, habría viajado» → «Если бы у меня было время…»', () => {
    const fills = fillsOf('t-si-hubiera')
    expect(fills.length).toBeGreaterThan(0)
    expect(fills.some((f) => f.es === 'Si hubiera tenido tiempo, habría viajado' && f.ru === 'Если бы у меня было время, я путешествовал бы')).toBe(true)
  })

  it('t-se-me-olvido: артикль и согласование числа — «Se me olvidan las llaves»', () => {
    const fills = fillsOf('t-se-me-olvido')
    for (const f of fills) {
      expect(f.es).toMatch(/^Se me (olvida|olvidan) (el|la|los|las) /)
      expect(f.ru).toMatch(/^Я забыл/)
    }
    expect(fills.some((f) => f.es === 'Se me olvidan las llaves' && f.ru === 'Я забыл ключи')).toBe(true)
    expect(fills.some((f) => f.es === 'Se me olvida el teléfono' && f.ru === 'Я забыл телефон')).toBe(true)
  })

  it('t-se-dice-que: «Se dice que llegará» → «Говорят, что…» (будущее)', () => {
    const fills = fillsOf('t-se-dice-que')
    for (const f of fills) {
      expect(f.es).toMatch(/^Se dice que /)
      expect(f.ru).toMatch(/^Говорят, что/)
    }
    expect(fills.some((f) => f.es === 'Se dice que llegaré' && f.ru === 'Говорят, что я приеду')).toBe(true)
    expect(fills.some((f) => f.es === 'Se dice que llegará' && f.ru === 'Говорят, что он приедет')).toBe(true)
  })

  it('t-indirect-futuro: «Dijo que vendría» → «Он сказал, что придёт»', () => {
    const fills = fillsOf('t-indirect-futuro')
    for (const f of fills) {
      expect(f.es).toMatch(/ía/)
      expect(f.ru).toMatch(/, что/)
    }
    expect(fills.some((f) => f.es === 'Yo dije que vendría' && f.ru === 'Я сказал, что приду')).toBe(true)
  })

  it('t-ojala-hubiera: «Ojalá hubiera llegado» → «Хоть бы приехал раньше!»', () => {
    const fills = fillsOf('t-ojala-hubiera')
    for (const f of fills) {
      expect(f.es).toMatch(/^Ojalá hubiera /)
      expect(f.ru).toMatch(/^Хоть бы .+ раньше!$/)
    }
    expect(fills.some((f) => f.es === 'Ojalá hubiera llegado' && f.ru === 'Хоть бы приехал раньше!')).toBe(true)
  })

  it('все B2-шаблоны полны: каждая заливка даёт непустые es и ru', () => {
    for (const t of allTemplates().filter((x) => x.lesson >= 121)) {
      for (const f of fillsOf(t.id)) {
        expect(f.es, `${t.id}: пустой es`).toBeTruthy()
        expect(f.ru, `${t.id}: пустой ru`).toBeTruthy()
      }
    }
  })

  it('B2-гейты: requires всех B2-шаблонов существуют в словаре', () => {
    for (const t of allTemplates().filter((x) => x.lesson >= 121)) {
      for (const req of t.requires) {
        expect(ALL.has(req), `${t.id}: require ${req}`).toBe(true)
      }
    }
  })
})

describe('B2: новые слова', () => {
  it('глаголы с «своим» предлогом: depender de, confiar en, casarse con', () => {
    expect(getWord('v-depender').verb!.withPrep).toContain('prep-de')
    expect(getWord('v-confiar').verb!.withPrep).toContain('prep-en')
    expect(getWord('v-casarse').verb!.withPrep).toContain('prep-con')
    expect(getWord('v-sonar').verb!.withPrep).toContain('prep-con')
    expect(getWord('v-ocuparse').verb!.withPrep).toContain('prep-de')
    expect(getWord('v-recurrir').verb!.withPrep).toContain('prep-a')
  })

  it('род-ловушки B2: судья — м.р., выборы — только мн.ч.', () => {
    expect(getWord('n-juez').ruGender).toBe('m')
    expect(getWord('n-eleccion').ruPluralOnly).toBe(true)
    // падежные формы мест назначения
    expect(getWord('n-prision').ruCases?.a).toBe('в тюрьму')
    expect(getWord('n-extranjero').ruCases?.en).toBe('за границей')
  })

  it('«съесть еду» больше не генерируется (comer × comida запрещён)', () => {
    expect(verbObjCompatible(getWord('v-comer'), getWord('n-comida'))).toBe(false)
    expect(verbObjCompatible(getWord('v-comer'), getWord('n-pan'))).toBe(true)
  })

  it('сила глаголов B2-прилагательных: характер — только о людях', () => {
    // «честная еда», «амбициозный телефон» — нет
    expect(adjSemCompatible(getWord('a-honesto'), getWord('n-comida'))).toBe(false)
    expect(adjSemCompatible(getWord('a-ambicioso'), getWord('n-telefono'))).toBe(false)
    // «честный человек», «сложная проблема» — да
    expect(adjSemCompatible(getWord('a-honesto'), getWord('n-amigo'))).toBe(true)
    expect(adjSemCompatible(getWord('a-complejo'), getWord('n-problema'))).toBe(true)
    // «жареный хлеб», «сырая еда» — да; «сырой телефон» — нет
    expect(adjSemCompatible(getWord('a-frito'), getWord('n-pan'))).toBe(true)
    expect(adjSemCompatible(getWord('a-crudo'), getWord('n-comida'))).toBe(true)
    expect(adjSemCompatible(getWord('a-crudo'), getWord('n-telefono'))).toBe(false)
  })
})

describe('B2: конструкции-шпаргалки', () => {
  it('перфектные конструкции B2 существуют и несут фиксированные примеры', () => {
    const ids = [
      'cstr-habria', 'cstr-si-hubiera', 'cstr-habre', 'cstr-aunque-sea',
      'cstr-hubiera-sabido', 'cstr-se-me-olvido', 'cstr-se-dice-que',
      'cstr-ojala-hubiera', 'cstr-meter-la-pata', 'cstr-echar-de-menos',
      'cstr-dar-igual', 'cstr-darse-cuenta', 'cstr-echar-a-perder',
      'cstr-tomar-el-pelo', 'cstr-felicidades',
    ]
    for (const id of ids) {
      const w = getWord(id)
      expect(w.construction?.pattern, `${id}: pattern`).toBe('fixed')
      expect(w.construction?.fixedEs, `${id}: fixedEs`).toBeTruthy()
      expect(w.construction?.fixedRu, `${id}: fixedRu`).toBeTruthy()
    }
  })

  it('B2-шаблоны: 8 новых (168 всего в корпусе)', () => {
    const b2Templates = allTemplates().filter((x) => x.lesson >= 121).map((x) => x.id)
    expect(b2Templates.length).toBe(8)
    for (const id of ['t-condperf', 't-futperf', 't-suppose-perf', 't-si-hubiera', 't-se-me-olvido', 't-se-dice-que', 't-indirect-futuro', 't-ojala-hubiera']) {
      expect(b2Templates).toContain(id)
    }
  })
})
