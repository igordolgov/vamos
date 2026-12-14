// ============================================================
// shared/phrases/ru-morph.ts — механическая русская морфология.
//
// Падежи и число существительных для переводов фраз.
// Правила регулярные для нашего словаря, исключения — в таблице.
// ============================================================

import type { GramNumber, Word } from '../types'

/** Исключения при склонении (время → времени, деньги → денег...) */
const GEN_EXCEPTIONS: Record<string, string> = {
  отец: 'отца',
  мать: 'матери',
  дочь: 'дочери',
  день: 'дня',
  ребёнок: 'ребёнка',
  рынок: 'рынка',
  ботинок: 'ботинка',
  подарок: 'подарка',
  время: 'времени',
  имя: 'имени',
  деньги: 'денег',
  часы: 'часов',
  кофе: 'кофе',
  соль: 'соли',
  ночь: 'ночи',
  жизнь: 'жизни',
  любовь: 'любви',
  правда: 'правды',
  вода: 'воды',
  еда: 'еды',
  музыка: 'музыки',
  работа: 'работы',
  семья: 'семьи',
  учёба: 'учёбы',
  песо: 'песо',           // несклоняемое: двадцать песо
  пальто: 'пальто',        // несклоняемое: нет пальто (A2: abrigo)
  штаны: 'штанов',         // только мн.ч.: нет штанов (A2: pantalón)
  метро: 'метро',          // несклоняемое: у метро (A2: metro)
  манго: 'манго',          // несклоняемое: без манго (урок 69)
  авокадо: 'авокадо',      // несклоняемое (урок 69)
  Перу: 'Перу',            // страна — несклоняемое
  Чили: 'Чили',            // страна — несклоняемое
  ванная: 'ванной',        // субстантивированное прил.: нет ванной (baño)
  полицейский: 'полицейского', // субстантивированное прил. на «-ий»
}

/** Исключения во мн.ч. */
const PLURAL_EXCEPTIONS: Record<string, string> = {
  день: 'дни',
  брат: 'братья',
  сестра: 'сёстры',
  учитель: 'учителя',
  мать: 'матери',
  дочь: 'дочери',
  сын: 'сыновья',
  друг: 'друзья',
  ребёнок: 'дети',
  господин: 'господа',
  // беглые гласные (отец → отцы, рынок → рынки)
  отец: 'отцы',
  рынок: 'рынки',
  сок: 'соки',
  ботинок: 'ботинки',
  подарок: 'подарки',
  яблоко: 'яблоки',
  человек: 'люди',
  город: 'города',
  время: 'времена',
  имя: 'имена',
  деньги: 'деньги',
  часы: 'часы',
  кофе: 'кофе',
  радио: 'радио', // несклоняемое: «наши радиа» нет (аудит фраз)
  соль: 'соли',
  ночь: 'ночи',
  жизнь: 'жизни',
  любовь: 'любви',
  слово: 'слова',
  еда: 'блюда',
  место: 'места',
  море: 'моря',
  песо: 'песо',
  // --- тело (A2, урок 44) ---
  глаз: 'глаза',
  рука: 'руки',
  нога: 'ноги',
  зуб: 'зубы',
  ступня: 'ступни',
  // --- одежда (A2, урок 46) ---
  пальто: 'пальто',        // несклоняемое
  штаны: 'штаны',          // только мн.ч.
  // субстантивированное прилагательное (baño): ванные, не «ваннаи»
  ванная: 'ванные',
  муж: 'мужья',            // г→ж + -ья
  парень: 'парни',         // беглая «е» (не «парени»)
  цветок: 'цветы',         // беглая (не «цветокы»)
  полицейский: 'полицейские',
  манго: 'манго',          // несклоняемое
  авокадо: 'авокадо',
  Перу: 'Перу',
  Чили: 'Чили',
  метро: 'метро',
}

