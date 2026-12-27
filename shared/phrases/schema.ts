// ============================================================
// shared/phrases/schema.ts — схема комбинаторных шаблонов фраз.
//
// Шаблон фразы — это упорядоченный список «юнитов» (осей выбора):
// свободная ось (местоимение, глагол), именная группа (np:
// существительное × число × определитель × прилагательное),
// связка «якорь-зависимость» (местоимение → род существительного),
// цепочка «глагол → предлог → существительное».
//
// Такая структура даёт:
// — точный комбинаторный подсчёт фраз (статистика «вы знаете N фраз»);
// — проекции «выучишь слово X → +Y фраз» (дельта-подсчёт);
// — детерминированное перечисление с пагинацией (страница «Фразы»);
// — случайные фразы для упражнений.
// ============================================================

import type { GramNumber, Word } from '../types'
import type { LevelId } from '../data/lessons'

/** Вариант фразы: утверждение / отрицание / общий вопрос */
export type PhraseKind = 'aff' | 'neg' | 'yesno' | 'qw'

export const KIND_ORDER: PhraseKind[] = ['aff', 'neg', 'yesno']

/** Русские названия вариантов (для интерфейса) */
export const KIND_LABELS: Record<PhraseKind, { ru: string; es: string }> = {
  aff: { ru: 'утвердительные', es: 'afirmativas' },
  neg: { ru: 'отрицательные', es: 'negativas' },
  yesno: { ru: 'вопросы (да/нет)', es: 'preguntas (sí/no)' },
  qw: { ru: 'вопросительные', es: 'preguntas con palabra interrogativa' },
}

/** Заполнение шаблона: роль → слово. Для именных групп роли с суффиксами. */
export type Fill = Record<string, Word | null | GramNumber>

/**
 * Тип ошибки сборки (для микро-объяснений errorRules). Определяется
 * сравнением собранной фразы с эталоном (detectErrorKind в diff-hint):
 * один и тот же порядок — «не то слово», другой порядок — «не тот порядок».
 */
export type ErrorKind =
  | 'wrongWord' // не то слово (ser вместо estar, un вместо una)
  | 'wrongVerbForm' // не та форма глагола (время/лицо/наклонение)
  | 'wrongArticle' // артикль/определитель
  | 'wrongOrder' // слова те же, порядок другой
  | 'other' // остальное — общий разбор

/** Подписи типов ошибок (для разбора в интерфейсе) */
export const ERROR_KIND_LABELS: Record<ErrorKind, { ru: string; es: string }> = {
  wrongWord: { ru: 'не то слово', es: 'palabra incorrecta' },
  wrongVerbForm: { ru: 'не та форма глагола', es: 'forma verbal incorrecta' },
  wrongArticle: { ru: 'артикль', es: 'artículo' },
  wrongOrder: { ru: 'порядок слов', es: 'orden de palabras' },
  other: { ru: 'другое', es: 'otro' },
}

/** Время на цветовой линии времени (сводный план, п. «линия времени»):
 *  все времена на ОДНОЙ шкале с постоянным цветом — ориентир «где я
 *  во времени» в разборе ошибок (wrongVerbForm) и справочнике */
export type TenseId = 'imperfecto' | 'indefinido' | 'perfecto' | 'presente' | 'futuro'

/** Точки линии времени: слева направо по оси времени */
export const TENSE_ORDER: TenseId[] = ['imperfecto', 'indefinido', 'perfecto', 'presente', 'futuro']

