// ============================================================
// test/unit/weather.spec.ts — урок 38 «Погода»: слова,
// шаблоны безличных фраз («¿Qué tiempo hace?», «Hace calor»,
// «Está nublado», «Llueve/Nieva», «Hace veinte grados»),
// изоляция погодных слов от общих пулов.
// ============================================================

import { describe, it, expect } from 'vitest'
import {
  allTemplates,
  GENERIC_NOUNS,
  WEATHER_NOUN_IDS,
  NUMBERS_ALL,
} from '../../shared/phrases/templates'
import { getWord, ALL_WORDS } from '../../shared/data/words'
import { autoWordTip } from '../../shared/practice'
import type { Fill, PhraseKind } from '../../shared/phrases/schema'

const T = (id: string) => {
  const t = allTemplates().find((x) => x.id === id)
  expect(t, 'шаблон ' + id).toBeTruthy()
  return t!
}

const phrase = (id: string, fill: Fill, kind: PhraseKind = 'aff') => {
  const t = T(id)
  return { es: t.render(fill, kind), ru: t.ru(fill, kind) }
}

const wxFill = (role: string, wordId: string) =>
  ({ [role]: getWord(wordId) }) as unknown as Fill

describe('Урок 38: словарь погоды', () => {
  it('слова погоды на месте (урок 38)', () => {
    for (const id of WEATHER_NOUN_IDS) {
      const w = getWord(id)
      expect(w.lesson, id).toBe(38)
    }
    expect(getWord('v-llover').lesson).toBe(38)
    expect(getWord('v-nevar').lesson).toBe(38)
    expect(getWord('a-nublado').lesson).toBe(38)
    expect(getWord('a-despejado').lesson).toBe(38)
    // урок в списке уроков
    expect(ALL_WORDS.filter((w) => w.lesson === 38).length).toBe(14)
  })

  it('безличные глаголы: в словоформах есть 3-е лицо ед.ч. (llueve/nieva)', () => {
    expect(getWord('v-llover').verb!.forms['3s']).toBe('llueve')
    expect(getWord('v-nevar').verb!.forms['3s']).toBe('nieva')
  })

  it('безличные глаголы помечены impersonal (дрилл не спрашивает «usted nieva»)', () => {
    expect(getWord('v-llover').verb!.impersonal).toBe(true)
    expect(getWord('v-nevar').verb!.impersonal).toBe(true)
    // глосс единственной формы — для пояснения после ответа
    expect(getWord('v-nevar').verb!.ru3s).toBe('идёт снег')
    expect(getWord('v-llover').verb!.ru3s).toBe('идёт дождь')
    // у обычных глаголов пометки нет
    expect(getWord('v-hablar').verb!.impersonal).toBeUndefined()
    expect(getWord('v-hablar').verb!.ru3s).toBeUndefined()
  })

  it('tip безличного глагола — без несуществующих форм («yo nievo» — нет)', () => {
    const tip = autoWordTip(getWord('v-nevar'))
    expect(tip.why).toContain('безличн')
    expect(tip.why).toContain('nieva')
    expect(tip.why).toContain('идёт снег')
    expect(tip.why).not.toContain('nievo')
    expect(tip.why).not.toContain('yo ')
    // обычный глагол — перечисление лиц как раньше
    const tipHablar = autoWordTip(getWord('v-hablar'))
    expect(tipHablar.why).toContain('yo hablo')
  })

  it('погодные существительные исключены из общего пула («Tengo sol» — нет)', () => {
    const genericIds = new Set(GENERIC_NOUNS.map((w) => w.id))
    for (const id of WEATHER_NOUN_IDS) {
      expect(genericIds.has(id), id + ' в GENERIC_NOUNS').toBe(false)
    }
  })
})

