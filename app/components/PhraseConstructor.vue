<script setup lang="ts">
// ============================================================
// PhraseConstructor.vue — конструктор фраз (вкладка «Конструктор»
// страницы «Фразы», запрос пользователя: «программа показывает
// варианты (категории) первого и последующих слов, а пользователь
// выбирает что именно подставить (через выбор или ввод)»).
//
// Шаг за шагом показываем варианты очередного слова шаблона
// (местоимения → глагол → предмет…): те же варианты, что считает
// комбинаторный движок (constructorOptions → unitOptionsWithIndexes),
// поэтому все правила совместимости соблюдаются и здесь — «мёртвых»
// развилок нет. Выбор — клик по варианту или поиск строкой («ввод»,
// без учёта диакритики: telefono найдёт teléfono).
//
// Собранная фраза — песочница: XP и счётчики не меняются, но её
// можно прослушать, сохранить 👍 в «Мои фразы» (likePhraseText —
// тот же нормализованный ключ, что в практике) и произнести в микрофон
// уже из коллекции. «Случайная сборка» (dices) заливает шаги
// случайно (sampleFillSteps) — дальше шаги можно откатывать.
// ============================================================
import { computed, onMounted, ref, watch } from 'vue'
import { useT, useLocale } from '~/composables/useI18n'
import { useProgress, likePhraseTextEs } from '~/composables/useProgress'
import { allTemplates } from '#shared/phrases/templates'
import {
  constructorOptions,
  firstFill,
  sampleFillSteps,
  unitHeadRole,
  unitWays,
  CONSTRUCTOR_SOFT_WAYS,
  type ConstructorOption,
} from '#shared/phrases/engine'
import { knownSet } from '#shared/stats'
import { normalizePhraseKey } from '#shared/progress-core'
import { lessonLevel, LEVEL_ORDER, type LevelId } from '#shared/data/lessons'
import { KIND_LABELS } from '#shared/phrases/schema'
import type { Fill, PhraseKind, Template, Unit } from '#shared/phrases/schema'
import type { GramNumber, Word } from '#shared/types'
import SpeakButton from './SpeakButton.vue'
import EmptyState from './EmptyState.vue'

const t = useT()
const locale = useLocale()
const { progress, progressReady, ensureLoaded } = useProgress()
onMounted(() => {
  void ensureLoaded()
})

const userLevel = computed<LevelId>(() => (progress.value.settings.level ?? 'a1') as LevelId)
const known = computed(() => knownSet(progress.value))

// ============================================================
// Пул шаблонов конструктора: уровень ≤ активного, обязательные
// слова выучены, есть хотя бы одна фраза. Подпись в списке —
// пример фразы (первая из перечисления), а не технический id.
// ============================================================
interface PoolItem {
  tpl: Template
  label: string
}
const pool = computed<PoolItem[]>(() => {
  if (!progressReady.value) return []
  const k = known.value
  const maxOrder = LEVEL_ORDER[userLevel.value]
  const out: PoolItem[] = []
  for (const tpl of allTemplates()) {
    if (LEVEL_ORDER[lessonLevel(tpl.lesson)] > maxOrder) continue
    if (!tpl.requires.every((id) => k.has(id))) continue
    // Пример фразы — firstFill (первые варианты осей): enumerateTemplate
    // для тяжёлых шаблонов строит полные списки вариантов промежуточных
    // осей — сотни МБ на один вызов (OOM в воркере тестов)
    const fill = firstFill(tpl, k)
    const sample = fill ? tpl.render(fill, tpl.variants[0]!) : ''
    if (!sample) continue
    out.push({ tpl, label: `${sample} — ${tpl.group}` })
  }
  return out.sort((a, b) => a.tpl.lesson - b.tpl.lesson)
})

const tplId = ref('')
watch(
  pool,
  (p) => {
    if (p.length === 0) {
      tplId.value = ''
      return
    }
    if (!p.some((x) => x.tpl.id === tplId.value)) tplId.value = p[0]!.tpl.id
  },
  { immediate: true },
)

// ============================================================
// Состояние сборки: история шагов (каждый шаг — выбранный вариант
// со значениями ролей), вид фразы (утверждение/отрицание/вопрос).
// У тяжёлой оси шаг ДВУХФАЗНЫЙ: сначала временный вариант «фазы
// слова» (final: false), затем клик по деталям ЗАМЕНЯЕТ его —
// шаги всегда 1:1 с осями шаблона, откат работает по осям.
// ============================================================
type HistEntry = ConstructorOption & { final: boolean }
const history = ref<HistEntry[]>([])
const kind = ref<PhraseKind>('aff')
const search = ref('')

