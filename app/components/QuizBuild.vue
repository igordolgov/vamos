<script setup lang="ts">
// ============================================================
// QuizBuild.vue — собрать испанскую фразу из плиток-слов.
// После проверки фидбек занимает место пула плиток, а кнопка
// «Проверить» превращается в «Дальше» — ничего не прыгает и
// «Дальше» всегда под большим пальцем, без прокрутки.
//
// Собранные плитки можно ПЕРЕТАСКИВАТЬ до нажатия «Проверить»:
// pointer-события (не HTML5 DnD) — работает и на сенсорном экране,
// и мышью. Короткий тап по плитке по-прежнему возвращает её в пул.
//
// ПОЭТАПНЫЙ РЕЖИМ («Слова по шагам», prop stages): слова не видны
// все сразу — для каждой позиции ответа показывается свой набор
// кандидатов (верное слово + похожие отвлекающие). Выбор слова
// переводит на следующий шаг, возврат плитки — на предыдущий.
// В этом режиме плитки ВСЕ ОДНОГО ЦВЕТА: верное слово всегда есть в
// словаре ролей, а отвлекающие — не все, поэтому цветная плитка
// выдавала бы ответ. Цветность осталась в обычном режиме — там она
// включается переключателем (prop colorTiles, настройки), а под
// кнопкой «Проверить» показывается легенда: какой цвет что означает.
//
// Плитки — компактные (маленькие паддинги, стандартное скругление
// кнопок DaisyUI — пилюли читаются хуже). Зона сборки изначально
// держит ДВЕ строки плиток (min-h-[94px] на мобильном): фраза дорастает
// с одной строки до двух без сдвига кнопки — карточка не меняет размер.
// ============================================================
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { useLeadMemory } from '~/composables/useLeadMemory'
import { useProgress } from '~/composables/useProgress'
import { speakEs } from '~/composables/useSpeech'
import type { WordTip } from '#shared/data/word-tips'
import { randomPraise } from '#shared/progress-core'
import { splitRuPrompt } from '#shared/phrases/ru'
import { useHintFading } from '~/composables/useHintFading'
import type { PartOfSpeech } from '#shared/types'
import type { ErrorKind } from '#shared/phrases/schema'
import type { TenseId } from '#shared/phrases/schema'
import ConceptSchema from '~/components/ConceptSchema.vue'
import TimeLine from '~/components/TimeLine.vue'

// Тяжёлые модули подсказок/словаря — ленивые динамические импорты:
// чанк практики уже грузится движком к моменту первого упражнения,
// а роут-чанк «Практики» остаётся лёгким (не префетчит словарь)
const diffHintApi = ref<Awaited<typeof import('#shared/phrases/diff-hint')> | null>(null)
const practiceApi = ref<Awaited<typeof import('#shared/practice')> | null>(null)
onMounted(() => {
  // Копия модуля ({ ...m }): namespace-объект нельзя класть в реактивный
  // ref (внутренние проверки Vue читают с него служебные ключи, а
  // строгие namespace тестовой среды бросают исключение на чтении
  // несуществующих экспортов). Плоская копия безопасна и дешевле
  void import('#shared/phrases/diff-hint').then((m) => (diffHintApi.value = { ...m }))
  void import('#shared/practice').then((m) => (practiceApi.value = { ...m }))
})

// withDefaults: Vue приводит отсутствующий boolean-проп к false —
// а цветной режим должен быть ВКЛЮЧЁН, когда переключатель не трогали
const props = withDefaults(
  defineProps<{
    tiles: string[]
    answerTiles: string[]
    /** Роль каждой плитки (строка → часть речи): цвет плитки — по роли */
    tileWords?: Record<string, PartOfSpeech>
    hint: string
    /** Поэтапный режим: stages[k] — кандидаты для k-го слова ответа.
     *  Пусто/не задано — обычный режим, весь пул сразу */
    stages?: string[][]
    /** Допустимые варианты без подлежащего-местоимения («Eres alto») */
    altAnswers?: string[]
    /** Цветная подсветка плиток по роли слова (переключатель в шапке
     *  сессии). По умолчанию включена. В поэтапном режиме НЕ действует:
     *  там плитки всегда одного цвета (иначе цвет выдаёт верное слово) */
    colorTiles?: boolean
    /** Объяснение ошибки: почему путают и как запомнить — при неверном ответе */
    tip?: WordTip
    /** Строгий режим (экзамен): без честной метки «знал/догадался» —
     *  измерение, а не учёба */
    strict?: boolean
    /** Микро-объяснения шаблона по типу ошибки (продуктивный провал):
     *  ErrorKind → правило «почему нельзя» (t.errorRules из schema).
     *  Показывается при НЕверной сборке, когда diff-hint однозначно
     *  определил тип ошибки (detectErrorKind) */
    errorRules?: Record<string, string>
    /** «Попробуй ещё раз» (продуктивный провал): первая ошибка сборки
     *  не раскрывает эталон — зона краснеет, плитки на месте, до 2
     *  попыток. Включает практика (план п.6.2); экзамен (strict) и
     *  поэтапный режим игнорируют его — попытка там одна */
    allowRetry?: boolean
    /** Адаптивная схема концепта (SVG): id из CONCEPT_SCHEMAS — ser/estar
     *  «ядро/оболочка», времена «фон и точка». Приходит из практики, когда
     *  в логе ошибок две ошибки ПОДРЯД в шаблоне контрастной группы
     *  (shouldShowConceptSchema) — картинка догоняет то, что не дошло словами */
    conceptId?: string
    /** Микровопрос self-explanation (Chi): «почему так?» о СТРУКТУРЕ
     *  конструкции после верной сборки — приходит из практики, когда
     *  счёт верных сборок шаблона достиг точки SELF_EXPLAIN_AT (1-й,
     *  3-й, 7-й). Ответ статистику не пишет — рефлексия, не оценка;
     *  экзамен и поэтапный режим вопрос не получают (пусто = нет) */
    selfExplain?: { q: string; options: string[]; correct: number; why: string } | null
    /** Времена шаблона на линии времени (template.tense): при ошибке
     *  ФОРМЫ ГЛАГОЛА (wrongVerbForm) в разборе подсвечивается, где
     *  нужное время на шкале — ориентир «где я во времени». Пусто —
     *  шаблон вне шкалы (subjuntivo — не время), линия не показывается */
    tense?: TenseId[]
  }>(),
  { colorTiles: true },
)

const emit = defineEmits<{ answered: [correct: boolean, errorKind?: ErrorKind]; next: []; guessed: []; retrying: [on: boolean] }>()

const t = useT()
/** Выбранные плитки: индексы в исходном массиве tiles */
const selected = ref<number[]>([])
const revealed = ref(false)
// Попытки сборки в этом упражнении: первая ошибка даёт шанс
// попробовать ещё раз (продуктивный провал), вторая раскрывает эталон
const attempts = ref(0)
// Состояние «попробуй ещё раз»: зона сборки краснеет, плитки остаются
// на месте, эталон не показывается; пользователь переставляет и жмёт
// «Проверить» снова. Ошибка при этом УЖЕ записана (честная статистика)
const retryWrong = ref(false)
// Ошибка/успех этого упражнения уже отправлены странице (answered):
// при повторной попытке emit не дублируется — страница записала
// промах на первой попытке и повторный emit игнорировал бы
const recorded = ref(false)
// Похвала-вариации (Полиглот): испанское междометие на верный ответ
// (см. progress-core — лёгкий модуль без словаря)
const praise = ref('')

// Self-explanation (Chi): выбранный вариант микровопроса «почему так?» —
// один выбор, после него варианты подсвечены (верный зелёным) и
// показано объяснение. Ответ никуда не пишется: это осмысление, не тест
const selfPicked = ref<number | null>(null)
/** Класс варианта микровопроса: до выбора — нейтральная; после —
 *  верный зелёный (btn-success), ошибочный выбор красный, остальные
 *  приглушены. Многострочный тернарник в pug-атрибуте не живёт —
 *  класс считает хелпер */
function selfCls(i: number): string {
  const se = props.selfExplain
  if (!se || selfPicked.value === null) return 'btn-ghost bg-base-100'
  if (i === se.correct) return 'btn-success btn-outline'
  if (i === selfPicked.value) return 'btn-error btn-outline'
  return 'btn-ghost bg-base-100 opacity-60'
}

// ============================================================
// Поэтапный режим: выбранные слова хранятся как СТРОКИ (в обычном
// режиме — индексы плиток пула: там пул один на всё упражнение,
// а шаги сменяются — связывать выбор с индексами текущего шага
// нельзя, поэтому в этом режиме строки удобнее)
// ============================================================
const staged = computed(() => (props.stages?.length ?? 0) > 0)
/** Выбранные слова по шагам */
const stagePicked = ref<string[]>([])
/** Кандидаты текущего шага: для следующего (ещё не собранного) слова.
 *  Возврат плитки уменьшает stagePicked — шаг и набор вернутся сами */
const currentStage = computed(() => props.stages?.[stagePicked.value.length] ?? [])

/** Единый класс плитки-слова: компактная, со стандартным скруглением
 *  кнопок DaisyUI (rounded-field) — полные пилюли нечитабельны.
 *  Фиксированная высота h-9 (36px) при шрифте 16px на мобильном
 *  (18px/h-10 на sm+) — без зависимости от line-height и без растяжения
 *  по flex-stretch. Две строки плиток + перенос gap-1 (4px) + паддинг
 *  зоны сборки p-2 (16px) + границы 2px = 94px — ровно резерв зоны
 *  сборки min-h-[94px]: кнопка не сдвигается никогда. Выбранная (и после
 *  проверки — вся пул) плитка остаётся пустым местом своего размера —
 *  слова не перепрыгивают */
const TILE = 'btn normal-case h-9 px-2.5 leading-none text-base sm:h-10 sm:px-3 sm:text-lg'

// ============================================================
// Цветовое кодирование: плитка окрашена по РОЛИ слова —
// глагол красный, существительное синее, прилагательное фиолетовое,
// предлог/артикль серый, местоимение янтарное, наречие зелёное
// (.word-tile--* в main.css). Императив (impT/impU) и вежливые
// формы урока 33 (déme, oiga) — те же глаголы, красные (уточнение
// роли в tilePosMap); фиксированные фразы-междометия (hola,
// gracias) остаются нейтральными серыми. Так фраза учит
// структуре: кто? → что делает? → что/где.
// ============================================================
const POS_COLOR: Partial<Record<PartOfSpeech, string>> = {
  verb: 'verb',
  noun: 'noun',
  adjective: 'adj',
  preposition: 'prep',
  determiner: 'prep',
  pronoun: 'pronoun',
  adverb: 'adverb',
}

/** Цветной режим: переключатель в шапке сессии (по умолчанию вкл),
 *  но в поэтапном режиме всегда выключен — цветная плитка среди
 *  нецветных отвлекающих выдавала бы верное слово */
const colorOn = computed(() => props.colorTiles && !staged.value)

