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
import { computed, onMounted, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { useSpeechRecognition } from '~/composables/useSpeechRecognition'
import type { WordTip } from '#shared/data/word-tips'
import { splitRuPrompt } from '#shared/phrases/ru'
import { spokenMatchesAnswer, spokenCompare, type SpokenCompareResult } from '#shared/speech'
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

const emit = defineEmits<{ answered: [correct: boolean]; next: []; spoken: [] }>()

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
  return revealed.value || selected.value.includes(i)
    ? `${base} invisible pointer-events-none`
    : base
}

function pick(index: number) {
  if (revealed.value) return
  if (staged.value) {
    const tile = currentStage.value[index]
    if (tile === undefined) return
    stagePicked.value = [...stagePicked.value, tile]
    return
  }
  selected.value = [...selected.value, index]
}

function undo(index: number) {
  if (revealed.value) return
  selected.value = selected.value.filter((i) => i !== index)
}

/** Убрать слово из собранной фразы по позиции. В поэтапном режиме это
 *  шаг назад: currentStage пересчитается от длины stagePicked — набор
 *  кандидатов предыдущего шага вернётся тем же (этапы предвычислены) */
function undoPos(pos: number) {
  if (revealed.value) return
  if (staged.value) {
    stagePicked.value = stagePicked.value.filter((_, i) => i !== pos)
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

/** Собранная фраза: слова по позициям — в обоих режимах. Голосовой
 *  приём подменяет сборку: показываем совпавший ответ плитками */
const builtWords = computed<string[]>(() =>
  spokenBuilt.value
    ?? (staged.value ? stagePicked.value : selected.value.map((i) => props.tiles[i]!)),
)

/** Собранная фраза (строкой) */
const built = computed(() => builtWords.value.join(' '))

// ============================================================
// Речь: сказать фразу вслух вместо сборки (Web Speech API).
// Произнесённая фраза сверяется с ответом (и alt-вариантами) мягко:
// без диакритики/пунктуации, ± местоимение-подлежащее, одна ошибка
// в слове от 5 букв. Совпало — фраза принята (Correcto, плитки
// зелёные); НЕ совпало — показываем, что услышали, БЕЗ штрафа:
// можно повторить или собрать плитками как обычно. Ошибки (нет
// доступа к микрофону, тишина, нет сети) — объясняем строкой.
// В поэтапном режиме микрофона нет: там свой пошаговый сценарий.
// ============================================================
const heard = ref<string | null>(null)
/** Принятая голосом фраза (токены совпавшего ответа) */
const spokenBuilt = ref<string[] | null>(null)
const {
  supported: speechSupported,
  listening: speechListening,
  interim: speechInterim,
  failed: speechFailed,
  start: speechStart,
  stop: speechStop,
} = useSpeechRecognition({
  lang: 'es-MX',
  fallbackLang: 'es-ES',
  onFinal: (text) => acceptSpoken(text),
})

function toggleSpeech() {
  if (speechListening.value) {
    speechStop()
    return
  }
  heard.value = null
  heardCompare.value = null
  speechStart()
}

function retrySpeech() {
  heard.value = null
  heardCompare.value = null
  speechStart()
}

/** Подсветка слов в панели «Распознано»: что услышали по словам
 *  (зелёные — совпали, красные — нет, «+…» — лишние) — видно,
 *  ЧТО распозналось не так, а не только «не совпало» */
const heardCompare = ref<SpokenCompareResult | null>(null)

/** Принять произнесённую фразу: совпала с ответом/альтернативой —
 *  показываем её плитками (зелёная подсветка фидбека), как будто
 *  собрали вручную; иначе панель «Распознано» без штрафа */
function acceptSpoken(text: string) {
  heard.value = text
  heardCompare.value = null
  if (revealed.value) return
  const matched = spokenMatchesAnswer(
    text,
    [props.answerTiles.join(' '), ...(props.altAnswers ?? [])],
  )
  if (!matched) {
    heardCompare.value = spokenCompare(
      text,
      [props.answerTiles.join(' '), ...(props.altAnswers ?? [])],
    )
    return
  }
  spokenBuilt.value = matched.split(' ')
  // «Сказано вслух»: событие ДО answered — счётчик произнесений
  // должен попасть в прогресс до оценки достижений в applyAnswer
  emit('spoken')
  revealed.value = true
  emit('answered', true)
}

/** Класс плитки в собранной фразе (та же пилюля): до проверки —
 *  цвет по роли слова (глагол красный, сущ. синее…); слова без
 *  роли (прилагательные, числительные, вопросительные) — нейтрально
 *  серые (.word-tile--plain), а не терракотовый btn-primary;
 *  после проверки — подсветка позиций: зелёная плитка стоит на своём
 *  месте, красная — не на своём. Сверка — с ЭТАЛОНОМ, КОТОРЫЙ
 *  СОВПАЛ (matchedTiles): принятый без местоимения «Busco teléfono»
 *  не красит плитки красным при «Correcto» (жалоба пользователя) */
function builtClass(pos: number): string {
  const word = builtWords.value[pos] ?? ''
  const base = `${TILE} word-tile`
  if (!revealed.value) return `${base} ${posClass(word) || 'word-tile--plain'}`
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

function check() {
  if (revealed.value || builtWords.value.length === 0) return
  revealed.value = true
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
// Подсказки в скобках («(тот самый)», «(какой-то)») — серым обычным
// шрифтом: это служебные метки артикля, а не слова для сборки.
// В обеих темах приглушённый цвет различим, но не спорит с заданием.
// ============================================================
const hintParts = computed(() => splitRuPrompt(props.hint ?? ''))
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
    // (меняется содержимое) — pointer-capture перетаскивания не рвётся
    .border.border-dashed.border-base-300.rounded-2xl.p-2.flex.flex-wrap.gap-1.items-center(
      class="bg-base-200/50 min-h-[94px] sm:min-h-[102px]"
      aria-label="Собранная фраза"
      ref="buildZone"
    )
      button(
        v-for="(w, pos) in builtWords"
        :key="pos"
        :data-pos="pos"
        :class="[builtClass(pos), dragPos === pos ? 'opacity-50 ring-2 ring-primary' : '']"
        class="touch-none select-none"
        @pointerdown="onBuiltPointerDown($event, pos)"
        @pointermove="onBuiltPointerMove"
        @pointerup="onBuiltPointerUp"
        @pointercancel="onBuiltPointerCancel"
        @click="onBuiltClick(pos)"
      )
        | {{ w }}
      span(class="text-sm text-base-content/30" v-if="builtWords.length === 0") …

    // Сказать фразу вслух (Web Speech API: Chrome/Edge/Safari; Firefox —
    // кнопки нет вовсе). После проверки строка невидима, но держит
    // место — фидбек и «Дальше» не прыгают. В поэтапном режиме
    // микрофона нет: там свой пошаговый сценарий.
    .w-full(v-if="speechSupported && !staged" :class="revealed ? 'invisible' : ''")
      .flex.flex-wrap.items-center.justify-center.gap-2(class="mt-0.5")
        button.btn.btn-sm(
          :class="speechListening ? 'btn-error text-white' : 'btn-outline'"
          @click="toggleSpeech()"
        )
          AppIcon(:name="speechListening ? 'square' : 'mic'" class="mr-1")
          | {{ speechListening ? t('practice.micStop') : t('practice.micSay') }}
        span.text-xs(v-if="speechListening" class="text-base-content/50")
          | {{ t('practice.micListening') }} {{ speechInterim }}
      // Распознано, но не совпало с ответом: БЕЗ штрафа — повторить
      // или собрать плитками как обычно; подсветка слов показывает,
      // что распозналось верно, а что нет; ошибки доступа/сети/тишины
      // объясняем строкой
      .rounded-xl.text-center(v-if="speechFailed === 'denied'" class="bg-warning/10 p-2 border border-warning/30 mt-1")
        p.text-sm {{ t('practice.micUnavailable') }}
      .rounded-xl.text-center(v-else-if="speechFailed === 'nospeech'" class="bg-warning/10 p-2 border border-warning/30 mt-1")
        p.text-sm {{ t('practice.micNoSpeech') }}
      .rounded-xl.text-center(v-else-if="speechFailed === 'network'" class="bg-warning/10 p-2 border border-warning/30 mt-1")
        p.text-sm {{ t('practice.micNetwork') }}
      .rounded-xl.text-center(v-else-if="heard" class="bg-info/10 p-2 border border-info/30 mt-1")
        p.text-sm {{ t('practice.micHeard') }} «{{ heard }}» — {{ t('practice.micNotAnswer') }}
        .flex.flex-wrap.justify-center.gap-x-1.mt-1(v-if="heardCompare")
          span.text-sm.font-bold(
            v-for="(w, i) in heardCompare.words"
            :key="i"
            :class="w.ok ? 'text-success' : 'text-error line-through'"
          ) {{ w.word }}
          span.text-sm.font-medium.text-base-content/50(
            v-for="(x, i) in heardCompare.extra"
            :key="'x' + i"
          ) +{{ x }}
        p.text-xs.mt-1(class="text-base-content/50") {{ t('practice.sayWordsHint') }}
        button.btn.btn-xs.btn-outline.mt-1(@click="retrySpeech()") {{ t('practice.micRetry') }}

    // Пул плиток. Обычный режим — весь пул сразу. Поэтапный («Слова
    // по шагам») — только кандидаты ТЕКУЩЕГО шага: верное слово среди
    // похожих; выбор слова переводит на следующий шаг (набор меняется
    // целиком). После проверки кнопки остаются на местах, но невидимыми:
    // контейнер держит точную высоту пула, поэтому «Дальше» стоит ровно
    // там же, где была «Проверить». min-h-24 страхует фидбек с подписью
    // «Верный ответ:» и ответом на отдельных строках (до 2 строк текста).
    // items/content-start: плитки не растягиваются по высоте контейнера
    // (stretch по умолчанию при h-auto у плитки)
    .relative.min-h-24.flex.flex-wrap.gap-1.justify-center.items-start.content-start
      template(v-if="!staged")
        button(
          v-for="(tile, i) in tiles"
          :key="i"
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
        button(
          v-for="(tile, i) in currentStage"
          :key="stagePicked.length + '-' + i"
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
