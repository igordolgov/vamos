// ============================================================
// shared/types.ts — типы домена приложения «¡Vamos!»
//
// Общий слой типов для клиентской части (app/) и серверной (server/).
// В Nuxt 4 каталог shared/ доступен обеим сторонам через алиас #shared.
//
// ВАЖНО: проект ориентирован на латиноамериканский испанский (es-419):
// — второе лицо множественного числа — ТОЛЬКО ustedes (vosotros не используется);
// — набор лиц глагола: yo, tú, usted/él/ella, nosotros, ustedes/ellos/ellas.
// ============================================================

/** Части речи, по которым организованы слова и уроки */
export type PartOfSpeech =
  | 'pronoun'       // местоимения (подлежащие, дополнения, притяжательные...)
  | 'determiner'    // артикли и определители (el, un, este, mucho...)
  | 'verb'          // глаголы
  | 'noun'          // существительные
  | 'adjective'     // прилагательные
  | 'preposition'   // предлоги (a, de, en, con, para, por...)
  | 'adverb'        // наречия (aquí, siempre, muy...)
  | 'question'      // вопросительные слова (qué, dónde...)
  | 'conjunction'   // союзы (y, o, pero, porque...)
  | 'number'        // числительные
  | 'construction'  // конструкции (hay, tener que + инфинитив...)

/**
 * Лица глагола в настоящем времени:
 * 1s = yo, 2s = tú, 3s = usted/él/ella, 1p = nosotros,
 * 2p = vosotros (полная парадигма для карточки слова),
 * 3p = ustedes/ellos/ellas (в фразах — латиноамериканский набор)
 */
export type VerbPerson = '1s' | '2s' | '3s' | '1p' | '2p' | '3p'

/** Род существительного/прилагательного */
export type Gender = 'm' | 'f'

/** Число (грамматическое) */
export type GramNumber = 'sg' | 'pl'

/** Ключи русских падежных форм для предлогов */
export type RuCaseKey =
  | 'a' | 'de' | 'en' | 'con' | 'para' | 'sin' | 'sobre' | 'desde' | 'hasta' | 'dat'

/** Семантические классы существительных — используются движком фраз
 *  для отбора слов в шаблоны («ехать В школу», но «разговаривать С мамой») */
export type NounClass =
  | 'person'     // люди и профессии
  | 'family'     // семья
  | 'place'      // места
  | 'thing'      // предметы
  | 'food'       // еда
  | 'drink'      // напитки
  | 'animal'     // животные
  | 'abstract'   // абстрактные понятия (время, жизнь, работа...)
  | 'language'   // языки (español, ruso, inglés)
  | 'body'       // части тела (A2, урок 44) — только в шаблоне «Me duele…»:
                 // «Compré una cabeza» не генерируем
  | 'transport'  // транспорт (A2, урок 45) — «Voy en bus»: только в своём
                 // шаблоне и «одежде»-нейтральных (ver «Veo el tren» — нет)

/** Полные формы прилагательного/определителя для согласования */
export interface AdjectiveForms {
  m: string   // ед.ч. мужской род:  bueno
  f: string   // ед.ч. женский род:  buena
  mp: string  // мн.ч. мужской род:  buenos
  fp: string  // мн.ч. женский род:  buenas
}