/** Цветовой класс плитки по её роли (или '' — роли нет: плитка пула
 *  получит СЕРУЮ обводку .word-tile--none) */
function posClass(tile: string): string {
  if (!colorOn.value) return ''
  const pos = props.tileWords?.[tile.toLowerCase()]
  const color = pos ? POS_COLOR[pos] : undefined
  return color ? `word-tile--${color}` : ''
}

/** Класс плитки ПУЛА: после проверки весь пул невидим (место держится
 *  за фидбек); в обычном режиме выбранная плитка тоже невидима — пустое
 *  место её размера. В поэтапном режиме выбранные плитки пул не
 *  покидают: шаг сменился — весь набор сменился, прятать нечего.
 *  Нераскрашенная плитка (цветной режим выключен или роль неизвестна —
 *  вопросительные, числительные, союзы…) получает
 *  СЕРУЮ обводку .word-tile--none — просьба пользователя: бесцветные
 *  слова стоят в общем нейтральном сером ряду */
function poolTileClass(i: number, tile?: string): string {
  const role = posClass(tile ?? props.tiles[i] ?? '')
  const base = `${TILE} btn-outline word-tile ${role || 'word-tile--none'}`
  if (staged.value) {
    return revealed.value ? `${base} invisible pointer-events-none` : base
  }
  // Возвратившаяся плитка пула видна СРАЗУ — её полёт делает сама
  // плитка (FLIP от места в строке сборки)
  return revealed.value || selected.value.includes(i)
    ? `${base} invisible pointer-events-none`
    : base
}

function pick(index: number) {
  if (revealed.value) return
  if (staged.value) {
    const tile = currentStage.value[index]
    if (tile === undefined) return
    const src = tileSnapshot(poolTileEl(index))
    stagePicked.value = [...stagePicked.value, tile]
    flyIntoBuilt(src, stagePicked.value.length - 1)
    return
  }
  const src = tileSnapshot(poolTileEl(index))
  selected.value = [...selected.value, index]
  flyIntoBuilt(src, selected.value.length - 1)
}

function undo(index: number) {
  if (revealed.value) return
  const pos = selected.value.indexOf(index)
  if (pos < 0) return
  const src = tileSnapshot(builtTileEl(pos))
  const before = captureBuiltRects()
  selected.value = selected.value.filter((i) => i !== index)
  flyBackToPool(src, index, before, pos)
}

/** Убрать слово из собранной фразы по позиции. В поэтапном режиме это
 *  шаг назад: currentStage пересчитается от длины stagePicked — набор
 *  кандидатов предыдущего шага вернётся тем же (этапы предвычислены) */
function undoPos(pos: number) {
  if (revealed.value) return
  if (staged.value) {
    const before = captureBuiltRects()
    stagePicked.value = stagePicked.value.filter((_, i) => i !== pos)
    // Шаг назад: оставшиеся плитки доезжают на освободившееся место
    if (!reducedMotion()) void nextTick(() => slideBuiltAfter(before, pos))
    return
  }
  undo(selected.value[pos]!)
}

// ============================================================
// Перетаскивание собранной плитки (до проверки): указатель вниз —
// захват; движение дальше 8px — перетаскивание, а не тап.
// HTML5 DnD не годится: на iOS Safari drag-события не срабатывают.
//
// МОДЕЛЬ «ОКНА ВСТАВКИ» — по фидбеку: «слова должны занимать место
// перетаскиваемой плитки как только она покинула своё место (по
// очереди, с небольшой отскакивающей анимацией)» и «если первую
// плитку перетащить в конец фразы, не протаскивая поверх всех
// остальных, она не встаёт на своё новое место»:
//  (1) ПОДЪЁМ: плитка «всплывает» (масштаб 1.06 отдельным свойством
//      scale — transform остаётся мгновенным для слежки за пальцем,
//      тень + обводка), а соседние плитки СРАЗУ занимают её место —
//      по очереди (каскад 30 мс) с небольшим отскоком
//      (ease-out-back): дырка на месте подъёма закрывается;
//  (2) СЛЕЖЕНИЕ: плитка живёт ПОД ПАЛЬЦЕМ — смещение от точки
//      захвата внутри плитки, каждый кадр ограничен рамками зоны
//      сборки («тащится в пределах фразы», не по всему экрану);
//  (3) ОКНО ВСТАВКИ: под пальцем между плитками открывается зазор
//      шириной тащимой плитки, и в нём виден ФАНТОМ — пустая
//      полупрозрачная плитка с пунктирной обводкой (фидбек: «чтобы
//      в месте, в которое попадёт перемещаемая плитка, появлялась
//      пустая полупрозрачная плитка»): цель видна до отпускания.
//      Позиция окна вычисляется ГЕОМЕТРИЧЕСКИ из координат пальца
//      по снимку раскладки (ближайшая строка, середины плиток), а
//      не «плитка под пальцем»: быстрый перетащ в конец фразы по
//      пустому месту тоже ставит плитку в конец;
//  (4) ОТПУСКАНИЕ: перестановка коммитится в окно, тащащая плитка
//      ПЛАВНО (ease-out, без отскока — фидбек: «просто плавно
//      становилась на своё место») доезжает в слот из-под пальца;
//      соседи, уже стоящие на целевых местах, НЕ анимируются вовсе
//      (фидбек: «плитка, которая встала на место ушедшей, не
//      анимировалась в конце») — доезжают только те, кому есть
//      куда (расхождение модели переносов строк, недоигранный
//      каскад при быстром отпускании), и тоже без отскока.
// События жеста — НА WINDOW (не на плитке): мобильные браузеры рвут
// pointer-capture при перемещении узлов, на window pointerup/cancel
// доезжают гарантированно; потеря фокуса окна завершает жест
// принудительно — «зависших» плиток не бывает.
// Ключи плиток позиционные: во время жеста DOM-порядок не меняется
// (только transform), содержимое узлов не перескакивает.
// ============================================================
const buildZone = ref<HTMLElement | null>(null)
/** Позиция тащащей плитки — для подсветки (реактивно) */
const dragPos = ref(-1)
/** Фантом-плитка (окно вставки): пустая полупрозрачная плитка с
 *  пунктирной обводкой показывает, куда встанет тащащая. Реактивно
 *  (шаблон): left/top — относительно внутреннего края зоны сборки,
 *  w/h — размер тащащей плитки. null — окно закрыто (палец над
 *  «своей» зоной тащимой плитки — дырка закрыта, фантома нет) */
const dragGhost = ref<{ left: number; top: number; w: number; h: number } | null>(null)
const ghostStyle = computed(() => {
  const g = dragGhost.value
  return g
    ? { left: `${g.left}px`, top: `${g.top}px`, width: `${g.w}px`, height: `${g.h}px` }
    : undefined
})
/** Нереактивное состояние жеста (обновляется на каждом движении) */
interface DragState {
  pos: number
  pointerId: number
  el: HTMLElement
  moved: boolean
  /** Палец при захвате: порог 8px отличает перетаскивание от тапа */
  startPX: number
  startPY: number
  /** Точка пальца внутри плитки: палец всё время держит ОДНУ И ТУ
   *  ЖЕ точку плитки — плитка не убегает из-под пальца */
  grabX: number
  grabY: number
  /** Место плитки в раскладке БЕЗ transform (не меняется до отпускания) */
  baseX: number
  baseY: number
  tileW: number
  tileH: number
  /** Рамки зоны сборки в координатах viewport */
  zoneL: number
  zoneT: number
  zoneR: number
  zoneB: number
  /** Последняя позиция пальца */
  lastX: number
  lastY: number
  /** Последний применённый transform (вычитается из rect при
   *  освежении базы: getBoundingClientRect включает transform) */
  lastTx: number
  lastTy: number
  /** Снимок раскладки на момент подъёма: натуральные rect плиток */
  rects: Map<number, DOMRect>
  /** Строки остальных плиток: полоса по вертикали + плитки слева направо */
  rows: Array<{ top: number; bottom: number; tiles: Array<{ pos: number; left: number; mid: number }> }>
  /** Геометрия модели раскладки: верх первой строки, шаг строки,
   *  левый край контента, доступная ширина строки, зазор между плитками,
   *  рамка зоны (absolute-фантом позиционируется от внутреннего края
   *  границы — left/top absolute отсчитываются от padding-бокса) */
  rowTop0: number
  strideY: number
  contentLeft: number
  contentW: number
  gapX: number
  bL: number
  bT: number
  /** Окно вставки: компактный индекс (0..n−1); null — дырка закрыта */
  at: number | null
  /** Первый сдвиг (закрытие дырки) — каскад с задержками */
  cascade: boolean
}
let drag: DragState | null = null
/** После перетаскивания браузер шлёт click на плитку — подавляем,
 *  чтобы слово не вернулось в пул. Тап (без движения) обрабатывает
 *  сам click — он же работает с клавиатуры (Enter/Space). Таймер
 *  снимает подавление, если click после жеста не пришёл вовсе —
 *  «залипший» флаг не съест следующий тап */
let suppressClick = false
let suppressClickTimer = 0

/** Нормализация слова для сопоставления снимков посадки: плитка
 *  «Madre» и «madre» — одна сущность (как в sameMultiset) */
const normTile = (w: string): string => w.toLowerCase()

/** Плавность «расступания» и посадки: 240 мс с лёгким отскоком
 *  (ease-out-back — плитка чуть перелетает место и возвращается).
 *  Отскок — 2.2% расстояния: жалоба «слишком сильная анимация в
 *  конце, уменьши в три раза» — перелёт 6.6% (y1 = 1.45) → ровно
 *  втрое меньше (y1 = 1.26; максимум кривой посчитан численно, у
 *  безье перелёт задаёт первая контрольная точка). 2–3% — зона
 *  «subtle spring» (Material 3, damping ≈ 0.86; Apple HIG): посадка
 *  читается пружинной, но плитка не дёргается на месте слота.
 *  Единая кривая на весь жест (расступание + посадка) — одна
 *  физика, характер отскока не меняется посреди движения */
const SHIFT_MS = 240
const SHIFT_EASE = 'cubic-bezier(0.34, 1.26, 0.64, 1)'
/** Каскад закрытия дырки: соседняя плитка стартует через 30 мс после
 *  предыдущей — «по очереди» (дальние — не позже 6 шагов) */
const CASCADE_STEP = 30
const CASCADE_MAX = 6

/** Посадка ПОСЛЕ отпускания — без отскока (фидбек: «плитка которая
 *  перемещается просто плавно становилась на своё место», соседи на
 *  целевых местах в конце не анимируются). Тащащая плитка плавно
 *  доезжает из-под пальца (FLIP от позиции перед отпусканием), тем
 *  же ease-out, что и перелёты тап-режима (flyTile) — одна физика
 *  посадки во всём упражнении; отскок остался только в середине
 *  жеста (расступание/окно) */
const DROP_MS = 200
const DROP_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

/** Лёгкая отдача (виброотклик): Android/Chrome — короткая вибрация,
 *  iOS Safari не поддерживает Vibration API и молча игнорирует */