/** Твёрдые согласные — после них окончание на -ы (аудит форм:
 *  «сотрудникы/урокы» нет — к/г/х/ж/ш/щ/ч требуют «-и») */
function isHardConsonantEnd(stem: string): boolean {
  const last = stem.slice(-1)
  return 'бвдзлмнпрстфц'.includes(last)
}

/** Слова на «-ец»: беглая «е» во всех формах (кубинец → кубинца/кубинцы) */
function flyEc(word: string): string | null {
  if (word.length > 3 && word.endsWith('ец')) return word.slice(0, -2) + 'ц'
  return null
}

/** Составное слово («двоюродный брат»): [определение, голова] */
function compoundParts(raw: string): [string, string] | null {
  const i = raw.lastIndexOf(' ')
  return i > 0 ? [raw.slice(0, i), raw.slice(i + 1)] : null
}

/** Мн.ч. прилагательного-определения из любой родовой формы */
function adjPlAny(mod: string): string {
  const stem = mod.slice(0, -2)
  if (mod.endsWith('ая') || mod.endsWith('ой') || mod.endsWith('ый')) return stem + 'ые'
  return stem + 'ие'
}

/** Род.мн. прилагательного-определения («двоюродный» → «двоюродных») */
function adjGenPlAny(mod: string): string {
  const stem = mod.slice(0, -2)
  return stem + 'ых'
}

/** Род.ед. прилагательного-определения по роду головы
 *  («двоюродного брата», «двоюродной сестры») */
function adjGenSg(mod: string, headGender: 'm' | 'f' | 'n'): string {
  const stem = mod.slice(0, -2)
  return stem + (headGender === 'f' ? 'ой' : 'ого')
}

/** Вин.ед. неодушевлённого составного: «мясную лавку», «русский язык» */
function compoundAcc(mod: string, head: string, headGender: 'm' | 'f' | 'n'): string {
  const stem = mod.slice(0, -2)
  if (headGender === 'f') {
    const modAcc = stem + 'ую'
    const headAcc = head.endsWith('а') ? head.slice(0, -1) + 'у' : head.endsWith('я') ? head.slice(0, -1) + 'ю' : head
    return `${modAcc} ${headAcc}`
  }
  return `${mod} ${head}`
}

/** Базовое слово русского перевода без пояснений в скобках */
function base(noun: Word): string {
  return (noun.ru[0] ?? noun.es).replace(/\s*\(.*\)\s*/, '')
}

/**
 * Родительный падеж ед.ч. («У меня нет…», «без…», «для…»):
 * дом → дома, машина → машины, время → времени.
 */
export function ruGenitive(noun: Word): string {
  const raw = base(noun)
  if (GEN_EXCEPTIONS[raw]) return GEN_EXCEPTIONS[raw]
  if (noun.ruPluralOnly) return ruGenitivePlural(noun)
  // составное слово: голова склоняется, определение согласуется
  // («двоюродный брат» → «двоюродного брата», «русский язык» → «русского языка»)
  const cp = compoundParts(raw)
  if (cp) {
    const [mod, head] = cp
    const headWord: Word = { ...noun, ru: [head] }
    return `${adjGenSg(mod, noun.ruGender ?? 'm')} ${ruGenitive(headWord)}`
  }
  const ec = flyEc(raw)
  if (ec) return ec + 'а'
  const baseWord = raw
  const g = noun.ruGender ?? 'm'
  if (g === 'n') {
    // средний род: о→а, е→я (окно → окна, море → моря)
    if (baseWord.endsWith('о')) return baseWord.slice(0, -1) + 'а'
    if (baseWord.endsWith('е')) return baseWord.slice(0, -1) + 'я'
    return baseWord
  }
  if (g === 'f') {
    if (baseWord.endsWith('а')) {
      // после к/г/х/ж/ш/щ/ц → и, иначе ы
      const stem = baseWord.slice(0, -1)
      return stem + (isHardConsK(stem) ? 'и' : 'ы')
    }
    if (baseWord.endsWith('я')) return baseWord.slice(0, -1) + 'и'
    if (baseWord.endsWith('ь')) return baseWord.slice(0, -1) + 'и'
    return baseWord
  }
  // мужской род: +а/-я; слова на -а/-я (мужчина, дядя) склоняются как ж.р.
  if (baseWord.endsWith('а')) {
    const stem = baseWord.slice(0, -1)
    return stem + (isHardConsK(stem) ? 'и' : 'ы')
  }
  if (baseWord.endsWith('я')) return baseWord.slice(0, -1) + 'и'
  if (baseWord.endsWith('й')) return baseWord.slice(0, -1) + 'я'
  if (baseWord.endsWith('ь')) return baseWord.slice(0, -1) + 'я'
  return baseWord + 'а'
}