/** Юнит выбора в шаблоне */
export type Unit =
  | {
      /** Свободная ось: одно слово из списка (список может зависеть от уже выбранных) */
      kind: 'free'
      role: string
      /** Свободная ось зависит от зависимого другой оси: degMatchAs —
       *  ключ заполнения, куда npDep положил зависимое (прилагательное
       *  сравнения). Слова оси фильтруются по выбранному прилагательному
       *  (t-compar-adj: «menos» запрещён прилагательным с прямым
       *  антонимом). Для точного подсчёта способы оси входят в сумму
       *  ПО КАЖДОМУ прилагательному пары npDep × np(adjMatchAs) */
      degMatchAs?: string
      words: Word[] | ((chosen: Fill) => Word[])
      /**
       * Когнитивная нагрузка оси: сколько вариантов в ней обычно
       * доступно (средний размер списка слов). Оси с большим весом
       * UI сворачивает до первой успешной сборки (progressive
       * disclosure, Renkl/Atkinson); пусто — ось всегда видна.
       */
      cognitiveWeight?: number
    }
  | {
      /** Именная группа: сущ. × число × определитель × прилагательное */
      kind: 'np'
      role: string
      nouns: Word[]
      /** Какое число использовать */
      number: GramNumber | 'any'
      /** Определитель: 'subject' — артикли+притяжательные+указательные,
       *  'object' — всё + количество, 'none' — без определителя */
      detSet: 'subject' | 'object' | 'none'
      /** «Голая» форма без артикля для неисчисляемых ед.ч. и casa */
      bareAuto: boolean
      /** Согласованное прилагательное */
      withAdj: boolean
      /** Фильтр существительных (статический, от chosen не зависит) */
      nounFilter?: (n: Word) => boolean
      /** Фильтр определителей: hay сочетается только с un/una/mucho/poco,
       *  «No hay la comida» и «Hay mi comida» — неправильно.
       *  Второй аргумент — существительное оси: фильтр может зависеть
       *  от него (родные — без неопределённого артикля) */
      detFilter?: (d: Word, noun?: Word) => boolean
      /** Существительное не может совпадать с существительным оси
       *  notSameNounAs: «Una maestra ve a la maestra» — не генерируем */
      notSameNounAs?: string
      /** Существительное должно быть семантически совместимо с прилагательным,
       *  уже выбранным на другой оси (ключ заполнения, куда npDep положил
       *  зависимое: depRole): «El carro es más rápido que la camisa» —
       *  рубашка не бывает быстрой, не генерируем */
      adjMatchAs?: string
      /** У этой оси не может быть указательного определителя (este/ese),
       *  если он уже выбран на оси notDemonstrativeAs: «Этот кубинец ищет
       *  этого сына», «этот автомобиль быстрее этой рубашки» — по-русски
       *  два «этот/тот» в одном предложении не говорят (жалоба
       *  пользователя). Ось role должна перечисляться РАНЬШЕ этой —
       *  проверка идёт по уже заполненному «role#det» */
      notDemonstrativeAs?: string
    }
  | {
      /** Якорь → зависимость: род существительного согласуется с местоимением */
      kind: 'anchorDep'
      anchorRole: string
      anchors: Word[]
      depRole: string
      deps: Word[]
      /** Совместимость зависимого с якорем */
      compat: (anchor: Word, dep: Word) => boolean
    }
  | {
      /** Глагол → предлог → существительное (voy a la escuela) */
      kind: 'verbPrep'
      verbRole: string
      verbs: Word[]
      prepRole: string
      preps: Word[]
      nounRole: string
      nouns: Word[]
      /** Число именной группы существительного */
      number: GramNumber | 'any'
      /** Фильтр определителей именной группы (родные — без un/una) */
      detFilter?: (d: Word, noun?: Word) => boolean
    }
  | {
      /** Глагол + семантически совместимое прямое дополнение
       *  (comer → еда, leer → предметы) */
      kind: 'verbObj'
      verbRole: string
      verbs: Word[]
      nounRole: string
      nouns: Word[]
      number: GramNumber | 'any'
      detSet: 'subject' | 'object' | 'none'
      bareAuto: boolean
      withAdj: boolean
      /**
       * Число дополнения СЛЕДУЕТ за числом оси role для пар matchPairs
       * (или всех пар юнита, если matchPairs не задан). Несколько человек
       * не несут ОДИН предмет: «Его отцы носят (ту) ручку» не генерируем —
       * число переносимого следует за подлежащим («несут (те) ручки»).
       * Ось role должна перечисляться РАНЬШЕ этого юнита (np кладёт
       * «role#num», свободная ось — местоимение с impliedNumber)
       */
      matchNumberRole?: string
      /** Пары «глагол|существительное», для которых действует согласование */
      matchPairs?: ReadonlySet<string>
      /** У дополнения не может быть указательного определителя (este/ese),
       *  если он уже выбран на оси notDemonstrativeAs: «Этот мужчина
       *  покупает этот телефон» — по-русски два «этот/тот» в одном
       *  предложении не говорят (жалоба пользователя). Ось role должна
       *  перечисляться РАНЬШЕ этого юнита */
      notDemonstrativeAs?: string
    }
  | {
      /** Именная группа + зависимое слово, согласованное с существительным
       *  («El hombre es maestro» — профессия того же рода) */
      kind: 'npDep'
      role: string
      nouns: Word[]
      number: GramNumber | 'any'
      detSet: 'subject' | 'object' | 'none'
      bareAuto: boolean
      depRole: string
      deps: Word[]
      compat: (noun: Word, dep: Word) => boolean
      /** Фильтр определителей именной группы (родные — без un/una) */
      detFilter?: (d: Word, noun?: Word) => boolean
    }

