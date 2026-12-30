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
  ruQuantityGen,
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

  // ============================================================
  // Аудит форм II (скриншоты пользователя: «болят плеча/колена/роты»)
  // ============================================================
  it('тело II: «болят плечи/колени/рты/уши/сердца», не «плеча/колена/роты»', () => {
    expect(ruPlural(w('n-hombro'))).toBe('плечи')
    expect(ruPlural(w('n-rodilla'))).toBe('колени')
    expect(ruPlural(w('n-boca'))).toBe('рты')
    expect(ruPlural(w('n-oreja'))).toBe('уши')
    expect(ruPlural(w('n-corazon'))).toBe('сердца')
    expect(ruGenitive(w('n-boca'))).toBe('рта')
    expect(ruGenitivePlural(w('n-boca'))).toBe('ртов')
    expect(ruGenitive(w('n-corazon'))).toBe('сердца')
    expect(ruGenitivePlural(w('n-corazon'))).toBe('сердец')
  })

  it('беглые «о/е» и «-ьц»: пальцы/ногти/носки/толчки/века', () => {
    expect(ruPlural(w('n-dedo'))).toBe('пальцы')
    expect(ruGenitive(w('n-dedo'))).toBe('пальца')
    expect(ruDative(w('n-dedo'))).toBe('пальцу')
    expect(ruPlural(w('n-unna'))).toBe('ногти')
    expect(ruGenitive(w('n-unna'))).toBe('ногтя')
    expect(ruDative(w('n-unna'))).toBe('ногтю')
    expect(ruPlural(w('n-calcetin'))).toBe('носки')
    expect(ruGenitive(w('n-calcetin'))).toBe('носка')
    expect(ruDative(w('n-calcetin'))).toBe('носку')
    expect(ruPlural(w('n-temblor'))).toBe('толчки')
    expect(ruGenitive(w('n-temblor'))).toBe('толчка')
    expect(ruDative(w('n-temblor'))).toBe('толчку')
    expect(ruPlural(w('n-siglo'))).toBe('века')
    expect(ruDative(w('n-mercado'))).toBe('рынку')
    expect(ruDative(w('n-zapato'))).toBe('ботинку')
    expect(ruDative(w('n-regalo'))).toBe('подарку')
    expect(ruDative(w('n-flor'))).toBe('цветку')
    expect(ruGenitive(w('n-flor'))).toBe('цветка')
  })

  it('датив среднего рода: «окну/уху/плечу/сердцу», не «окноу/ухоу»', () => {
    // ветка среднего рода отсутствовала — все с.р. получали «-оу»
    expect(ruDative(w('n-ventana'))).toBe('окну')
    expect(ruDative(w('n-oreja'))).toBe('уху')
    expect(ruDative(w('n-hombro'))).toBe('плечу')
    expect(ruDative(w('n-rodilla'))).toBe('колену')
    expect(ruDative(w('n-corazon'))).toBe('сердцу')
    expect(ruDative(w('n-cara'))).toBe('лицу')
    expect(ruDative(w('n-garganta'))).toBe('горлу')
    expect(ruDative(w('n-leche'))).toBe('молоку')
    expect(ruDative(w('n-arbol'))).toBe('дереву')
    expect(ruDative(w('n-cielo'))).toBe('небу')
  })

  it('несклоняемые: «в метро/меню/такси/Перу», «нет радио/видео/пианино»', () => {
    expect(ruDative(w('n-cafe'))).toBe('кофе')
    expect(ruDative(w('n-abrigo'))).toBe('пальто')
    expect(ruDative(w('n-metro'))).toBe('метро')
    expect(ruDative(w('n-taxi'))).toBe('такси')
    expect(ruDative(w('n-peru'))).toBe('Перу')
    expect(ruGenitive(w('n-radio'))).toBe('радио')
    expect(ruPlural(w('n-video'))).toBe('видео')
    expect(ruGenitivePlural(w('n-video'))).toBe('видео')
    expect(ruPlural(w('n-piano'))).toBe('пианино')
    expect(ruGenitive(w('n-piano'))).toBe('пианино')
  })

  it('-мя и «-ь»-особые: времени/имени, пути, «нет времён/имён»', () => {
    expect(ruDative(w('n-tiempo'))).toBe('времени')
    expect(ruDative(w('n-nombre'))).toBe('имени')
    expect(ruGenitivePlural(w('n-tiempo'))).toBe('времён')
    expect(ruGenitivePlural(w('n-nombre'))).toBe('имён')
    expect(ruGenitive(w('n-camino'))).toBe('пути')
    expect(ruDative(w('n-camino'))).toBe('пути')
  })

  it('субстантивированные прилагательные: пожарные/виновные, пожарного/пожарному', () => {
    expect(ruPlural(w('n-bombero'))).toBe('пожарные')
    expect(ruGenitive(w('n-bombero'))).toBe('пожарного')
    expect(ruDative(w('n-bombero'))).toBe('пожарному')
    expect(ruGenitivePlural(w('n-bombero'))).toBe('пожарных')
    expect(ruAccusative(w('n-bombero'))).toBe('пожарного')
    expect(ruPlural(w('n-culpable'))).toBe('виновные')
    expect(ruGenitive(w('n-culpable'))).toBe('виновного')
  })

  it('жильё: жилья/жилью; plural-only датив: деньгам/часам/ресурсам', () => {
    expect(ruGenitive(w('n-alojamiento'))).toBe('жилья')
    expect(ruDative(w('n-alojamiento'))).toBe('жилью')
    expect(ruPlural(w('n-alojamiento'))).toBe('жилья')
    expect(ruDative(w('n-dinero'))).toBe('деньгам')
    expect(ruDative(w('n-reloj'))).toBe('часам')
    expect(ruDative(w('n-pantalon'))).toBe('штанам')
    expect(ruDative(w('n-gente'))).toBe('людям')
    expect(ruDative(w('n-recursos'))).toBe('ресурсам')
    expect(ruGenitive(w('n-recursos'))).toBe('ресурсов')
  })

  it('род b1-слов = русский (не испанский): переезд/знак/шанс м.р., загрязнение/решение с.р.', () => {
    // было: таблица RU_GENDER повторяла испанский род — «болят знаки» не
    // склонялись: «pl=знак», «gen=знак» (аудит форм)
    expect(ruPlural(w('n-mudanza'))).toBe('переезды')
    expect(ruGenitive(w('n-mudanza'))).toBe('переезда')
    expect(ruDative(w('n-mudanza'))).toBe('переезду')
    expect(ruPlural(w('n-senal'))).toBe('знаки')
    expect(ruGenitive(w('n-senal'))).toBe('знака')
    expect(ruPlural(w('n-oportunidad'))).toBe('шансы')
    expect(ruGenitive(w('n-oportunidad'))).toBe('шанса')
    expect(ruPlural(w('n-contaminacion'))).toBe('загрязнения')
    expect(ruGenitive(w('n-contaminacion'))).toBe('загрязнения')
    expect(ruPlural(w('n-solucion'))).toBe('решения')
    expect(ruPlural(w('n-resto'))).toBe('остатки')
    expect(ruGenitive(w('n-resto'))).toBe('остатка')
  })

  it('с.р. на -це: полотенца/солнца, «полотенця/солнця» нет (аудит hay-фраз)', () => {
    expect(ruGenitive(w('n-toalla'))).toBe('полотенца')
    expect(ruPlural(w('n-toalla'))).toBe('полотенца')
    expect(ruGenitivePlural(w('n-toalla'))).toBe('полотенец')
    expect(ruDative(w('n-toalla'))).toBe('полотенцу')
    expect(ruGenitive(w('n-sol'))).toBe('солнца')
    expect(ruPlural(w('n-sol'))).toBe('солнца')
    expect(ruGenitivePlural(w('n-sol'))).toBe('солнц')
  })

  it('адъективные с.р.: мороженого/прошлого/настоящих/будущему, «прошлоя/мороженою» нет', () => {
    expect(ruGenitive(w('n-helado'))).toBe('мороженого')
    expect(ruPlural(w('n-helado'))).toBe('мороженые')
    expect(ruGenitivePlural(w('n-helado'))).toBe('мороженых')
    expect(ruDative(w('n-helado'))).toBe('мороженому')
    expect(ruGenitive(w('n-pasado'))).toBe('прошлого')
    expect(ruPlural(w('n-pasado'))).toBe('прошлые')
    expect(ruDative(w('n-presente'))).toBe('настоящему')
    expect(ruGenitivePlural(w('n-presente'))).toBe('настоящих')
    expect(ruGenitivePlural(w('n-futuro'))).toBe('будущих')
  })

  it('resumo и genPl с.р. на -ие/-ье: резюме (нескл.), заданий/мнений/печений/воскресений/платьев/здоровий', () => {
    expect(ruGenitive(w('n-curriculum'))).toBe('резюме')
    expect(ruDative(w('n-curriculum'))).toBe('резюме')
    expect(ruPlural(w('n-curriculum'))).toBe('резюме')
    expect(ruGenitivePlural(w('n-tarea'))).toBe('заданий')
    expect(ruGenitivePlural(w('n-opinion'))).toBe('мнений')
    expect(ruGenitivePlural(w('n-galleta'))).toBe('печений')
    expect(ruGenitivePlural(w('n-domingo'))).toBe('воскресений')
    expect(ruGenitivePlural(w('n-vestido'))).toBe('платьев')
    expect(ruGenitivePlural(w('n-salud'))).toBe('здоровий')
  })

  it('аудит мн.ч. по словарю II (661 форма): уникальные формы вне блоков выше', () => {
    expect(ruPlural(w('n-casa'))).toBe('дома')
    expect(ruPlural(w('n-medica'))).toBe('доктора')
    expect(ruPlural(w('n-silla'))).toBe('стулья')
    expect(ruPlural(w('n-pan'))).toBe('хлеба')
    expect(ruPlural(w('n-cuenta'))).toBe('счета')
    expect(ruPlural(w('n-viento'))).toBe('ветра')
    expect(ruPlural(w('n-nieve'))).toBe('снега')
    expect(ruPlural(w('n-arbol'))).toBe('деревья')
    expect(ruPlural(w('n-lago'))).toBe('озёра')
    expect(ruPlural(w('n-bosque'))).toBe('леса')
    expect(ruPlural(w('n-isla'))).toBe('острова')
    expect(ruPlural(w('n-leon'))).toBe('львы')
    expect(ruPlural(w('n-zanahoria'))).toBe('морковь')
    expect(ruPlural(w('n-frijol'))).toBe('фасоль')
    expect(ruPlural(w('n-alfombra'))).toBe('ковры')
    expect(ruPlural(w('n-iglesia'))).toBe('церкви')
    expect(ruPlural(w('n-esquina'))).toBe('углы')
    expect(ruPlural(w('n-enfermera'))).toBe('медсёстры')
    expect(ruPlural(w('n-taller'))).toBe('мастерские')
    expect(ruPlural(w('n-cumpleanos'))).toBe('дни рождения')
    expect(ruPlural(w('n-estados-unidos'))).toBe('США')
    expect(ruPlural(w('n-ruso-nac'))).toBe('россияне')
    expect(ruPlural(w('n-vecino'))).toBe('соседи')
    expect(ruPlural(w('n-direccion'))).toBe('адреса')
    expect(ruPlural(w('n-prestamo'))).toBe('займы')
    expect(ruPlural(w('n-trafico'))).toBe('движения')
    expect(ruPlural(w('n-abeja'))).toBe('пчёлы')
    expect(ruPlural(w('n-hormiga'))).toBe('муравьи')
    expect(ruPlural(w('n-colombiano'))).toBe('колумбийцы')
    // «-лец»: мягкий «ль» сохраняется (flyEc)
    expect(ruPlural(w('n-casero'))).toBe('домовладельцы')
    expect(ruGenitivePlural(w('n-resto'))).toBe('остатков')
  })

  it('много/мало/нет + еда: счётные и «живые» блюда — род. мн.ч. («мало улитки» нет)', () => {
    // Жалоба пользователя: «Здесь мало улитки». Морепродукты урока 71
    // (animate) считаются поштучно — родительный мн.ч.; массовые продукты
    // — ед.ч., счётные фрукты/яйца — как раньше
    expect(ruQuantityGen(w('n-caracol'))).toBe('улиток')
    expect(ruQuantityGen(w('n-camaron'))).toBe('креветок')
    expect(ruQuantityGen(w('n-cangrejo'))).toBe('крабов')
    expect(ruQuantityGen(w('n-pulpo'))).toBe('осьминогов')
    expect(ruQuantityGen(w('n-calamar'))).toBe('кальмаров')
    expect(ruQuantityGen(w('n-langosta'))).toBe('лангустов')
    expect(ruQuantityGen(w('n-atun'))).toBe('тунцов')
    expect(ruQuantityGen(w('n-sardina'))).toBe('сардин')
    // массовые — род. ед.ч.
    expect(ruQuantityGen(w('n-pan'))).toBe('хлеба')
    expect(ruQuantityGen(w('n-agua'))).toBe('воды')
    expect(ruQuantityGen(w('n-carne'))).toBe('мяса')
    // счётные — как раньше, род. мн.ч.
    expect(ruQuantityGen(w('n-huevo'))).toBe('яиц')
    expect(ruQuantityGen(w('n-manzana'))).toBe('яблок')
  })

})