/** К, Г, Х, Ж, Ш, Щ, Ч — окончания «и» вместо «ы».
 *  Ц не входит: после «ц» в окончаниях пишется «ы»
 *  (учительницы, улицы — не «учительници», «улици»; жалоба пользователя) */
function isHardConsK(stem: string): boolean {
  const last = stem.slice(-1)
  return 'кгхжшщч'.includes(last)
}

/**
 * Именительный падеж мн.ч. (для числительных 5+):
 * книга → книги, дом → дома, время → времена.
 */
export function ruPlural(noun: Word): string {
  const baseWord = base(noun)
  if (PLURAL_EXCEPTIONS[baseWord]) return PLURAL_EXCEPTIONS[baseWord]
  // plural-only (люди, наличные, деньги): форма мн.ч. — само слово
  if (noun.ruPluralOnly) return baseWord
  // составное слово: «двоюродный брат» → «двоюродные братья»
  const cp = compoundParts(baseWord)
  if (cp) {
    const [mod, head] = cp
    const headWord: Word = { ...noun, ru: [head] }
    return `${adjPlAny(mod)} ${ruPlural(headWord)}`
  }
  const ec = flyEc(baseWord)
  if (ec) return ec + 'ы'
  const g = noun.ruGender ?? 'm'
  if (g === 'n') {
    if (baseWord.endsWith('о')) return baseWord.slice(0, -1) + 'а'
    if (baseWord.endsWith('е')) return baseWord.slice(0, -1) + 'я'
    return baseWord
  }
  if (g === 'f') {
    if (baseWord.endsWith('а')) {
      const stem = baseWord.slice(0, -1)
      return stem + (isHardConsK(stem) ? 'и' : 'ы')
    }
    if (baseWord.endsWith('я')) return baseWord.slice(0, -1) + 'и'
    if (baseWord.endsWith('ь')) return baseWord.slice(0, -1) + 'и'
    return baseWord
  }
  if (baseWord.endsWith('й')) return baseWord.slice(0, -1) + 'и'
  if (baseWord.endsWith('ь')) return baseWord.slice(0, -1) + 'и'
  // м.р. на -а/-я (мужчина): мн.ч. как у ж.р. — мужчины
  if (baseWord.endsWith('а')) {
    const stem = baseWord.slice(0, -1)
    return stem + (isHardConsK(stem) ? 'и' : 'ы')
  }
  if (baseWord.endsWith('я')) return baseWord.slice(0, -1) + 'и'
  return baseWord + (isHardConsonantEnd(baseWord) ? 'ы' : 'и')
}

/**
 * Родительный падеж МН.Ч. (для числительных 5+ и подлежащих-людей:
 * «у родителей есть…», «пять столов»). Форма генитива мн.ч. в русском
 * нерегулярна (отец → отцов, год → лет, книга → книг), поэтому слова,
 * встречающиеся с числительными, перечислены явно; остальное — регулярные
 * правила (м.р. на согласный → -ов/-ей, ж.р. на -а → без окончания).
 */