/**
 * Коммуникативная функция шаблона (CEFR, коммуникативная методика):
 * что учащийся СМОЖЕТ СДЕЛАТЬ с фразами шаблона (попросить, описать,
 * рассказать), а не какое грамматическое правило они отрабатывают —
 * грамматика остаётся в group (для сортировки и справки).
 */
export type PhraseFunctionId =
  | 'greeting' // знакомство и приветствие
  | 'description' // описать человека/вещь/место
  | 'action' // действия здесь и сейчас
  | 'plans' // планы и будущее
  | 'narration' // рассказ о прошлом
  | 'info' // запрос информации
  | 'time' // время, даты, сроки
  | 'compare' // сравнения
  | 'opinion' // вкус и мнение
  | 'emotion' // чувства и желания
  | 'hypothesis' // гипотезы и нереальное
  | 'polite' // вежливая просьба/предложение
  | 'cafe' // кафе и покупки
  | 'health' // здоровье
  | 'weather' // погода
  | 'routine' // распорядок дня
  | 'transport' // дорога и транспорт
  | 'emergency' // срочные фразы

/** Подписи коммуникативных функций (порядок — для фильтра интерфейса) */
export const PHRASE_FUNCTIONS: Array<{ id: PhraseFunctionId; ru: string; es: string }> = [
  { id: 'greeting', ru: 'знакомство и приветствие', es: 'saludos y presentaciones' },
  { id: 'description', ru: 'описать человека / вещь / место', es: 'describir persona / cosa / lugar' },
  { id: 'action', ru: 'действия здесь и сейчас', es: 'acciones aquí y ahora' },
  { id: 'plans', ru: 'планы и будущее', es: 'planes y futuro' },
  { id: 'narration', ru: 'рассказ о прошлом', es: 'contar el pasado' },
  { id: 'info', ru: 'спросить и узнать', es: 'preguntar y averiguar' },
  { id: 'time', ru: 'время, даты, сроки', es: 'horas, fechas, plazos' },
  { id: 'compare', ru: 'сравнения', es: 'comparaciones' },
  { id: 'opinion', ru: 'вкус и мнение', es: 'gustos y opiniones' },
  { id: 'emotion', ru: 'чувства и желания', es: 'sentimientos y deseos' },
  { id: 'hypothesis', ru: 'гипотезы и нереальное', es: 'hipótesis e irreal' },
  { id: 'polite', ru: 'вежливая просьба', es: 'petición cortés' },
  { id: 'cafe', ru: 'кафе и покупки', es: 'café y compras' },
  { id: 'health', ru: 'здоровье', es: 'salud' },
  { id: 'weather', ru: 'погода', es: 'el tiempo (clima)' },
  { id: 'routine', ru: 'распорядок дня', es: 'rutina del día' },
  { id: 'transport', ru: 'дорога и транспорт', es: 'camino y transporte' },
  { id: 'emergency', ru: 'срочные фразы', es: 'frases de emergencia' },
]

/**
 * Типовая функция группы: значение по умолчанию для шаблонов группы.
 * Шаблон может переопределить своим function — у тематических шаблонов
 * внутри грамматической группы функция часто своя (ir a в «модальных
 * глаголах» — планы, а не действие).
 */
export const GROUP_FUNCTION: Record<PhraseGroup, PhraseFunctionId> = {
  'ser/estar': 'description',
  'глагол + дополнение': 'action',
  'глагол + предлог': 'action',
  'модальные глаголы': 'action',
  gustar: 'opinion',
  'le/les (получатель)': 'action',
  'there is/are (hay)': 'description',
  вопросы: 'info',
  наречия: 'action',
  'числа и время': 'time',
  'дни и месяцы': 'time',
  'цены и часы': 'cafe',
  погода: 'weather',
  'кафе и магазин': 'cafe',
  'спасательные фразы': 'emergency',
  'прямое дополнение': 'action',
  'прошедшее время': 'narration',
  'perfecto compuesto': 'narration',
  сравнения: 'compare',
  здоровье: 'health',
  транспорт: 'transport',
  'возвратные глаголы': 'routine',
  imperfecto: 'narration',
  'будущее время': 'plans',
  'два прошедших': 'narration',
  'чередование корня': 'action',
  condicional: 'polite',
  'приветствия и вежливость': 'greeting',
  страны: 'description',
  subjuntivo: 'emotion',
  'нереальные условия': 'hypothesis',
  'косвенная речь': 'narration',
  пассив: 'info',
  'condicional compuesto': 'hypothesis',
  'futuro perfecto': 'hypothesis',
  'se accidental': 'narration',
  'se impersonal': 'info',
  'три прошедших': 'narration',
}

