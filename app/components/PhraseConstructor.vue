<script setup lang="ts">
// ============================================================
// PhraseConstructor.vue — «Конструктор фраз» (ТЗ v2.0):
// роутинг экранов 1–3. Тип предложения → шаблон → готовая
// случайная фраза из выученных слов; кнопка «Случайная сборка»
// пересобирает фразу того же шаблона. Палитры слов нет —
// пользователь наблюдает паттерн в разных лексических вариациях.
//
// Состояние хранит буферы недавних фраз (3) и слов (15):
// генератор никогда не показывает одну и ту же фразу дважды
// подряд и предпочитает свежие слова. Смена типа/шаблона
// сбрасывает буферы (ТЗ п. 13).
// ============================================================
import { computed, onMounted, reactive, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { knownSet } from '#shared/progress-core'
import {
  constructorPools,
  countOfKind,
  emptyBuffers,
  generateRandomPhrase,
  kindForType,
  pushRecent,
  templateSlots,
  type ConstructorTile,
  type ConstructorType,
  type GeneratedPhrase,
  type RecentBuffers,
} from '#shared/phrases/constructor'
import type { Template } from '#shared/phrases/schema'
import type { LevelId } from '#shared/data/lessons'
import SentenceTypeTiles from './SentenceTypeTiles.vue'
import TemplateTiles from './TemplateTiles.vue'
import GeneratedPhraseView from './GeneratedPhraseView.vue'
import EmptyState from './EmptyState.vue'

const t = useT()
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

// Плитки шаблонов текущего типа: счётчик фраз выбранного типа +
// схема слотов. kindForType непуст для шаблонов пула (прошли
// templateHasType в constructorPools)
const tiles = computed<ConstructorTile[]>(() =>
  pools.value[type.value].map((tpl) => ({
    template: tpl,
    count: countOfKind(tpl, known.value, kindForType(tpl, type.value)!),
    slots: templateSlots(tpl),
  })),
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
  const p = kind ? generateRandomPhrase(tpl, known.value, kind, recent) : null
  if (!p) {
    // Редкий случай: счётчик > 0, но случайная сборка не удалась —
    // молча остаёмся на экране шаблонов (ТЗ: «шаблон не собирается —
    // молча пропускается»)
    template.value = null
    toast(t('cons.lackWords'), 'lightbulb')
    return
  }
  phrase.value = p
  pushRecent(recent, p)
  step.value = 'phrase'
}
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

    template(v-else)
      // Экран 1: тип предложения
      SentenceTypeTiles(v-if="step === 'type'" :counts="counts" @pick="pickType")

      // Экран 2: шаблон (пустой пул — подсказка-заглушка)
      template(v-else-if="step === 'template'")
        TemplateTiles(v-if="tiles.length" :tiles="tiles" :title="t('cons.pickTemplate')" @pick="pickTemplate" @back="step = 'type'")
        div(v-else)
          button.btn.btn-ghost.btn-sm.btn-circle(aria-label="←" @click="step = 'type'") ←
          EmptyState(:text="t('cons.empty')" icon="message-circle")

      // Экран 3: готовая фраза
      template(v-else-if="step === 'phrase' && phrase")
        GeneratedPhraseView(:phrase="phrase" @random="randomize" @other="step = 'template'" @back="step = 'type'")
</template>