const GEN_PLURAL: Record<string, string> = {
  // --- люди ---
  отец: 'отцов',
  мать: 'матерей',
  сын: 'сыновей',
  дочь: 'дочерей',
  брат: 'братьев',
  сестра: 'сестёр',
  семья: 'семей',
  друг: 'друзей',
  подруга: 'подруг',
  ребёнок: 'детей',
  мальчик: 'мальчиков',
  девочка: 'девочек',
  мужчина: 'мужчин',
  женщина: 'женщин',
  человек: 'людей',
  господин: 'господ',
  учитель: 'учителей',
  учительница: 'учительниц',
  врач: 'врачей',
  студент: 'студентов',
  ученик: 'учеников',
  // --- вещи (для числительных: «пять столов», «двадцать книг») ---
  дом: 'домов',
  машина: 'машин',
  телефон: 'телефонов',
  компьютер: 'компьютеров',
  ключ: 'ключей',
  рубашка: 'рубашек',
  ботинок: 'ботинок',
  сумка: 'сумок',
  фильм: 'фильмов',
  фото: 'фото',
  письмо: 'писем',
  карандаш: 'карандашей',
  ручка: 'ручек',
  стол: 'столов',
  стул: 'стульев',
  кровать: 'кроватей',
  вещь: 'вещей',
  книга: 'книг',
  // --- еда (счётные продукты: «много яиц», «нет яблок») ---
  яйцо: 'яиц',
  яблоко: 'яблок',
  // --- абстрактное (tener-num) ---
  проблема: 'проблем',
  вопрос: 'вопросов',
  ответ: 'ответов',
  идея: 'идей',
  история: 'историй',
  работа: 'работ',
  // --- время (hace N años) ---
  год: 'лет',
  месяц: 'месяцев',
  день: 'дней',
  неделя: 'недель',
  час: 'часов',
  минута: 'минут',
  // --- деньги (cuesta N pesos) ---
  доллар: 'долларов',
  песо: 'песо',
  // --- тело и одежда (A2) ---
  глаз: 'глаз',
  рука: 'рук',
  нога: 'ног',
  зуб: 'зубов',
  ступня: 'ступней',
  плечо: 'плеч',
  пальто: 'пальто',
  штаны: 'штанов',
  игра: 'игр',
  билет: 'билетов',
  // ==== Аудит форм (ручной разбор выборки фраз) ====
  // ж.р. на «-ь»: род. мн. — «-ей», не род.ед.

  соль: 'солей',
  ночь: 'ночей',
  жизнь: 'жизней',
  площадь: 'площадей',
  // ж.р. «-ка/-га/-ха»: беглая гласная
  вилка: 'вилок',
  тарелка: 'тарелок',
  ложка: 'ложек',
  чашка: 'чашек',
  кошка: 'кошек',
  утка: 'уток',
  юбка: 'юбок',
  блузка: 'блузок',
  футболка: 'футболок',
  куртка: 'курток',

  девушка: 'девушек',
  внучка: 'внучек',
  медсестра: 'медсестёр',
  кубинка: 'кубинок',
  картошка: 'картошек',
  газировка: 'газировок',
  духовка: 'духовок',
  заправка: 'заправок',
  перчатка: 'перчаток',
  вечеринка: 'вечеринок',
  прогулка: 'прогулок',
  игрушка: 'игрушек',
  таблетка: 'таблеток',
  креветка: 'креветок',
  улитка: 'улиток',
  бутылка: 'бутылок',
  салфетка: 'салфеток',
  ступка: 'ступок',
  // м.р.: беглые «о/е» и особые
  подарок: 'подарков',
  цветок: 'цветов',
  носок: 'носков',
  рынок: 'рынков',
  сапог: 'сапог',
  ветер: 'ветров',
  май: 'маёв',
  конец: 'концов',
  танец: 'танцев',
  дерево: 'деревьев',
  озеро: 'озёр',
  небо: 'небес',
  ухо: 'ушей',
  // профессии-национальности на «-ец»
  мексиканец: 'мексиканцев',
  аргентинец: 'аргентинцев',
  кубинец: 'кубинцев',
  перуанец: 'перуанцев',
  американец: 'американцев',
  колумбиец: 'колумбийцев',
  продавец: 'продавцев',
  владелец: 'владельцев',
  палец: 'пальцев',
  тунец: 'тунцов',
  // прочие
  дедушка: 'дедушек',
  дядя: 'дядей',
  коллега: 'коллег',
  полицейский: 'полицейских',
  кофе: 'кофе',
  метро: 'метро',
  пианино: 'пианино',
  манго: 'манго',
  авокадо: 'авокадо',
  Перу: 'Перу',
  Чили: 'Чили',
  Мексика: 'Мексик',
  Аргентина: 'Аргентин',
  Куба: 'Куб',
  ванная: 'ванных',
  // plural-only: род.мн. = род. «нет наличных»
  люди: 'людей',
  деньги: 'денег',
  наличные: 'наличных',
  // plural-only, у которых род.мн. ≠ им.мн.: «нет каникул»,
  // не «нет каникулы» (жалоба пользователя); очки → очков,
  // волосы → волос — та же ловушка в t-hay/tener-отрицаниях
  каникулы: 'каникул',
  очки: 'очков',
  волосы: 'волос',
  // составные слова
  'двоюродный брат': 'двоюродных братьев',
  'двоюродная сестра': 'двоюродных сестёр',
  'день рождения': 'дней рождения',
  'русский язык': 'русских языков',
  'испанский язык': 'испанских языков',
  'английский язык': 'английских языков',
  'мясная лавка': 'мясных лавок',
}