/** Ситуация общения (где фраза выживает): расширяемый список */
export type PhraseSituationId =
  | 'cafe' // кафе, заказ
  | 'shop' // магазин
  | 'street' // улица, город
  | 'doctor' // врач, аптека
  | 'transport' // транспорт, дорога
  | 'home' // дом
  | 'school' // учёба, работа

/** Подписи ситуаций */
export const PHRASE_SITUATIONS: Record<PhraseSituationId, { ru: string; es: string }> = {
  cafe: { ru: 'кафе и ресторан', es: 'café y restaurante' },
  shop: { ru: 'магазин', es: 'tienda' },
  street: { ru: 'улица и город', es: 'calle y ciudad' },
  doctor: { ru: 'врач и аптека', es: 'médico y farmacia' },
  transport: { ru: 'транспорт', es: 'transporte' },
  home: { ru: 'дом', es: 'casa' },
  school: { ru: 'учёба и работа', es: 'estudio y trabajo' },
}

/** Типовая ситуация группы (шаблон может переопределить своим situation) */
export const GROUP_SITUATION: Partial<Record<PhraseGroup, PhraseSituationId>> = {
  'кафе и магазин': 'cafe',
  'цены и часы': 'shop',
  здоровье: 'doctor',
  транспорт: 'transport',
  погода: 'street',
  'возвратные глаголы': 'home',
}

// ============================================================
// Карта коммуникативных задач (сводный план, слой B): «что я уже
// умею СКАЗАТЬ» — закрытая задача = связный навык, а не грамматика.
// Задача закрывается, когда по её шаблонам набрано TASK_DONE_OK
// верных сборок (агрегат TemplateProgress — новых счётчиков не
// нужно; резолверы — taskProgressOf/templateTasks в constructor.ts).
// Шаблон привязан списком templates в реестре ниже или своим
// taskIds; иконка — реестр appIcons.
// ============================================================

export interface PhraseTask {
  /** Русская подпись задачи (что умеет учащийся) */
  ru: string
  /** Испанская подпись (локаль es) */
  es: string
  /** Иконка из реестра appIcons */
  icon: string
  /** Шаблоны, верные сборки которых закрывают задачу */
  templates: string[]
}

