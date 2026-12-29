<script setup lang="ts">
// ============================================================
// PhraseConstructor.vue — «Конструктор фраз» (ТЗ v2.0):
// роутинг экранов 1–3. Тип предложения → шаблон → готовая
// случайная фраза из выученных слов; кнопка «Случайная сборка»
// пересобирает фразу того же шаблона. Палитры слов нет —
// пользователь наблюдает паттерн в разных лексических вариациях.
//
// Объединение вкладок (запрос пользователя: «объединим первые
// две вкладки в одну … и назовём это "Конструктор"»): бывшая
// вкладка «Все» растворена в потоке конструктора — выбор варианта
// даёт плитка типа (экран 1), выбор группы — фильтр на экране 2,
// просмотр всех фраз шаблона — список с пагинацией на экране 3
// под случайной фразой.
//
// Состояние хранит буферы недавних фраз (3) и слов (15):
// генератор никогда не показывает одну и ту же фразу дважды
// подряд и предпочитает свежие слова. Смена типа/шаблона
// сбрасывает буферы (ТЗ п. 13).
// ============================================================
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useT, useLocale } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { knownSet } from '#shared/progress-core'
import { unlockKeys } from '#shared/stats'
import {
  constructorPools,
  countOfKind,
  emptyBuffers,
  firstTypeOf,
  generateRandomPhrase,
  generateWorkedExample,
  goalPool,
  isoDayKey,
  isoWeekKey,
  phraseOfTheDay,
  pickMixTemplate,
  taskProgressOf,
  TASK_DONE_OK,
  templateFunction,
  templateLock,
  templateSituation,
  templateOfWeek,
  functionsOf,
  CONSTRUCTOR_HIDDEN_IDS,
  kindForType,
  templateHasType,
  pushRecent,
  type ConstructorTile,
  type ConstructorType,
  type GeneratedPhrase,
  type RecentBuffers,
  type TemplateLock,
} from '#shared/phrases/constructor'
// Прогресс шаблонов — уровни 1–3 (точки на плитках) и освоение:
// агрегат по progress.phrases (лёгкий модуль без словаря)
import { templateProgressOf } from '#shared/phrases/review'
import { enumerateTemplate } from '#shared/phrases/engine'
import { allTemplates } from '#shared/phrases/templates'
import type { Template, PhraseFunctionId, PhraseSituationId } from '#shared/phrases/schema'
import { PHRASE_SITUATIONS, PHRASE_TASKS } from '#shared/phrases/schema'
import type { LevelId } from '#shared/data/lessons'
import SentenceTypeTiles from './SentenceTypeTiles.vue'
import TemplateTiles from './TemplateTiles.vue'
import TemplateTitle from './TemplateTitle.vue'
import GeneratedPhraseView from './GeneratedPhraseView.vue'
import GoalTiles from './GoalTiles.vue'
import GoalBuild from './GoalBuild.vue'
import PhraseRow from './PhraseRow.vue'
import UnlockKeyCard from './UnlockKeyCard.vue'
import EmptyState from './EmptyState.vue'

const t = useT()
const locale = useLocale()
const { progress, progressReady, ensureLoaded } = useProgress()
onMounted(() => {
  void ensureLoaded()
})

const known = computed(() => knownSet(progress.value))
const level = computed<LevelId>(() => (progress.value.settings.level ?? 'a1') as LevelId)

// Экраны: 1 — тип предложения, 2 — шаблон, 3 — фраза;
// goal — карта целей «Собери сам по цели», goalBuild — дрилл цели
const step = ref<'type' | 'template' | 'phrase' | 'goal' | 'goalBuild'>('type')
const type = ref<ConstructorType>('statement')
const template = ref<Template | null>(null)
const phrase = ref<GeneratedPhrase | null>(null)
// Цель дрилла «Собери сам по цели» (план Фаза 4)
const goalTpl = ref<Template | null>(null)
// Буферы недавних фраз/слов — защита от повторов (ТЗ п. 8.4)
const recent = reactive<RecentBuffers>(emptyBuffers())
// Шаблоны, чей worked-пример уже показан в этой сессии (fading: первый
// показ — разобранный пример, дальше — случайные сборки)
const guidedShown = ref(new Set<string>())