const tpl = computed<Template | null>(() => pool.value.find((p) => p.tpl.id === tplId.value)?.tpl ?? null)

watch(tplId, () => {
  history.value = []
  search.value = ''
  const first = tpl.value?.variants[0]
  if (first) kind.value = first
})

const fill = computed<Fill>(() => {
  const f: Fill = {}
  for (const h of history.value) {
    for (const [k, v] of Object.entries(h.values)) f[k] = v
  }
  return f
})
const step = computed(() => history.value.length)
const totalSteps = computed(() => tpl.value?.units.length ?? 0)
/** Последний шаг — временный вариант «фазы слова»: детали впереди */
const pendingDetails = computed(() => {
  const last = history.value[history.value.length - 1]
  return !!last && !last.final
})
/** Индекс оси, с которой работаем сейчас (в фазе деталей — последняя) */
const unitIdx = computed(() => (pendingDetails.value ? history.value.length - 1 : history.value.length))
const done = computed(() => tpl.value !== null && totalSteps.value > 0 && !pendingDetails.value && step.value >= totalSteps.value)

const unit = computed<Unit | null>(() => tpl.value?.units[unitIdx.value] ?? null)

// Тяжёлая ось (GENERIC_NOUNS и т.п.) разбивается на две фазы:
// сначала слово (по варианту на слово — все слова достижимы),
// затем детали выбранного слова (артикль/число/прилагательное)
const headRole = computed(() => (unit.value ? unitHeadRole(unit.value) : ''))
/** Фаза выбора слова: ось тяжёлая и слово ещё не выбрано */
const headPhase = computed(() => {
  const u = unit.value
  if (!u || u.kind === 'free') return false
  return unitWays(u, known.value, fill.value) > CONSTRUCTOR_SOFT_WAYS && !(fill.value[headRole.value] as Word | undefined)
})

const options = computed<ConstructorOption[]>(() => {
  if (!tpl.value || !unit.value) return []
  // Фаза деталей: временный шаг фазы слова уже в истории —
  // перечисляем варианты именно выбранного слова
  const head = (fill.value[headRole.value] as Word | undefined) ?? null
  if (pendingDetails.value && head) {
    return constructorOptions(tpl.value, unitIdx.value, fill.value, known.value, { onlyHead: head.id, perHead: 4, maxTotal: 400 })
  }
  if (headPhase.value) {
    // по одному варианту на слово оси — все слова достижимы
    return constructorOptions(tpl.value, unitIdx.value, fill.value, known.value, { perHead: 1, maxTotal: 1500 })
  }
  return constructorOptions(tpl.value, unitIdx.value, fill.value, known.value)
})

// В фазе выбора слова подпись варианта — само слово (не дефолтная
// именная группа): «casa», а не «casa pequeña»
const displayOptions = computed<ConstructorOption[]>(() => {
  if (!headPhase.value) return options.value
  return options.value.map((o) => {
    const hw = o.values[headRole.value] as Word | undefined
    if (!hw) return o
    return { ...o, es: hw.es, ru: hw.ru[0] ?? hw.es }
  })
})

// Поиск («ввод»): без диакритики — «telefono» находит «teléfono»
function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}
const q = computed(() => norm(search.value.trim()))
const filtered = computed(() => {
  if (!q.value) return displayOptions.value
  return displayOptions.value.filter((o) => norm(o.es).includes(q.value) || norm(o.ru).includes(q.value))
})

// Категория шага: по типу юнита, у свободной оси — по части речи
const stepLabel = computed(() => {
  const u = unit.value
  if (!u) return ''
  switch (u.kind) {
    case 'np':
      return t('phrases.constrNoun')
    case 'verbObj':
      return t('phrases.constrVerbObj')
    case 'verbPrep':
      return t('phrases.constrVerbPrep')
    case 'npDep':
      return t('phrases.constrNpDep')
    case 'anchorDep':
      return t('phrases.constrAnchorDep')
    case 'free': {
      const words = Array.isArray(u.words) ? u.words : []
      const pos = words[0]?.pos
      if (pos === 'pronoun') return t('phrases.constrWho')
      if (pos === 'verb') return t('phrases.constrVerb')
      if (pos === 'adverb') return t('phrases.constrHow')
      if (pos === 'question') return t('phrases.constrQuestion')
      return t('phrases.constrWord')
    }
  }
})