/** Данные глагола */
export interface VerbData {
  /** Настоящее время, латиноамериканский набор лиц */
  forms: Record<VerbPerson, string>
  /**
   * Прошедшее время (Pretérito indefinido, A2): полный набор лиц —
   * необязателен: у правильных глаголов формы вычисляются по инфинитиву
   * (см. es.pastOf), поле нужно только неправильным глаголам
   * (tuve, hice, pude, dije…) и глаголам с орфографическими
   * изменениями (jugué, busqué, empecé).
   */
  past?: Record<VerbPerson, string>
  /**
   * Русские формы прошедшего времени [м.р., ж.р., ср.р., мн.ч.]:
   * работал/работала/работало/работали. Для унифицированных
   * «был/была/было/были» (ser/estar), «смог/смогла» (poder) и т.п.
   * Ср.р. нужен редко («работало») — по умолчанию = м.р.
   */
  ruPast?: { m: string; f: string; pl: string; n?: string }
  /** Требует прямого дополнения (ver, comer, leer...) */
  transitive: boolean
  /** Семантика прямого дополнения: с какими классами существительных сочетается */
  objClasses?: NounClass[]
  /** С какими предлогами сочетается: ir → [a], hablar → [con, sobre] */
  withPrep?: string[]
  /** Герундий для неправильных глаголов (decir → diciendo); у правильных вычисляется */
  gerund?: string
  /** Сочетается с инфинитивом (модальный): querer, poder, necesitar */
  modal?: boolean
  /** Сочетается с обстоятельством места aquí/allí: estar, vivir, trabajar */
  placeAdv?: boolean
  /** Особое поведение в шаблонах фраз */
  special?: 'gustar'
  /** Русский инфинитив для шаблонов с модальными глаголами (quiero comer → «хочу есть») */
  ruInf?: string
  /**
   * Формы русского глагола [я, ты, он/она, мы, вы, они] —
   * полная парадигма: «вы» нужно и для usted, и для ustedes.
   */
  ruForms?: [string, string, string, string, string, string]
  /**
   * Прошедшее несовершенное (Pretérito imperfecto, A2): полная парадигма
   * нужна только неправильным (ser → era, ir → iba); у правильных формы
   * вычисляются по инфинитиву (см. es.imperfectOf).
   */
  imp?: Record<VerbPerson, string>
  /**
   * Будущее время (Futuro simple, A2): полная парадигма нужна
   * неправильным (tener → tendré, hacer → haré, salir → saldré);
   * у правильных — инфинитив + -é/-ás/-á/-emos/-éis/-án (es.futureOf).
   */
  fut?: Record<VerbPerson, string>
  /**
   * Русское будущее совершенного вида [я, ты, он/она, мы, вы, они]:
   * «куплю/купишь/купит…». Будущее несовершенного вида строится
   * из «буду» + ruInf (см. ruFuture) — поле нужно только тем глаголам,
   * у которых есть естественная пара вида («Compraré pan» → «Я куплю хлеб»,
   * а не «Я буду покупать хлеб»).
   */
  ruFut?: [string, string, string, string, string, string]
  /**
   * Возвратный глагол: инфинитив БЕЗ частицы -se (levantarse → levantar).
   * Спряжение: частица по лицу (me/te/se/nos/os/se) + форма основного
   * глагола (см. reflPronOf и reflForm). Русское спряжение — в ruForms
   * («встаю»), инфинитив — в ruInf («вставать»).
   */
  refl?: string
  /**
   * Императив «ты» (утверждение): espera, ven, di. Нужен шаблонам
   * спасательных фраз (урок 33+) — вежливое usted в приложение
   * пока не генерирует.
   */
  impT?: string
  /** Императив запрета «ты» БЕЗ частицы no: esperes (полная форма — No esperes) */
  impNeg?: string
  /** Русский императив «ты»: жди. В утверждении и запрете обычно одинаковый */
  ruImp?: string
  /** Русский императив запрета, если отличается (venir: «иди» / «не приходи») */
  ruImpNeg?: string
}

/** Данные местоимения */
export interface PronounData {
  role: 'subject' | 'object' | 'possessive' | 'demonstrative' | 'indefinite'
  /** Лицо для подлежащих (yo → 1s) — определяет форму глагола */
  person?: VerbPerson
  /**
   * Подразумеваемые род и число подлежащего (для согласования прилагательных):
   * nosotros → мужской род мн.ч. («somos altos»), ella → женский ед.ч.
   */
  impliedGender?: Gender
  impliedNumber?: GramNumber
  /** Косвенное дополнение (me, te, le...) — нужно для конструкции gustar */
  io?: boolean
  /** Формы согласования для притяжательных/указательных (mi → mi/mis) */
  forms?: AdjectiveForms
  /** Русский родительный падеж местоимения для «У меня есть…» (yo → меня) */
  ruGen?: string
  /** Русский дательный падеж (yo → мне) — для «Мне нужно…» */
  ruDat?: string
}