// Пулы шаблонов по типам (фильтры: уровень, выученные слова,
// собираемость). Пока прогресс не загружен — пустые пулы (скелетон)
const pools = computed(() =>
  progressReady.value
    ? constructorPools(level.value, known.value)
    : { statement: [], question: [], negative: [] },
)

const counts = computed<Record<ConstructorType, number>>(() => ({
  statement: pools.value.statement.length,
  question: pools.value.question.length,
  negative: pools.value.negative.length,
}))

// Плитки шаблонов текущего типа: счётчик фраз выбранного типа.
// Название плитки — грамотная формула шаблона template.title
// пилюлями (TemplateTitle); kindForType непуст для шаблонов пула (прошли templateHasType)
const tiles = computed<ConstructorTile[]>(() =>
  pools.value[type.value].map((tpl) => ({
    template: tpl,
    count: countOfKind(tpl, known.value, kindForType(tpl, type.value)!),
  })),
)

// ── Фильтр по коммуникативной функции (CEFR) — вместо грамматической
// группы: учащийся выбирает «что я хочу уметь» (попросить, описать,
// рассказать); грамматика остаётся в group для сортировки и справки ──
const functionFilter = ref<PhraseFunctionId | 'all'>('all')
const functions = computed(() => functionsOf(tiles.value))
// ── Фильтр по ситуации (сводный план, слой F): «где фраза выживает» —
// кафе, магазин, врач… Тег situation резолвится templateSituation —
// свой тег шаблона > типовой ситуации группы. Вариативный контекст ──
const situationFilter = ref<PhraseSituationId | 'all'>('all')
const situations = computed(() => {
  const present = new Set(
    tiles.value
      .map((x) => templateSituation(x.template))
      .filter((s): s is PhraseSituationId => !!s),
  )
  return (Object.keys(PHRASE_SITUATIONS) as PhraseSituationId[]).filter((s) => present.has(s))
})
const filteredTiles = computed<ConstructorTile[]>(() => {
  let out = tiles.value
  if (functionFilter.value !== 'all') {
    out = out.filter((x) => templateFunction(x.template) === functionFilter.value)
  }
  if (situationFilter.value !== 'all') {
    out = out.filter((x) => templateSituation(x.template) === situationFilter.value)
  }
  return out
})

// ── Все фразы шаблона (экран 3, из бывшей вкладки «Все») ───────
const PAGE_SIZE = 20
const page = ref(0)
const listData = computed(() => {
  const tpl = template.value
  if (!tpl) return { phrases: [], total: 0 }
  return enumerateTemplate(tpl, known.value, page.value * PAGE_SIZE, PAGE_SIZE)
})

function fmtN(n: number): string {
  return n.toLocaleString('ru-RU')
}

// Смена типа/шаблона сбрасывает список и фильтры функции/ситуации
watch([type, template], () => {
  page.value = 0
  functionFilter.value = 'all'
  situationFilter.value = 'all'
})

// Ключи-подсказки «какие слова откроют фразы» — в пустых состояниях
const keys = computed(() =>
  progressReady.value ? unlockKeys(progress.value, 2, level.value) : [],
)

function toast(text: string, icon?: string) {
  const w = window as unknown as { __vamosToast?: (text: string, icon?: string) => void }
  w.__vamosToast?.(text, icon)
}

/** Случайная сборка: генератор с буферами; null — не хватило слов */
function randomize() {
  const tpl = template.value
  const kind = tpl ? kindForType(tpl, type.value) : null
  if (!tpl || !kind) return
  const p = generateRandomPhrase(tpl, known.value, kind, recent)
  if (!p) {
    // ТЗ п. 10/13: генератор не собрал новую фразу — спокойный тост,
    // прежняя фраза остаётся на экране
    toast(t('cons.lackWords'), 'lightbulb')
    return
  }
  phrase.value = p
  pushRecent(recent, p)
}

function pickType(next: ConstructorType) {
  type.value = next
  Object.assign(recent, emptyBuffers())
  template.value = null
  phrase.value = null
  step.value = 'template'
}