// Результат: полная фраза в выбранном виде
const resultEs = computed(() => (done.value && tpl.value ? tpl.value.render(fill.value, kind.value) : ''))
const resultRu = computed(() => (done.value && tpl.value ? tpl.value.ru(fill.value, kind.value) : ''))
const liked = computed(() => !!resultEs.value && !!progress.value.likedPhrases?.[normalizePhraseKey(resultEs.value)])
const kindLabel = (k: PhraseKind) => KIND_LABELS[k][locale.value === 'es' ? 'es' : 'ru']

// ============================================================
// Действия
// ============================================================
function pick(o: ConstructorOption): void {
  if (pendingDetails.value) {
    // детали выбранного слова заменяют временный вариант фазы слова —
    // шаги остаются 1:1 с осями шаблона
    history.value[history.value.length - 1] = { ...o, final: true }
  } else {
    // у тяжёлой оси это вариант фазы слова (детали впереди),
    // у лёгкой — завершённый выбор шага
    history.value.push({ ...o, final: !headPhase.value })
  }
  search.value = ''
}
/** Откат на один шаг */
function back(): void {
  history.value.pop()
}
/** «Изменить» — клик по уже выбранному слову: откат к этому шагу */
function rewindTo(i: number): void {
  history.value = history.value.slice(0, i)
}
function reset(): void {
  history.value = []
  search.value = ''
}
function like(): void {
  if (resultEs.value && !liked.value) likePhraseTextEs(resultEs.value)
}
/** Случайная сборка: шаги движка (с учётом двухфазных тяжёлых осей) →
 *  варианты с подписями; история остаётся 1:1 с осями шаблона */
function valuesEqual(
  a: Record<string, Word | GramNumber | null>,
  b: Record<string, Word | GramNumber | null>,
): boolean {
  const ka = Object.keys(a)
  const kb = Object.keys(b)
  if (ka.length !== kb.length) return false
  return ka.every((k) => a[k] === b[k])
}
function random(): void {
  if (!tpl.value) return
  const steps = sampleFillSteps(tpl.value, known.value)
  if (!steps) return
  const f: Fill = {}
  const opts: HistEntry[] = []
  for (let i = 0; i < steps.length; i++) {
    const u = tpl.value!.units[i]!
    const role = unitHeadRole(u)
    // у тяжёлой оси в шаге уже лежит выбранное слово — совпадение ищем
    // в списке деталей именно этого слова (так их перечислял движок)
    const heavy = u.kind !== 'free' && unitWays(u, known.value, f) > CONSTRUCTOR_SOFT_WAYS
    const head = (steps[i]![role] as Word | undefined) ?? (f[role] as Word | undefined)
    const list = !heavy
      ? constructorOptions(tpl.value!, i, f, known.value)
      : constructorOptions(tpl.value!, i, f, known.value, { onlyHead: head!.id, perHead: 4, maxTotal: 400 })
    const match = list.find((o) => valuesEqual(o.values, steps[i]!))
    if (!match) return
    for (const [k, v] of Object.entries(match.values)) f[k] = v
    opts.push({ ...match, final: true })
  }
  history.value = opts
  search.value = ''
}
</script>

<template lang="pug">
// Вводная: что это и что очки не начисляются
p(class="mb-2 text-sm text-base-content/60") {{ t('phrases.constrIntro') }}

// Скелетон: пул шаблонов зависит от прогресса
.flex.flex-col.gap-2(v-if="!progressReady" aria-busy="true")
  .skeleton.h-9(class="w-72 rounded-md")
  .skeleton.h-24(class="w-full rounded-lg")

EmptyState(v-else-if="!pool.length" :text="t('phrases.constrEmpty')" icon="puzzle")

