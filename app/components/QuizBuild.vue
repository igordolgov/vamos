<script setup lang="ts">
// ============================================================
// QuizBuild.vue — собрать испанскую фразу из плиток-слов.
// После проверки фидбек занимает место пула плиток, а кнопка
// «Проверить» превращается в «Дальше» — ничего не прыгает и
// «Дальше» всегда под большим пальцем, без прокрутки.
//
// Собранные плитки можно ПЕРЕТАСКИВАТЬ до нажатия «Проверить»:
// pointer-события (не HTML5 DnD) — работает и на сенсорном экране,
// и мышью. Плитка живо следует за пальцем (transform 1:1), соседние
// слова плавно «расступаются» (FLIP 200 мс), при отпускании плитка
// с лёгким пружинным доездом встаёт в свой слот. Короткий тап
// по плитке по-прежнему возвращает её в пул.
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
/** Инстанс-номер каждой взятой плитки (параллелен stagePicked):
 *  источник стабильных ключей для живого перетаскивания — узел
 *  плитки не пересоздаётся, когда слова меняются местами */
const stageIds = ref<number[]>([])
let stageSeq = 0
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
    stageIds.value = [...stageIds.value, ++stageSeq]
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
    stageIds.value = stageIds.value.filter((_, i) => i !== pos)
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
//
// Четыре правила надёжного жеста — по итогам эксплуатации на телефоне
// («слово уходит из-под пальца», «после перетаскивания слово остаётся
// висеть на другом слове», «слово вообще исчезает», «плитка тащится
// по всему экрану, а должно в пределах фразы»):
//  (1) плитка живёт ПОД ПАЛЬЦЕМ: смещение считается от точки захвата
//      внутри плитки (grab) относительно БАЗЫ — текущего места
//      раскладки. При коммите перестановки слот плитки сдвигается —
//      база мгновенно пересчитывается (rebaseDrag), transform доезжает
//      к ТОЙ ЖЕ точке пальца: плитка не прыгает и не убегает;
//  (2) плитка не покидает зону сборки: каждый кадр transform
//      ограничивается рамками buildZone — тащить «по всему экрану»
//      невозможно, плитка упирается в пунктирную границу фразы;
//  (3) события жеста ловятся НА WINDOW, а не на плитке: keyed-diff при
//      коммите перемещает DOM-узлы и мобильные браузеры рвут
//      pointer-capture — на window поток событий гарантированно
//      доезжает, pointerup/cancel не теряются никогда;
//  (4) жест завершается во ВСЕХ ветках (pointerup, pointercancel,
//      потеря фокуса окна, размонтирование) — плитка не может
//      остаться «зависшей» сдвинутой или уехать за экран.
// ============================================================
const buildZone = ref<HTMLElement | null>(null)
/** Позиция тащимой плитки в selected — для подсветки (реактивно) */
const dragPos = ref(-1)
/** Нереактивное состояние жеста (обновляется на каждом движении).
 *  el — DOM-узел тащащей плитки: ключи плиток инстансные (builtKeys),
 *  узел при перестановках НЕ пересоздаётся — transform слежения и
 *  захват живут весь жест */
interface DragState {
  pos: number
  pointerId: number
  el: HTMLElement
  moved: boolean
  /** Палец при захвате: порог 8px отличает перетаскивание от тапа */
  startPX: number
  startPY: number
  /** Точка пальца внутри плитки: палец всё время держит ОДНУ И ТУ ЖЕ
   *  точку плитки — плитка не убегает из-под пальца */
  grabX: number
  grabY: number
  /** База — место плитки в раскладке БЕЗ transform. Пересчитывается
   *  при каждом коммите перестановки (rebaseDrag) — в момент
   *  «расступания» соседей плитка не прыгает */
  baseX: number
  baseY: number
  /** Размер плитки (для ограничения рамками зоны) */
  tileW: number
  tileH: number
  /** Рамки зоны сборки в координатах viewport */
  zoneL: number
  zoneT: number
  zoneR: number
  zoneB: number
  /** Последняя позиция пальца — пересчёт transform после коммита */
  lastX: number
  lastY: number
  /** Последний применённый transform (вычитается из rect при rebase:
   *  getBoundingClientRect включает transform — база это «layout») */
  lastTx: number
  lastTy: number
  /** Плитка «поднята» (масштаб 1.06): нужен для поправки клампа */
  lift: boolean
}
/** Масштаб «подъёма» плитки: влияет на геометрию клампа (scale
 *  раздувает rect вокруг центра — сдвиг = w·(s−1)/2 на сторону) */