export const PHRASE_TASKS: Array<{ id: string } & PhraseTask> = [
  {
    id: 'greet',
    ru: 'Поздороваться и познакомиться',
    es: 'Saludar y presentarse',
    icon: 'handshake',
    templates: ['t-saludo', 't-hola-que-tal', 't-bien-gracias', 't-mucho-gusto-preg', 't-cortesia'],
  },
  {
    id: 'describe',
    ru: 'Описать человека или вещь',
    es: 'Describir persona o cosa',
    icon: 'palette',
    templates: ['t-ser-un-np', 't-pron-ser-prof', 't-pron-ser-adj', 't-noun-ser-adj', 't-pron-estar-state'],
  },
  {
    id: 'likes',
    ru: 'Сказать, что нравится',
    es: 'Decir qué gusta',
    icon: 'heart',
    templates: ['t-pron-gustar-np', 't-gusta-deporte', 't-gustaria-inf'],
  },
  {
    id: 'locate',
    ru: 'Сказать, где что и сколько чего',
    es: 'Decir dónde está',
    icon: 'compass',
    templates: ['t-hay-noun', 't-hay-place', 't-pron-estar-place', 't-noun-estar-place', 't-qw-donde-estar-place'],
  },
  {
    id: 'order',
    ru: 'Сделать заказ в кафе',
    es: 'Pedir en el café',
    icon: 'package',
    templates: ['t-cafe-quiero', 't-cafe-pido', 't-cafe-tiene', 't-cafe-cuenta', 't-cafe-gustaria', 't-trae-cuenta', 't-qw-cuanto-cuesta'],
  },
  {
    id: 'request',
    ru: 'Попросить о чём-то',
    es: 'Pedir algo',
    icon: 'message-circle',
    templates: ['t-dame-np', 't-deme-np', 't-pron-necesitar-np', 't-pron-modal-inf', 't-pron-tener-que-inf', 't-subj-want'],
  },
  {
    id: 'command',
    ru: 'Дать команду или совет',
    es: 'Dar instrucciones',
    icon: 'zap',
    templates: ['t-imp-bare', 't-imp-place', 't-dime-np', 't-abre-obj', 't-imp-no-manner', 't-pron-deberia-inf'],
  },
  {
    id: 'plan',
    ru: 'Рассказать о планах',
    es: 'Hablar de planes',
    icon: 'rocket',
    templates: ['t-pron-ir-a-inf', 't-fut-adv-bare', 't-fut-obj', 't-vamos-a-inf', 't-subj-hope', 't-subj-es-posible'],
  },
  {
    id: 'past',
    ru: 'Рассказать, что было',
    es: 'Contar el pasado',
    icon: 'clock',
    templates: ['t-past-adv-bare', 't-past-obj', 't-past-tener-noun', 't-qw-que-hiciste', 't-perf-obj', 't-perf-adv-bare'],
  },
  {
    id: 'invite',
    ru: 'Пригласить и договориться',
    es: 'Invitar y quedar',
    icon: 'calendar',
    templates: ['t-vamos-a-inf', 't-vamos-a-place', 't-subj-want', 't-subj-en-cuanto'],
  },
]