/** Родительный мн.ч.: человек → людей, книга → книг (запасная — регулярная) */
export function ruGenitivePlural(noun: Word): string {
  const raw = base(noun)
  if (GEN_PLURAL[raw]) return GEN_PLURAL[raw]
  if (noun.ruPluralOnly) return raw
  const cp = compoundParts(raw)
  if (cp) {
    const [mod, head] = cp
    const headWord: Word = { ...noun, ru: [head] }
    return `${adjGenPlAny(mod)} ${ruGenitivePlural(headWord)}`
  }
  const ec = flyEc(raw)
  if (ec) return ec + 'ев'
  const g = noun.ruGender ?? 'm'
  const w = raw
  // мужской род: шипящий/ь → -ей, -й → -ев, ц → -ев, остальное → -ов
  if (g === 'm') {
    if (/[шжчщ]ь?$/.test(w)) return w.replace(/ь$/, '') + 'ей'
    if (w.endsWith('й')) return w.slice(0, -1) + 'ев'
    if (w.endsWith('ь')) return w.slice(0, -1) + 'ей'
    if (w.endsWith('ц')) return w + 'ев'
    return w + 'ов'
  }
  // женский: -а → без окончания (книга → книг), -я/-ь → -ей
  if (g === 'f') {
    if (w.endsWith('а')) return w.slice(0, -1)
    if (w.endsWith('я')) return w.slice(0, -1) + 'й'
    if (w.endsWith('ь')) return w.slice(0, -1) + 'ей'
    return w
  }
  // средний: -о → без окончания (слово → слов), -е → -ей (море → морей)
  if (w.endsWith('о')) return w.slice(0, -1)
  if (w.endsWith('е')) return w.slice(0, -1) + 'ей'
  return w
}

/** Счётные продукты: после «много/мало» и «нет» — родительный мн.ч.
 *  («много яиц», «нет яблок»), а не единственного («много яйца» —
 *  не говорят — жалоба пользователя). Остальные продукты — масса:
 *  «много хлеба», «много воды» — ед.ч. */