function buzz(ms: number) {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* нет поддержки — без отдачи */
  }
}

function onBuiltPointerDown(e: PointerEvent, pos: number) {
  if (revealed.value || drag) return
  const el = e.currentTarget as HTMLElement | null
  if (!el) return
  const r = el.getBoundingClientRect()
  const z = buildZone.value?.getBoundingClientRect()
  suppressClick = false
  drag = {
    pos,
    pointerId: e.pointerId,
    el,
    moved: false,
    startPX: e.clientX,
    startPY: e.clientY,
    grabX: e.clientX - r.left,
    grabY: e.clientY - r.top,
    baseX: r.left,
    baseY: r.top,
    tileW: r.width,
    tileH: r.height,
    zoneL: z?.left ?? 0,
    zoneT: z?.top ?? 0,
    zoneR: z?.right ?? 0,
    zoneB: z?.bottom ?? 0,
    lastX: e.clientX,
    lastY: e.clientY,
    lastTx: 0,
    lastTy: 0,
    rects: new Map(),
    rows: [],
    rowTop0: 0,
    strideY: 0,
    contentLeft: 0,
    contentW: 0,
    gapX: 0,
    bL: 0,
    bT: 0,
    at: null,
    cascade: false,
  }
  try {
    el.setPointerCapture(e.pointerId)
  } catch {
    // capture — оптимизация: события жеста в любом случае ловятся на window
  }
  // События жеста — на window (не на плитке): мобильные браузеры рвут
  // pointer-capture при перемещении/перерисовке узлов — на window
  // поток pointermove/up/cancel доезжает гарантированно
  window.addEventListener('pointermove', onDragMove)
  window.addEventListener('pointerup', onDragEnd)
  window.addEventListener('pointercancel', onDragEnd)
  window.addEventListener('blur', onDragAbort)
}

function detachDragListeners() {
  window.removeEventListener('pointermove', onDragMove)
  window.removeEventListener('pointerup', onDragEnd)
  window.removeEventListener('pointercancel', onDragEnd)
  window.removeEventListener('blur', onDragAbort)
}

/** Подъём плитки: снимок раскладки, масштаб + тень, и СОСЕДНИЕ
 *  плитки сразу занимают её место — каскадом, с отскоком */
function dragBegin() {
  const d = drag
  const zone = buildZone.value
  if (!d || !zone) {
    drag = null
    return
  }
  const selfRect = d.el.getBoundingClientRect()
  if (!selfRect.width || !selfRect.height) {
    drag = null // нет раскладки (скрытый экран/тестовое окружение) — жест как тап
    return
  }
  // Незавершённые полёты/перестановки мгновенно завершаются — снимок
  // раскладки берётся из ЧИСТОГО состояния
  clearFlights()
  // Снимок натуральной раскладки ДО трансформов (их ещё нет)
  const rects = new Map<number, DOMRect>()
  for (const el of zone.querySelectorAll<HTMLElement>('[data-pos]')) {
    rects.set(Number(el.dataset.pos), el.getBoundingClientRect())
  }
  const zr = zone.getBoundingClientRect()
  const cs = getComputedStyle(zone)
  const n = builtWords.value.length
  const others: number[] = []
  for (let i = 0; i < n; i++) if (i !== d.pos) others.push(i)
  // Строки остальных плиток: группировка по верхнему краю (±3px)
  const rows: DragState['rows'] = []
  for (const p of others) {
    const r = rects.get(p)!
    const row = rows.find((w) => Math.abs(w.top - r.top) <= 3)
    if (row) {
      row.bottom = Math.max(row.bottom, r.bottom)
      row.tiles.push({ pos: p, left: r.left, mid: r.left + r.width / 2 })
    } else {
      rows.push({
        top: r.top,
        bottom: r.bottom,
        tiles: [{ pos: p, left: r.left, mid: r.left + r.width / 2 }],
      })
    }
  }
  rows.sort((a, b) => a.top - b.top)
  for (const row of rows) row.tiles.sort((a, b) => a.left - b.left)
  const padL = parseFloat(cs.paddingLeft) || 0
  const padR = parseFloat(cs.paddingRight) || 0
  d.rects = rects
  d.rows = rows
  d.rowTop0 = rows[0]?.top ?? selfRect.top
  d.strideY =
    rows.length > 1 ? rows[1]!.top - rows[0]!.top : selfRect.height + (parseFloat(cs.rowGap) || 4)
  d.contentLeft = Math.min(selfRect.left, ...others.map((p) => rects.get(p)!.left))
  d.contentW =
    zr.width - (parseFloat(cs.borderLeftWidth) || 0) - (parseFloat(cs.borderRightWidth) || 0) - padL - padR
  d.gapX = parseFloat(cs.columnGap) || 0
  d.bL = parseFloat(cs.borderLeftWidth) || 0
  d.bT = parseFloat(cs.borderTopWidth) || 0
  d.at = null
  d.cascade = true
  // Подъём: масштаб отдельным свойством scale (не мешает transform
  // следовать за пальцем мгновенно), тень и обводка — класс dragPos.
  // В reduced-motion масштаба нет, но transition: none ОБЯЗАТЕЛЕН:
  // у .btn DaisyUI в transition-property входит transform — без
  // явного отключения слежение за пальцем анимировалось бы с лагом
  if (reducedMotion()) {
    d.el.style.transition = 'none'
  } else {
    d.el.style.willChange = 'transform'
    d.el.style.transition = 'scale 160ms cubic-bezier(0.22, 1, 0.36, 1)'
    d.el.style.scale = '1.06'
  }
  buzz(10)
  dragPos.value = d.pos
  applyDragTransform()
  applyShifts()
}

/** Позиция тащащей плитки: та же точка пальца внутри плитки (grab),
 *  ограниченная рамками зоны сборки — плитка не убегает из-под
 *  пальца и не уезжает «по всему экрану». Рамки зоны и база плитки
 *  освежаются на КАЖДОМ движении: скролл, скроллбар и дозагрузка
 *  шрифтов сдвигают viewport-координаты — снятые при захвате
 *  значения устаревают (поймано на прод-сборке: зона «уезжала» на
 *  9px, плитка торчала за пунктирную границу) */
function applyDragTransform() {
  const d = drag
  if (!d) return
  const z = buildZone.value?.getBoundingClientRect()
  const r = d.el.getBoundingClientRect()
  const zoneL = z?.left ?? d.zoneL
  const zoneT = z?.top ?? d.zoneT
  const zoneR = z?.right ?? d.zoneR
  const zoneB = z?.bottom ?? d.zoneB
  // База = место плитки в раскладке БЕЗ текущего transform
  // (getBoundingClientRect включает transform и масштаб подъёма:
  // scale 1.06 расширяет rect на (s−1)·w пополам в каждую сторону —
  // база получается левее/выше натуральной на эту величину)
  const baseX = r.left - d.lastTx
  const baseY = r.top - d.lastTy
  /** Текущий масштаб подъёма (1 в reduced-motion): визуальная ширина
   *  плитки = tileW·s — кламп правой/нижней границы обязан учитывать
   *  масштаб, иначе плитка при упоре в край вылезает за пунктир
   *  примерно на (s−1)·w ≈ 5px (поймано E2E) */
  const s = parseFloat(d.el.style.scale) || 1
  let tx = d.lastX - d.grabX - baseX
  let ty = d.lastY - d.grabY - baseY
  if (zoneR - zoneL > 0 && d.tileW > 0) {
    const min = zoneL - baseX
    const max = zoneR - d.tileW * s - baseX
    tx = max >= min ? Math.min(Math.max(tx, min), max) : (min + max) / 2
  }
  if (zoneB - zoneT > 0 && d.tileH > 0) {
    const min = zoneT - baseY
    const max = zoneB - d.tileH * s - baseY
    ty = max >= min ? Math.min(Math.max(ty, min), max) : (min + max) / 2
  }
  d.lastTx = tx
  d.lastTy = ty
  d.el.style.transform = `translate(${tx}px, ${ty}px)`
}

/** Компактный индекс плитки pos (в ряду БЕЗ тащащей): плитки до
 *  тащащей сохраняют номер, после — сдвинуты на 1 влево */
function compactIndex(d: DragState, pos: number): number {
  return pos < d.pos ? pos : pos - 1
}

/** Окно вставки по координатам пальца: ближайшая строка, внутри
 *  строки — первая плитка, чья середина правее пальца (вставка
 *  перед ней), иначе после последней плитки строки. Геометрия по
 *  снимку раскладки на момент подъёма — работает над пустым местом
 *  зоны и при быстром перетаще, когда «плитка под пальцем» не
 *  успевает: перетащ первой плитки в конец фразы ставит её в конец */
function computeAt(x: number, y: number): number {
  const d = drag!
  const n = builtWords.value.length
  if (!d.rows.length) return d.pos
  let row = d.rows[0]!
  let best = Infinity
  for (const r of d.rows) {
    const dist = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0
    if (dist < best) {
      best = dist
      row = r
    }
  }
  let at = -1
  for (const tile of row.tiles) {
    if (x < tile.mid) {
      at = compactIndex(d, tile.pos)
      break
    }
  }
  if (at < 0) at = compactIndex(d, row.tiles[row.tiles.length - 1]!.pos) + 1
  return Math.max(0, Math.min(at, n - 1))
}

/** Целевая раскладка остальных плиток: компактный ряд (дырка тащимой
 *  закрыта), а при открытом окне — ряд с окном шириной тащимой
 *  плитки на позиции at. Перенос строк моделируется жадно, как
 *  flex-wrap; вертикаль anchored к измеренным строкам. Только
 *  transform: DOM-раскладка во время жеста не меняется. Закрытие
 *  дырки — по очереди (каскад), сдвиги — с отскоком */