/** Комбинаторный шаблон фразы */
export interface Template {
  id: string
  /**
   * Грамотное название конструкции («сущ. + estar + en + место») —
   * имя плитки в «Конструкторе». Запрос пользователя: плитки
   * «похожи по названию — надо различать, назови грамотно».
   * Обозначения: сущ. — существительное, мест. — местоимение,
   * прил. — прилагательное, инф. — инфинитив; фиксированные
   * испанские слова (ser, estar, en…) пишутся как есть.
   */
  title: string
  /** Урок, с которого шаблон осмыслен (для сортировки в списке) */
  lesson: number
  /** Группа фраз (для фильтров в интерфейсе) */
  group: string
  /** Обязательные слова — без них шаблон не активен */
  requires: string[]
  /**
   * Коммуникативная функция (что умеет учащийся) — переопределяет
   * типовую функцию группы GROUP_FUNCTION. Резолвер — templateFunction
   * в constructor.ts (филтр «функция» в Конструкторе).
   */
  function?: PhraseFunctionId
  /** Ситуация общения — переопределяет GROUP_SITUATION */
  situation?: PhraseSituationId
  /**
   * Трудность независимо от урока (урок ≠ трудность: учащийся может
   * знать слова урока 5, но не уроков 3–4). Пусто — берётся
   * lessonLevel(lesson). Используется гейтом конструктора и планировщиком
   * повторений (зона ближайшего развития, Vygotsky).
   */
  difficulty?: LevelId
  /** Варианты: утверждение/отрицание/вопрос; у вопросительных — только 'qw' */
  variants: PhraseKind[]
  /** Вопросительное слово (для kind='qw') */
  questionWord?: Word
  /** Юниты выбора в порядке перечисления */
  units: Unit[]
  /** Сборка испанской фразы */
  render: (fill: Fill, kind: PhraseKind) => string
  /** Сборка русского перевода */
  ru: (fill: Fill, kind: PhraseKind) => string
  /**
   * Допустимые альтернативные испанские сборки («Сборка фразы»):
   * пользователь собирает синонимичную форму — ответ засчитывается.
   * Каноничная форма остаётся в render: альтернативы не попадают
   * в тест-выбор, аудио и озвучку, только в сравнение ответа.
   * Пример: «Которая сумка?» — «¿Cuál es la bolsa?» и «¿Cuál bolsa?»
   */
  altEs?: (fill: Fill, kind: PhraseKind) => string[]
  /**
   * Контрастивная заметка (контрастивный анализ, Lado): расхождение
   * L1→L2, на котором держится шаблон — самая продуктивная точка
   * обучения («un/una не переводится», «место — только estar…»).
   * Показывается в Конструкторе на экране фразы и в разборе.
   */
  contrastNote?: string
  /**
   * Контрастная группа: ser/estar, imperfecto/indefinido, perfecto/
   * indefinido… Шаблоны одной группы показываются рядом и
   * интерливируются при повторении (планировщик ставит их соседями).
   */
  contrastGroup?: string
  /** Парные шаблоны для кнопки «Сравнить» (id из allTemplates) */
  contrastWith?: string[]
  /**
   * Разобранный пример (worked example, Sweller/Renkl — fading
   * guidance): ключ заполнения → id каноничного слова («yo», «casa»,
   * «libro»). Первый показ шаблона в Конструкторе собирает пример
   * из этих слов (если выучены), дальше — случайные сборки.
   * Ключи — ключи заполнения: роль свободной оси ('s', 'v') или
   * составные ключи именной группы ('o#noun', 'o#det').
   */
  guidedDefaults?: Record<string, string>
  /**
   * Микро-объяснения по типу ошибки (продуктивный провал, Kapur):
   * правило «почему нельзя» для частой ошибки ЭТОГО шаблона, поверх
   * общего targetedHint (diff-hint). Ключ — ErrorKind, который
   * detectErrorKind определил по собранной фразе; сначала берётся
   * конкретный вид ошибки, потом 'other'.
   * Пример: { wrongWord: 'Здесь нужен *estar*: *cansado* — временное состояние.' }
   */
  errorRules?: Partial<Record<ErrorKind, string>>
  /**
   * Естественность шаблона, 1–5: насколько сборки шаблона частотны
   * в живой речи. По умолчанию 4; редкие/книжные комбинации
   * помечаются ниже. Фильтр «только частотные» (naturalness ≥ 3)
   * скрывает такие шаблоны, пока хватает альтернатив.
   */
  naturalness?: number
  /**
   * Времена шаблона на линии времени (TENSE_ORDER): подсветка нужных
   * точек в разборе ошибки формы глагола (wrongVerbForm) — «вот где
   * indefinido на шкале». У контрастных шаблонов два времени
   * (t-contr-imp-past: imperfecto + indefinido). У шаблонов вне
   * линии времени (subjuntivo — не время) пусто.
   */
  tense?: TenseId[]
  /**
   * Идентификатор концепта для образной схемы (SVG): ser/estar =
   * «ядро / оболочка», gustar = «источник → поток → получатель»,
   * времена = линия времени. Схема показывается в карточке
   * введения шаблона и по триггеру «2 ошибки подряд» (адаптивная
   * поддержка, Mayer). Список концептов — CONCEPT_SCHEMAS.
   */
  conceptId?: string
  /**
   * Коммуникативная цель для режима «собери сам»: что учащийся хочет
   * сказать по-русски (goal.ru) и эталон по-испански (goal.es) —
   * задание генеративного режима (пустые слоты + банк слов).
   */
  goal?: { ru: string; es: string }
  /**
   * Лишние плитки для режима «собери сам»: слова из выученного
   * словаря, НЕ подходящие к этой фразе (другой род/число/лицо) —
   * желательная трудность (desirable difficulty, Bjork).
   */
  distractors?: string[]
  /**
   * Вопросы на осмысление структуры (self-explanation, Chi): на уровне
   * типа конструкции, не конкретной фразы. Показываются на 1-й, 3-й
   * и 7-й сборке шаблона — интервальное повторение объяснения.
   */
  selfExplain?: Array<{ q: string; options: string[]; correct: number; why: string }>
  /**
   * Привязка к «карте коммуникативных задач»: задача («представиться»,
   * «сказать, что нравится») закрывается, когда собрано N успешных
   * фраз из шаблонов с этим taskId. Прогресс считается из
   * TemplateProgress — новых счётчиков не нужно.
   */
  taskIds?: string[]
  /**
   * Гейт освоения: шаблон открывается, когда у шаблона prevTemplateId
   * набран порог правильных сборок (threshold, шт.). Поверх урокового
   * гейта: сложные конструкции появляются после прочного освоения
   * базовой (mastery learning, Bloom). Пусто — открытие по уроку.
   */
  masteryGate?: { prevTemplateId: string; threshold: number }
  /**
   * Затухание подсказок по уровням (fading guidance): какие уровни
   * видят служебные скобки-подсказки («(вежл.)», «(la) mesa»).
   * Пусто — общий курс (A1/A2 видят, B1/B2 нет — useHintFading).
   * Шаблон может переопределить: { A1: true, B1: true } — подсказки
   * живут до B1 (сложный порядок слов, clitics).
   */
  hintFading?: { A1: boolean; B1: boolean }
}

