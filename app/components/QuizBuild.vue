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
import type { WordTip } from '#shared/data/word-tips'
import { splitRuPrompt } from '#shared/phrases/ru'
import type { PartOfSpeech } from '#shared/types'

// Тяжёлые модули подсказок/словаря — ленивые динамические импорты:
// чанк практики уже грузится движком к моменту первого упражнения,
// а роут-чанк «Практики» остаётся лёгким (не префетчит словарь)
const diffHintApi = ref<Awaited<typeof import('#shared/phrases/diff-hint')> | null>(null)
const practiceApi = ref<Awaited<typeof import('#shared/practice')> | null>(null)
onMounted(() => {
  void import('#shared/phrases/diff-hint').then((m) => (diffHintApi.value = m))
  void import('#shared/practice').then((m) => (practiceApi.value = m))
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
  }>(),
  { colorTiles: true },
)

const emit = defineEmits<{ answered: [correct: boolean]; next: [] }>()

const t = useT()
/** Выбранные плитки: индексы в исходном массиве tiles */
const selected = ref<number[]>([])
const revealed = ref(false)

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
// глагол красный, существительное синее, предлог/артикль серый,
// местоимение янтарное, наречие зелёное (.word-tile--* в main.css).
// Так фраза учит структуре: кто? → что делает? → что/где.
// ============================================================
const POS_COLOR: Partial<Record<PartOfSpeech, string>> = {
  verb: 'verb',
  noun: 'noun',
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
 *  прилагательные, вопросительные, числительные, союзы…) получает
 *  СЕРУЮ обводку .word-tile--none — просьба пользователя: бесцветные
 *  слова стоят в общем нейтральном сером ряду */
function poolTileClass(i: number, tile?: string): string {
  const role = posClass(tile ?? props.tiles[i] ?? '')
  const base = `${TILE} btn-outline word-tile ${role || 'word-tile--none'}`
  if (staged.value) {
    return revealed.value ? `${base} invisible pointer-events-none` : base
  }
  // landingPool: плитка вернулась в пул и невидима, пока летит клон —
  // иначе слово видно дважды (реальная плитка + летящий клон)
  return revealed.value || selected.value.includes(i) || landingPool.value.includes(i)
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
    flyIntoBuilt(src, stagePicked.value.length - 1, tile)
    return
  }
  const src = tileSnapshot(poolTileEl(index))
  selected.value = [...selected.value, index]
  flyIntoBuilt(src, selected.value.length - 1, props.tiles[index] ?? '')
}

function undo(index: number) {
  if (revealed.value) return
  const pos = selected.value.indexOf(index)
  if (pos < 0) return
  const src = tileSnapshot(builtTileEl(pos))
  const before = captureBuiltRects()
  selected.value = selected.value.filter((i) => i !== index)
  flyBackToPool(src, index, props.tiles[index] ?? '', before, pos)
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
// захват; движение дальше 8px — это уже перетаскивание, а не тап.
// Плитка живо переезжает в позицию, над которой палец/курсор
// (до/после плитки — по тому, в какой половине попали). HTML5 DnD
// не годится: на iOS Safari drag-события не срабатывают.
// ============================================================
const buildZone = ref<HTMLElement | null>(null)
/** Позиция тащимой плитки в selected — для подсветки (реактивно) */
const dragPos = ref(-1)
/** Нереактивное состояние жеста (обновляется на каждом движении) */
let drag: { pos: number; startX: number; startY: number; moved: boolean } | null = null
/** После перетаскивания браузер шлёт click на плитку — подавляем,
 *  чтобы слово не вернулось в пул. Тап (без движения) обрабатывает
 *  сам click — он же работает с клавиатуры (Enter/Space) */
let suppressClick = false

function onBuiltPointerDown(e: PointerEvent, pos: number) {
  if (revealed.value) return
  suppressClick = false
  drag = { pos, startX: e.clientX, startY: e.clientY, moved: false }
  try {
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  } catch {
    // без capture (jsdom/старые браузеры) перетаскивание всё равно работает
  }
}

function onBuiltPointerMove(e: PointerEvent) {
  if (!drag || revealed.value) return
  if (!drag.moved) {
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 8) return
    drag.moved = true
    dragPos.value = drag.pos
  }
  reorderAt(e.clientX, e.clientY)
}