function applyShifts() {
  const d = drag
  if (!d || !buildZone.value) return
  const n = builtWords.value.length
  const others: number[] = []
  for (let i = 0; i < n; i++) if (i !== d.pos) others.push(i)
  // Визуальная последовательность: остальные плитки + окно вставки
  const seq: Array<{ pos: number | null; w: number }> = []
  let c = 0
  for (const p of others) {
    if (d.at !== null && c === d.at) seq.push({ pos: null, w: d.tileW })
    seq.push({ pos: p, w: d.rects.get(p)?.width ?? 0 })
    c++
  }
  if (d.at !== null && c === d.at) seq.push({ pos: null, w: d.tileW })
  // Жадная раскладка последовательности (как flex-wrap); попутно —
  // позиция окна вставки (item без pos) для фантома
  const targets = new Map<number, { x: number; row: number }>()
  let x = 0
  let row = 0
  let winX = -1
  let winRow = -1
  for (const item of seq) {
    if (x > 0 && d.contentW > 0 && x + item.w > d.contentW + 0.5) {
      row++
      x = 0
    }
    if (item.pos !== null) targets.set(item.pos, { x, row })
    else {
      winX = x
      winRow = row
    }
    x += item.w + d.gapX
  }
  // Фантом в окне: absolute внутри зоны сборки — раскладку плиток не
  // трогает. left/top — от внутреннего края границы зоны (absolute
  // позиционируется от padding-бокса)
  if (winX >= 0 && buildZone.value) {
    const zr = buildZone.value.getBoundingClientRect()
    dragGhost.value = {
      left: d.contentLeft + winX - zr.left - d.bL,
      top: d.rowTop0 + winRow * d.strideY - zr.top - d.bT,
      w: d.tileW,
      h: d.tileH,
    }
  } else {
    dragGhost.value = null
  }
  const reduced = reducedMotion()
  for (const [p, t] of targets) {
    const el = builtTileEl(p)
    const r = d.rects.get(p)
    if (!el || !r) continue
    const tx = d.contentLeft + t.x - r.left
    const ty = d.rowTop0 + t.row * d.strideY - r.top
    if (reduced) {
      // none, а не '': у .btn DaisyUI transition-property включает
      // transform — пустая строка вернула бы CSS-переход, и мгновенные
      // сдвиги анимировались бы с лагом (поймано на прод-сборке)
      el.style.transition = 'none'
      el.style.transitionDelay = ''
      el.style.transform =
        Math.abs(tx) < 0.5 && Math.abs(ty) < 0.5 ? '' : `translate(${tx}px, ${ty}px)`
      continue
    }
    el.style.transition = `transform ${SHIFT_MS}ms ${SHIFT_EASE}`
    el.style.transitionDelay = d.cascade
      ? `${Math.min(Math.abs(compactIndex(d, p) - d.pos), CASCADE_MAX) * CASCADE_STEP}ms`
      : '0ms'
    el.style.transform = `translate(${tx}px, ${ty}px)`
  }
}

function onDragMove(e: PointerEvent) {
  const d = drag
  if (!d || revealed.value || e.pointerId !== d.pointerId) return
  d.lastX = e.clientX
  d.lastY = e.clientY
  if (!d.moved) {
    if (Math.hypot(e.clientX - d.startPX, e.clientY - d.startPY) < 8) return
    d.moved = true
    dragBegin()
    if (drag !== d) return // жест погиб (нет раскладки — скрытый экран/тесты)
  }
  applyDragTransform()
  // Окно вставки не открывается, пока палец в «своей» зоне тащимой
  // плитки (геометрическая вставка на её же место): дырка остаётся
  // ЗАКРЫТОЙ — правая плитка стоит на месте ушедшей, каскад доигрывает
  // с отскоком; окно открывается только когда палец пересёк соседа
  const raw = computeAt(e.clientX, e.clientY)
  const at = raw === d.pos ? null : raw
  if (at !== d.at) {
    d.at = at
    d.cascade = false
    buzz(6)
    applyShifts()
  }
}

/** Снять все inline-стили жеста с плиток собранной фразы */
function clearDragStyles() {
  for (const el of buildZone.value?.querySelectorAll<HTMLElement>('[data-pos]') ?? []) {
    // transition: none ОБЯЗАТЕЛЬНО ДО сброса transform: у .btn DaisyUI
    // в transition-property входит transform — пустая строка вернула бы
    // CSS-переход, и сброс transform «стекал» бы ~200ms. Финальный FLIP
    // (nextTick) прочитал бы transform в середине стекания и решил бы,
    // что соседям «есть куда доезжать» — и заново анимировал бы их
    // (тот самый «лишний анимация в конце», фидбек пользователя)
    el.style.transition = 'none'
    el.style.transitionDelay = ''
    el.style.transform = ''
    el.style.scale = ''
    el.style.willChange = ''
  }
}

/** Отпускание: перестановка коммитится в окно вставки (или плитка
 *  возвращается на своё место), посадка — FLIP с отскоком */
function onDragEnd(e: PointerEvent) {
  const d = drag
  if (!d || e.pointerId !== d.pointerId) return
  detachDragListeners()
  if (!d.moved) {
    drag = null
    return
  }
  suppressClick = true
  window.clearTimeout(suppressClickTimer)
  suppressClickTimer = window.setTimeout(() => {
    suppressClick = false
  }, 350)
  settleDrop(false)
  buzz(8)
}

/** Окно потеряло фокус (сворачивание, переключение приложения) —
 *  pointerup может не доехать: жест завершается принудительно,
 *  плитка мгновенно встаёт в слот, ничего не остаётся «зависшим».
 *  После прерванного перетаскивания браузер может прислать «хвостовой»
 *  click — подавляем, чтобы плитка не ушла в пул */
function onDragAbort() {
  const d = drag
  if (!d) return
  detachDragListeners()
  if (d.moved) {
    suppressClick = true
    window.clearTimeout(suppressClickTimer)
    suppressClickTimer = window.setTimeout(() => {
      suppressClick = false
    }, 350)
  }
  clearDragStyles()
  drag = null
  dragPos.value = -1
}

/** Посадка после перетаскивания: коммит перестановки в окно (или
 *  возврат на своё место при прерывании) + FLIP: каждая плитка
 *  доезжает из своего визуального положения (тащащая — из-под
 *  пальца, соседи — из «расступившегося» состояния) в натуральный
 *  слот с отскоком. Снимки сопоставляются по слову+вхождению
 *  (дубли «и и» не перепутываются). reduced-motion — без анимации */
function settleDrop(home: boolean) {
  const d = drag
  if (!d) return
  const zone = buildZone.value
  const before = new Map<number, DOMRect>()
  if (zone) {
    for (const el of zone.querySelectorAll<HTMLElement>('[data-pos]')) {
      before.set(Number(el.dataset.pos), el.getBoundingClientRect())
    }
  }
  const wordsBefore = [...builtWords.value]
  const at = home ? d.pos : Math.max(0, Math.min(d.at ?? d.pos, wordsBefore.length - 1))
  drag = null
  dragGhost.value = null // окно вставки закрыто — фантом больше не нужен
  if (!home && at !== d.pos) {
    if (staged.value) {
      const arr = [...stagePicked.value]
      const [tile] = arr.splice(d.pos, 1)
      arr.splice(at, 0, tile!)
      stagePicked.value = arr
    } else {
      const arr = [...selected.value]
      const [idx] = arr.splice(d.pos, 1)
      arr.splice(at, 0, idx!)
      selected.value = arr
    }
  }
  dragPos.value = -1
  clearDragStyles()
  if (reducedMotion()) return
  void nextTick(() => {
    if (!zone) return
    const wordsAfter = builtWords.value
    const keyed = new Map<string, DOMRect>()
    const seen = new Map<string, number>()
    for (let i = 0; i < wordsBefore.length; i++) {
      const k = normTile(wordsBefore[i] ?? '')
      const occ = seen.get(k) ?? 0
      seen.set(k, occ + 1)
      keyed.set(`${k}#${occ}`, before.get(i)!)
    }
    const seenAfter = new Map<string, number>()
    for (let q = 0; q < wordsAfter.length; q++) {
      const w = wordsAfter[q] ?? ''
      const k = normTile(w)
      const occ = seenAfter.get(k) ?? 0
      seenAfter.set(k, occ + 1)
      const el = builtTileEl(q)
      const from = keyed.get(`${k}#${occ}`)
      if (!el || !from) continue
      if (q === at) {
        // Тащащая: плавная посадка из-под пальца (без отскока)
        settleFlip(el, from, true)
        continue
      }
      // Соседи: анимируем ТОЛЬКО если есть куда (возврат дырки при
      // отпускании на своём месте, доигрывающий каскад при очень
      // быстром отпускании) — и тоже плавно, без отскока. Порог 8px:
      // субпиксельный дрейф модели «окна вставки» относительно реальной
      // flex-раскладки (дробные ширины плиток, до ~2px на широких
      // плитках) не должен давать невидимую «анимацию» — в обычном
      // конце жеста сосед стоит НЕПОДВИЖНО (фидбек: «плитка, которая
      // встала на место ушедшей, не анимировалась в конце»); настоящие
      // перемещения — от ширины плитки и больше
      const to = el.getBoundingClientRect()
      if (Math.abs(from.left - to.left) + Math.abs(from.top - to.top) > 8) {
        settleFlip(el, from, false)
      }
    }
  })
}

/** FLIP-посадка плитки после отпускания: из визуального rect в
 *  натуральный слот ПЛАВНО (ease-out, без отскока — отскок остался
 *  только в середине жеста). У тащащей плитки заодно осаживается
 *  масштаб 1.06 → 1 */
function settleFlip(el: HTMLElement, from: DOMRect, lifted: boolean) {
  const to = el.getBoundingClientRect()
  if (!to.width) return
  const dx = from.left - to.left
  const dy = from.top - to.top
  el.style.willChange = 'transform'
  el.style.transition = 'none'
  el.style.transform = `translate(${dx}px, ${dy}px)`
  if (lifted) el.style.scale = '1.06'
  void el.offsetWidth
  el.style.transition = `transform ${DROP_MS}ms ${DROP_EASE}${lifted ? ', scale 160ms ease-out' : ''}`
  el.style.transform = 'translate(0px, 0px)'
  if (lifted) el.style.scale = '1'
  flightTimers.push(
    window.setTimeout(() => {
      el.style.transition = ''
      el.style.transform = ''
      el.style.scale = ''
      el.style.willChange = ''
      el.style.transitionDelay = ''
    }, DROP_MS + 60),
  )
}

function onBuiltClick(pos: number) {
  if (suppressClick) {
    suppressClick = false
    return
  }
  undoPos(pos)
}

/** Собранная фраза: слова по позициям (плитки обоих режимов) */
const builtWords = computed<string[]>(() =>
  staged.value ? stagePicked.value : selected.value.map((i) => props.tiles[i]!),
)

/** Собранная фраза (строкой) */
const built = computed(() => builtWords.value.join(' '))

/** Класс плитки в собранной фразе (та же пилюля): до проверки —
 *  цвет по роли слова (глагол красный, сущ. синее…); слова без
 *  роли (прилагательные, числительные, вопросительные) — нейтрально
 *  серые (.word-tile--plain), а не терракотовый btn-primary;
 *  после проверки — подсветка позиций: зелёная плитка стоит на своём
 *  месте, красная — не на своём. Сверка — с ЭТАЛОНОМ, КОТОРЫЙ
 *  СОВПАЛ (matchedTiles): принятый без местоимения «Busco teléfono»
 *  не красит плитки красным при «Correcto» (жалоба пользователя) */
function builtClass(pos: number): string {
  const word = demoList.value[pos]?.w ?? ''
  const base = `${TILE} word-tile`
  // Плитка в полёте видна сразу: полёт делает сама плитка (FLIP),
  // место в раскладке занято с первого кадра
  if (!revealed.value) return `${base} ${posClass(word) || 'word-tile--plain'}`
  if (demo.value) {
    if (demoKind.value === 'missing') {
      // Демо «не хватает слова»: собранные плитки верные и стоят на
      // своих местах — зелёные; недостающие слова — фантомы (шаблон)
      return `${base} btn-success`
    }
    // Демо порядка: на верных позициях зелёный, на неверных красный;
    // после перестановки (фаза right) — всё зелёное
    const ok =
      demoPhase.value === 'right' ||
      word.toLowerCase() === (demoTarget.value[pos] ?? '').toLowerCase()
    return `${base} ${ok ? 'btn-success' : 'btn-error'}`
  }
  const ref = matchedTiles.value ?? props.answerTiles
  const expected = ref[pos]?.toLowerCase()
  return `${base} ${word.toLowerCase() === expected ? 'btn-success' : 'btn-error'}`
}

