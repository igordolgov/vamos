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
  generateRandomPhrase,
  generateWorkedExample,
  templateFunction,
  functionsOf,
  CONSTRUCTOR_HIDDEN_IDS,
  kindForType,
  templateHasType,
  pushRecent,
  type ConstructorTile,
  type ConstructorType,
  type GeneratedPhrase,
  type RecentBuffers,
} from '#shared/phrases/constructor'
import { enumerateTemplate } from '#shared/phrases/engine'
import { allTemplates } from '#shared/phrases/templates'
import type { Template, PhraseFunctionId } from '#shared/phrases/schema'
import type { LevelId } from '#shared/data/lessons'
import SentenceTypeTiles from './SentenceTypeTiles.vue'
import TemplateTiles from './TemplateTiles.vue'
import TemplateTitle from './TemplateTitle.vue'
import GeneratedPhraseView from './GeneratedPhraseView.vue'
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

// Экраны: 1 — тип предложения, 2 — шаблон, 3 — фраза
const step = ref<'type' | 'template' | 'phrase'>('type')
const type = ref<ConstructorType>('statement')
const template = ref<Template | null>(null)
const phrase = ref<GeneratedPhrase | null>(null)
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
const filteredTiles = computed<ConstructorTile[]>(() =>
  functionFilter.value === 'all'
    ? tiles.value
    : tiles.value.filter((x) => templateFunction(x.template) === functionFilter.value),
)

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

// Смена типа/шаблона сбрасывает список и фильтр функции
watch([type, template], () => {
  page.value = 0
  functionFilter.value = 'all'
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
  phrase.value = p
  pushRecent(recent, p)
  step.value = 'phrase'
}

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
  // Скелетон: пулы зависят от прогресса — до загрузки показываем плитки
  .flex.flex-col(v-if="!progressReady" aria-busy="true")
    .skeleton.h-9.w-48.mb-3.rounded-md
    .grid.grid-cols-3.gap-2
      .card.bg-base-100.shadow-sm.border.border-base-300(class="h-24" v-for="i in 3" :key="i")

  template(v-else)
    // 0 выученных слов: конструктор недоступен — CTA «Начни с уроков»
    // (ТЗ п. 15). NuxtLink вместо EmptyState-текста: действие сразу
    template(v-if="known.size === 0")
      EmptyState(:text="t('cons.empty')" icon="sprout")
      .flex.justify-center
        NuxtLink.btn.btn-primary(to="/lessons") {{ t('cons.start') }}
      // Ключи: какими словами откроются первые фразы (из бывшей
      // вкладки «Все» — подсказка «выучите ser → +N фраз»)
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
      // Экран 1: тип предложения
      SentenceTypeTiles(v-if="step === 'type'" :counts="counts" @pick="pickType")

      // Экран 2: шаблон (пустой пул — подсказка-заглушка с ключами).
      // Фильтр группы — из бывшей вкладки «Все»: выбор группы сужает
      // плитки (выбор ВАРИАНТА — плитка типа на экране 1)
      template(v-else-if="step === 'template'")
        .flex.flex-wrap.gap-2.mb-2(v-if="functions.length > 1")
          select.select.select-bordered.select-sm.w-full(class="sm:w-52" v-model="functionFilter")
            option(value="all") {{ t('cons.funcAll') }}
            option(v-for="f in functions" :key="f.id" :value="f.id") {{ locale === 'ru' ? f.ru : f.es }}
        TemplateTiles(v-if="filteredTiles.length" :tiles="filteredTiles" :title="t('cons.pickTemplate')" @pick="pickTemplate" @back="step = 'type'")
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

      // Экран 3: готовая фраза + ВСЕ ФРАЗЫ ШАБЛОНА (бывшая вкладка
      // «Все»: список с пагинацией — наблюдение паттерна в вариациях
      // и спокойный просмотр того, что уже собирается)
      template(v-else-if="step === 'phrase' && phrase")
        GeneratedPhraseView(:phrase="phrase" @random="randomize" @other="step = 'template'" @back="step = 'type'")

        // Контрастивная заметка (Lado) — расхождение L1→L2, на котором
        // держится шаблон, + кнопки «Сравнить» с парными шаблонами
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

        // ── Все фразы шаблона ──
        .mt-5
          .flex.items-baseline.justify-between.flex-wrap.gap-1
            h2.text-base.font-semibold {{ t('cons.allPhrases') }}
            span.text-xs(class="text-base-content/50") {{ t('phrases.total', { n: fmtN(listData.total) }) }}
          // Название конструкции пилюлями (TemplateTitle — в одну строку)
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

          // Пагинация (как на бывшей вкладке «Все»)
          .join.mt-3.w-fit(v-if="listData.total > PAGE_SIZE")
            button.join-item.btn.btn-sm(:disabled="page === 0" @click="page--") ←
            button.join-item.btn.btn-sm.btn-ghost {{ page + 1 }}
            button.join-item.btn.btn-sm(:disabled="(page + 1) * PAGE_SIZE >= listData.total" @click="page++") →
</template>
