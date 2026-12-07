<script setup lang="ts">
// ============================================================
// pages/dialogues.vue — мини-диалоги (волна 3): список сценок
// и проигрывание. Открытый диалог — ?d=id в URL: кнопка «назад»
// возвращает к списку, ссылка работает как deep-link.
// ============================================================
import { ref, watch } from 'vue'
import { useT } from '~/composables/useI18n'
import { DIALOGUES, getDialogue, dialogueTurnCount, type Dialogue } from '#shared/dialogues'
import DialoguePlayer from '~/components/DialoguePlayer.vue'

const t = useT()
const route = useRoute()
const router = useRouter()

/** Открытый диалог (из ?d=id) */
const current = ref<Dialogue | null>(null)
/** Номер захода: перемонтирует плеер с чистым состоянием при
 *  повторном открытии той же сценки */
const attempt = ref(0)

watch(
  () => route.query.d,
  (id) => {
    const d = typeof id === 'string' ? getDialogue(id) : undefined
    current.value = d ?? null
    attempt.value++
  },
  { immediate: true },
)

function open(d: Dialogue) {
  void router.push({ query: { ...route.query, d: d.id } })
}
</script>

<template lang="pug">
div
  h1.text-2xl.font-bold.text-primary {{ t('dlg.title') }}
  p(class="text-base-content/60 mb-3") {{ t('dlg.subtitle') }}

  // Список диалогов
  div(v-if="!current")
    .grid.grid-cols-1(class="gap-2 sm:grid-cols-2")
      button.card.bg-base-100.shadow-sm.border.border-base-300.text-left.w-full.cursor-pointer(
        v-for="d in DIALOGUES"
        :key="d.id"
        class="hover:border-primary hover:shadow-md transition-colors"
        @click="open(d)"
      )
        .card-body(class="gap-1 p-3")
          h2.card-title.text-base.flex.items-center.gap-2
            AppIcon(name="messages-square" class="text-primary")
            | {{ d.title }}
          p.text-sm(class="text-base-content/60") {{ d.scene }}
          p.text-xs(class="text-base-content/50") {{ t('dlg.turns', { n: dialogueTurnCount(d) }) }}

  // Проигрывание выбранного диалога
  template(v-else)
    .flex.items-start.justify-between.mb-2.gap-2
      div
        h2.card-title.text-lg {{ current.title }}
        p.text-sm(class="text-base-content/60") {{ current.scene }}
      NuxtLink.btn.btn-ghost.btn-sm(to="/dialogues" class="shrink-0") {{ t('dlg.back') }}
    DialoguePlayer(:key="attempt" :dialogue="current")
</template>