/** Поставить тащимую плитку на позицию указателя: ищем плитку под
 *  пальцем и вставляем до/после неё в зависимости от половины.
 *  В поэтапном режиме переставляем строки stagePicked, в обычном —
 *  индексы выбранного */
function reorderAt(x: number, y: number) {
  if (!drag || !buildZone.value) return
  for (const el of buildZone.value.querySelectorAll<HTMLElement>('[data-pos]')) {
    const pos = Number(el.dataset.pos)
    if (pos === drag.pos) continue
    const r = el.getBoundingClientRect()
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue
    const hovered = pos > drag.pos ? pos - 1 : pos
    const at = x < r.left + r.width / 2 ? hovered : hovered + 1
    if (staged.value) {
      const arr = [...stagePicked.value]
      const [tile] = arr.splice(drag.pos, 1)
      arr.splice(at, 0, tile!)
      stagePicked.value = arr
      drag.pos = at
      dragPos.value = at
      return
    }
    const arr = [...selected.value]
    const [tile2] = arr.splice(drag.pos, 1)
    arr.splice(at, 0, tile2!)
    selected.value = arr
    drag.pos = at
    dragPos.value = at
    return
  }
}

function onBuiltPointerUp() {
  if (drag?.moved) suppressClick = true
  drag = null
  dragPos.value = -1
}