const LIFT_SCALE = 1.06

let drag: DragState | null = null
/** Кадр непрерывной компенсации: пока жест активен, каждый кадр
 *  applyDragTransform пересчитывает живую базу от свежего rect — плитка
 *  живёт под пальцем даже когда раскладка ползёт БЕЗ событий указателя
 *  (догрузка шрифта, смена слов соседей после коммита, анимации) */
let dragRafId: number | null = null

/** Запустить (однократно) кадровую компенсацию жеста */
function ensureDragRaf() {
  if (dragRafId !== null || typeof requestAnimationFrame !== 'function') return
  dragRafId = requestAnimationFrame(dragFrame)
}

function dragFrame() {
  dragRafId = null
  if (!drag || !drag.moved) return
  applyDragTransform()
  ensureDragRaf()
}

/** Остановить кадровую компенсацию (конец жеста / размонтирование) */
function stopDragRaf() {
  if (dragRafId !== null) {
    cancelAnimationFrame(dragRafId)
    dragRafId = null
  }
}

/** После перетаскивания браузер шлёт click на плитку — подавляем,
 *  чтобы слово не вернулось в пул. Тап (без движения) обрабатывает
 *  сам click — он же работает с клавиатуры (Enter/Space). Если click
 *  после жеста не пришёл вовсе (система съела жест), подавление
 *  снимается по таймеру — «залипший» флаг не съест следующий тап */
let suppressClick = false
let suppressClickTimer = 0

function onBuiltPointerDown(e: PointerEvent, pos: number) {
  if (revealed.value || drag) return
  const el = (e.currentTarget as HTMLElement) ?? null
  if (!el) return
  // Чистый захват: если плитка ещё доезжает FLIP-полётом после тапа
  // (transform хвоста на полпути), мгновенно ставим её в слот — иначе
  // grab-точка пальца считается от СДВИНУТОГО угла, и плитка «уходит»
  settleFlips()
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
    // offsetWidth/Height — layout-размеры без transform/масштаба:
    // rect.width во время каскадной анимации появления (anim-pop)
    // ещё искажён — она давала завышенный кламп
    tileW: el.offsetWidth || r.width,
    tileH: el.offsetHeight || r.height,
    zoneL: z?.left ?? 0,
    zoneT: z?.top ?? 0,
    zoneR: z?.right ?? 0,
    zoneB: z?.bottom ?? 0,
    lastX: e.clientX,
    lastY: e.clientY,
    lastTx: 0,
    lastTy: 0,
    lift: false,
  }
  try {
    el.setPointerCapture(e.pointerId)
  } catch {
    // capture — оптимизация: события жеста в любом случае ловятся на window
  }
  // События жеста — на window (не на плитке): keyed-diff при коммите
  // перемещает DOM-узлы, мобильные браузеры рвут capture — на window
  // поток pointermove/up/cancel гарантированно доезжает
  window.addEventListener('pointermove', onDragMove)
  window.addEventListener('pointerup', onDragEnd)
  window.addEventListener('pointercancel', onDragEnd)
  window.addEventListener('blur', onDragAbort)
}