function pickTemplate(tpl: Template) {
  // MasteryGate: замок не пускает в шаблон (плитка видна с замком —
  // путь вперёд не прячется, но порог не набран)
  const lock = locks.value[tpl.id]
  if (lock) {
    toast(t('cons.lockedToast', { n: lock.threshold - lock.have }), 'lock')
    return
  }
  template.value = tpl
  Object.assign(recent, emptyBuffers())
  const kind = kindForType(tpl, type.value)
  // Worked example (Sweller — novices first): первая встреча с шаблоном
  // в этой сессии собирает каноничную фразу из guidedDefaults («yo»,
  // «casa», «libro»); дальше — случайные сборки (fading: подсказка
  // затухает, остаётся вариативность). Пример не собрался — обычный
  // генератор; буферы пополняются, чтобы сборка не повторила пример
  const firstTime = !guidedShown.value.has(tpl.id)
  guidedShown.value.add(tpl.id)
  let p = firstTime && kind ? generateWorkedExample(tpl, known.value, kind) : null
  if (!p && kind) p = generateRandomPhrase(tpl, known.value, kind, recent)
  if (!p) {
    // Редкий случай: счётчик > 0, но сборка не удалась — спокойно
    // возвращаемся на экран шаблонов (ТЗ: «шаблон не собирается —
    // молча пропускается»); экран фразы не оставляем в сломанном виде
    template.value = null
    phrase.value = null
    step.value = 'template'
    toast(t('cons.lackWords'), 'lightbulb')
    return
  }
  rememberTemplate(tpl)
  phrase.value = p
  pushRecent(recent, p)
  step.value = 'phrase'
}

// ── «Микс шаблонов» (сводный план, слой E, п.3.1): фраза из случайного
// доступного шаблона — интерливинг конструкций. Жёсткое ограничение —
// ≤ 2 фраз подряд из одного шаблона (pickMixTemplate); буфер помнит
// шаблоны ВСЕХ сборок сессии — и микса, и ручного выбора ──
const mixRecent = ref<string[]>([])

/** Общий пул доступных шаблонов всех типов — источник микса и недели */
const allPool = computed<Template[]>(() => {
  const seen = new Set<string>()
  const out: Template[] = []
  for (const tpl of [...pools.value.statement, ...pools.value.question, ...pools.value.negative]) {
    if (!seen.has(tpl.id)) {
      seen.add(tpl.id)
      out.push(tpl)
    }
  }
  return out
})

function rememberTemplate(tpl: Template) {
  mixRecent.value = [...mixRecent.value, tpl.id].slice(-10)
}

/** Следующая фраза микса: новый шаблон (≤ 2 подряд), случайная сборка.
 *  Worked-пример не показываем — микс это вариативный контекст */
function mixNext() {
  const tpl = pickMixTemplate(playablePool.value, mixRecent.value)
  const t2 = tpl ? firstTypeOf(tpl) : null
  const kind = tpl && t2 ? kindForType(tpl, t2) : null
  if (!tpl || !t2 || !kind) {
    toast(t('cons.lackWords'), 'lightbulb')
    return
  }
  type.value = t2
  template.value = tpl
  Object.assign(recent, emptyBuffers())
  const p = generateRandomPhrase(tpl, known.value, kind, recent)
  if (!p) {
    template.value = null
    phrase.value = null
    toast(t('cons.lackWords'), 'lightbulb')
    return
  }
  rememberTemplate(tpl)
  phrase.value = p
  pushRecent(recent, p)
  step.value = 'phrase'
}

// ── «Шаблон недели» (сводный план, слой B, п.2.1): один выделенный
// шаблон недели среди доступных — детерминированный выбор по ISO-неделе,
// стабильный в течение недели (не прыгает при смене словаря) ──
const week = computed<Template | null>(() =>
  progressReady.value ? templateOfWeek(playablePool.value, isoWeekKey()) : null,
)

function openWeek() {
  const tpl = week.value
  if (!tpl) return
  const t2 = firstTypeOf(tpl)
  if (!t2) return
  type.value = t2
  pickTemplate(tpl)
}

// ── «Фраза дня» (сводный план, слой B): детерминированная фраза суток
// — шаблон и сборка стабильны весь день (seeded PRNG, пустые буферы);
// клик открывает шаблон, кнопка «Поделиться» — navigator.share с
// фолбэком в буфер обмена ──
const daily = computed<GeneratedPhrase | null>(() =>
  progressReady.value ? phraseOfTheDay(playablePool.value, known.value, isoDayKey()) : null,
)

const dailyTemplate = computed<Template | null>(() => {
  const d = daily.value
  return d ? allTemplates().find((x) => x.id === d.templateId) ?? null : null
})

