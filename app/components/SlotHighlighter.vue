<script setup lang="ts">
// ============================================================
// SlotHighlighter.vue — фраза по токенам с ролевой раскраской
// (.word-tile--* из main.css — та же легенда, что у «Сборки
// фразы»: глагол красный, существительное синее, местоимение
// янтарное, наречие зелёное; служебное — серая обводка).
// Так фраза конструктора показывает структуру: кто → что
// делает → что/где (ТЗ: цветовая кодировка слотов).
// ============================================================
import type { PhraseToken } from '#shared/phrases/constructor'

defineProps<{ tokens: PhraseToken[] }>()
</script>

<template lang="pug">
span.inline-flex.flex-wrap.items-baseline(class="gap-x-1 gap-y-1.5")
  span.rounded.word-tile.font-semibold(
    v-for="(tok, i) in tokens"
    :key="i"
    class="px-1.5 py-0.5 leading-snug text-lg sm:text-xl"
    :class="tok.cls || 'word-tile--none'"
  ) {{ tok.text }}
</template>