/** Данные конструкции (hay, tener que + инфинитив...) */
export interface ConstructionData {
  /** Как строится: «{V} que {V2}», «hay {N}», «hace {Num} {N-pl}» */
  pattern: 'inf' | 'noun' | 'number-noun' | 'gerund' | 'fixed'
  /** Русское описание конструкции */
  ru: string
  /** Фиксированная фраза (для pattern: 'fixed') */
  fixedEs?: string
  fixedRu?: string
}

/** Данные определителя (артикль, притяжательное, указательное, количество) */
export interface DeterminerData {
  /** Для существительных какого рода подходит (у артиклей el/la) */
  gender?: Gender
  /** Для какого числа */
  number?: GramNumber
  /** Определённый артикль (el, la, los, las) */
  definite?: boolean
  /** Неопределённый артикль (un, una, unos, unas) */
  indefinite?: boolean
  /** Притяжательное (mi, tu, su, nuestro) */
  possessive?: boolean
  /** Указательное (este, ese) */
  demonstrative?: boolean
  /** Количество (mucho, poco) */
  quantity?: boolean
}

/** Данные наречия */
export interface AdverbData {
  /** Ставится перед глаголом (siempre, nunca, también...) */
  preVerb?: boolean
  /** Обстоятельство места (aquí, allí) */
  place?: boolean
}

/** Слово словаря — центральная сущность приложения */
export interface Word {
  /** Уникальный идентификатор, напр. 'v-hablar', 'n-casa', 'p-yo' */
  id: string
  pos: PartOfSpeech
  /** Испанская базовая форма (инфинитив / ед.ч. м.р. / местоимение) */
  es: string
  /** Латиноамериканские варианты написания/синонимы (tomar = beber) */
  esAlt?: string[]
  /** Русские переводы */
  ru: string[]
  /** Краткая подсказка/примечание (например, про употребление) */
  ruHint?: string
  /** Номер урока, в котором слово вводится (порядок изучения) */
  lesson: number

  // --- Существительные ---
  gender?: Gender
  /** Форма множественного числа (mesa → mesas, mes → meses) */
  nounPlural?: string
  nounClass?: NounClass
  /**
   * Одушевлённость для русской винительной формы («вижу краба»).
   * По умолчанию выводится из nounClass (person/family/animal);
   * флаг нужен морепродуктам класса food («принесли краба» —
   * по-русски одушевлённое, хотя в данных это еда) и исключениям.
   */
  animate?: boolean
  /** Род артикля, если отличается от рода слова (el agua — ж.р., но «el») */
  articleGender?: Gender
  /** Род русского перевода (проблема — ж.р., aunque problema — м.р.) */
  ruGender?: 'm' | 'f' | 'n'
  /** Русский перевод употребляется только во мн.ч. (часы, деньги) */
  ruPluralOnly?: boolean
  /**
   * Русские падежные формы для переводов с предлогами.
   * Ключи — предлоги и служебные значения: a (в/к + вин.), de (из + род.),
   * en (в/на + предл.), con (с + твор.), para (для + род.), sin (без + род.),
   * sobre (о + предл.), dat (кому: помогаю другу), desde, hasta.
   */
  ruCases?: Partial<Record<RuCaseKey, string>>
  /**
   * Род русского слова в конкретной падежной форме ruCases, когда форма
   * использует другое слово, чем ru[0]: campo → «в деревне» (ж.р.), а
   * ru[0] «поле» — с.р. Определители согласуются с этим родом
   * («в той деревне»), когда он задан.
   */
  ruCaseGender?: Partial<Record<RuCaseKey, 'm' | 'f' | 'n'>>

