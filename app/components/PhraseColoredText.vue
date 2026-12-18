<script setup lang="ts">
// ============================================================
// PhraseColoredText.vue — испанская фраза с раскраской слов по
// частям речи (запрос: «в практике очень мало раскраски»;
// зеркало davai, там красится русский — язык курса).
//
// Цвет ТЕКСТА слова по роли (фон не красится — фраза читается
// как обычный текст, палитра та же, что у плиток «Сборки»):
// глагол красный, существительное синее, местоимение янтарное,
// наречие зелёное, прилагательное фиолетовое. Предлоги/артикли
// и слова без роли — обычным цветом текста. Роли даёт
// esPhraseTokens() (#shared/practice) — тот же конвейер, что
// красит плитки.
//
// colored=false (переключатель «Цветные слова» выключен или
// словарю неизвестны слова) — обычный текст, как раньше.
// ============================================================
import { computed } from 'vue'
import { esPhraseTokens } from '#shared/practice'

const props = defineProps<{
  text: string
  colored?: boolean
}>()

const tokens = computed(() => (props.colored ? esPhraseTokens(props.text) : null))

function cls(pos?: string): string {
  return pos ? `ruw ruw--${pos}` : ''
}
</script>

<template lang="pug">
span.rutext
  template(v-if="tokens")
    span(v-for="(tok, i) in tokens" :key="i" :class="cls(tok.pos)")
      | {{ tok.text }}{{ i < tokens.length - 1 ? ' ' : '' }}
  template(v-else) {{ text }}
</template>