function openDaily() {
  const d = daily.value
  const tpl = dailyTemplate.value
  if (!d || !tpl) return
  const t2 = firstTypeOf(tpl)
  if (!t2) return
  type.value = t2
  pickTemplate(tpl)
}

async function shareDaily() {
  const d = daily.value
  if (!d) return
  const text = `${d.es}\n${d.ru}`
  const nav = navigator as Navigator & { share?: (data: { title?: string; text?: string }) => Promise<void> }
  if (nav.share) {
    try {
      await nav.share({ title: t('cons.dailyTitle'), text })
      return
    } catch {
      // отмена пользователя — не ошибка
    }
  }
  // Фолбэк: async Clipboard (нужен жест и разрешение) → legacy
  // execCommand (приватный режим Safari, старые браузеры)
  const copyLegacy = (): boolean => {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      ta.remove()
      return ok
    } catch {
      return false
    }
  }
  try {
    await navigator.clipboard.writeText(text)
    toast(t('cons.dailyCopied'), 'check')
  } catch {
    if (copyLegacy()) toast(t('cons.dailyCopied'), 'check')
  }
}

// ── Уровни 1–3 (утверждение → отрицание → вопрос; сводный план, слой B,
// п.2.2): точки прогресса на плитках из агрегата progress.phrases.
// Пока только индикатор (гейтинг освоения — TODO фазы 3) ──
const levels = computed<Record<string, number>>(() => {
  if (!progressReady.value) return {}
  const agg = templateProgressOf(progress.value)
  const out: Record<string, number> = {}
  for (const tpl of allPool.value) out[tpl.id] = agg[tpl.id]?.level ?? 1
  return out
})

// ── MasteryGate (mastery learning, Bloom): верных сборок на шаблон —
// сумма correct по вариантам (замок смотрит на сумму, как и порог в
// схеме). Закрытые шаблоны видны на экране 2 с замком — путь вперёд
// не прячется (goal gradient), но не открывается и не попадает
// в микс/неделю ──
const masteryCounts = computed<Record<string, number>>(() => {
  if (!progressReady.value) return {}
  const agg = templateProgressOf(progress.value)
  const out: Record<string, number> = {}
  for (const tp of Object.values(agg)) {
    out[tp.templateId] =
      (tp.correct.aff ?? 0) + (tp.correct.neg ?? 0) + (tp.correct.yesno ?? 0) + (tp.correct.qw ?? 0)
  }
  return out
})

const locks = computed<Record<string, TemplateLock>>(() => {
  const out: Record<string, TemplateLock> = {}
  for (const tpl of allPool.value) {
    const lock = templateLock(tpl, masteryCounts.value)
    if (lock) out[tpl.id] = lock
  }
  return out
})

/** Пул «играбельных» шаблонов для микса и недели — без замков */
const playablePool = computed<Template[]>(() => allPool.value.filter((tpl) => !locks.value[tpl.id]))

// ── «Собери сам по цели» (план Фаза 4, генеративное ядро): карта
// коммуникативных целей («что я хочу сказать») — шаблоны с goal среди
// играбельных; клик по цели открывает дрилл GoalBuild ──
const goals = computed<Template[]>(() => goalPool(playablePool.value))

function startGoalDrill(tpl: Template) {
  goalTpl.value = tpl
  step.value = 'goalBuild'
}

// ── Карта коммуникативных задач (сводный план, слой B): «что я уже
// умею сказать» — сумма верных сборок шаблонов задачи (агрегат
// TemplateProgress), закрыта при TASK_DONE_OK. Показ всегда:
// карта — и лента достижений, и путь вперёд ──
const taskRows = computed(() => {
  if (!progressReady.value) return []
  const agg = taskProgressOf(masteryCounts.value)
  // Реестр (подписи/иконка) + агрегат (correct/done) в одной строке
  return PHRASE_TASKS.map((task) => ({ ...task, ...agg[task.id] }))
})

// Парные шаблоны «Сравнить» (contrastWith): существуют, не скрыты,
// обслуживают текущий тип предложения и СОБИРАЮТСЯ сейчас (в пуле —
// слова выучены): сравнивать можно только с тем, что уже видно
const contrastTemplates = computed<Template[]>(() => {
  const tpl = template.value
  if (!tpl?.contrastWith?.length) return []
  const poolIds = new Set(pools.value[type.value].map((t) => t.id))
  return tpl.contrastWith
    .map((id) => allTemplates().find((x) => x.id === id))
    .filter(
      (x): x is Template =>
        !!x && !CONSTRUCTOR_HIDDEN_IDS.has(x.id) && templateHasType(x, type.value) && poolIds.has(x.id),
    )
})
</script>