  // --- Прилагательные и согласованные определители ---
  adj?: AdjectiveForms
  /**
   * Русская сравнительная степень (A2): дорогой → дороже.
   * Для шаблонов сравнения «El café es más caro que el té» →
   * «Кофе дороже чая» (mejor → лучше, peor → хуже). */
  ruComp?: string
  /** Прилагательное состояния — сочетается с estar (cansado, contento...) */
  adjState?: boolean
  /** Русский перевод в зависимости от класса существительного
   *  (rico: comida → «вкусный», hombre → «богатый») */
  ruByClass?: Partial<Record<NounClass, string>>
  /** Краткая форма русского прилагательного-состояния (устал / устала / устали) */
  ruShort?: { m: string; f: string; pl: string }
  /** Русские формы определителя: мой → моё / моя / мою (вин. ж.р.) / мои.
   *  Артикли и «много/мало» не переводятся согласованием — поле им не нужно. */
  ruDet?: { m: string; n: string; f: string; pl: string; accF: string }
  /**
   * Косвенные падежи определителя-местоимения (мой → моего/моему/моим/моём):
   * согласуются с существительным в роде и числе. Нужны для фраз
   * «в моей школе», «с моей мамой», «без моего брата» — падежная форма
   * с предлогом собирается из ruCases существительного + этой формы.
   */
  ruDetCases?: Partial<
    Record<'gen' | 'dat' | 'instr' | 'prep', { m: string; f: string; pl: string }>
  >

  // --- Глаголы ---
  verb?: VerbData

  // --- Местоимения ---
  pronoun?: PronounData

  // --- Определители ---
  det?: DeterminerData

  // --- Наречия ---
  adverb?: AdverbData

  // --- Конструкции ---
  construction?: ConstructionData

  // --- Предлоги ---
  /** Классы существительных, с которыми предлог образует осмысленные фразы */
  nounClasses?: NounClass[]
}

/** ===== Прогресс изучения (хранится на сервере / в localStorage) ===== */

/** Статистика ответов по конкретному слову */
export interface WordProgress {
  /** Верных ответов */
  correct: number
  /** Неверных ответов */
  wrong: number
  /** Когда слово стало «выученным» (timestamp) */
  knownAt?: number
  /** Пользователь отметил «Уже знал» (timestamp) — слово считается
   *  выученным: входит в knownSet и во фразы, как пройденное в уроках */
  star?: number
}

/** Статистика по конкретной фразе (ключ = templateId + индексы заполнения) */
export interface PhraseProgress {
  practiced: number
  correct: number
}

/**
 * Карточка интервального повторения («Повторение» — флешки по
 * расписанию). Уровни Лейтнера: верный ответ поднимает карточку
 * на уровень выше (интервал растёт), ошибка возвращает на нулевой.
 */
export interface SrsCard {
  /** Уровень карточки: 0 — новое слово или ошибка, 5 — максимум */
  box: number
  /** Метка времени (epoch ms), когда карточка снова к повторению */
  due: number
}

/**
 * Шкала говорения («Скажи вслух»): накопительный индикатор уверенной
 * устной речи 0..100. Правила начисления — shared/speech-meter.ts:
 * +3 сам без эталона, +1 повтор за диктором, −(неверные слова) за
 * завершённую неудачу. Синхронизируется между устройствами по максимуму.
 */
export interface SpeechMeter {
  /** Шкала 0..100, целое */
  meter: number
  /** Серия верных ответов «без эталона» (для бонуса серии) */
  streak: number
}