/** Легенда цветного режима: какой цвет что обозначает. Показывается
 *  под кнопкой «Проверить», пока включён цветной режим (и не в
 *  поэтапном). Кружки — СПЛОШНЫЕ залитые (.legend-dot--*):
 *  полупрозрачные цвета плиток на кружке 10px почти не видны —
 *  просьба пользователя «кружки более выраженные, заполненные».
 *  Палитра совпадает с плитками в обеих темах */
const LEGEND: Array<{ cls: string; key: string }> = [
  { cls: 'legend-dot--verb', key: 'practice.legendVerb' },
  { cls: 'legend-dot--noun', key: 'practice.legendNoun' },
  { cls: 'legend-dot--adj', key: 'practice.legendAdj' },
  { cls: 'legend-dot--pronoun', key: 'practice.legendPronoun' },
  { cls: 'legend-dot--adverb', key: 'practice.legendAdverb' },
  { cls: 'legend-dot--prep', key: 'practice.legendPrep' },
]

/** Озвучка собранной фразы — в шапке сессии (practice.vue, speakBuilt) */

/** Верно, если собран полный ответ без учёта регистра — точный или
 *  без подлежащего-местоимения, когда форма глагола однозначна.
 *  ВАЖНО: toLowerCase() со скобками — сравнение функции со строкой
 *  всегда false (баг «съеденных скобок» ломал проверку сборки). */
const isCorrect = computed(() => {
  const candidates = [props.answerTiles.join(' '), ...(props.altAnswers ?? [])]
  return candidates.some((c) => built.value.toLowerCase() === c.toLowerCase())
})

// ============================================================
// SRL-мониторинг (Волна 3): честная метка после ВЕРНОГО ответа.
// «Догадался» emit('guessed') → практика добавит упражнение в
// очередь повторения сессии: верный ответ с низкой уверенностью —
// не закрепление. В экзамене (strict) метки нет
// ============================================================
const tagged = ref(false)
function tag(knew: boolean) {
  tagged.value = true
  if (!knew) emit('guessed')
}

/** Эталон, совпавший с собранной фразой: основной или alt-вариант
 *  (без подлежащего-местоимения: «Eres alto», или короткая форма
 *  «¿Cuál bolsa?»). Подсветка позиций после проверки сверяется с НИМ —
 *  фраза, принятая как Correcto, не красит свои плитки красным */
const matchedTiles = computed<string[] | null>(() => {
  const candidates = [props.answerTiles, ...(props.altAnswers ?? []).map((a) => a.split(' '))]
  for (const c of candidates) {
    if (c.join(' ').toLowerCase() === built.value.toLowerCase()) return c
  }
  return null
})

// ============================================================
// ПЕРЕЛЁТ ПЛИТОК: слово не «прыгает» из пула в строку сборки, а
// перелетает. Летит САМА плитка (FLIP): состояние коммитится сразу —
// плитка мгновенно стоит в целевом слоте (раскладка финальная с
// первого кадра, слово появляется БЕЗ задержки), затем transform
// отодвигает её к месту источника и плавно доезжает обратно.
// Клон-«ghost» убран: он хранился в ref как сырой объект, мутация
// g.moving шла мимо реактивного прокси Vue — transform не включался,
// клон висел на месте старта, а реальная плитка была скрыта до
// «прилёта»: полёт не видно, слово «добавляется с задержкой».
// Обратный полёт — из строки сборки в свой пустой слот пула (тоже
// сама плитка пула). Только transform (композитор) — раскладка не
// пересчитывается. prefers-reduced-motion и нулевые rect (скрытый
// экран/тестовое окружение) — без полёта, плитка появляется сразу.
// ============================================================
const FLIGHT_MS = 260
let flightTimers: number[] = []

const poolZone = ref<HTMLElement | null>(null)

const reducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function poolTileEl(i: number): HTMLElement | null {
  return poolZone.value?.querySelectorAll<HTMLElement>('button.word-tile')[i] ?? null
}

function builtTileEl(pos: number): HTMLElement | null {
  return buildZone.value?.querySelector<HTMLElement>(`[data-pos="${pos}"]`) ?? null
}

/** Сбросить полёты: таймеры и застрявшие inline-стили (например, при
 *  быстрой проверке посреди полёта — плитка не должна остаться
 *  сдвинутой в состоянии «Проверено») */
function clearFlights() {
  for (const id of flightTimers) window.clearTimeout(id)
  flightTimers = []
  for (const zone of [buildZone.value, poolZone.value]) {
    for (const el of zone?.querySelectorAll<HTMLElement>('button, [data-pos]') ?? []) {
      // transition: none ДО сброса transform — мгновенная фиксация
      // натуральной раскладки (см. clearDragStyles: без этого сброс
      // transform стекал бы через CSS-переход .btn, и снимок раскладки
      // в dragBegin застывал бы в середине стекания)
      el.style.transition = 'none'
      el.style.transitionDelay = ''
      el.style.transform = ''
      el.style.scale = ''
      el.style.willChange = ''
    }
  }
}

/** Снимок плитки ДО коммита состояния: rect источника для полёта
 *  (после коммита Vue перекрасит/скроет исходную плитку — лететь
 *  плитка должна из её настоящей позиции в момент тапа) */
interface TileSnapshot {
  rect: DOMRect
}

function tileSnapshot(el: HTMLElement | null): TileSnapshot | null {
  if (!el) return null
  return { rect: el.getBoundingClientRect() }
}

/** FLIP-полёт плитки к месту источника: элемент уже стоит в целевом
 *  слоте (раскладка финальная, виден сразу), transform отодвигает его
 *  к исходной позиции и плавно возвращает. from — rect источника,
 *  снятый ДО коммита состояния. Нулевые rect — без полёта */
function flyTile(el: HTMLElement | null, from: DOMRect | undefined, ms: number): void {
  if (!el || !from || !from.width) return
  const to = el.getBoundingClientRect()
  if (!to.width) return
  const dx = from.left - to.left
  const dy = from.top - to.top
  if (!dx && !dy) return
  el.style.willChange = 'transform'
  el.style.transition = 'none'
  el.style.transform = `translate(${dx}px, ${dy}px)`
  void el.offsetWidth // фиксация стартовой позиции до включения перехода
  el.style.transition = `transform ${ms}ms cubic-bezier(0.22, 1, 0.36, 1)`
  el.style.transform = 'translate(0, 0)'
  flightTimers.push(
    window.setTimeout(() => {
      el.style.transition = ''
      el.style.transform = ''
      el.style.willChange = ''
    }, ms + 20),
  )
}

/** Прямоугольники текущих плиток собранной фразы (до перестановки) */
function captureBuiltRects(): Map<number, DOMRect> {
  const m = new Map<number, DOMRect>()
  for (const el of buildZone.value?.querySelectorAll<HTMLElement>('[data-pos]') ?? []) {
    m.set(Number(el.dataset.pos), el.getBoundingClientRect())
  }
  return m
}

/** Довезти плитки собранной фразы после вставки/удаления (FLIP):
 *  только transform, раскладка не трогается. removedPos — позиция
 *  удалённой плитки (undo): узлы после неё переиспользованы с новым
 *  словом (ключ узла — позиция), поэтому такая плитка стартует из
 *  СВОЕГО старого слота (q+1), а не из слота узла */
function slideBuiltAfter(before: Map<number, DOMRect>, removedPos: number | null) {
  for (const el of buildZone.value?.querySelectorAll<HTMLElement>('[data-pos]') ?? []) {
    const q = Number(el.dataset.pos)
    const start =
      q < (removedPos ?? Number.MAX_SAFE_INTEGER) ? before.get(q) : before.get(q + 1)
    if (!start) continue
    const r1 = el.getBoundingClientRect()
    const dx = start.left - r1.left
    const dy = start.top - r1.top
    if (!dx && !dy) continue
    el.style.transition = 'none'
    el.style.transform = `translate(${dx}px, ${dy}px)`
    void el.offsetWidth // фиксация стартовой позиции до включения перехода
    el.style.transition = 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)'
    el.style.transform = 'translate(0, 0)'
    window.setTimeout(() => {
      el.style.transition = ''
      el.style.transform = ''
    }, 220)
  }
}

/** Полёт плитки ИЗ пула В собранную фразу: плитка стоит в строке
 *  сборки и видна СРАЗУ (без задержки), полёт — FLIP от места в
 *  пуле. Соседние плитки доезжают FLIP-ом (slideBuiltAfter).
 *  Снимок src — до коммита состояния */
function flyIntoBuilt(src: TileSnapshot | null, pos: number) {
  if (revealed.value || reducedMotion()) return
  const before = captureBuiltRects()
  void nextTick(() => {
    slideBuiltAfter(before, null)
    flyTile(builtTileEl(pos), src?.rect, FLIGHT_MS)
  })
}

/** Полёт плитки ИЗ собранной фразы В пул (к своему пустому слоту):
 *  плитка пула появляется сразу и FLIP-ом доезжает из строки сборки.
 *  Снимок src (место плитки в строке сборки) — до коммита */
function flyBackToPool(
  src: TileSnapshot | null,
  poolIdx: number,
  before: Map<number, DOMRect>,
  removedPos: number,
) {
  if (reducedMotion()) return
  void nextTick(() => {
    slideBuiltAfter(before, removedPos)
    flyTile(poolTileEl(poolIdx), src?.rect, FLIGHT_MS)
  })
}

// ============================================================
// ДЕМО ПРАВИЛЬНОГО ПОРЯДКА: все слова верные, но порядок другой.
// После проверки показываем, как неверный порядок плавно
// переставляется в верный: неверные позиции красные → плитки
// доезжают на свои места (FLIP по узлам, ключ = слово+вхождение)
// → всё зелёное. Через 2 секунды показ повторяется — глаз
// фиксирует правильный порядок. Цикл живёт, пока открыт ответ
// (до «Дальше»/перемонтажа упражнения).
// ============================================================
const demo = ref(false)
/** Текущий порядок показа (его переставляет FLIP) */
const demoWords = ref<string[]>([])
/** Верный порядок — цель перестановки */
const demoTarget = ref<string[]>([])
/** Порядок, собранный пользователем (начало каждого показа) */
const demoUserOrder = ref<string[]>([])
const demoPhase = ref<'wrong' | 'right'>('wrong')
let demoTimers: number[] = []

const DEMO_WRONG_MS = 1100 // сколько висит неверный порядок (красный)
const DEMO_FLIP_MS = 480 // перестановка в верный порядок
const DEMO_HOLD_MS = 2000 // пауза перед повтором показа
const DEMO_BACK_MS = 380 // возврат в неверный порядок для повтора