/** Позиция тащащей плитки: та же точка пальца внутри плитки (grab),
 *  ограниченная рамками зоны сборки — плитка не убегает из-под пальца
 *  и не уезжает «по всему экрану». ГЕОМЕТРИЯ ЖИВАЯ на каждом кадре:
 *  rect и layout-размеры (offsetWidth/Height) читаются заново — база
 *  и фактический масштаб (rect.width / offsetWidth: точен и в середине
 *  scale-анимации подъёма, и после догрузки шрифта, и после любой
 *  переразметки) всегда соответствуют реальному DOM. Без этого
 *  снимки при захвате/коммите устаревали и плитка «уезжала» */
function applyDragTransform() {
  const d = drag
  if (!d) return
  const el = d.el
  const r = el.getBoundingClientRect()
  const wCur = el.offsetWidth || r.width
  const hCur = el.offsetHeight || r.height
  // фактический масштаб и раздувание rect вокруг центра
  const sCur = wCur > 0 && r.width > 0 ? r.width / wCur : 1
  const shiftX = (r.width - wCur) / 2
  const shiftY = (r.height - hCur) / 2
  // живая база: место плитки в раскладке ПРЯМО СЕЙЧАС
  d.baseX = r.left - d.lastTx + shiftX
  d.baseY = r.top - d.lastTy + shiftY
  d.tileW = wCur
  d.tileH = hCur
  let tx = d.lastX - d.grabX * sCur - d.baseX + shiftX
  let ty = d.lastY - d.grabY * sCur - d.baseY + shiftY
  // Пределы зоны сборки: visual left = layout + tx − shift,
  // visual right = layout + tx + (w·s − shift) (незамеренная зона —
  // без ограничения: тестовое окружение с нулевыми rect)
  if (d.zoneR - d.zoneL > 0 && wCur > 0) {
    const min = d.zoneL + shiftX - d.baseX
    const max = d.zoneR - (wCur * sCur - shiftX) - d.baseX
    tx = max >= min ? Math.min(Math.max(tx, min), max) : (min + max) / 2
  }
  if (d.zoneB - d.zoneT > 0 && hCur > 0) {
    const min = d.zoneT + shiftY - d.baseY
    const max = d.zoneB - (hCur * sCur - shiftY) - d.baseY
    ty = max >= min ? Math.min(Math.max(ty, min), max) : (min + max) / 2
  }
  d.lastTx = tx
  d.lastTy = ty
  el.style.transform = `translate(${tx}px, ${ty}px)`
}

function onDragMove(e: PointerEvent) {
  const d = drag
  if (!d || revealed.value || e.pointerId !== d.pointerId) return
  d.lastX = e.clientX
  d.lastY = e.clientY
  if (!d.moved) {
    if (Math.hypot(e.clientX - d.startPX, e.clientY - d.startPY) < 8) return
    d.moved = true
    dragPos.value = d.pos
    // Плитка «поднимается»: масштаб нарастает плавно (отдельное свойство
    // scale — transform остаётся мгновенным для слежки за пальцем),
    // тень и обводка — класс подсветки (dragPos)
    d.lift = !reducedMotion()
    if (d.lift) {
      d.el.style.willChange = 'transform'
      d.el.style.transition = `scale 160ms cubic-bezier(0.22, 1, 0.36, 1)`
      d.el.style.scale = `${LIFT_SCALE}`
    }
    ensureDragRaf()
    buzz(10)
  }
  applyDragTransform()
  reorderAt(e.clientX, e.clientY)
}

/** Тактильный отклик на сенсорных экранах: захват плитки и момент,
 *  когда соседи «расступаются», ощущаются пальцем. Нет API/мотора —
 *  молча пропускаем */
function buzz(ms: number) {
  try {
    navigator.vibrate?.(ms)
  } catch {
    // вибромотор недоступен — не критично
  }
}

