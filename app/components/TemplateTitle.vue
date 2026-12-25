<script setup lang="ts">
// ============================================================
// TemplateTitle.vue — название конструкции шаблона пилюлями
// (запрос пользователя: «я бы показал части речи в виде
// раскрашенных пилюль и немного не так сокращённо (например,
// не "сущ.", а "существит."), главное чтобы всё вмещалось
// в одну строку»).
//
// Разбор формулы — parseTemplateTitle (shared/phrases/
// title-parsed.ts): части речи — цветные пилюли на классах
// .word-tile--* (та же легенда, что у собранной фразы:
// глагол красный, существительное синее, местоимение янтарное,
// прилагательное фиолетовое, наречие зелёное), серые пилюли
// пунктиром — слово, которое подставится из выученных,
// испанские слова и пометы — простым текстом.
//
// Одна строка гарантирована: ряд с whitespace-nowrap не
// переносится, а при нехватке ширины плавно уменьшается
// (transform: scale по ResizeObserver — layout не меняется,
// поэтому переполнения и переноса не бывает ни на каком
// экране).
// ============================================================
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { parseTemplateTitle } from '#shared/phrases/title-parsed'

const props = defineProps<{ title: string }>()

/** Классы пилюль — та же легенда, что у плиток фразы */
const PILL_CLS: Record<string, string> = {
  noun: 'word-tile--noun',
  pronoun: 'word-tile--pronoun',
  verb: 'word-tile--verb',
  adj: 'word-tile--adj',
  adverb: 'word-tile--adverb',
  slot: 'word-tile--plain',
}

const parts = computed(() => parseTemplateTitle(props.title))

// ── автоподгон под одну строку ──
const boxRef = ref<HTMLElement | null>(null)
const rowRef = ref<HTMLElement | null>(null)
const scale = ref(1)
let ro: ResizeObserver | null = null

function fit(): void {
  const box = boxRef.value
  const row = rowRef.value
  if (!box || !row) return
  const w = row.scrollWidth
  if (w <= 0) return
  scale.value = Math.min(1, box.clientWidth / w)
}

onMounted(() => {
  fit()
  // jsdom не знает ResizeObserver — в тестах остаётся scale = 1
  if (typeof ResizeObserver === 'undefined') return
  ro = new ResizeObserver(fit)
  if (boxRef.value) ro.observe(boxRef.value)
  if (rowRef.value) ro.observe(rowRef.value)
})

onBeforeUnmount(() => ro?.disconnect())

watch(
  () => props.title,
  () => nextTick(fit),
)
</script>

<template lang="pug">
div(ref="boxRef" class="w-full overflow-hidden")
  span(
    ref="rowRef"
    class="inline-flex items-center whitespace-nowrap gap-0.5 text-xs sm:text-sm font-medium"
    :style="{ transform: `scale(${scale})`, transformOrigin: 'left center' }"
  )
    template(v-for="(p, i) in parts" :key="i")
      span(v-if="p.kind === 'sep'" class="font-normal text-base-content/40") +
      span(v-else-if="p.kind === 'plain'" class="font-semibold") {{ p.text }}
      span(
        v-else
        class="word-tile rounded-full px-1.5 py-0.5"
        :class="PILL_CLS[p.kind] ?? 'word-tile--none'"
        :style="p.kind === 'slot' ? { borderStyle: 'dashed' } : undefined"
      ) {{ p.text }}
</template>