function demoSchedule(ms: number, fn: () => void) {
  demoTimers.push(window.setTimeout(fn, ms))
}

function clearDemo() {
  for (const id of demoTimers) window.clearTimeout(id)
  demoTimers = []
}

// ============================================================
// ДЕМО «НЕ ХВАТАЕТ СЛОВА»: собранная фраза состоит только из верных
// слов, но часть ответа отсутствует (проверили фразу раньше времени
// или заменили слово другим верным). После проверки в строке
// сборки на СВОИХ местах плавно появляются плитки недостающих слов —
// в том же стиле, что окно вставки при перетаскивании (полупрозрачные,
// пунктирная обводка). Фантом виден ~2,5 с (глаз фиксирует слово),
// плавно гаснет и после паузы появляется снова — цикл живёт, пока
// открыт ответ (до «Дальше»/перемонтажа упражнения), как у демо
// порядка. Собранные плитки при этом ЗЕЛЁНЫЕ: если их порядок был
// неверен, они один раз доезжают в верный (тот же FLIP, что у демо
// порядка) — показывается и порядок, и дырки
// ============================================================
/** Что показывать в демо: 'order' — перестановка в верный порядок,
 *  'missing' — появление недостающих слов */
const demoKind = ref<'order' | 'missing'>('order')
/** Список демо «не хватает слова»: ghost — недостающее слово (плитка-
 *  фантом), остальные — собранные плитки в верном порядке */
const missingWords = ref<Array<{ w: string; ghost: boolean }>>([])
/** Фантомы видимы (плавный переход opacity делает CSS) */
const ghostsOn = ref(false)
let missingTimers: number[] = []

const GHOST_IN_MS = 420 // появление фантомов
const GHOST_HOLD_MS = 2600 // сколько висят (запрос: «через две-три секунды»)
const GHOST_OUT_MS = 420 // исчезание
const GHOST_PAUSE_MS = 900 // пауза перед повтором показа

function missingSchedule(ms: number, fn: () => void) {
  missingTimers.push(window.setTimeout(fn, ms))
}

function clearMissing() {
  for (const id of missingTimers) window.clearTimeout(id)
  missingTimers = []
}

/** Единый список показа зоны сборки: обычный режим — собранная фраза;
 *  демо порядка — переставляемый порядок; демо «не хватает слова» —
 *  фраза с фантомами недостающих */
const demoList = computed<Array<{ w: string; ghost: boolean }>>(() => {
  if (!demo.value) return builtWords.value.map((w) => ({ w, ghost: false }))
  if (demoKind.value === 'missing') return missingWords.value
  return demoWords.value.map((w) => ({ w, ghost: false }))
})

/** Собранная фраза — подмножество эталона (все слова верные, кратности
 *  не превышены, но слов меньше); через normTile: «Madre» и «madre» —
 *  одна сущность */