/** Поставить тащимую плитку на позицию указателя: ищем плитку под
 *  пальцем и вставляем до/после неё в зависимости от половины.
 *  Позиция коммитится только при переходе через середину соседней
 *  плитки; в момент коммита соседние слова «расступаются» FLIP-ом
 *  (slideBuiltFlip). В поэтапном режиме переставляем строки
 *  stagePicked (вместе с инстанс-номерами stageIds), в обычном —
 *  индексы выбранного */
function reorderAt(x: number, y: number) {
  const d = drag
  if (!d || !buildZone.value) return
  for (const el of buildZone.value.querySelectorAll<HTMLElement>('[data-pos]')) {
    const pos = Number(el.dataset.pos)
    if (pos === d.pos) continue
    const r = el.getBoundingClientRect()
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue
    const hovered = pos > d.pos ? pos - 1 : pos
    const at = x < r.left + r.width / 2 ? hovered : hovered + 1
    if (at === d.pos) return
    // Предыдущие анимации «расступания» мгновенно завершаются — снимки
    // соседей берутся из ЧИСТОЙ раскладки: быстрые движения пальца не
    // накапливают сдвигов, старые таймеры не рвут новые анимации
    settleFlips()
    // Снимки соседей ДО коммита — для FLIP-раздвигания. Снимки ПО
    // ЭЛЕМЕНТАМ (не по слотам): ключи плиток инстансные, узлы
    // переживают перестановку
    const before = captureBuiltRectsByEl()
    const draggedEl = d.el
    const skip = draggedEl
    if (staged.value) {
      const arr = [...stagePicked.value]
      const [tile] = arr.splice(d.pos, 1)
      arr.splice(at, 0, tile!)
      stagePicked.value = arr
      const ids = [...stageIds.value]
      const [id] = ids.splice(d.pos, 1)
      ids.splice(at, 0, id!)
      stageIds.value = ids
    } else {
      const arr = [...selected.value]
      const [tile2] = arr.splice(d.pos, 1)
      arr.splice(at, 0, tile2!)
      selected.value = arr
    }
    d.pos = at
    dragPos.value = at
    buzz(6)
    void nextTick(() => {
      // Плитка остаётся ПОД ПАЛЬЦЕМ: её слот сместился — база
      // пересчитывается, transform мгновенно доезжает к той же точке.
      // Рендер обязан быть применён ДО rebase: CDP доставляет
      // pointermove пачками в одной задаче, и nextTick-колбек мог
      // стартовать при ещё старом DOM — готовность проверяем по
      // data-pos тащащей плитки (обновляется рендером); пока старый —
      // откладываем на следующий кадр (RAF выполняется после layout)
      const rebaseWhenReady = () => {
        if (!drag || drag.el !== draggedEl) return
        // Рендер обязан примениться ДО компенсации: CDP доставляет
        // pointermove пачками в одной задаче, и nextTick-колбек мог
        // стартовать при ещё старом DOM — готовность проверяем по
        // data-pos тащащей плитки (обновляется рендером); пока старый —
        // откладываем на следующий кадр (RAF выполняется после layout)
        if (Number(drag.el.dataset.pos) !== drag.pos) {
          if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(rebaseWhenReady)
          }
          return
        }
        rebaseDrag()
        slideBuiltFlip(before, skip)
        // Перемещение узла keyed-diff'ом может сбросить pointer-capture
        // (Safari) — восстанавливаем: поток событий не рвётся
        if (drag.el.isConnected) {
          try {
            drag.el.setPointerCapture(drag.pointerId)
          } catch {
            // без capture события всё равно доезжают на window
          }
        }
      }
      rebaseWhenReady()
    })
    return
  }
}

function detachDragListeners() {
  window.removeEventListener('pointermove', onDragMove)
  window.removeEventListener('pointerup', onDragEnd)
  window.removeEventListener('pointercancel', onDragEnd)
  window.removeEventListener('blur', onDragAbort)
  stopDragRaf()
}

