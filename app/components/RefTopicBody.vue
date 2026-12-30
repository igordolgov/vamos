<script setup lang="ts">
// ============================================================
// RefTopicBody.vue — блоки темы справочника: текст, пункты,
// таблицы, примеры с озвучкой, сетка букв алфавита (тап —
// озвучивается название буквы и слово-пример). Общий для
// инлайн-раскрытия (мобильный) и модального окна (десктоп).
// lang — какой язык в примерах основной: 'es' (vamos) или
// 'ru' (davai). speak — функция озвучки из useSpeech
// (speakEs / speakRu); tapHint — переведённая подсказка
// «тапни по букве»; оба передаются страницей.
// ============================================================
import { onMounted, ref } from 'vue'
import type { RefBlock, RefLetter } from '#shared/data/reference'
import { speechAvailable } from '~/composables/useSpeech'
import SpeakButton from './SpeakButton.vue'
import TimeLine from './TimeLine.vue'

const props = withDefaults(
  defineProps<{
    blocks: RefBlock[]
    lang?: 'es' | 'ru'
    speak?: (text: string) => void
    tapHint?: string
  }>(),
  { lang: 'es' },
)

// Web Speech доступен только в браузере — проверяем после монтирования
const canSpeak = ref(false)
onMounted(() => {
  canSpeak.value = speechAvailable()
})

/** Тап по букве: название буквы + слово-пример одной фразой.
 *  say — TTS-надёжное написание названия, если оно есть (см. RefLetter.say) */
function playLetter(l: RefLetter): void {
  props.speak?.(`${l.say ?? l.name}. ${l.example}`)
}
</script>

<template lang="pug">
template(v-for="(b, i) in blocks" :key="i")
  p.text-sm(v-if="b.kind === 'text'") {{ b.text }}
  //- Цветовая линия времени: presente/прошедшие/будущее — одна шкала;
  //- подсветка — время темы (presente → presente, dos-pasados → пара)
  TimeLine(v-else-if="b.kind === 'timeline'" class="mb-1" :highlight="b.highlight")
  ul.list-disc.list-inside.text-sm.flex.flex-col.gap-1(v-else-if="b.kind === 'points'")
    li(v-for="(item, j) in b.items" :key="j") {{ item }}
  //- Таблица: w-full — заполняет контейнер целиком; text-xs + узкие
  //- поля ячеек — на мобильном таблица умещается по ширине без
  //- горизонтальной прокрутки (жалоба: «некоторые таблицы имеют
  //- горизонтальную прокрутку — неудобно анализировать»).
  //- Перенос — «как в типографике»: обычные слова уходят на новую
  //- строку ЦЕЛИКОМ (wrap-break-word; прежний wrap-anywhere рвал
  //- слова посреди строки без дефиса — жалоба пользователя), а слово
  //- длиннее колонки переносится по слогам с дефисом: hyphens:auto +
  //- явный lang на thead/tbody (шапка — язык интерфейса, содержимое —
  //- целевой; словарь переносов выбирается по языку). Словарные
  //- переносы заодно учитываются в min-content — колонки не
  //- разъезжаются. whitespace-normal на th (DaisyUI держит nowrap) не
  //- даёт шапке «Masculino/neutro» мешать сжатию; обёртка
  //- overflow-x-auto остаётся страховкой для крайних случаев.
  //- sm+ — обычный размер шрифта, поля DaisyUI и nowrap-шапка как раньше
  .overflow-x-auto(v-else-if="b.kind === 'table'")
    table.table.table-sm.table-zebra(
      class="w-full text-xs sm:text-sm wrap-break-word [hyphens:auto] [-webkit-hyphens:auto]"
    )
      thead(:lang="lang === 'ru' ? 'es' : 'ru'")
        tr
          th(v-for="h in b.head" :key="h" class="px-1.5 py-1 align-top whitespace-normal sm:whitespace-nowrap sm:px-3 sm:py-1.5") {{ h }}
      tbody(:lang="lang")
        tr(v-for="(row, j) in b.rows" :key="j")
          td(v-for="(cell, k) in row" :key="k" class="px-1.5 py-1 align-top sm:px-3 sm:py-1.5") {{ cell }}
  //- Алфавит: сетка тапабельных карточек-букв
  div(v-else-if="b.kind === 'letters'")
    .flex.items-center.gap-1(
      class="mb-1.5 text-xs text-base-content/50"
      v-if="canSpeak"
    )
      AppIcon(name="volume-2" class="text-sm")
      span {{ tapHint }}
    .grid(class="grid-cols-4 gap-1.5 sm:grid-cols-6 md:grid-cols-8")
      button.flex.flex-col.items-center.justify-center(
        class="gap-0.5 rounded-xl bg-base-200 border border-base-300 px-1 py-2 transition hover:bg-base-300 active:scale-90"
        v-for="(l, j) in b.items"
        :key="j"
        :title="l.name"
        :aria-label="l.name"
        @click="playLetter(l)"
      )
        span(class="text-2xl font-bold leading-none") {{ l.letter }}
        span(class="text-[10px] leading-tight text-base-content/60 text-center") {{ l.hint }}
        span(class="text-xs font-medium mt-0.5") {{ l.example }}
        span(class="text-[10px] leading-tight text-base-content/50") {{ l.exampleTr }}
  .flex.flex-col(class="gap-1.5" v-else-if="b.kind === 'examples'")
    .flex.items-center.justify-between(
      class="gap-2 bg-base-200 px-2 py-1 rounded-lg"
      v-for="(ex, j) in b.items"
      :key="j"
    )
      .flex.flex-col.min-w-0
        span.text-sm.font-medium {{ lang === 'ru' ? ex.ru : ex.es }}
        span.text-xs(class="text-base-content/60") {{ lang === 'ru' ? ex.es : ex.ru }}
      SpeakButton(:text="lang === 'ru' ? ex.ru : ex.es")
</template>