function isSubsetOf(built: string[], target: string[]): boolean {
  if (built.length >= target.length) return false
  const counts = new Map<string, number>()
  for (const w of target) {
    const k = normTile(w)
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  for (const w of built) {
    const k = normTile(w)
    const c = counts.get(k) ?? 0
    if (c <= 0) return false
    counts.set(k, c - 1)
  }
  return true
}

/** Запуск демо при проверке: все собранные слова верные, но часть
 *  ответа отсутствует. Эталон — первый кандидат (основной или alt),
 *  содержащий собранное как подмножество */
function startMissingDemo() {
  if (isCorrect.value || demo.value) return
  const built = builtWords.value
  if (built.length === 0) return
  const candidates = [props.answerTiles, ...(props.altAnswers ?? []).map((a) => a.split(' '))]
  const target = candidates.find((c) => isSubsetOf(built, c))
  if (!target) return
  // Список показа: идём по эталону и «разбираем» собранное — слово
  // доступно → плитка (стоит на своём месте эталона), недоступно →
  // фантом. В типичном случае (собирали слева направо) порядок
  // подмножества совпадает с эталоном — плитки не двигаются вовсе,
  // фантомы появляются между ними
  const avail = new Map<string, number>()
  for (const w of built) {
    const k = normTile(w)
    avail.set(k, (avail.get(k) ?? 0) + 1)
  }
  const list = target.map((w) => {
    const k = normTile(w)
    const c = avail.get(k) ?? 0
    if (c > 0) {
      avail.set(k, c - 1)
      return { w, ghost: false }
    }
    return { w, ghost: true }
  })
  demo.value = true
  demoKind.value = 'missing'
  missingWords.value = list
  ghostsOn.value = false
  if (reducedMotion()) {
    // Минимум движения: фантомы видны сразу и остаются до «Дальше»
    ghostsOn.value = true
    return
  }
  // Раскладка ДО переключения на список демо: узлы [data-pos] —
  // пользовательский порядок; ключ = слово+вхождение — совпадает
  // с ключами узлов демо, перестановка достроит FLIP по тем же узлам
  const before = new Map<string, DOMRect>()
  const occ = new Map<string, number>()
  builtWords.value.forEach((w, pos) => {
    const k = normTile(w)
    const key = `${k}#${occ.get(k) ?? 0}`
    occ.set(k, (occ.get(k) ?? 0) + 1)
    const el = builtTileEl(pos)
    if (el) before.set(key, el.getBoundingClientRect())
  })
  void nextTick(() => {
    // Один закрашенный кадр с прозрачными фантомами — затем класс:
    // иначе переход opacity не сработает (стиль «появления» стал бы
    // начальным). reflow фиксирует начальный стиль до смены класса
    const ghost = buildZone.value?.querySelector<HTMLElement>('.ghost-tile')
    if (ghost) void ghost.offsetWidth
    ghostsOn.value = true
  })
  // Плитки доезжают на свои места одновременно с появлением фантомов:
  // при верном порядке подмножества сдвиги нулевые — FLIP ничего не
  // делает, при неверном — тот же доезд, что у демо порядка
  flipDemoNodes(before, DEMO_FLIP_MS, undefined, missingSchedule)
  missingCycle()
}

/** Цикл показа: фантомы висят → плавно гаснут → пауза → появляются
 *  снова (сами плитки больше не двигаются — список не меняется) */
function missingCycle() {
  missingSchedule(GHOST_IN_MS + GHOST_HOLD_MS, () => {
    ghostsOn.value = false
    missingSchedule(GHOST_OUT_MS + GHOST_PAUSE_MS, () => {
      ghostsOn.value = true
      missingCycle()
    })
  })
}

function sameMultiset(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  const counts = new Map<string, number>()
  for (const w of a) {
    const k = w.toLowerCase()
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  for (const w of b) {
    const k = w.toLowerCase()
    const c = counts.get(k) ?? 0
    if (c <= 0) return false
    counts.set(k, c - 1)
  }
  return true
}

/** Запуск демо при проверке: слова совпадают с эталоном как
 *  множества, но порядок другой */
function startOrderDemo() {
  if (isCorrect.value) return
  const target = props.answerTiles
  if (target.length === 0 || !sameMultiset(builtWords.value, target)) return
  demo.value = true
  demoKind.value = 'order'
  demoTarget.value = [...target]
  demoUserOrder.value = [...builtWords.value]
  demoWords.value = [...builtWords.value]
  demoPhase.value = 'wrong'
  if (reducedMotion()) {
    // Минимум движения: один показ — неверный порядок (красный),
    // через секунду верный — без перестановки и без повтора
    demoSchedule(1000, () => {
      demoWords.value = [...demoTarget.value]
      demoPhase.value = 'right'
    })
    return
  }
  demoCycle()
}

/** Один показ: красный неверный порядок → перестановка в верный
 *  (зелёный) → пауза 2 с → возврат в неверный → повтор */
function demoCycle() {
  demoSchedule(DEMO_WRONG_MS, () => {
    flipDemoTo(demoTarget.value, DEMO_FLIP_MS, () => {
      demoPhase.value = 'right'
      demoSchedule(DEMO_HOLD_MS, () => {
        flipDemoTo(demoUserOrder.value, DEMO_BACK_MS, () => {
          demoPhase.value = 'wrong'
          demoCycle()
        })
      })
    })
  })
}

/** FLIP-перестановка плиток демо: ключ узла = слово+вхождение
 *  (узлы переживают перестановку) — снимаем rect до, меняем порядок,
 *  сдвигаем назад и отпускаем */
function flipDemoTo(order: string[], ms: number, done: () => void) {
  const before = new Map<string, DOMRect>()
  for (const el of buildZone.value?.querySelectorAll<HTMLElement>('[data-demo-key]') ?? []) {
    if (el.dataset.demoKey) before.set(el.dataset.demoKey, el.getBoundingClientRect())
  }
  demoWords.value = order
  flipDemoNodes(before, ms, done, demoSchedule)
}

/** FLIP-доезд узлов демо по снимку раскладки: before — карта «ключ
 *  узла → rect ДО смены списка» (ключ = слово+вхождение — узлы
 *  переживают перестановку; у новых узлов снимка нет — они не едут).
 *  Общая для обоих демо: перестановки порядка и «не хватает слова»
 *  (schedule — пул таймеров своего демо). Фантомы без data-demo-key
 *  в выборку не попадают — появляются на месте через opacity */
function flipDemoNodes(
  before: Map<string, DOMRect>,
  ms: number,
  done: (() => void) | undefined,
  schedule: (ms: number, fn: () => void) => void,
) {
  void nextTick(() => {
    for (const el of buildZone.value?.querySelectorAll<HTMLElement>('[data-demo-key]') ?? []) {
      const r0 = el.dataset.demoKey ? before.get(el.dataset.demoKey) : undefined
      if (!r0) continue
      const r1 = el.getBoundingClientRect()
      const dx = r0.left - r1.left
      const dy = r0.top - r1.top
      if (!dx && !dy) continue
      el.style.transition = 'none'
      el.style.transform = `translate(${dx}px, ${dy}px)`
      void el.offsetWidth
      el.style.transition = `transform ${ms}ms cubic-bezier(0.22, 1, 0.36, 1)`
      el.style.transform = 'translate(0, 0)'
    }
    schedule(ms + 40, () => {
      for (const el of buildZone.value?.querySelectorAll<HTMLElement>('[data-demo-key]') ?? []) {
        el.style.transition = ''
        el.style.transform = ''
      }
      done?.()
    })
  })
}

/** Ключ плитки демо: слово + номер вхождения (дубли «el el que que»
 *  получают разные ключи, узлы не слипаются) */
function demoKey(w: string, pos: number): string {
  const k = normTile(w)
  let occ = 0
  for (let i = 0; i < pos; i++) {
    if (normTile(demoList.value[i]?.w ?? '') === k) occ++
  }
  return `${k}#${occ}`
}

function check() {
  if (revealed.value || builtWords.value.length === 0) return
  // Продуктивный провал (Kapur; сводный план п.6.2): первая ошибка
  // сборки — шанс попробовать ещё раз. Ошибка уже записана (emit ниже
  // — честная статистика: счётчик ✗, очередь повторения, серии), но
  // эталон НЕ раскрывается: зона сборки краснеет, плитки остаются на
  // месте (можно переставить/вернуть), показывается целевая подсказка
  // конкретной ошибки. Вторая ошибка (или экзамен/поэтапный режим —
  // там попытка одна) — как раньше: эталон + разбор
  if (!isCorrect.value && props.allowRetry && attempts.value === 0 && !props.strict && !staged.value) {
    attempts.value++
    retryWrong.value = true
    recorded.value = true
    clearFlights()
    // Состояние «попробуй ещё раз»: плитки остаются перетаскиваемыми.
    // Страница гасит свайп-«Дальше» на это время — горизонтальный жест
    // над плитками это ПЕРЕСТАНОВКА, а не листание (жалоба пользователя:
    // «переставлю слова в правильном порядке — происходит мгновенный
    // переход на сборку другой фразы»)
    emit('retrying', true)
    emit('answered', false, detectErrorKind())
    return
  }
  const wasRetrying = retryWrong.value
  retryWrong.value = false
  revealed.value = true
  // Вторая попытка завершена — свайп-«Дальше» снова работает
  if (wasRetrying) emit('retrying', false)
  // Похвала-вариации (Полиглот): на верной сборке — испанское
  // междометие вместо одной «¡Correcto!» (см. progress-core); подряд
  // одна и та же не повторяется (память сессии)
  if (isCorrect.value) {
    const fb = useLeadMemory()
    const p = randomPraise(Math.random, fb.lastPraise())
    fb.rememberPraise(p)
    praise.value = p
    scheduleBuiltVoice()
  } else {
    praise.value = ''
  }
  clearFlights()
  startOrderDemo()
  startMissingDemo()
  // Озвучка верной сборки — по переключателю (scheduleBuiltVoice выше).
  // После неудачной первой попытки ответ уже записан (recorded):
  // повторный emit не отправляется — страница не переписывает счётчики
  if (!recorded.value) {
    recorded.value = true
    emit('answered', isCorrect.value, isCorrect.value ? undefined : detectErrorKind())
  }
}

/** Тип ошибки текущей сборки (detectErrorKind): попадает в лог ошибок
 *  progress.errorLog — триггер адаптивных схем концептов. До загрузки
 *  diff-hint (динамический импорт) — 'other' (общий разбор) */
function detectErrorKind(): ErrorKind {
  return (
    diffHintApi.value?.detectErrorKind(builtWords.value, props.answerTiles, props.altAnswers) ??
    'other'
  )
}

// ============================================================
// АВТООЗВУЧКА ВЕРНОЙ СОБРАННОЙ ФРАЗЫ (запрос пользователя: «в
// Конструкторе нет озвучивания верной собранной фразы (через
// 3 секунды) как в других режимах (по переключателю)» — как в
// «Спряжениях», settings.buildAutoVoice, по умолчанию ВКЛ).
// Порядок «звук — пауза — диктор»: звук верного ответа играется
// мгновенно (practice.vue onAnswered → playAnswer), фраза целиком —
// через три секунды: похвала и плитки успевают показаться, фраза —
// дочитаться глазами, потом слышна её интонация. ТАЙМЕР НЕ ПЕРЕЖИВАЕТ
// УПРАЖНЕНИЕ: он гасится при перемонте (onBeforeUnmount) — поэтому
// с включённым автопереходом (2 с) фраза озвучивалась бы УЖЕ ПОСЛЕ
// смены упражнения... нет: задержка подстраивается — с автопереходом
// голос успевает до смены (2 с − 0,5 с запаса), без него — полные
// три секунды. В экзамене (strict) не действует: экзамен измеряет,
// а не учит. Выключена переключателем в меню практики
// ============================================================
const { progress } = useProgress()
const buildAutoVoice = computed(() => progress.value.settings.buildAutoVoice !== false)
const autoNextOn = computed(() => progress.value.settings.autoNext ?? false)
const AUTO_VOICE_DELAY_MS = 500
/** С автопереходом (2 с) — короче: голос ДО смены упражнения, иначе
 *  таймер умирает при перемонте и фраза не звучит вовсе */
const AUTO_VOICE_AUTO_NEXT_MS = 500
let voiceTimer: ReturnType<typeof setTimeout> | null = null

function scheduleBuiltVoice() {
  if (!buildAutoVoice.value || props.strict || !built.value) return
  if (voiceTimer) clearTimeout(voiceTimer)
  voiceTimer = setTimeout(() => {
    voiceTimer = null
    void speakEs(built.value)
  }, autoNextOn.value ? AUTO_VOICE_AUTO_NEXT_MS : AUTO_VOICE_DELAY_MS)
}

/** Целевая подсказка про КОНКРЕТНУЮ ошибку. Сравнивает собранную фразу
 *  с ответом: если ошибка однозначная (пропущен/лишний артикль, lo вместо
 *  le, контракция a+el, форма глагола, порядок слов…) — объясняется
 *  именно это правило. Если ошибок несколько или не то слово — null,
 *  и показывается общий tip шаблона (why/hack). Показывается и в
 *  состоянии «попробуй ещё раз» (до раскрытия эталона) — объяснение
 *  помогает исправить сборку самому (продуктивный провал) */
const focusHint = computed<string | null>(() => {
  if (isCorrect.value) return null
  if (!revealed.value && !retryWrong.value) return null
  return diffHintApi.value?.targetedHint(builtWords.value, props.answerTiles, props.altAnswers) ?? null
})

/** Микро-объяснение шаблона по типу ошибки (errorRules): тип определяет
 *  detectErrorKind по собранной фразе; сначала конкретный вид ошибки
 *  (wrongVerbForm/wrongArticle/wrongOrder), потом общий 'other'. null —
 *  у шаблона нет правила для этой ошибки (остаётся targetedHint/tip) */
const errorKind = computed<ErrorKind | null>(() => {
  if (!revealed.value || isCorrect.value) return null
  return detectErrorKind()
})
const errorRule = computed<string | null>(() => {
  if (!props.errorRules || !errorKind.value) return null
  return props.errorRules[errorKind.value] ?? props.errorRules.other ?? null
})

/** Цветовая линия времени: только при ошибке ФОРМЫ ГЛАГОЛА и когда
 *  у шаблона есть времена (template.tense) — «вот где indefinido на
 *  шкале». После кнопки «Дальше» — появление её не двигает */
const showTimeline = computed<boolean>(() => {
  return !!props.tense?.length && errorKind.value === 'wrongVerbForm'
})

// ============================================================
// «Время вышло» (экзамен): сборка не проверялась — раскрываем ответ
// как неверный БЕЗ собранных плиток (сборка обычно пуста: человек
// не успел). Демо порядка/фантомов не запускаем (нечего показывать),
// зона фидбека показывает «Верный ответ:» целиком. Экзамен-страница
// после этого сама переходит к следующему вопросу
// ============================================================
function revealTimeout() {
  if (revealed.value || recorded.value) return
  revealed.value = true
  recorded.value = true
  praise.value = ''
  clearFlights()
  emit('answered', false)
}

defineExpose({ revealTimeout })

// ============================================================
// Подсказки в скобках («(какой-то)», «(вообще, не сейчас)») — серым обычным
// шрифтом: это служебные метки, а не слова для сборки.
// В обеих темах приглушённый цвет различим, но не спорит с заданием.
// ============================================================
// Fading подсказок (Renkl/Atkinson): на B1/B2 служебные скобки скрыты
const { fade } = useHintFading()
const hintParts = computed(() => splitRuPrompt(fade(props.hint ?? '')))

onBeforeUnmount(() => {
  detachDragListeners()
  window.clearTimeout(suppressClickTimer)
  if (voiceTimer) {
    clearTimeout(voiceTimer)
    voiceTimer = null
  }
  clearFlights()
  clearDemo()
  clearMissing()
})
</script>

<template lang="pug">
.card.bg-base-100.shadow-lg.border.border-base-300.w-full
  .card-body(class="gap-2 sm:gap-3 p-3 sm:p-4")
    //- Подсказка-перевод (задание). Части в скобках — подсказки артикля:
    //- серый нежирный шрифт (span-части), задание — жирным целиком
    .text-center
      h2.text-xl.font-bold.text-base-content(class="sm:text-2xl")
        span(
          v-for="(p, i) in hintParts"
          :key="i"
          :class="p.hint ? 'font-normal text-base-content/50' : ''"
        ) {{ p.text }}

    //- Собранная фраза: зона заранее держит ДВЕ строки плиток.
    //- Расчёт резерва на мобильном: 2 строки × 36px + перенос 4px + паддинг
    //- p-2 (16px) + границы зоны 2px = 94px (на sm+ плитки h-10 → 102px) —
    //- фраза дорастает с 1 строки до 2 без сдвига «Проверить/Дальше»,
    //- карточка не меняет размер.
    //- touch-none на плитках: вертикальное движение пальца — это
    //- перетаскивание, а не прокрутка страницы (тащим в обе стороны).
    //- Ключ = позиция: при перестановке DOM-узлы остаются на местах
    //- (меняется содержимое) — pointer-capture перетаскивания не рвётся.
    //- В ДЕМО порядка (после проверки, перетаскивание выключено) —
    //- ключ = слово+вхождение: узлы ПЕРЕСТАВЛЯЮТСЯ и доезжают FLIP-ом
    //- При «попробуй ещё раз» зона сборки краснеет (слот с ошибкой
    //- подсвечен, плитки на месте — можно переставить) — план п.6.2
    .border.border-dashed.rounded-2xl.p-2.flex.flex-wrap.gap-1.items-center.relative(
      class="bg-base-200/50 min-h-[94px] sm:min-h-[102px]"
      :class="retryWrong ? 'border-error ring-2 ring-error/30' : 'border-base-300'"
      aria-label="Собранная фраза"
      data-swipe-ignore="true"
      ref="buildZone"
    )
      template(v-for="(item, pos) in demoList" :key="demo ? demoKey(item.w, pos) : pos")
        //- Фантом недостающего слова: В ПОТОКЕ зоны сборки, той же
        //- геометрии, что плитка (строка не прыгает), полупрозрачный
        //- с пунктирной обводкой — как окно вставки при перетаскивании.
        //- Появляется и гаснет плавно (opacity-переход в CSS), место
        //- держит с первого кадра
        span.ghost-tile(
          v-if="item.ghost"
          :class="ghostsOn ? 'ghost-tile--on' : ''"
          class="inline-flex select-none items-center h-9 px-2.5 leading-none font-semibold text-base sm:h-10 sm:px-3 sm:text-lg text-base-content/55"
          aria-hidden="true"
        ) {{ item.w }}
        button(
          v-else
          :data-pos="pos"
          :data-demo-key="demo ? demoKey(item.w, pos) : undefined"
          :class="[builtClass(pos), dragPos === pos ? 'relative z-30 shadow-lg ring-2 ring-primary cursor-grabbing' : '']"
          class="touch-none select-none"
          @pointerdown="onBuiltPointerDown($event, pos)"
          @click="onBuiltClick(pos)"
        )
          | {{ item.w }}
      //- Фантом-плитка: окно вставки посреди жеста — пустая
      //- полупрозрачная плитка с пунктирной обводкой показывает,
      //- куда встанет тащащая (до отпускания). absolute — раскладку
      //- плиток не трогает; pointer-events-none — не мешает жесту
      span.drag-ghost(v-if="dragGhost" :style="ghostStyle" aria-hidden="true")
      span(class="text-sm text-base-content/30" v-if="builtWords.length === 0 && !demo") …

    //- Состояние «попробуй ещё раз» (продуктивный провал, план п.6.2):
    //- эталон не раскрывается — вместо него объяснение ошибки и призыв
    //- переставить. Блок ПОСЛЕ зоны сборки и до «Проверить»:
    //- появление не двигает кнопку (как tip-блок после «Дальше»)
    .w-full(v-if="retryWrong")
      .rounded-xl.text-left(class="bg-error/10 p-2 border border-error/30")
        p.text-sm.font-semibold(class="text-error leading-snug")
          AppIcon(name="triangle-alert" class="mr-1.5 inline-block align-[-0.15em]")
          | {{ t('practice.retryTitle') }}
        p.text-sm(class="mt-0.5 leading-snug" v-if="focusHint")
          AppIcon(name="target" class="mr-1.5 inline-block align-[-0.15em]")
          | {{ focusHint }}

    //- Пул плиток. Обычный режим — весь пул сразу. Поэтапный («Слова
    //- по шагам») — только кандидаты ТЕКУЩЕГО шага: верное слово среди
    //- похожих; выбор слова переводит на следующий шаг (набор меняется
    //- целиком). После проверки кнопки остаются на местах, но невидимыми:
    //- контейнер держит точную высоту пула, поэтому «Дальше» стоит ровно
    //- там же, где была «Проверить». min-h-24 страхует фидбек с подписью
    //- «Верный ответ:» и ответом на отдельных строках (до 2 строк текста).
    //- items/content-start: плитки не растягиваются по высоте контейнера
    //- (stretch по умолчанию при h-auto у плитки)
    .relative.min-h-24.flex.flex-wrap.gap-1.justify-center.items-start.content-start(
      ref="poolZone"
    )
      template(v-if="!staged")
        //- Плитки появляются мгновенно: каскад anim-pop при каждом новом
        //- упражнении выглядел как мелькание (запрос пользователя);
        //- собранная фраза и раньше была без анимаций — там перетаскивание
        button(
          v-for="(tile, i) in tiles"
          :key="i"
          :class="poolTileClass(i)"
          :disabled="revealed || selected.includes(i)"
          @click="pick(i)"
        )
          | {{ tile }}
      template(v-else)
        //- Номер шага: сколько слов собрано из скольких — чтобы
        //- пользователь видел, где он во фразе. Строка существует всегда
        //- (когда шага нет — невидимая): её появление/исчезновение не
        //- сдвигает плитки и зону сборки (запрос пользователя)
        p.w-full.text-center.text-xs(
          v-if="!revealed"
          class="text-base-content/50 select-none"
          :class="stagePicked.length < answerTiles.length ? '' : 'invisible'"
        ) {{ t('practice.stagedStep', { n: Math.min(stagePicked.length + 1, answerTiles.length), total: answerTiles.length }) }}
        button(
          v-for="(tile, i) in currentStage"
          :key="stagePicked.length + '-' + i"
          :class="poolTileClass(i, tile)"
          :disabled="revealed"
          @click="pick(i)"
        )
          | {{ tile }}

      //- Результат — поверх места плиток: подпись и сам ответ на
      //- отдельных строках, с pop-анимацией
      .absolute.inset-0.flex.items-center.justify-center(v-if="revealed")
        div.text-center.animate-feedback
          template(v-if="isCorrect")
            p.text-2xl.font-bold.text-success ✓ {{ praise || t('practice.correct') }}
          template(v-else)
            p.text-base.font-semibold.text-error(class="sm:text-lg") ✗ {{ t('practice.answerWas') }}
            p.text-xl.font-bold.text-base-content(class="sm:text-2xl") {{ answerTiles.join(' ') }}

    //- «Послушать целиком» переехало в шапку сессии (рядом с 👍/👎) —
    //- экономит строку на мобильном (см. practice.vue, speakBuilt())

    //- Кнопка: до проверки — «Проверить», после — «Дальше» (на том же месте).
    //- «Проверить»: тёмно-зелёный фон + ЯВНЫЙ белый текст — в обеих темах
    //- контраст ≥ 4.5:1 (без text-white DaisyUI кладёт base-content: на
    //- светлой теме тёмный текст на тёмно-зелёном сливается)
    button.btn.text-lg(
      :class="revealed ? 'btn-primary' : 'bg-green-800 text-white'"
      :disabled="!revealed && builtWords.length === 0"
      @click="revealed ? emit('next') : check()"
    ) {{ revealed ? t('practice.next') : t('practice.check') }}

    //- SRL-мониторинг (Волна 3): честная метка после ВЕРНОГО ответа —
    //- ниже кнопки («Дальше» не сдвигается, как tip-блок), в экзамене
    //- нет. «Догадался» → @guessed в практике: упражнение уйдёт в
    //- очередь повторения сессии (верный ответ с низкой уверенностью —
    //- не закрепление)
    .flex.items-center.justify-center.gap-2(v-if="revealed && isCorrect && !strict && !tagged")
      p.text-xs(class="text-base-content/50") {{ t('srl.tagTitle') }}
      button.btn.btn-ghost.btn-xs(@click="tag(true)") {{ t('srl.knew') }}
      button.btn.btn-ghost.btn-xs(@click="tag(false)") {{ t('srl.guessed') }}

    //- Self-explanation (Chi, план Фазы 4): микровопрос «почему так?» о
    //- СТРУКТУРЕ конструкции — после ВЕРНОЙ сборки на 1-й/3-й/7-й верной
    //- сборке шаблона (selfExplainForPhrase в практике; экзамен не
    //- получает). Один выбор: варианты подсвечиваются, верный — зелёным,
    //- показывается объяснение. ПОСЛЕ кнопки — появление её не двигает;
    //- ответ статистику не пишет — рефлексия, не оценка
    .w-full(v-if="revealed && isCorrect && selfExplain")
      .rounded-xl.text-left(class="bg-info/10 p-2.5 border border-info/30")
        p.text-sm.font-semibold(class="leading-snug")
          AppIcon(name="circle-question-mark" class="mr-1.5 inline-block align-[-0.15em]")
          | {{ t('build.selfExplain') }}
        p.text-sm(class="mt-0.5 leading-snug") {{ selfExplain.q }}
        .flex.flex-col(class="gap-1 mt-1.5")
          button.btn.btn-xs.normal-case.justify-start(
            v-for="(o, i) in selfExplain.options"
            :key="i"
            :class="selfCls(i)"
            :disabled="selfPicked !== null"
            @click="selfPicked = i"
          ) {{ o }}
        p.text-sm(class="mt-1.5 leading-snug" v-if="selfPicked !== null")
          AppIcon(name="lightbulb" class="mr-1.5 inline-block align-[-0.15em]")
          | {{ selfExplain.why }}

    //- Легенда цветного режима: какой цвет что обозначает. Только в
    //- цветном режиме (обычная сборка, не поэтапная) и до проверки —
    //- после проверки плитки перекрашиваются в зелёный/красный фидбека
    .flex.flex-wrap.justify-center(
      v-if="colorOn && !revealed"
      class="gap-x-3 gap-y-0.5 pt-1 w-full text-xs text-base-content/60 select-none"
    )
      span.flex.items-center.gap-1(v-for="c in LEGEND" :key="c.key")
        span.legend-dot(:class="c.cls" aria-hidden="true")
        | {{ t(c.key) }}

    //- Микро-объяснение шаблона по типу ошибки (errorRules, продуктивный
    //- провал): «Здесь нужен estar…», «порядок в gustar…» — правило
    //- конкретного шаблона и конкретной ошибки (detectErrorKind), стоит
    //- ВЫШЕ общей целевой подсказки. Как и tip-блок — после кнопки:
    //- появление не двигает «Дальше»
    .w-full(v-if="errorRule")
      .rounded-xl.text-left(class="bg-secondary/10 p-2 border border-secondary/30")
        p.text-sm(class="leading-snug")
          AppIcon(name="lightbulb" class="mr-1.5 inline-block align-[-0.15em]")
          | {{ errorRule }}

    //- Объяснение ошибки: сначала — целевая подсказка про конкретную
    //- ошибку (🎯 артикль, le/les, предлог, форма глагола…), если она
    //- однозначная; иначе — общий разбор шаблона (почему путают +
    //- лайфхак + пример). Стоит ПОСЛЕ кнопки «Дальше»: появляясь при
    //- неверном ответе, она НЕ сдвигает кнопку вниз — «Дальше» остаётся
    //- ровно там, где была «Проверить» (запрос пользователя:
    //- появляющиеся блоки не должны двигать то, во что целится клик)
    .w-full(v-if="revealed && !isCorrect")
      .rounded-xl.text-left(class="bg-warning/10 p-2 border border-warning/30")
        p.text-sm(class="leading-snug" v-if="focusHint")
          AppIcon(name="target" class="mr-1.5 inline-block align-[-0.15em]")
          | {{ focusHint }}
        template(v-else-if="tip")
          p.text-sm(class="leading-snug")
            AppIcon(name="lightbulb" class="mr-1.5 inline-block align-[-0.15em]")
            | {{ tip.why }}
          p.text-sm(class="mt-0.5 leading-snug")
            AppIcon(name="lightbulb" class="mr-1.5 inline-block align-[-0.15em]")
            | <b>{{ t('practice.tipHack') }}:</b> {{ tip.hack }}
          p.text-sm(class="mt-0.5 leading-snug" v-if="tip.ex")
            AppIcon(name="message-circle" class="mr-1.5 inline-block align-[-0.15em]")
            | <b>{{ t('practice.tipEx') }}:</b> «{{ tip.ex.es }}» — {{ tip.ex.ru }}

    //- Цветовая линия времени (wrongVerbForm + t.tense): подсветка
    //- времён шаблона на шкале — «вот где indefinido». ПОСЛЕ кнопки:
    //- появление не двигает «Дальше»
    TimeLine(
      v-if="showTimeline"
      class="w-full mt-1"
      :highlight="tense"
    )

    //- Адаптивная схема концепта (2 ошибки подряд в шаблоне контрастной
    //- группы — shouldShowConceptSchema, план п.4.3): образ ser/estar,
    //- «фон и точка», «реальный и желаемый мир». После разбора — картинка
    //- догоняет то, что не дошло словами. Панель ПОСЛЕ кнопки — не двигает её
    ConceptSchema(
      v-if="conceptId && revealed && !isCorrect"
      :id="conceptId"
      class="w-full mt-1"
    )

</template>