template(v-else-if="tpl")
  // Выбор шаблона: пример фразы — группа (урок N)
  label.block(v-if="pool.length > 1" class="mb-2 w-fit min-w-full sm:min-w-0 sm:max-w-xl")
    span(class="text-xs text-base-content/60") {{ t('phrases.constrTemplate') }}
    select.select.select-bordered.select-sm.w-full(class="mt-0.5" v-model="tplId")
      option(v-for="p in pool" :key="p.tpl.id" :value="p.tpl.id") {{ p.label }} · {{ t('opps.lesson', { n: p.tpl.lesson }) }}

  // Карточка сборки
  .card.bg-base-100.shadow-sm.border.border-base-300
    .card-body(class="gap-3 p-3 sm:p-4")
      // Пройденные шаги: чипы выбранных слов, клик — «изменить»
      .flex.flex-wrap.items-center.gap-1(v-if="history.length")
        button.btn.btn-xs.btn-ghost.gap-1(
          v-for="(h, i) in history"
          :key="i + h.es"
          :title="t('phrases.constrRewind')"
          @click="rewindTo(i)"
        )
          span.text-primary {{ h.es }}
          span(class="text-base-content/40") ×

      // --- Текущий шаг: категории и варианты ---
      template(v-if="!done")
        .flex.items-center.gap-2.flex-wrap
          span.badge.badge-primary.badge-sm {{ unitIdx + 1 }} / {{ totalSteps }}
          span.font-semibold {{ stepLabel }}

        // Поиск по вариантам («выбор или ввод»)
        .relative
          AppIcon(name="search" class="absolute left-2 top-1/2 -translate-y-1/2 text-sm text-base-content/40 pointer-events-none")
          input.input.input-sm.input-bordered.w-full(
            class="pl-8"
            type="search"
            :placeholder="t('phrases.constrSearch')"
            v-model="search"
            :aria-label="t('phrases.constrSearch')"
          )

        // Варианты: испанский кусок фразы + русская подсказка
        // (в фазе выбора слова тяжёлой оси — само слово)
        .flex.flex-wrap(class="gap-1.5" v-if="filtered.length")
          button.btn.btn-sm.btn-outline.h-auto.min-h-9.flex-col.items-start(class="px-2.5 gap-0 py-1" 
            v-for="o in filtered"
            :key="`${o.index}-${o.es}`"
            @click="pick(o)"
          )
            span.font-semibold.whitespace-nowrap {{ o.es }}
            span.text-xs.font-normal.text-left.whitespace-nowrap(class="text-base-content/60") {{ o.ru }}

        // Ничего не найдено по поиску — варианты есть, совпадений нет
        p(v-else-if="options.length" class="text-sm text-base-content/50") {{ t('phrases.constrNoMatch') }}

        // Тупик (все развилки исключены совместимостью) — назад
        .flex.items-center.gap-2.flex-wrap(v-else)
          p(class="text-sm text-base-content/50") {{ t('phrases.constrNoOptions') }}
          button.btn.btn-sm(@click="back()") ← {{ t('phrases.constrBack') }}

        .mt-1(v-if="history.length")
          button.btn.btn-ghost.btn-sm(@click="back()") ← {{ t('phrases.constrBack') }}

      // --- Фраза собрана ---
      template(v-else)
        .flex.items-center.gap-2.flex-wrap
          span.badge.badge-success.badge-sm.gap-1
            AppIcon(name="check" class="text-xs")
            | {{ t('phrases.constrDone') }}
          // Вид фразы: утверждение / отрицание / вопрос
          .join(v-if="tpl.variants.length > 1")
            button.join-item.btn.btn-xs(
              v-for="k in tpl.variants"
              :key="k"
              :class="kind === k ? 'btn-primary' : 'btn-ghost'"
              @click="kind = k"
            ) {{ kindLabel(k) }}

        .flex.items-start.gap-2.flex-wrap
          p.text-xl.font-bold.text-primary.break-words {{ resultEs }}
          SpeakButton(:text="resultEs" :label="t('phrases.listen')")

        p.break-words(class="text-base-content/70") {{ resultRu }}

        .flex.flex-wrap.gap-2.mt-1
          button.btn.btn-sm(
            :class="liked ? 'btn-success btn-outline' : 'btn-outline'"
            :disabled="liked"
            @click="like()"
          )
            AppIcon(name="thumbs-up" class="mr-1")
            | {{ liked ? t('phrases.constrLiked') : t('phrases.constrLike') }}
          button.btn.btn-sm.btn-ghost(@click="random()")
            AppIcon(name="dices" class="mr-1")
            | {{ t('phrases.constrRandom') }}
          button.btn.btn-sm.btn-ghost(@click="reset()") {{ t('phrases.constrReset') }}
</template>