function onBuiltPointerCancel() {
  drag = null
  dragPos.value = -1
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
  const word = (demo.value ? demoWords.value : builtWords.value)[pos] ?? ''
  const base = `${TILE} word-tile`
  // Плитка в полёте: место занято (раскладка финальная с первого кадра),
  // сама плитка появляется в момент прилёта клона
  const hidden = landingBuilt.value.includes(pos) ? ' invisible pointer-events-none' : ''
  if (!revealed.value) return `${base} ${posClass(word) || 'word-tile--plain'}${hidden}`
  if (demo.value) {
    // Демо порядка: на верных позициях зелёный, на неверных красный;
    // после перестановки (фаза right) — всё зелёное
    const ok =
      demoPhase.value === 'right' ||
      word.toLowerCase() === (demoTarget.value[pos] ?? '').toLowerCase()
    return `${base} ${ok ? 'btn-success' : 'btn-error'}${hidden}`
  }
  const ref = matchedTiles.value ?? props.answerTiles
  const expected = ref[pos]?.toLowerCase()
  return `${base} ${word.toLowerCase() === expected ? 'btn-success' : 'btn-error'}${hidden}`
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
// перелетает — клон плитки (ghost) плывёт от исходного места к
// целевому, реальная плитка появляется в момент прилёта (до того
// она стоит на месте, но невидима — раскладка финальная с первого
// кадра, ничего не прыгает). Обратный полёт — из строки сборки в
// свой пустой слот пула. Только transform (композитор) — раскладка
// не пересчитывается. prefers-reduced-motion и нулевые rect
// (скрытый экран/тестовое окружение) — без полёта, плитка
// появляется сразу.
// ============================================================
interface Ghost {
  id: number
  text: string
  cls: string
  x: number
  y: number
  w: number
  h: number
  dx: number
  dy: number
  moving: boolean
  builtPos: number // позиция собранной фразы, скрытая до прилёта (-1)
  poolIdx: number // индекс плитки пула, скрытой до прилёта (-1)
}

const FLIGHT_MS = 260
const ghosts = ref<Ghost[]>([])
let ghostSeq = 0
let flightTimers: number[] = []
/** Позиции собранной фразы, чьи плитки скрыты до прилёта клона */
const landingBuilt = ref<number[]>([])
/** Индексы пула, чьи плитки скрыты до прилёта клона (возврат слова) */
const landingPool = ref<number[]>([])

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

function clearFlights() {
  for (const id of flightTimers) window.clearTimeout(id)
  flightTimers = []
  ghosts.value = []
  landingBuilt.value = []
  landingPool.value = []
}

/** Снимок плитки ДО коммита состояния: rect и класс (после коммита
 *  Vue перекрасит/скроет исходную плитку — клон обязан выглядеть так,
 *  как она выглядела в момент тапа, и лететь из её настоящей позиции) */
interface TileSnapshot {
  rect: DOMRect
  cls: string
}

function tileSnapshot(el: HTMLElement | null): TileSnapshot | null {
  if (!el) return null
  return { rect: el.getBoundingClientRect(), cls: el.className }
}

/** Клон плитки: стартует на месте исходной (снимок до коммита),
 *  доезжает сдвигом (translate) до целевого слота. false — полёт
 *  невозможен (нулевые rect) */
function spawnGhost(
  from: TileSnapshot | null,
  to: HTMLElement | null,
  text: string,
  land: { builtPos?: number; poolIdx?: number },
): boolean {
  if (!from || !from.rect.width) return false
  const r0 = from.rect
  const r1 = to?.getBoundingClientRect()
  if (!r1 || !r1.width) return false
  // Класс клона — класс исходной плитки без анимации появления
  // (anim-pop перебивал бы полётный transform) и без скрытия
  const cls = from.cls
    .replace(/\b(?:anim-pop|invisible|pointer-events-none)\b/g, '')
    .trim()
  const g: Ghost = {
    id: ++ghostSeq,
    text,
    cls,
    x: r0.left,
    y: r0.top,
    w: r0.width,
    h: r0.height,
    dx: r1.left - r0.left,
    dy: r1.top - r0.top,
    moving: false,
    builtPos: land.builtPos ?? -1,
    poolIdx: land.poolIdx ?? -1,
  }
  ghosts.value = [...ghosts.value, g]
  // Двойной rAF: сначала отрисовка стартовой позиции, потом включение
  // перехода — иначе transform применяется без анимации; таймер —
  // страховка на случай, когда rAF не приходит (фоновая вкладка)
  requestAnimationFrame(() => requestAnimationFrame(() => (g.moving = true)))
  flightTimers.push(window.setTimeout(() => (g.moving = true), 80))
  flightTimers.push(window.setTimeout(() => endGhost(g.id), FLIGHT_MS + 60))
  return true
}

function endGhost(id: number) {
  const g = ghosts.value.find((x) => x.id === id)
  ghosts.value = ghosts.value.filter((x) => x.id !== id)
  if (!g) return
  if (g.builtPos >= 0) landingBuilt.value = landingBuilt.value.filter((p) => p !== g.builtPos)
  if (g.poolIdx >= 0) landingPool.value = landingPool.value.filter((p) => p !== g.poolIdx)
}

function ghostStyle(g: Ghost): Record<string, string> {
  return {
    left: `${g.x}px`,
    top: `${g.y}px`,
    width: `${g.w}px`,
    height: `${g.h}px`,
    transform: g.moving ? `translate(${g.dx}px, ${g.dy}px)` : 'translate(0, 0)',
  }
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

/** Полёт плитки ИЗ пула В собранную фразу (снимок — до коммита) */
function flyIntoBuilt(src: TileSnapshot | null, pos: number, text: string) {
  if (revealed.value || reducedMotion()) return
  const before = captureBuiltRects()
  landingBuilt.value = [...landingBuilt.value, pos]
  void nextTick(() => {
    slideBuiltAfter(before, null)
    const ok = spawnGhost(src, builtTileEl(pos), text, { builtPos: pos })
    if (!ok) landingBuilt.value = landingBuilt.value.filter((p) => p !== pos)
  })
}

/** Полёт плитки ИЗ собранной фразы В пул (к своему пустому слоту;
 *  снимок — до коммита) */
function flyBackToPool(
  src: TileSnapshot | null,
  poolIdx: number,
  text: string,
  before: Map<number, DOMRect>,
  removedPos: number,
) {
  if (reducedMotion()) return
  landingPool.value = [...landingPool.value, poolIdx]
  void nextTick(() => {
    slideBuiltAfter(before, removedPos)
    const ok = spawnGhost(src, poolTileEl(poolIdx), text, { poolIdx })
    if (!ok) landingPool.value = landingPool.value.filter((p) => p !== poolIdx)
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
    demoSchedule(ms + 40, () => {
      for (const el of buildZone.value?.querySelectorAll<HTMLElement>('[data-demo-key]') ?? []) {
        el.style.transition = ''
        el.style.transform = ''
      }
      done()
    })
  })
}

/** Ключ плитки демо: слово + номер вхождения (дубли «el el que que»
 *  получают разные ключи, узлы не слипаются) */
function demoKey(w: string, pos: number): string {
  const k = w.toLowerCase()
  let occ = 0
  for (let i = 0; i < pos; i++) {
    if ((demoWords.value[i] ?? '').toLowerCase() === k) occ++
  }
  return `${k}#${occ}`
}

function check() {
  if (revealed.value || builtWords.value.length === 0) return
  revealed.value = true
  clearFlights()
  startOrderDemo()
  // Без автоматической озвучки после ответа — только ручные кнопки 🔊
  emit('answered', isCorrect.value)
}

/** Целевая подсказка про КОНКРЕТНУЮ ошибку. Сравнивает собранную фразу
 *  с ответом: если ошибка однозначная (пропущен/лишний артикль, lo вместо
 *  le, контракция a+el, форма глагола, порядок слов…) — объясняется
 *  именно это правило. Если ошибок несколько или не то слово — null,
 *  и показывается общий tip шаблона (why/hack). */
const focusHint = computed<string | null>(() => {
  if (!revealed.value || isCorrect.value) return null
  return diffHintApi.value?.targetedHint(builtWords.value, props.answerTiles, props.altAnswers) ?? null
})

// ============================================================
// Подсказки в скобках («(какой-то)», «(вообще, не сейчас)») — серым обычным
// шрифтом: это служебные метки, а не слова для сборки.
// В обеих темах приглушённый цвет различим, но не спорит с заданием.
// ============================================================
const hintParts = computed(() => splitRuPrompt(props.hint ?? ''))

onBeforeUnmount(() => {
  clearFlights()
  clearDemo()
})
</script>

<template lang="pug">
.card.bg-base-100.shadow-lg.border.border-base-300.w-full
  .card-body(class="gap-2 sm:gap-3 p-3 sm:p-4")
    // Подсказка-перевод (задание). Части в скобках — подсказки артикля:
    // серый нежирный шрифт (span-части), задание — жирным целиком
    .text-center
      h2.text-xl.font-bold.text-base-content(class="sm:text-2xl")
        span(
          v-for="(p, i) in hintParts"
          :key="i"
          :class="p.hint ? 'font-normal text-base-content/50' : ''"
        ) {{ p.text }}

    // Собранная фраза: зона заранее держит ДВЕ строки плиток.
    // Расчёт резерва на мобильном: 2 строки × 36px + перенос 4px + паддинг
    // p-2 (16px) + границы зоны 2px = 94px (на sm+ плитки h-10 → 102px) —
    // фраза дорастает с 1 строки до 2 без сдвига «Проверить/Дальше»,
    // карточка не меняет размер.
    // touch-none на плитках: вертикальное движение пальца — это
    // перетаскивание, а не прокрутка страницы (тащим в обе стороны).
    // Ключ = позиция: при перестановке DOM-узлы остаются на местах
    // (меняется содержимое) — pointer-capture перетаскивания не рвётся.
    // В ДЕМО порядка (после проверки, перетаскивание выключено) —
    // ключ = слово+вхождение: узлы ПЕРЕСТАВЛЯЮТСЯ и доезжают FLIP-ом
    .border.border-dashed.border-base-300.rounded-2xl.p-2.flex.flex-wrap.gap-1.items-center(
      class="bg-base-200/50 min-h-[94px] sm:min-h-[102px]"
      aria-label="Собранная фраза"
      ref="buildZone"
    )
      button(
        v-for="(w, pos) in demo ? demoWords : builtWords"
        :key="demo ? demoKey(w, pos) : pos"
        :data-pos="pos"
        :data-demo-key="demo ? demoKey(w, pos) : undefined"
        :class="[builtClass(pos), dragPos === pos ? 'opacity-50 ring-2 ring-primary' : '']"
        class="touch-none select-none"
        @pointerdown="onBuiltPointerDown($event, pos)"
        @pointermove="onBuiltPointerMove"
        @pointerup="onBuiltPointerUp"
        @pointercancel="onBuiltPointerCancel"
        @click="onBuiltClick(pos)"
      )
        | {{ w }}
      span(class="text-sm text-base-content/30" v-if="builtWords.length === 0 && !demo") …

    // Пул плиток. Обычный режим — весь пул сразу. Поэтапный («Слова
    // по шагам») — только кандидаты ТЕКУЩЕГО шага: верное слово среди
    // похожих; выбор слова переводит на следующий шаг (набор меняется
    // целиком). После проверки кнопки остаются на местах, но невидимыми:
    // контейнер держит точную высоту пула, поэтому «Дальше» стоит ровно
    // там же, где была «Проверить». min-h-24 страхует фидбек с подписью
    // «Верный ответ:» и ответом на отдельных строках (до 2 строк текста).
    // items/content-start: плитки не растягиваются по высоте контейнера
    // (stretch по умолчанию при h-auto у плитки)
    .relative.min-h-24.flex.flex-wrap.gap-1.justify-center.items-start.content-start(
      ref="poolZone"
    )
      template(v-if="!staged")
        // Плитки «выпрыгивают» каскадом при новом упражнении;
        // собранная фраза без анимаций — там перетаскивание
        button.anim-pop(
          v-for="(tile, i) in tiles"
          :key="i"
          :style="{ '--anim-i': Math.min(i, 8) }"
          :class="poolTileClass(i)"
          :disabled="revealed || selected.includes(i)"
          @click="pick(i)"
        )
          | {{ tile }}
      template(v-else)
        // Номер шага: сколько слов собрано из скольких — чтобы
        // пользователь видел, где он во фразе. Когда фраза собрана
        // целиком, шага «лишнего» нет — индикатор прячется
        p.w-full.text-center.text-xs(
          v-if="!revealed && stagePicked.length < answerTiles.length"
          class="text-base-content/50 select-none"
        ) {{ t('practice.stagedStep', { n: stagePicked.length + 1, total: answerTiles.length }) }}
        button.anim-pop(
          v-for="(tile, i) in currentStage"
          :key="stagePicked.length + '-' + i"
          :style="{ '--anim-i': Math.min(i, 8) }"
          :class="poolTileClass(i, tile)"
          :disabled="revealed"
          @click="pick(i)"
        )
          | {{ tile }}

      // Результат — поверх места плиток: подпись и сам ответ на
      // отдельных строках, с pop-анимацией
      .absolute.inset-0.flex.items-center.justify-center(v-if="revealed")
        div.text-center.animate-feedback
          template(v-if="isCorrect")
            p.text-2xl.font-bold.text-success ✓ {{ t('practice.correct') }}
          template(v-else)
            p.text-base.font-semibold.text-error(class="sm:text-lg") ✗ {{ t('practice.answerWas') }}
            p.text-xl.font-bold.text-base-content(class="sm:text-2xl") {{ answerTiles.join(' ') }}

    // «Послушать целиком» переехало в шапку сессии (рядом с 👍/👎) —
    // экономит строку на мобильном (см. practice.vue, speakBuilt())

    // Объяснение ошибки: сначала — целевая подсказка про конкретную
    // ошибку (🎯 артикль, le/les, предлог, форма глагола…), если она
    // однозначная; иначе — общий разбор шаблона (почему путают +
    // лайфхак + пример)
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

    // Кнопка: до проверки — «Проверить», после — «Дальше» (на том же месте).
    // «Проверить»: тёмно-зелёный фон + ЯВНЫЙ белый текст — в обеих темах
    // контраст ≥ 4.5:1 (без text-white DaisyUI кладёт base-content: на
    // светлой теме тёмный текст на тёмно-зелёном сливается)
    button.btn.text-lg(
      :class="revealed ? 'btn-primary' : 'bg-green-800 text-white'"
      :disabled="!revealed && builtWords.length === 0"
      @click="revealed ? emit('next') : check()"
    ) {{ revealed ? t('practice.next') : t('practice.check') }}

    // Легенда цветного режима: какой цвет что обозначает. Только в
    // цветном режиме (обычная сборка, не поэтапная) и до проверки —
    // после проверки плитки перекрашиваются в зелёный/красный фидбека
    .flex.flex-wrap.justify-center(
      v-if="colorOn && !revealed"
      class="gap-x-3 gap-y-0.5 pt-1 w-full text-xs text-base-content/60 select-none"
    )
      span.flex.items-center.gap-1(v-for="c in LEGEND" :key="c.key")
        span.legend-dot(:class="c.cls" aria-hidden="true")
        | {{ t(c.key) }}

  // Клоны плиток в полёте (перелёт пул ↔ строка сборки): fixed поверх
  // всего, только transform — композитор, раскладку не трогает.
  // pointer-events:none — клики проходят сквозь клон
  template(v-if="ghosts.length")
    span.tile-ghost(
      v-for="g in ghosts"
      :key="g.id"
      :class="g.cls"
      :style="ghostStyle(g)"
      aria-hidden="true"
    ) {{ g.text }}
</template>
