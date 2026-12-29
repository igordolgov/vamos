<script setup lang="ts">
// ============================================================
// PosWordsModal.vue — список слов кольца прогресса (дашборд).
//
// Клик по кольцу «Прогресс по частям речи» открывает модалку со
// словами ТОЛЬКО этой части речи — ровно набором, который считается
// в кольце (known/total из progressByPos). Слова сгруппированы по
// урокам — видно, в каком уроке изучается каждое; у группы свой
// счётчик «выучено / всего». У слова — пилюля статуса (как в карточке
// слова: выучено / в процессе / новое) и озвучка. Закрытие: ✕, клик
// по фону или Escape.
//
// Родитель монтирует компонент только в открытом состоянии (v-if),
// поэтому словарь тянется ленивым чанком и не попадает в стартовый
// бандл дашборда. Прогресс — реактивный проп: сразу после ответа
// статусы и счётчики в открытом списке пересчитываются.
// ============================================================
import { computed, onMounted, onUnmounted } from 'vue'
import type { PartOfSpeech, Progress } from '#shared/types'
import { POS_LABELS } from '#shared/pos'
import { posWordGroups, type PosWordStatus } from '#shared/pos-words'
import { useT, useLocale } from '~/composables/useI18n'
import SpeakButton from './SpeakButton.vue'

const props = defineProps<{
  /** Часть речи выбранного кольца */
  pos: PartOfSpeech
  /** Прогресс изучения (реактивный) */
  progress: Progress
}>()

const emit = defineEmits<{ close: [] }>()

const t = useT()
const locale = useLocale()

const meta = computed(() => POS_LABELS[props.pos])
const label = computed(() => (locale.value === 'es' ? meta.value.es : meta.value.ru))
const icon = computed(() => meta.value.icon)

// Группы по урокам + суммарные счётчики (совпадают с числами кольца)
const groups = computed(() => posWordGroups(props.progress, props.pos))
const known = computed(() => groups.value.reduce((sum, g) => sum + g.known, 0))
const total = computed(() => groups.value.reduce((sum, g) => sum + g.words.length, 0))

const statusBadge = (status: PosWordStatus) =>
  status === 'known' ? 'badge-success' : status === 'progress' ? 'badge-warning' : 'badge-ghost'
const statusText = (status: PosWordStatus) =>
  status === 'known'
    ? t('words.known')
    : status === 'progress'
      ? t('words.inProgress')
      : t('words.new')

function close() {
  emit('close')
}

// Escape закрывает (div-модалка без нативного <dialog> — слушаем сами;
// слушатель живёт вместе с компонентом: v-if снимает его автоматически)
function onGlobalKey(e: KeyboardEvent) {
  if (e.key === 'Escape') close()
}

onMounted(() => {
  window.addEventListener('keydown', onGlobalKey)
  // Фон не скроллится, пока список открыт (как в модалке справочника)
  document.documentElement.style.overflow = 'hidden'
})

onUnmounted(() => {
  window.removeEventListener('keydown', onGlobalKey)
  document.documentElement.style.overflow = ''
})
</script>

<template lang="pug">
//- Родитель монтирует модалку только в открытый момент (v-if);
//- modal-open — показ div-модалки в daisyUI 5. На телефоне окно
//- снизу (удобно большим пальцем), на десктопе — по центру
.modal.modal-bottom.modal-open(class="sm:modal-middle" @click.self="close")
  .modal-box(role="dialog" aria-modal="true" :aria-label="label" class="max-w-3xl lg:max-w-5xl")
    //- Липкая шапка: часть речи, счётчик кольца и закрытие видны при скролле
    .sticky.top-0.z-10.flex.items-start.justify-between.gap-3(
      class="bg-base-100 pb-3 mb-2 border-b border-base-300"
    )
      .flex.items-center.gap-2.min-w-0
        AppIcon(:name="icon" class="text-xl text-primary shrink-0")
        h2.card-title.text-lg.truncate {{ label }}
        span.badge.badge-primary.badge-sm.font-medium.shrink-0 {{ known }} / {{ total }}
      button.btn.btn-ghost.btn-sm.btn-circle(
        :aria-label="t('common.close')"
        :title="t('common.close')"
        @click="close"
      )
        AppIcon(name="x" class="text-base")
    p.text-xs(class="text-base-content/55 mb-3") {{ t('dash.posWordsHint') }}

    //- Слова по урокам: строка «урок N · название» + счётчик группы
    .flex.flex-col(class="gap-4")
      section(v-for="g in groups" :key="g.lesson")
        .flex.items-baseline.justify-between(class="gap-2 mb-1")
          h3.font-semibold.text-sm.min-w-0.truncate {{ t('reference.lesson') }} {{ g.lesson }} · {{ locale === 'es' ? g.titleEs : g.titleRu }}
          span.badge.badge-sm.shrink-0(
            :class="g.known === g.words.length ? 'badge-success badge-outline' : 'badge-ghost'"
          ) {{ g.known }} / {{ g.words.length }}
        //- Строки слов: от sm — в 2 колонки (список компактнее), на
        //- телефоне — один столбик. Пилюля статуса — крайняя справа
        .grid.grid-cols-1(class="gap-x-4 sm:grid-cols-2")
          .flex.items-center(v-for="item in g.words" :key="item.word.id" class="gap-1.5 py-1 min-w-0")
            span.font-semibold.text-primary.truncate {{ item.word.es }}
            SpeakButton(:text="item.word.es")
            span.truncate.min-w-0.flex-1(class="text-sm text-base-content/60") {{ item.word.ru.join(', ') }}
            span.badge.badge-sm.font-medium.shrink-0(:class="statusBadge(item.status)") {{ statusText(item.status) }}
</template>
