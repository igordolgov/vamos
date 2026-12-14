// ============================================================
// test/unit/morph-audit.spec.ts — регрессия аудита форм (23a1779):
// ручной разбор выборки фраз нашёл мусорные формы — скан ниже не
// даёт им вернуться: velar-мн.ч., «-ец», составные слова,
// plural-only, одушевлённый вин., датив, «третья».
// ============================================================
import { describe, expect, it } from 'vitest'
import { ALL_WORDS } from '../../shared/data/words'
import {
  ruAccusative,
  ruDative,
  ruGenitive,
  ruGenitivePlural,
  ruPlural,
} from '../../shared/phrases/ru-morph'

const w = (id: string) => {
  const word = ALL_WORDS.find((x) => x.id === id)
  if (!word) throw new Error(`Неизвестный идентификатор слова: ${id}`)
  return word
}

describe('Морфология: регрессия аудита форм', () => {
  it('velar-мн.ч.: «сотрудникы/урокы/парени» нет', () => {
    expect(ruPlural(w('n-empleado'))).toBe('сотрудники')
    expect(ruPlural(w('n-leccion'))).toBe('уроки')
    expect(ruPlural(w('n-novio'))).toBe('парни')
    expect(ruPlural(w('n-esposo'))).toBe('супруги')
  })

  it('«-ец»: беглая «е» во всех формах («аргентинецев» нет)', () => {
    expect(ruPlural(w('n-argentino'))).toBe('аргентинцы')
    expect(ruGenitive(w('n-argentino'))).toBe('аргентинца')
    expect(ruGenitivePlural(w('n-argentino'))).toBe('аргентинцев')
    expect(ruGenitivePlural(w('n-mexicano'))).toBe('мексиканцев')
    expect(ruGenitivePlural(w('n-vendedor'))).toBe('продавцев')
  })

  it('plural-only: «людии/наличныя» нет, род. — «нет наличных»', () => {
    expect(ruPlural(w('n-gente'))).toBe('люди')
    expect(ruPlural(w('n-efectivo'))).toBe('наличные')
    expect(ruGenitive(w('n-efectivo'))).toBe('наличных')
    expect(ruGenitivePlural(w('n-gente'))).toBe('людей')
  })

  it('род. мн.: беглые «-ка» и ж.р. «-ь» («вилк/таблетк/соли» нет)', () => {
    expect(ruGenitivePlural(w('n-tenedor'))).toBe('вилок')
    expect(ruGenitivePlural(w('n-plato'))).toBe('тарелок')
    expect(ruGenitivePlural(w('n-cuchara'))).toBe('ложек')
    expect(ruGenitivePlural(w('n-gato'))).toBe('кошек')
    expect(ruGenitivePlural(w('n-pato'))).toBe('уток')
    expect(ruGenitivePlural(w('n-pastilla'))).toBe('таблеток')
    expect(ruGenitivePlural(w('n-camaron'))).toBe('креветок')
    expect(ruGenitivePlural(w('n-caracol'))).toBe('улиток')
    expect(ruGenitivePlural(w('n-botella'))).toBe('бутылок')
    expect(ruGenitivePlural(w('n-servilleta'))).toBe('салфеток')
    expect(ruGenitivePlural(w('n-juguete'))).toBe('игрушек')
    expect(ruGenitivePlural(w('n-sal'))).toBe('солей')
    expect(ruGenitivePlural(w('n-noche'))).toBe('ночей')
    expect(ruGenitivePlural(w('n-vida'))).toBe('жизней')
    expect(ruGenitivePlural(w('n-verdad'))).toBe('правд')
  })

  it('м.р. с беглой «о/е»: подарков, цветов, носков, рынков, маёв, концов', () => {
    expect(ruGenitivePlural(w('n-regalo'))).toBe('подарков')
    expect(ruGenitivePlural(w('n-flor'))).toBe('цветов')
    expect(ruGenitivePlural(w('n-mercado'))).toBe('рынков')
    expect(ruGenitivePlural(w('n-viento'))).toBe('ветров')
    expect(ruGenitivePlural(w('n-fin'))).toBe('концов')
    expect(ruGenitivePlural(w('n-abuelo'))).toBe('дедушек')
    expect(ruGenitivePlural(w('n-tio'))).toBe('дядей')
  })

  it('средний род и особые: озёр/небес/деревьев/манго/кофе/метро', () => {
    expect(ruGenitivePlural(w('n-lago'))).toBe('озёр')
    expect(ruGenitivePlural(w('n-cielo'))).toBe('небес')
    expect(ruGenitivePlural(w('n-arbol'))).toBe('деревьев')
    expect(ruGenitivePlural(w('n-mango'))).toBe('манго')
    expect(ruPlural(w('n-mango'))).toBe('манго')
    expect(ruGenitivePlural(w('n-cafe'))).toBe('кофе')
    expect(ruGenitivePlural(w('n-metro'))).toBe('метро')
  })

  it('составные слова: двоюродные братья / двоюродных сестёр / русских языков', () => {
    expect(ruPlural(w('n-primo'))).toBe('двоюродные братья')
    expect(ruGenitive(w('n-primo'))).toBe('двоюродного брата')
    expect(ruGenitivePlural(w('n-primo'))).toBe('двоюродных братьев')
    expect(ruAccusative(w('n-primo'))).toBe('двоюродного брата')
    expect(ruPlural(w('n-prima'))).toBe('двоюродные сёстры')
    expect(ruGenitive(w('n-prima'))).toBe('двоюродной сестры')
    expect(ruGenitivePlural(w('n-prima'))).toBe('двоюродных сестёр')
    expect(ruAccusative(w('n-prima'))).toBe('двоюродную сестру')
    expect(ruGenitivePlural(w('n-ruso'))).toBe('русских языков')
  })

  it('вин. одушевлённых м.р. = род. («ждёт таксист», «своего повар?» нет)', () => {
    expect(ruAccusative(w('n-taxista'))).toBe('таксиста')
    expect(ruAccusative(w('n-cocinero'))).toBe('повара')
    expect(ruAccusative(w('n-marido'))).toBe('мужа')
    expect(ruPlural(w('n-marido'))).toBe('мужья')
  })

  it('датив: «звонит повару», «помогает супруге», «перуанцу», «двоюродному брату»', () => {
    expect(ruDative(w('n-cocinero'))).toBe('повару')
    expect(ruDative(w('n-esposa'))).toBe('супруге')
    expect(ruDative(w('n-peruano'))).toBe('перуанцу')
    expect(ruDative(w('n-primo'))).toBe('двоюродному брату')
    expect(ruDative(w('n-prima'))).toBe('двоюродной сестре')
  })

  it('датив субстантивированных прилагательных: «полицейскому», «ванной»', () => {
    // жалоба пользователя: «Мы не звоним этому полицейский/полицейскию» —
    // правило «-й → -ю» (музей) не должно трогать слова-прилагательные
    expect(ruDative(w('n-policia'))).toBe('полицейскому')
    expect(ruDative(w('n-bano'))).toBe('ванной')
  })

  it('ванная (baño): ванные / ванную / ванных', () => {
    expect(ruPlural(w('n-bano'))).toBe('ванные')
    expect(ruAccusative(w('n-bano'))).toBe('ванную')
    expect(ruGenitivePlural(w('n-bano'))).toBe('ванных')
  })
})