const COUNTABLE_FOOD_IDS: ReadonlySet<string> = new Set([
  'n-huevo', 'n-fruta', 'n-manzana', 'n-platano', 'n-tomate',
])

/** Родительный для «много/мало/нет»: счётные продукты — мн.ч. */
export function ruQuantityGen(noun: Word): string {
  return COUNTABLE_FOOD_IDS.has(noun.id) ? ruGenitivePlural(noun) : ruGenitive(noun)
}

/**
 * Винительный падеж одушевлённые = родительный, неодушевлённые = именительный.
 * Для неодушевлённых: машина → машину (ж.р. -а→-у), остальное без изменений.
 */
/** Винительный с исключениями: субстантивированные прилагательные
 *  («ваннаю» нет — «ванную») */
const ACC_EXCEPTIONS: Record<string, string> = {
  ванная: 'ванную',
}

/** Дательный с исключениями: субстантивированные прилагательные
 *  («полицейскию/ванне» нет — «полицейскому/ванной») */
const DATIVE_EXCEPTIONS: Record<string, string> = {
  полицейский: 'полицейскому',
  ванная: 'ванной',
}

export function ruAccusative(noun: Word): string {
  const baseWord = base(noun)
  if (ACC_EXCEPTIONS[baseWord]) return ACC_EXCEPTIONS[baseWord]
  const g = noun.ruGender ?? 'm'
  // одушевлённые м.р. (и составные): вин. = род. («жду таксиста»);
  // животные тоже одушевлённые — включая морепродукты класса food
  // («принесли краба», не «принесли краб») (аудит фраз)
  const animate = noun.animate ?? (noun.nounClass === 'person' || noun.nounClass === 'family' || noun.nounClass === 'animal')
  const cp = compoundParts(baseWord)
  if (g === 'f') {
    // составное ж.р.: определение тоже в вин. («двоюродную сестру»)
    if (cp) return compoundAcc(cp[0], cp[1], g)
    if (baseWord.endsWith('а')) return baseWord.slice(0, -1) + 'у'
    if (baseWord.endsWith('я')) return baseWord.slice(0, -1) + 'ю'
    return baseWord
  }
  if (animate) return ruGenitive(noun)
  if (cp) return compoundAcc(cp[0], cp[1], g)
  return baseWord
}

/**
 * Дательный падеж («звоню/помогаю КОМУ»):
 * повару, маме, учителю, перуанцу, двоюродному брату.
 */
export function ruDative(noun: Word): string {
  const raw = base(noun)
  // Исключения — субстантивированные прилагательные: «полицейскому»,
  // не «полицейскию» (жалоба пользователя: «Мы не звоним этому
  // полицейский/полицейскию»); «ванной» — не «ванне»
  const datException = DATIVE_EXCEPTIONS[raw]
  if (datException) return datException
  const cp = compoundParts(raw)
  if (cp) {
    const headWord: Word = { ...noun, ru: [cp[1]] }
    const modDat = (noun.ruGender ?? 'm') === 'f' ? `${cp[0].slice(0, -2)}ой` : `${cp[0].slice(0, -2)}ому`
    return `${modDat} ${ruDative(headWord)}`
  }
  const ec = flyEc(raw)
  if (ec) return ec + 'у'
  const g = noun.ruGender ?? 'm'
  if (g === 'f') {
    // датив ж.р. всегда «-е» (к/г/х сдвиг — только в род./им.мн.): маме, кошке, книге
    if (raw.endsWith('а')) return raw.slice(0, -1) + 'е'
    if (raw.endsWith('я')) return raw.slice(0, -1) + 'е'
    if (raw.endsWith('ь')) return raw.slice(0, -1) + 'и'
    return raw
  }
  // м.р. на -а/-я (мужчина): мужчина → мужчине
  if (raw.endsWith('а')) return raw.slice(0, -1) + 'е'
  if (raw.endsWith('я')) return raw.slice(0, -1) + 'е'
  if (raw.endsWith('й')) return raw.slice(0, -1) + 'ю'
  if (raw.endsWith('ь')) return raw.slice(0, -1) + 'ю'
  return raw + 'у'
}