// ============================================================
// Вес осей (сводный план, Unit.cognitiveWeight — progressive
// disclosure, Renkl/Atkinson): сколько вариантов в оси ДОСТУПНО
// учащемуся. Ось с весом выше COGNITIVE_AXIS_MAX («тяжёлая») в
// свободной сборке «Собери сам по цели» сворачивается до
// guidedDefaults: новичок видит ОДНО слово оси (каноничный пример),
// а не десятки плиток, заливающих рабочую память; после первой
// успешной сборки ось раскрывается (появляются отвлекающие формы
// род/число/лицо).
// ============================================================

/** Порог «тяжёлой» оси: сколько вариантов в оси считаем flooding */
export const COGNITIVE_AXIS_MAX = 6

/**
 * Вес оси шаблона (сколько вариантов в ней доступно): явный
 * cognitiveWeight свободной оси перекрывает (средний размер списка —
 * для осей, чьи слова считаются функцией); иначе — число вариантов
 * оси, а с known — число УЖЕ ВЫУЧЕННЫХ (реальная нагрузка банка
 * плиток: незнакомые слова в сборке не участвуют). Для именных групп —
 * максимум из существительных и зависимых.
 */
export function axisWeight(unit: Unit, known?: Set<string>): number {
  const variants = (list: Word[]): number =>
    !known ? list.length : list.filter((w) => known.has(w.id)).length
  switch (unit.kind) {
    case 'free':
      if (unit.cognitiveWeight !== undefined) return unit.cognitiveWeight
      return Array.isArray(unit.words) ? variants(unit.words) : COGNITIVE_AXIS_MAX + 1
    case 'np':
      return variants(unit.nouns)
    case 'verbObj':
    case 'verbPrep':
      return Math.max(variants(unit.verbs), variants(unit.nouns))
    case 'npDep':
      return Math.max(variants(unit.nouns), variants(unit.deps))
    case 'anchorDep':
      return Math.max(variants(unit.anchors), variants(unit.deps))
  }
}

/** Есть ли у шаблона «тяжёлая» ось (вес > COGNITIVE_AXIS_MAX) */
export function hasHeavyAxis(t: Template, known?: Set<string>): boolean {
  return t.units.some((u) => axisWeight(u, known) > COGNITIVE_AXIS_MAX)
}

/** Группы фраз (для фильтров интерфейса) */
export const PHRASE_GROUPS = [
  'ser/estar',
  'глагол + дополнение',
  'глагол + предлог',
  'модальные глаголы',
  'gustar',
  'le/les (получатель)',
  'there is/are (hay)',
  'вопросы',
  'наречия',
  'числа и время',
  'дни и месяцы',
  'цены и часы',
  'погода',
  'кафе и магазин',
  'спасательные фразы',
  'прямое дополнение',
  // A2
  'прошедшее время',
  'perfecto compuesto',
  'сравнения',
  'здоровье',
  'транспорт',
  // A2 волна 2
  'возвратные глаголы',
  'imperfecto',
  'будущее время',
  // A2 волна 4 (урок 75): контраст двух прошедших
  'два прошедших',
  // A2 волна 5 (уроки 76–77): чередование корня и condicional
  'чередование корня',
  'condicional',
  // A2 волна 3 (расширение словаря)
  'приветствия и вежливость',
  'страны',
  // B1 (уроки 81–120): subjuntivo, условные фразы, косвенная речь, пассив
  'subjuntivo',
  'нереальные условия',
  'косвенная речь',
  'пассив',
  // B1/B2: группы, которые шаблоны уже использовали, но в списке
  // не было — groupsOf их отфильтровывал (исправление найдено
  // при добавлении GROUP_FUNCTION/педагогических полей)
  'condicional compuesto',
  'futuro perfecto',
  'se accidental',
  'se impersonal',
  'три прошедших',
] as const

export type PhraseGroup = (typeof PHRASE_GROUPS)[number]

/** Ключ фразы для отслеживания практики: templateId + индексы + вариант */
export function phraseKey(templateId: string, indexes: number[], kind: PhraseKind): string {
  return `${templateId}|${indexes.join('.')}|${kind}`
}