/** Весь прогресс пользователя */
export interface Progress {
  /** Версия схемы — для будущих миграций */
  version: 1
  /** Слова: id → статистика ответов */
  words: Record<string, WordProgress>
  /** Фразы: ключ → статистика практики */
  phrases: Record<string, PhraseProgress>
  /** Фразы, отмеченные «уже выучил»: нормализованное испанское предложение
   *  (нижний регистр, без пунктуации) → когда отмечено. Попадаются реже */
  starredPhrases?: Record<string, number>
  /** Личная коллекция фраз («нравится»): та же форма ключа.
   *  Попадаются в практике ЧАЩЕ остальных */
  likedPhrases?: Record<string, number>
  /** Скрытые фразы («не нравится»): вообще не показываются в практике */
  hiddenPhrases?: Record<string, number>
  /** Сказано вслух в микрофон: ключ фразы → сколько раз произнесено.
   *  Заполняется микрофоном «Сборки фразы» и кнопкой «Сказать»
   *  на странице «Мои фразы» — основа речевых достижений */
  spokenPhrases?: Record<string, number>
  /** Шкала говорения («Скажи вслух»): накопительный индикатор 0..100 */
  speech?: SpeechMeter
  /** Карточки интервального повторения: id слова → карточка.
   *  Появляются только у выученных слов (knownSet) */
  srs?: Record<string, SrsCard>
  /** Суммарные счётчики ответов */
  answers: { correct: number; wrong: number }
  /** Ответы за сегодня (для дневной цели): дата ISO + счётчик.
   *  На следующий день сбрасывается; при слиянии — поздняя дата / максимум */
  daily?: { date: string; count: number }
  /** Дни активности (ISO «2026-11-23») — для серии дней, храним последние ~400 */
  streakDates: string[]
  /** Достижения: id → когда получено */
  achievements: Record<string, number>
  /** Настройки, синхронизируемые между устройствами */
  settings: {
    locale?: 'ru' | 'es'
    theme?: 'light' | 'dark'
    /** Размер шрифта интерфейса: s — мелкий, m — обычный, l — крупный */
    fontSize?: 's' | 'm' | 'l'
    /** Поэтапная сборка фразы («Слова по шагам»): усложнённый режим,
     *  в котором плитки-кандидаты открываются шаг за шагом */
    stagedBuild?: boolean
    /** Цветная подсветка плиток «Сборки фразы» по роли слова.
     *  По умолчанию включена; в поэтапном режиме не действует
     *  (там все плитки одного цвета — иначе цвет выдаёт верное слово) */
    colorTiles?: boolean
    /** Звуки отклика на ответ (верно/неверно). По умолчанию включены;
     *  синтезируются Web Audio API — без аудиофайлов */
    soundOn?: boolean
    /** Дневная цель: сколько ответов в день. Пусто — 20 (DEFAULT_DAILY_GOAL) */
    dailyGoal?: number
    /** Уровень: a1 — уроки 1–39 (по умолчанию), a2 — открывает уроки 40+ */
    level?: 'a1' | 'a2'
  }
  updatedAt: number
}

/** Пустой прогресс для нового пользователя */
export function emptyProgress(): Progress {
  return {
    version: 1,
    words: {},
    phrases: {},
    answers: { correct: 0, wrong: 0 },
    streakDates: [],
    achievements: {},
    settings: {},
    speech: { meter: 0, streak: 0 },
    updatedAt: 0,
  }
}

/**
 * Сколько верных ответов нужно, чтобы слово считалось выученным.
 * Механика приложения: только тесты (объективный счётчик).
 */
export const KNOWN_THRESHOLD = 2

/**
 * Слово выучено? Порог верных ответов — или пользователь подтвердил
 * знание кнопкой «Уже знал» (тогда слово включается во фразы,
 * как будто пройдено в уроках).
 */
export function isWordKnown(w: WordProgress | undefined): boolean {
  return !!w && (w.correct >= KNOWN_THRESHOLD || !!w.star)
}

/** ===== Аутентификация / API ===== */

/** Ответ сервера на регистрацию/вход */
export interface AuthResponse {
  ok: true
  token: string
  profileId: number
  name: string
}

/** Ответ с прогрессом */
export interface ProgressResponse {
  ok: true
  progress: Progress
}
