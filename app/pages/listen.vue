<script setup lang="ts">
// ============================================================
// pages/listen.vue — «Испанский за рулём»: пассивное прослушивание
// выученных фраз. Сигнал → испанский → пауза на «подумай» → русский
// → пауза → следующая. Только Play/Pause и Prev/Next — минимум для
// вождения. Никаких настроек и списков на главном экране.
//
// Источник — buildListenQueue (useListen.ts): due-фразы SM-2 +
// слабые фразы, интерливинг по шаблону. Новичку — EmptyState с
// призывом потренироваться.
// ============================================================
import { onMounted, onBeforeUnmount, ref, computed } from 'vue'
import { useProgress } from '~/composables/useProgress'
import { useT } from '~/composables/useI18n'
import { buildListenQueue, useListen } from '~/composables/useListen'

const t = useT()
const { progress, ensureLoaded } = useProgress()
const {
  queue, index, phase, playing, pattern,
  start, pause, resume, skip, stop,
} = useListen()

const loading = ref(true)
const empty = ref(false)

onMounted(async () => {
  await ensureLoaded()
  const items = buildListenQueue(progress.value)
  loading.value = false
  if (items.length === 0) { empty.value = true; return }
  start(items)
})
onBeforeUnmount(stop)

const currentItem = computed(() => queue.value[index.value] ?? null)
const progressPct = computed(() =>
  queue.value.length ? Math.round(((index.value + 1) / queue.value.length) * 100) : 0,
)
// Что сейчас звучит (ES или RU) — маленькая подпись над фразой.
// es-only: русской фазы нет — в паузах остаётся испанский (перевод
// не звучит, значит и не должен всплывать на экране)
const sideLabel = computed(() => {
  if (pattern.value === 'es-only') return 'ES'
  return phase.value === 'target' || phase.value === 'chime' ? 'ES' : 'RU'
})
const currentText = computed(() => {
  const it = currentItem.value
  if (!it) return ''
  return sideLabel.value === 'ES' ? it.es : it.ru
})
</script>

<template lang="pug">
.min-h-dvh.flex.flex-col(class="bg-base-200")
  // ── Верх: счётчик и полоса прогресса ──
  .pt-6.px-4(v-if="!loading && !empty")
    .flex.justify-center.items-center.gap-2
      span.text-sm(class="text-base-content/60") {{ index + 1 }}
      span.text-sm(class="text-base-content/40") /
      span.text-sm(class="text-base-content/60") {{ queue.length }}
    .h-1.rounded-full.mt-3.mx-auto(class="bg-base-300 max-w-md overflow-hidden")
      .h-full.rounded-full.transition-all(
        class="bg-primary duration-500"
        :style="{ width: progressPct + '%' }"
      )

  // ── Загрузка ──
  .flex-1.flex.items-center.justify-center(v-if="loading")
    span.loading.loading-spinner.loading-lg

  // ── Пустое состояние ──
  .flex-1.flex.flex-col.items-center.justify-center.px-6(v-else-if="empty")
    p.text-center.mb-4.text-lg(class="text-base-content/70")
      | Пока нечего слушать — потренируйся в Практике или Конструкторе
    .flex.gap-2
      NuxtLink.btn.btn-primary(to="/practice") В практику
      NuxtLink.btn.btn-ghost(to="/phrases") В конструктор

  // ── Плеер ──
  template(v-else)
    // Центр: большая кнопка Play/Pause (96×96)
    .flex-1.flex.items-center.justify-center
      button.btn.btn-circle.btn-primary(
        style="width: 96px; height: 96px"
        :aria-label="playing ? t('listen.pause') : t('listen.play')"
        @click="playing ? pause() : resume()"
      )
        AppIcon(:name="playing ? 'pause' : 'play'" class="w-12 h-12")

    // Низ: Prev/Skip + текущая фраза мелко (для контроля)
    .pb-8.flex.flex-col.items-center.gap-4
      .flex.gap-8
        button.btn.btn-circle.btn-ghost(
          style="width: 60px; height: 60px"
          :disabled="index <= 0"
          :aria-label="'Назад'"
          @click="skip(-1)"
        )
          AppIcon(name="skip-back" class="w-7 h-7")
        button.btn.btn-circle.btn-ghost(
          style="width: 60px; height: 60px"
          :disabled="index >= queue.length - 1"
          :aria-label="'Пропустить'"
          @click="skip(1)"
        )
          AppIcon(name="skip-forward" class="w-7 h-7")

      // Текущая фраза — только для контроля (не для чтения на ходу)
      .text-center.px-6(v-if="currentItem" style="max-width: 500px")
        p.text-xs.font-semibold.uppercase.tracking-wider(
          class="text-base-content/40"
        ) {{ sideLabel }}
        p.text-base.font-medium(class="mt-1 text-base-content/70") {{ currentText }}
</template>