/** Отпускание (pointerup) и системный перехват (pointercancel):
 *  плитка с пружинным доездом встаёт в свой слот — жест завершён */
function onDragEnd(e: PointerEvent) {
  const d = drag
  if (!d || e.pointerId !== d.pointerId) return
  detachDragListeners()
  drag = null
  dragPos.value = -1
  if (d.moved) {
    suppressClick = true
    window.clearTimeout(suppressClickTimer)
    suppressClickTimer = window.setTimeout(() => {
      suppressClick = false
    }, 350)
    settleDraggedTile(d.el)
    buzz(8)
  }
}

/** Окно потеряло фокус (сворачивание, переключение приложения) —
 *  pointerup может не доехать: жест завершается принудительно,
 *  плитка мгновенно возвращается в слот без «зависания». click после
 *  прерванного жеста подавляется — иначе мёртвый click после
 *  pointercancel/blur удалял слово («слово исчезает после
 *  перетаскивания») */
function onDragAbort() {
  if (!drag) return
  detachDragListeners()
  const el = drag.el
  const moved = drag.moved
  drag = null
  dragPos.value = -1
  el.style.transition = ''
  el.style.transform = ''
  el.style.scale = ''
  el.style.willChange = ''
  if (moved) {
    suppressClick = true
    window.clearTimeout(suppressClickTimer)
    suppressClickTimer = window.setTimeout(() => {
      suppressClick = false
    }, 350)
    buzz(8)
  }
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

/** Инстансные ключи плиток собранной фразы: у каждой ВЗЯТОЙ плитки
 *  свой неизменный ключ (индекс в пуле / инстанс-номер шага). При
 *  перестановке DOM-узлы переживают коммит — тащимая плитка едет за
 *  пальцем одним узлом (transform + pointer-capture не рвётся), а
 *  соседние FLIP-ом «расступаются». В демо порядка рендерятся СЛОВА
 *  (не инстансы) — там остаются ключи «слово+вхождение» (demoKey) */
const builtKeys = computed<string[]>(() =>
  staged.value ? stageIds.value.map((id) => `s${id}`) : selected.value.map((i) => `p${i}`),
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
  // Плитка в полёте видна сразу: полёт делает сама плитка (FLIP),
  // место в раскладке занято с первого кадра
  if (!revealed.value) return `${base} ${posClass(word) || 'word-tile--plain'}`
  if (demo.value) {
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
      el.style.transition = ''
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
    flightTimers.push(
      window.setTimeout(() => {
        el.style.transition = ''
        el.style.transform = ''
      }, 220),
    )
  }
}

/** Снимки плиток собранной фразы ПО ЭЛЕМЕНТАМ: узлы при перестановке
 *  переживают коммит (ключи инстансные) — сопоставление «было/стало»
 *  по ссылке элемента надёжнее слотовых индексов */
function captureBuiltRectsByEl(): Map<HTMLElement, DOMRect> {
  const m = new Map<HTMLElement, DOMRect>()
  for (const el of buildZone.value?.querySelectorAll<HTMLElement>('[data-pos]') ?? []) {
    m.set(el, el.getBoundingClientRect())
  }
  return m
}

/** Раздвигание соседей при перетаскивании (FLIP по элементам): после
 *  коммита перестановки каждая плитка, кроме тащимой (skip), доезжает
 *  из своего старого места в новое — слова плавно «расступаются» под
 *  палец. reduced-motion — сосед сдвигается мгновенно, без анимации */
function slideBuiltFlip(before: Map<HTMLElement, DOMRect>, skip: HTMLElement | null) {
  if (reducedMotion()) return
  for (const [el, r0] of before) {
    if (el === skip || !el.isConnected) continue
    const r1 = el.getBoundingClientRect()
    const dx = r0.left - r1.left
    const dy = r0.top - r1.top
    if (!dx && !dy) continue
    el.style.transition = 'none'
    el.style.transform = `translate(${dx}px, ${dy}px)`
    void el.offsetWidth // фиксация стартовой позиции до включения перехода
    el.style.transition = 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)'
    el.style.transform = 'translate(0, 0)'
    flightTimers.push(
      window.setTimeout(() => {
        el.style.transition = ''
        el.style.transform = ''
      }, 220),
    )
  }
}

