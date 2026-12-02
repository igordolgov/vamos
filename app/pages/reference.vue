<script setup lang="ts">
// ============================================================
// pages/reference.vue — Справочник: правила и шпаргалки A1–A2.
// Темы из shared/data/reference.ts: карточки с сводкой,
// раскрытие — таблицы, пункты, примеры с озвучкой.
// ============================================================
import { computed, onMounted, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { REFERENCE_TOPICS } from '#shared/data/reference'
import type { RefBlock, RefTopic } from '#shared/data/reference'
import { lessonLevel, type LevelId } from '#shared/data/lessons'
import SpeakButton from '~/components/SpeakButton.vue'
import EmptyState from '~/components/EmptyState.vue'

const t = useT()
const { progress, ensureLoaded } = useProgress()
onMounted(() => {
  void ensureLoaded()
})

const userLevel = computed<LevelId>(() => (progress.value.settings.level ?? 'a1') as LevelId)

// Фильтры: уровень (A2 скрыт, пока не включён переключателем уроков),
// поиск по заголовку/сводке/примерам.
// LEVEL_FILTERS объявлен здесь, а не в шаблоне: выражения v-for
// не поддерживают TS-синтаксис («as const» ломает компиляцию Vite)
const LEVEL_FILTERS = ['all', 'a1', 'a2'] as const
const levelFilter = ref<LevelId | 'all'>('all')
const query = ref('')
const openId = ref<string | null>(null)

const topics = computed<RefTopic[]>(() => {
  const q = query.value.trim().toLowerCase()
  return REFERENCE_TOPICS.filter((topic) => {
    if (userLevel.value !== 'a2' && topic.level === 'a2') return false
    if (levelFilter.value !== 'all' && topic.level !== levelFilter.value) return false
    if (!q) return true
    const haystack = [topic.title, topic.titleEs, topic.summary, ...blocksText(topic.blocks)].join(' ').toLowerCase()
    return haystack.includes(q)
  })
})

function blocksText(blocks: RefBlock[]): string[] {
  const out: string[] = []
  for (const b of blocks) {
    if (b.kind === 'text') out.push(b.text)
    else if (b.kind === 'points') out.push(...b.items)
    else if (b.kind === 'table') out.push(...b.rows.flat())
    else out.push(...b.items.flatMap((ex) => [ex.es, ex.ru]))
  }
  return out
}

function toggle(id: string) {
  openId.value = openId.value === id ? null : id
}

const levelLabel = (lv: LevelId | 'all') =>
  lv === 'all' ? t('reference.levelAll') : lv === 'a1' ? 'A1' : 'A2'
</script>

<template lang="pug">
h1.text-2xl.font-bold.text-primary {{ t('reference.title') }}
p(class="mb-2 text-base-content/60") {{ t('reference.subtitle') }}

// Фильтры
.flex.flex-wrap.gap-2.mb-3
  .join
    button.join-item.btn.btn-sm(
      v-for="lv in LEVEL_FILTERS"
      :key="lv"
      :class="{ 'btn-primary': levelFilter === lv }"
      :disabled="lv === 'a2' && userLevel !== 'a2'"
      @click="levelFilter = lv"
    ) {{ levelLabel(lv) }}
  label.input.input-sm.input-bordered.flex.items-center.gap-2.w-56
    AppIcon(name="search" class="text-base-content/50")
    input(type="search" :placeholder="t('reference.search')" v-model="query" class="w-full")

// Сетка тем
.grid.grid-cols-1(class="gap-2 lg:gap-3 md:grid-cols-2 lg:grid-cols-3" v-if="topics.length")
  .card.bg-base-100.shadow-sm.border.border-base-300(
    v-for="topic in topics"
    :key="topic.id"
    :class="{ 'border-primary/50': openId === topic.id }"
  )
    button.card-body.text-left.w-full.cursor-pointer(class="gap-1.5 p-3 sm:p-4" @click="toggle(topic.id)")
      .flex.items-start.justify-between.gap-2
        h2.card-title.text-base {{ topic.title }}
        .badge.badge-sm.badge-ghost.flex-shrink-0 {{ topic.level.toUpperCase() }}
      p(class="text-sm text-base-content/60") {{ topic.summary }}
      .flex.items-center.gap-2(class="text-xs text-base-content/50")
        AppIcon(name="zap" class="inline-block")
        span {{ topic.titleEs }}
        span(v-if="topic.lesson") · {{ t('reference.lesson') }} {{ topic.lesson }}
        span.ml-auto {{ openId === topic.id ? '▲' : '▼' }}

    // Раскрытое содержимое темы
    .px-3.pb-3(class="flex flex-col gap-3 sm:px-4 pt-0 sm:pb-4" v-if="openId === topic.id")
      template(v-for="(b, i) in topic.blocks" :key="i")
        p.text-sm(v-if="b.kind === 'text'") {{ b.text }}
        ul.list-disc.list-inside.text-sm.flex.flex-col.gap-1(v-else-if="b.kind === 'points'")
          li(v-for="(item, j) in b.items" :key="j") {{ item }}
        .overflow-x-auto(v-else-if="b.kind === 'table'")
          table.table.table-sm.table-zebra
            thead
              tr
                th(v-for="h in b.head" :key="h") {{ h }}
            tbody
              tr(v-for="(row, j) in b.rows" :key="j")
                td(v-for="(cell, k) in row" :key="k") {{ cell }}
        .flex.flex-col(class="gap-1.5" v-else-if="b.kind === 'examples'")
          .flex.items-center.justify-between(
            class="gap-2 bg-base-200 px-2 py-1 rounded-lg"
            v-for="(ex, j) in b.items"
            :key="j"
          )
            .flex.flex-col.min-w-0
              span.text-sm.font-medium {{ ex.es }}
              span.text-xs(class="text-base-content/60") {{ ex.ru }}
            SpeakButton(:text="ex.es")

EmptyState(v-else :text="t('reference.empty')" icon="library")
</template>
