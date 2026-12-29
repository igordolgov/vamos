<script setup lang="ts">
// ============================================================
// pages/faq.vue — ЧаВо: краткая инструкция по приложению.
// Данные — shared/data/faq.ts (сокращённая версия полной
// инструкции public/vamos-faq.pdf). Раскрытие вопросов —
// аккордеон с независимыми элементами (можно открыть несколько);
// при поиске совпавшие вопросы раскрываются сами, чтобы ответ
// был виден без лишнего клика.
// ============================================================
import { computed, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { FAQ_GROUPS } from '#shared/data/faq'
import EmptyState from '~/components/EmptyState.vue'

const t = useT()
const query = ref('')
/** Раскрытые вопросы: id → открыт (в поиске раскрываются совпавшие) */
const openIds = ref<Record<string, boolean>>({})

/** Текст вопроса и всех абзацев ответа — одной строкой, нижний регистр */
function haystack(item: { q: string; a: string[] }): string {
  return [item.q, ...item.a].join(' ').toLowerCase()
}

const groups = computed(() => {
  const q = query.value.trim().toLowerCase()
  return FAQ_GROUPS.map((group) => ({
    ...group,
    items: q
      ? group.items.filter((item) => haystack(item).includes(q))
      : group.items,
  })).filter((group) => group.items.length > 0)
})

/** Есть ли активный поиск: совпавшие вопросы раскрываем автоматически */
const searching = computed(() => query.value.trim().length > 0)

function isOpen(itemId: string): boolean {
  return searching.value || !!openIds.value[itemId]
}

function toggle(itemId: string): void {
  openIds.value[itemId] = !openIds.value[itemId]
}
</script>

<template lang="pug">
h1.text-2xl.font-bold.text-primary {{ t('faq.title') }}
p(class="mb-2 text-base-content/60") {{ t('faq.subtitle') }}

//- Поиск по вопросам и ответам
label.input.input-sm.input-bordered.flex.items-center.gap-2.mb-3(class="max-w-md w-full")
  AppIcon(name="search" class="text-base-content/50")
  input(type="search" :placeholder="t('faq.search')" v-model="query" class="w-full")

//- Группы вопросов
div(v-for="(group, gi) in groups" :key="group.id")
  .flex.items-center.gap-2.mb-1.mt-3(
    :class="{ 'mt-1': gi === 0 }"
  )
    AppIcon(:name="group.icon" class="text-primary text-lg")
    h2.card-title.text-base {{ group.title }}
    .badge.badge-sm.badge-ghost {{ group.items.length }}

  .flex.flex-col.gap-1.mb-2
    .card.bg-base-100.shadow-sm.border.border-base-300(
      v-for="item in group.items"
      :key="item.id"
      :class="{ 'border-primary/50': isOpen(item.id) }"
    )
      button.w-full.text-left.card-body.cursor-pointer(
        class="gap-1 p-3 py-2.5"
        @click="toggle(item.id)"
      )
        .flex.items-start.justify-between.gap-2
          span.text-sm.font-medium {{ item.q }}
          span.ml-1.flex-shrink-0(class="text-base-content/40") {{ isOpen(item.id) ? '▲' : '▼' }}

      //- Ответ — раскрыт: свои клики или совпадение в поиске
      .px-3.pb-3.pt-0(v-if="isOpen(item.id)")
        p.text-sm(
          v-for="(par, pi) in item.a"
          :key="pi"
          class="text-base-content/80 mb-1.5"
        ) {{ par }}
        NuxtLink.btn.btn-outline.btn-xs.w-fit(
          v-if="item.to"
          :to="item.to"
          @click.stop
        )
          AppIcon(name="compass" class="inline-block mr-1 align-[-0.15em]")
          | {{ t('faq.open') }}

//- Ничего не нашлось
EmptyState(v-if="!groups.length" :text="t('faq.empty')" icon="search")

//- Краткая версия + полная инструкция PDF
.card.bg-base-100.shadow-sm.border.border-base-300.mt-3.anim-rise
  .card-body(class="gap-1 p-3 sm:p-4")
    p.text-sm(class="text-base-content/60") {{ t('faq.fullHint') }}
    a.btn.btn-outline.btn-sm.w-fit(:href="'/vamos-faq.pdf'" target="_blank" rel="noopener")
      AppIcon(name="book-open" class="inline-block mr-1 align-[-0.15em]")
      | {{ t('faq.full') }}
</template>