/** Родительный падеж прилагательного по роду существительного (ед.ч.):
 *  «нет хорошЕЙ одежды», «нет большОГО стола».
 *  Регулярные окончания: -ый/-ой → -ого/-ой, -ий → -его/-ей. */
export function ruAdjGenitive(adj: Word, noun: Word): string {
  const raw = adj.ruByClass?.[noun.nounClass ?? 'thing'] ?? (adj.ru[0] ?? adj.adj?.m ?? '')
  // пояснение в скобках («красивый (о человеке)») — не часть словоформы:
  // склоняем чистую основу («красивого»), пояснение теряется
  const masc = raw.replace(/\s*\(.*\)\s*/, '')
  if (masc.endsWith('ий')) return masc.slice(0, -2) + ((noun.ruGender ?? 'm') === 'f' ? 'ей' : 'его')
  if (masc.endsWith('ый') || masc.endsWith('ой')) return masc.slice(0, -2) + ((noun.ruGender ?? 'm') === 'f' ? 'ой' : 'ого')
  return masc // нестандартная форма — без склонения
}

/** Родительный падеж определителя-притяжательного/указательного (ед.ч.):
 *  «нет МОЕГО ключа», «нет ЭТОЙ книги». Для артиклей/количества — null
 *  (в русском переводе не передаются). */
const DET_GENITIVE: Record<string, { m: string; f: string }> = {
  мой: { m: 'моего', f: 'моей' },
  твой: { m: 'твоего', f: 'твоей' },
  свой: { m: 'своего', f: 'своей' },
  его: { m: 'его', f: 'его' },
  наш: { m: 'нашего', f: 'нашей' },
  ваш: { m: 'вашего', f: 'вашей' },
  этот: { m: 'этого', f: 'этой' },
  тот: { m: 'того', f: 'той' },
}

export function ruDetGenitive(det: Word, noun: Word): string | null {
  const forms = det.ruDet ? DET_GENITIVE[det.ruDet.m] : undefined
  if (!forms) return null
  return (noun.ruGender ?? 'm') === 'f' ? forms.f : forms.m
}

/** Базовая форма русского перевода без пояснений в скобках (им.п.) */
export function ruNominative(noun: Word): string {
  return base(noun)
}

/**
 * Числительное 2 по роду: два (м/ср), две (ж).
 */
export function ruTwoForm(noun: Word): string {
  return (noun.ruGender ?? 'm') === 'f' ? 'две' : 'два'
}

/**
 * Числительное + существительное по-русски:
 * 2–4 → род. ед.ч. («два брата»), 5+ → род. мн.ч. («пять братьев» ≈ pl).
 */
export function ruNumberNoun(noun: Word, count: number): string {
  if (count === 2) return `${ruTwoForm(noun)} ${ruGenitive(noun)}`
  if (count === 3 || count === 4) return `${noun.ru[0] === 'два' ? count : count} ${ruGenitive(noun)}`
  return `${count} ${ruPlural(noun)}`
}

/** Число в виде числительного словом (для hace dos años) */
export function ruNumberWord(n: number): string {
  const words: Record<number, string> = {
    0: 'ноль', 1: 'один', 2: 'два', 3: 'три', 4: 'четыре', 5: 'пять',
    6: 'шесть', 7: 'семь', 8: 'восемь', 9: 'девять', 10: 'десять',
  }
  return words[n] ?? String(n)
}

/** Русская форма числительного 2/3/4 по числу (для «hace dos años») */
export function ruCountWord(noun: Word, count: number): string {
  if (count === 2) return ruTwoForm(noun)
  return ruNumberWord(count)
}

/** Число как грамматическое значение для русского существительного */
export type { GramNumber }
