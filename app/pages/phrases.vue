<script setup lang="ts">
// ============================================================
// pages/phrases.vue — «Конструктор» (запрос пользователя:
// «объединим первые две вкладки в одну и уберём вкладку "Мои" …
// и назовём это "Конструктор"»; «Фразы перенесём в Практику»).
//
// Один экран без вкладок — поток ТЗ v2.0 («Конструктор фраз»):
// тип предложения → шаблон → случайная фраза из выученных слов.
// Бывшая вкладка «Все» растворена в конструкторе (компонент
// PhraseConstructor.vue): фильтр группы — на экране шаблонов,
// список всех фраз шаблона — на экране фразы; вкладка «Мои»
// удалена (👍 в практике работает — лайк повышает частоту фразы
// и счётчик «сказано вслух»).
// Вход на страницу — из меню Практики; прямая ссылка /phrases
// тоже работает.
// ============================================================
import { computed, onMounted } from 'vue'
import { useT } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { phraseStats } from '#shared/stats'
import PhraseConstructor from '~/components/PhraseConstructor.vue'

const t = useT()
const { progress, ensureLoaded } = useProgress()
onMounted(() => {
  void ensureLoaded()
})

const stats = computed(() => phraseStats(progress.value))

function fmt(n: number): string {
  return n.toLocaleString('ru-RU')
}
</script>

<template lang="pug">
h1.text-2xl.font-bold.text-primary {{ t('phrases.title') }}
p(class="mb-2 text-base-content/60")
  | {{ t('phrases.subtitle', { known: fmt(stats.known), total: fmt(stats.total) }) }}

//- ── Конструктор: тип → шаблон → случайная фраза из выученных слов ──
PhraseConstructor
</template>