<template lang="pug">
div
  //- Скелетон: пулы зависят от прогресса — до загрузки показываем плитки
  .flex.flex-col(v-if="!progressReady" aria-busy="true")
    .skeleton.h-9.w-48.mb-3.rounded-md
    .grid.grid-cols-3.gap-2
      .card.bg-base-100.shadow-sm.border.border-base-300(class="h-24" v-for="i in 3" :key="i")

  template(v-else)
    //- 0 выученных слов: конструктор недоступен — CTA «Начни с уроков»
    //- (ТЗ п. 15). NuxtLink вместо EmptyState-текста: действие сразу
    template(v-if="known.size === 0")
      EmptyState(:text="t('cons.empty')" icon="sprout")
      .flex.justify-center
        NuxtLink.btn.btn-primary(to="/lessons") {{ t('cons.start') }}
      //- Ключи: какими словами откроются первые фразы (из бывшей
      //- вкладки «Все» — подсказка «выучите ser → +N фраз»)
      .card.bg-base-100.shadow-sm.border.border-base-300.mt-4(v-if="keys.length")
        .card-body(class="gap-2 p-3 sm:p-4")
          h2.card-title.text-base {{ t('phrases.keysTitle') }}
          p(class="text-sm text-base-content/60") {{ t('phrases.keysIntro') }}
          .grid.grid-cols-1(class="gap-2 lg:gap-3 md:grid-cols-2")
            UnlockKeyCard(
              v-for="k in keys"
              :key="k.words.map((w) => w.id).join('+')"
              :unlock="k"
            )

    template(v-else)
      //- Экран 1: тип предложения
      template(v-if="step === 'type'")
        //- «Фраза дня» (план слой B): детерминированная фраза суток —
        //- клик открывает шаблон, кнопка «Поделиться» — Web Share / буфер
        .card.bg-base-100.shadow-sm.w-full.mb-2(class="p-3 border border-primary/30")
          .flex.flex-wrap.items-center.gap-2
            span.badge.badge-sm.badge-outline.badge-primary.flex.items-center.gap-1
              AppIcon(name="sparkle" class="w-3 h-3")
              | {{ t('cons.dailyTitle') }}
            span.badge.badge-ghost.badge-sm(v-if="dailyTemplate") {{ dailyTemplate.group }}
          button.block.w-full.text-left(@click="openDaily" :aria-label="t('cons.dailyTitle')")
            p.font-semibold.text-lg.leading-snug(class="mt-1.5") {{ daily?.es }}
            p.text-sm(class="mt-0.5 text-base-content/60") {{ daily?.ru }}
          .flex.justify-end.mt-0
            button.btn.btn-xs.btn-ghost.flex.items-center(@click="shareDaily")
              AppIcon(name="share" class="w-4 h-4")
              | {{ t('cons.dailyShare') }}

        //- «Шаблон недели» (план п.2.1): один выделенный шаблон недели —
        //- фокус вместо всех плиток сразу; выбор детерминированный по неделе
        button.card.bg-base-100.shadow-sm.w-full.text-left(
          v-if="week"
          class="mb-2 p-3 border border-primary/30 hover:border-primary transition"
          :aria-label="t('cons.weekTitle')"
          @click="openWeek"
        )
          .flex.flex-wrap.items-center.gap-2
            span.badge.badge-sm.badge-outline.badge-primary.flex.items-center.gap-1
              AppIcon(name="calendar" class="w-3 h-3")
              | {{ t('cons.weekTitle') }}
            span.badge.badge-ghost.badge-sm {{ week.group }}
          TemplateTitle(:title="week.title" class="mt-1.5")
        SentenceTypeTiles(:counts="counts" @pick="pickType")

        //- «Микс шаблонов» (план п.3.1): случайный шаблон из доступных —
        //- интерливинг конструкций, ≤ 2 подряд из одной
        button.card.bg-base-100.shadow-sm.w-full.text-left(
          class="mt-2 p-3 border border-base-300 hover:border-primary transition"
          @click="mixNext"
        )
          .flex.items-center.gap-3
            AppIcon(name="puzzle" class="text-primary text-xl shrink-0")
            div
              .font-semibold.text-sm {{ t('cons.mix') }}
              .text-xs(class="text-base-content/50") {{ t('cons.mixSub') }}

        //- «Собери сам по цели» (план Фаза 4, генеративное ядро):
        //- свободная сборка по коммуникативной цели — цель по-русски,
        //- сборка из своих слов (errorless на A1/A2, отвлекающие на B1+)
        button.card.bg-base-100.shadow-sm.w-full.text-left(
          class="mt-2 p-3 border border-base-300 hover:border-primary transition"
          @click="step = 'goal'"
        )
          .flex.items-center.gap-3
            AppIcon(name="target" class="text-primary text-xl shrink-0")
            div
              .font-semibold.text-sm {{ t('cons.goal') }}
              .text-xs(class="text-base-content/50") {{ t('cons.goalSub') }}

        //- Карта коммуникативных задач (план слой B): «что я уже умею» —
        //- чипы задач с прогрессом (закрыта при 6 верных сборок).
        //- ФИКС: на мобильном 1 колонка — длинные названия («Простые фразы»,
        //- «Фразы для выживания» и т.д.) не помещались в grid-cols-2 и
        //- обрезались по truncate до «Фраз…». sm+ 2 колонки, lg+ 3.
        .card.bg-base-100.shadow-sm.border.border-base-300.mt-3(class="p-3")
          .flex.items-center.gap-2.mb-2
            AppIcon(name="target" class="text-primary")
            h2.font-semibold.text-sm {{ t('cons.tasksTitle') }}
          .grid.grid-cols-1(class="gap-1.5 lg:gap-2 sm:grid-cols-2 lg:grid-cols-3")
            .flex.items-center.gap-2.rounded-md.border(
              v-for="task in taskRows"
              :key="task.id"
              class="p-2 min-w-0"
              :class="task.done ? 'border-success/40 bg-success/10' : 'border-base-300'"
            )
              AppIcon(:name="task.icon" class="shrink-0" :class="task.done ? 'text-success' : 'text-base-content/50'")
              //- ФИКС: убран truncate — текст переносится на 2 строки вместо обрезки;
              //- leading-tight — компактнее при переносе. title оставлен для тултипа
              .min-w-0.flex-1
                .text-xs.font-medium.leading-tight(:title="locale === 'ru' ? task.ru : task.es") {{ locale === 'ru' ? task.ru : task.es }}
              //- ФИКС: counter не сжимается (shrink-0), чтобы «3/6» всегда было
              //- читаемым, даже когда текст занял две строки
              span.badge.badge-ghost.badge-sm.flex.items-center.shrink-0(class="gap-0.5" v-if="task.done" :aria-label="t('cons.taskDone')")
                AppIcon(name="circle-check" class="w-3 h-3")
              span.text-xs.shrink-0(v-else class="text-base-content/50") {{ Math.min(task.correct, TASK_DONE_OK) }}/{{ TASK_DONE_OK }}

      //- Экран «Собери сам по цели»: карта коммуникативных целей —
      //- «что я хочу сказать» (шаблоны с goal среди играбельных)
      template(v-else-if="step === 'goal'")
        GoalTiles(:goals="goals" :title="t('cons.goalPick')" @pick="startGoalDrill" @back="step = 'type'")

      //- Экран дрилла цели: QuizBuild с банком по goalBankPlan,
      //- ответы через applyAnswer — прогресс честный
      template(v-else-if="step === 'goalBuild' && goalTpl")
        GoalBuild(:key="goalTpl.id" :tpl="goalTpl" :known="known" :level="level" @back="step = 'goal'")

      //- Экран 2: шаблон (пустой пул — подсказка-заглушка с ключами).
      //- Фильтры функции и ситуации — из бывшей вкладки «Все»: выбор
      //- сужает плитки (выбор ВАРИАНТА — плитка типа на экране 1)
      template(v-else-if="step === 'template'")
        .flex.flex-wrap.gap-2.mb-2(v-if="functions.length > 1 || situations.length > 1")
          select.select.select-bordered.select-sm(v-if="functions.length > 1" class="w-full sm:w-52" v-model="functionFilter" :aria-label="t('cons.funcAll')")
            option(value="all") {{ t('cons.funcAll') }}
            option(v-for="f in functions" :key="f.id" :value="f.id") {{ locale === 'ru' ? f.ru : f.es }}
          select.select.select-bordered.select-sm(v-if="situations.length > 1" class="w-full sm:w-52" v-model="situationFilter" :aria-label="t('cons.situationAll')")
            option(value="all") {{ t('cons.situationAll') }}
            option(v-for="s in situations" :key="s" :value="s") {{ locale === 'ru' ? PHRASE_SITUATIONS[s].ru : PHRASE_SITUATIONS[s].es }}
        TemplateTiles(v-if="filteredTiles.length" :tiles="filteredTiles" :levels="levels" :locks="locks" :title="t('cons.pickTemplate')" @pick="pickTemplate" @back="step = 'type'")
        div(v-else)
          button.btn.btn-ghost.btn-sm.btn-circle(aria-label="←" @click="step = 'type'") ←
          EmptyState(:text="t('cons.empty')" icon="message-circle")
          .card.bg-base-100.shadow-sm.border.border-base-300(v-if="keys.length")
            .card-body(class="gap-2 p-3 sm:p-4")
              h2.card-title.text-base {{ t('phrases.keysTitle') }}
              p(class="text-sm text-base-content/60") {{ t('phrases.keysIntro') }}
              .grid.grid-cols-1(class="gap-2 lg:gap-3 md:grid-cols-2")
                UnlockKeyCard(
                  v-for="k in keys"
                  :key="k.words.map((w) => w.id).join('+')"
                  :unlock="k"
                )

      //- Экран 3: готовая фраза + ВСЕ ФРАЗЫ ШАБЛОНА (бывшая вкладка
      //- «Все»: список с пагинацией — наблюдение паттерна в вариациях
      //- и спокойный просмотр того, что уже собирается)
      template(v-else-if="step === 'phrase' && phrase")
        GeneratedPhraseView(:phrase="phrase" @random="randomize" @mix="mixNext" @other="step = 'template'" @back="step = 'type'")

        //- Контрастивная заметка (Lado) — расхождение L1→L2, на котором
        //- держится шаблон, + кнопки «Сравнить» с парными шаблонами
        .card.bg-base-100.shadow-sm.border.border-base-300.mt-3(v-if="template.contrastNote" class="p-3")
          p.text-xs.font-semibold.uppercase.tracking-wide(class="text-base-content/50") {{ t('cons.contrastTitle') }}
          p.text-sm.mt-1(class="text-base-content/75") {{ template.contrastNote }}
          .flex.flex-wrap.items-center.gap-1.mt-2(v-if="contrastTemplates.length")
            span.text-xs(class="text-base-content/50") {{ t('cons.compare') }}
            button.btn.btn-ghost.btn-xs.h-auto.py-1(
              v-for="c in contrastTemplates"
              :key="c.id"
              @click="pickTemplate(c)"
            )
              TemplateTitle(:title="c.title")

        //- ── Все фразы шаблона ──
        .mt-5
          .flex.items-baseline.justify-between.flex-wrap.gap-1
            h2.text-base.font-semibold {{ t('cons.allPhrases') }}
            span.text-xs(class="text-base-content/50") {{ t('phrases.total', { n: fmtN(listData.total) }) }}
          //- Название конструкции пилюлями (TemplateTitle — в одну строку)
          TemplateTitle(:title="template.title" class="mt-1")

          .flex.flex-col.mt-2(class="gap-1.5 lg:gap-2 lg:grid lg:grid-cols-3 xl:grid-cols-4")
            PhraseRow.anim-rise(
              v-for="(p, i) in listData.phrases"
              :key="p.key"
              :style="{ '--anim-i': Math.min(i, 8) }"
              :es="p.es"
              :ru="p.ru"
              :kind="p.kind"
            )

          //- Пагинация (как на бывшей вкладке «Все»)
          .join.mt-3.w-fit(v-if="listData.total > PAGE_SIZE")
            button.join-item.btn.btn-sm(:disabled="page === 0" @click="page--") ←
            button.join-item.btn.btn-sm.btn-ghost {{ page + 1 }}
            button.join-item.btn.btn-sm(:disabled="(page + 1) * PAGE_SIZE >= listData.total" @click="page++") →
</template>
