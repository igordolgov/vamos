<script setup lang="ts">
// ============================================================
// GoalBuild.vue — дрилл «Собери сам по цели» (план Фаза 4,
// генеративное ядро): одна коммуникативная цель (t.goal), фразы
// цели собираются пользователем из плиток СВОИХ слов (QuizBuild).
//
// Поведенческий слой плана:
// — первая сборка шаблона — каноничный пример t.guidedDefaults
//   (goalFillFor → guidedFill; worked example, Sweller), дальше —
//   случайные заливки из выученных слов (fading guidance);
// — банк плиток — goalBankPlan: A1/A2 errorless (только слова фразы —
//   неверный выбор невозможен, тренируется порядок), B1+ новичок на
//   шаблоне с тяжёлой осью (cognitiveWeight > 6) тоже guided — ось
//   свёрнута до guidedDefaults до первой успешной сборки; после
//   успеха — семантические отвлекающие другого рода/числа/лица;
// — продуктивный провал: QuizBuild с allowRetry, errorRules шаблона,
//   адаптивная схема концепта по 2 ошибкам подряд (shouldShowConceptSchema)
//   и микровопрос «почему так?» на точках SELF_EXPLAIN_AT;
// — статистика честная: ответы идут через applyAnswer —
//   TemplateProgress (точки/замки/карта задач), SM-2 фраз, XP,
//   дневная цель, серия — как в «Сборке фразы» практики.
// ============================================================
import { computed, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { useProgress, applyAnswer } from '~/composables/useProgress'
import type { Exercise } from '#shared/practice'
import {
  goalBankPlan,
  goalExercise,
  errorRulesForPhrase,
  selfExplainForPhrase,
  templateOfPhrase,
  tenseOfPhrase,
  type SelfExplainItem,
} from '#shared/practice'
import { goalFillFor, kindForType, firstTypeOf } from '#shared/phrases/constructor'
import { templateProgressOf, templateBuildCount, shouldShowConceptSchema } from '#shared/phrases/review'
import { schemaForTemplate } from '#shared/phrases/concept'
import type { Template } from '#shared/phrases/schema'
import type { ErrorKind, TenseId } from '#shared/phrases/schema'
import type { LevelId } from '#shared/data/lessons'
import QuizBuild from './QuizBuild.vue'
import AppIcon from './AppIcon.vue'

const props = defineProps<{
  tpl: Template
  /** Выученные слова (knownSet) — из них собирается фраза цели */
  known: Set<string>
  /** Уровень пользователя — банка плиток (goalBankPlan) */
  level: LevelId
}>()
const emit = defineEmits<{ (e: 'back'): void }>()

const t = useT()
const { progress } = useProgress()

// Цветные плитки — настройка сессии (как в практике)
const colorTiles = computed(() => progress.value.settings.colorTiles ?? true)

/** Верных сборок шаблона (порог раскрытия банка и guided-пример) */
const builds = computed(() => {
  const tp = templateProgressOf(progress.value)[props.tpl.id]
  return tp ? templateBuildCount(tp) : 0
})

// Текущее упражнение цели
const ex = ref<Exercise | null>(null)
const seq = ref(0)
const count = ref(0)
const concept = ref<string | null>(null)
const selfExplain = ref<SelfExplainItem | null>(null)
const errorRules = ref<Record<string, string> | undefined>(undefined)
// Времена шаблона (template.tense) для линии времени при ошибке
// формы глагола — тот же ориентир, что в практике
const tense = ref<TenseId[] | null>(null)

const goal = computed(() => props.tpl.goal)

/** Следующая фраза цели: заливка по освоению, банк по плану нагрузки */
function nextPhrase() {
  const tpl = props.tpl
  const type = firstTypeOf(tpl)
  const kind = type ? kindForType(tpl, type) : null
  if (!type || !kind) {
    emit('back')
    return
  }
  const buildsNow = builds.value
  const fill = goalFillFor(tpl, props.known, buildsNow)
  const bank = goalBankPlan(tpl, buildsNow, props.level, props.known)
  const next = fill ? goalExercise(tpl, fill, kind, bank, Math.random, undefined, props.known) : null
  if (!next) {
    // Слова закончились (редко: цель из пула собираемых) — спокойно назад
    if (count.value === 0) emit('back')
    return
  }
  ex.value = next
  concept.value = null
  selfExplain.value = null
  errorRules.value = errorRulesForPhrase(next.phraseKey)
  tense.value = tenseOfPhrase(next.phraseKey)
  count.value++
  seq.value++
}
nextPhrase()

async function onAnswered(correct: boolean, errorKind?: ErrorKind) {
  const current = ex.value
  if (!current) return
  await applyAnswer(current, correct, errorKind)
  if (correct) {
    // Self-explanation ПОСЛЕ записи ответа: счёт верных сборок шаблона
    // уже с этой сборкой (как в практике)
    selfExplain.value = current.phraseKey
      ? selfExplainForPhrase(progress.value, current.phraseKey)
      : null
  } else {
    // Адаптивная схема: 2 ошибки шаблона подряд — картинка догоняет слова
    const tpl = templateOfPhrase(current.phraseKey)
    concept.value =
      tpl && shouldShowConceptSchema(progress.value.errorLog, tpl.id)
        ? schemaForTemplate(tpl)?.id ?? null
        : null
  }
}
</script>

<template lang="pug">
div
  //- Шапка цели: название, счётчик фраз, назад к карте целей
  .flex.flex-wrap.items-center.gap-2.mb-2
    button.btn.btn-ghost.btn-sm.btn-circle(aria-label="←" @click="emit('back')") ←
    .badge.badge-sm.badge-outline.badge-primary.flex.items-center.gap-1
      AppIcon(name="target" class="w-3 h-3")
      | {{ t('cons.goalTask') }}
    span.badge.badge-ghost.badge-sm {{ t('cons.goalPhrase', { n: count }) }}
    .min-w-0.flex-1.basis-full
      p.font-semibold.text-sm.leading-snug {{ goal?.ru }}

  //- Дрилл цели: та же «Сборка фразы» (retry, errorRules, selfExplain,
  //- схема концепта) — банк плиток собран по goalBankPlan
  QuizBuild(
    v-if="ex"
    :key="seq"
    :tiles="ex.tiles ?? []"
    :answer-tiles="ex.answerTiles ?? []"
    :tile-words="ex.tileWords"
    :alt-answers="ex.altAnswers"
    :hint="ex.hint ?? ''"
    :tip="ex.tip"
    :color-tiles="colorTiles"
    :error-rules="errorRules"
    :tense="tense ?? undefined"
    :concept-id="concept ?? undefined"
    :self-explain="selfExplain"
    :allow-retry="true"
    @answered="onAnswered"
    @next="nextPhrase"
  )
</template>