describe('Шаблоны погоды: испанский и русский', () => {
  it('¿Qué tiempo hace? — главный вопрос', () => {
    expect(phrase('t-qw-que-tiempo', {} as Fill)).toEqual({
      es: '¿Qué tiempo hace?',
      ru: 'Какая погода (сейчас)?',
    })
  })

  it('Hace + состояние: жарко/холодно/ветрено/солнечно/прохладно', () => {
    expect(phrase('t-hace-clima', wxFill('wx', 'n-calor'))).toEqual({ es: 'Hace calor', ru: 'Жарко (сейчас)' })
    expect(phrase('t-hace-clima', wxFill('wx', 'n-frio'))).toEqual({ es: 'Hace frío', ru: 'Холодно (сейчас)' })
    expect(phrase('t-hace-clima', wxFill('wx', 'n-viento'))).toEqual({ es: 'Hace viento', ru: 'Ветрено (сейчас)' })
    expect(phrase('t-hace-clima', wxFill('wx', 'n-sol'))).toEqual({ es: 'Hace sol', ru: 'Солнечно (сейчас)' })
    expect(phrase('t-hace-clima', wxFill('wx', 'n-fresco'))).toEqual({ es: 'Hace fresco', ru: 'Прохладно (сейчас)' })
  })

  it('отрицание и вопрос: No hace frío, ¿Hace calor?', () => {
    expect(phrase('t-hace-clima', wxFill('wx', 'n-frio'), 'neg')).toEqual({
      es: 'No hace frío',
      ru: 'Не холодно (сейчас)',
    })
    expect(phrase('t-hace-clima', wxFill('wx', 'n-calor'), 'yesno')).toEqual({
      es: '¿Hace calor?',
      ru: 'Жарко (сейчас)?',
    })
  })

  it('Hace buen/mal tiempo: апокопа bueno → buen, tiempo фиксирован', () => {
    expect(phrase('t-tiempo-bueno', wxFill('wx', 'a-bueno'))).toEqual({
      es: 'Hace buen tiempo',
      ru: 'Хорошая погода (сейчас)',
    })
    expect(phrase('t-tiempo-bueno', wxFill('wx', 'a-malo'))).toEqual({
      es: 'Hace mal tiempo',
      ru: 'Плохая погода (сейчас)',
    })
  })

  it('Está nublado/despejado — небо безлично; «Ясно?» двусмысленно — «Небо ясное»', () => {
    expect(phrase('t-esta-nublado', wxFill('sky', 'a-nublado'))).toEqual({
      es: 'Está nublado',
      ru: 'Облачно (сейчас)',
    })
    expect(phrase('t-esta-nublado', wxFill('sky', 'a-despejado'), 'yesno')).toEqual({
      es: '¿Está despejado?',
      ru: 'Небо ясное (сейчас)?',
    })
    expect(phrase('t-esta-nublado', wxFill('sky', 'a-despejado'))).toEqual({
      es: 'Está despejado',
      ru: 'Небо ясное (сейчас)',
    })
  })

  it('Llueve/Nieva — осадки: 3-е лицо, отрицание «дождя нет»', () => {
    expect(phrase('t-llueve-nieva', wxFill('v', 'v-llover'))).toEqual({
      es: 'Llueve',
      ru: 'Идёт дождь',
    })
    expect(phrase('t-llueve-nieva', wxFill('v', 'v-nevar'))).toEqual({
      es: 'Nieva',
      ru: 'Идёт снег',
    })
    expect(phrase('t-llueve-nieva', wxFill('v', 'v-llover'), 'neg')).toEqual({
      es: 'No llueve',
      ru: 'Дождя нет',
    })
    expect(phrase('t-llueve-nieva', wxFill('v', 'v-nevar'), 'yesno')).toEqual({
      es: '¿Nieva?',
      ru: 'Идёт снег?',
    })
  })

  it('Hace + температура + grados: испанское согласование', () => {
    expect(phrase('t-hace-grados', wxFill('num', 'num-veinte'))).toEqual({
      es: 'Hace veinte grados',
      ru: 'Двадцать градусов (сейчас)',
    })
    // uno при градусе: «un grado»
    expect(phrase('t-hace-grados', wxFill('num', 'num-uno'))).toEqual({
      es: 'Hace un grado',
      ru: 'Один градус (сейчас)',
    })
    // 2–4 — «dos/cuatro grados» (множественное, как в испанском)
    expect(phrase('t-hace-grados', wxFill('num', 'num-dos'))).toEqual({
      es: 'Hace dos grados',
      ru: 'Два градуса (сейчас)',
    })
    // 21 — veintiún перед м.р.
    expect(phrase('t-hace-grados', wxFill('num', 'num-veintiuno'))).toEqual({
      es: 'Hace veintiún grados',
      ru: 'Двадцать один градус (сейчас)',
    })
  })

  it('пул температур: 0–40, десятки 50+, сотни и mil не при температуре', () => {
    const t = T('t-hace-grados')
    const unit = t.units.find((u) => u.kind === 'free') as { words: { id: string }[] }
    const ids = unit.words.map((w) => w.id)
    expect(ids).toContain('num-cero')
    expect(ids).toContain('num-cuarenta')
    for (const bad of ['num-cincuenta', 'num-sesenta', 'num-setenta', 'num-ochenta', 'num-noventa', 'num-cien', 'num-quinientos', 'num-mil', 'num-millon']) {
      expect(ids).not.toContain(bad)
    }
    // полный список чисел не пострадал (36 A1 + 9 A2)
    expect(NUMBERS_ALL.length).toBe(46)
  })

  it('шаблоны погоды зарегистрированы в группе «погода», урок 38', () => {
    for (const id of [
      't-qw-que-tiempo',
      't-hace-clima',
      't-tiempo-bueno',
      't-esta-nublado',
      't-llueve-nieva',
      't-hace-grados',
    ]) {
      const t = T(id)
      expect(t.group, id).toBe('погода')
      expect(t.lesson, id).toBe(38)
    }
  })
})