/** Мгновенно завершить анимации «расступания» соседей (transform в
 *  ноль): снимки следующего коммита берутся из ЧИСТОЙ раскладки —
 *  при быстром движении пальца несколько перестановок подряд не
 *  накапливают сдвигов, старые таймеры не сбрасывают transform в
 *  середине новой анимации. Тащащая плитка не трогается — её
 *  transform ведёт сама (applyDragTransform) */
function settleFlips() {
  for (const id of flightTimers) window.clearTimeout(id)
  flightTimers = []
  for (const el of buildZone.value?.querySelectorAll<HTMLElement>('[data-pos]') ?? []) {
    if (el === drag?.el) continue
    if (el.style.transform || el.style.transition) {
      el.style.transition = ''
      el.style.transform = ''
    }
  }
}

/** Мгновенная компенсация коммита перестановки: слот тащащей плитки
 *  сместился — applyDragTransform пересчитает живую базу от СВЕЖЕГО
 *  rect и мгновенно доедет transform'ом к ТОЙ ЖЕ точке пальца. Без
 *  этого плитка прыгала бы на ширину соседа в момент коммита — «слово
 *  уходит из-под пальца». Вызывается сразу после отрисовки нового
 *  порядка (rebaseWhenReady) */
function rebaseDrag() {
  if (!drag || !drag.el.isConnected) return
  applyDragTransform()
}

/** Плитка доезжает из-под пальца в свой слот: transform → 0 с лёгким
 *  пружинным перелётом, масштаб обратно в 1. reduced-motion —
 *  мгновенный возврат без анимации */
function settleDraggedTile(el: HTMLElement | null) {
  if (!el) return
  if (reducedMotion()) {
    el.style.transition = ''
    el.style.transform = ''
    el.style.scale = ''
    el.style.willChange = ''
    return
  }
  el.style.transition =
    'transform 220ms cubic-bezier(0.34, 1.4, 0.64, 1), scale 180ms ease-out'
  el.style.transform = 'translate(0px, 0px)'
  el.style.scale = '1'
  flightTimers.push(
    window.setTimeout(() => {
      el.style.transition = ''
      el.style.transform = ''
      el.style.scale = ''
      el.style.willChange = ''
    }, 260),
  )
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
  detachDragListeners()
  stopDragRaf()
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
    // Ключи плиток — ИНСТАНСНЫЕ (builtKeys): при перестановке узел
    // тащимой плитки не пересоздаётся — transform слежения за пальцем
    // и pointer-capture живут весь жест, соседи FLIP-ом расступаются.
    // В ДЕМО порядка (после проверки, перетаскивание выключено) —
    // ключ = слово+вхождение: узлы ПЕРЕСТАВЛЯЮТСЯ и доезжают FLIP-ом
    .border.border-dashed.border-base-300.rounded-2xl.p-2.flex.flex-wrap.gap-1.items-center(
      class="bg-base-200/50 min-h-[94px] sm:min-h-[102px]"
      aria-label="Собранная фраза"
      ref="buildZone"
    )
      button(
        v-for="(w, pos) in demo ? demoWords : builtWords"
        :key="demo ? demoKey(w, pos) : builtKeys[pos]"
        :data-pos="pos"
        :data-demo-key="demo ? demoKey(w, pos) : undefined"
        :class="[builtClass(pos), dragPos === pos ? 'z-30 shadow-lg ring-2 ring-primary' : '']"
        class="touch-none select-none"
        @pointerdown="onBuiltPointerDown($event, pos)"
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

</template>
