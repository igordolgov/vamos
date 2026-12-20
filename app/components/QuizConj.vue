<script setup lang="ts">
// ============================================================
// QuizConj.vue — «Спряжения»: угадай форму глагола.
//
// По мотивам Conjugato (pronoun + infinitive → введи форму) и
// таблиц-подсказок Полиглота, но в механике vamos: ось (время)
// подписана ЧИПОМ, а не таблицей — одна форма за раз, только
// встречавшийся глагол.
//
// Проверка — двухступенчатая, в духе приложения («клавиатура без
// испанской раскладки не превращается в ошибки»):
// — точное совпадение (регистр не важен, УДАРЕНИЯ ВАЖНЫ) — верно;
// — совпадение без ударений — тоже верно (как во всех вводах
//   приложения), но с пометкой «Проверь ударение»: в спряжении
//   ударение различает времена (hablo/habló), каноничная форма
//   с ударением показывается в фидбеке всегда.
// ============================================================
import { computed, nextTick, onMounted, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { normalizeTyped } from '#shared/progress-core'
import { CONJ_PRONOUNS } from '#shared/conj'
import type { ConjAxis } from '#shared/practice'
import type { VerbPerson } from '#shared/types'
import SpeakButton from './SpeakButton.vue'

const props = defineProps<{
  /** Инфинитив испанский (levantarse) */
  questionEs: string
  /** Русский инфинитив/перевод («вставать») */
  questionRu: string
  /** Ось (время/наклонение) */
  conjAxis: ConjAxis
  /** Лицо (для императивных осей не приходит — форма одна) */
  conjPerson?: VerbPerson
  /** Каноничная форма для ввода (нижний регистр) */
  typeAnswer: string
  /** Каноничная форма как показывать (частицы, ударения) */
  answerEs: string
  /** Пояснение после ответа: «prefieres — ты предпочитаешь» */
  explanation?: string
}>()

const emit = defineEmits<{ answered: [correct: boolean]; next: [] }>()

const t = useT()
const input = ref('')
const revealed = ref(false)
const field = ref<HTMLInputElement | null>(null)

/** Подлежащее-местоимение промпта: «tú», для императивов — «(ты)»/«(usted)» */
const pron = computed(() => {
  if (props.conjAxis === 'impT' || props.conjAxis === 'impNeg') return 'tú'
  if (props.conjAxis === 'impU') return 'usted'
  return props.conjPerson ? CONJ_PRONOUNS[props.conjPerson] : ''
})

/** Запрет рисуется с «No …» — каноничный ответ в данных без частицы */
const negated = computed(() => props.conjAxis === 'impNeg')
const canonical = computed(() => (negated.value ? 'No ' + props.answerEs : props.answerEs))

/** Точное совпадение: регистр не важен, ударения ВАЖНЫ */
const isExact = computed(() => {
  const typed = input.value.trim().toLowerCase()
  if (!typed) return false
  if (typed === props.typeAnswer.toLowerCase()) return true
  // Запрет показывается с «no»: разрешаем ввод с частицей и без
  if (negated.value) {
    const withNo = 'no ' + props.typeAnswer.toLowerCase()
    return typed === withNo
  }
  return false
})

/** Совпадение без ударений/пунктуации (нормализация приложения) */
const isLoose = computed(() => {
  const typed = normalizeTyped(input.value)
  if (!typed) return false
  const variants = [props.typeAnswer]
  if (negated.value) variants.push('no ' + props.typeAnswer)
  return variants.some((v) => normalizeTyped(v) === typed)
})

const isCorrect = computed(() => isExact.value || isLoose.value)
/** Верно без ударения — считаем верным (политика приложения), но
 *  подсвечиваем: в спряжении ударение различает формы (hablo/habló) */
const accentMiss = computed(() => !isExact.value && isLoose.value)

function check() {
  if (revealed.value || !input.value.trim()) return
  revealed.value = true
  emit('answered', isCorrect.value)
}

function onNext() {
  emit('next')
}

onMounted(() => {
  // Автофокус: ввод формы — клавиатура нужна сразу
  void nextTick(() => field.value?.focus())
})
</script>

<template lang="pug">
.card.bg-base-100.shadow-lg.border.border-base-300.w-full
  .card-body(class="gap-2 sm:gap-3 p-3 sm:p-4")
    // Задание: ось чипом + инфинитив + местоимение
    .text-center
      p(class="text-sm text-base-content/60") {{ t('conj.question') }}
      .badge.badge-sm.badge-primary.badge-outline.mb-1 {{ t('conj.axis.' + conjAxis) }}
      h2.text-xl.font-bold.text-base-content(class="sm:text-2xl")
        | {{ questionEs }}
      p(class="text-sm text-base-content/60") {{ questionRu }}
      p.font-semibold.text-primary
        template(v-if="negated") No · {{ pron }}
        template(v-else) {{ pron }}

    // Поле ввода: до проверки — ввод, после — результат. Зона
    // зарезервирована (min-h), карточка не прыгает при проверке
    div(class="min-h-[92px] flex flex-col justify-center")
      input.input.input-lg.w-full.text-center.text-xl(
        v-if="!revealed"
        ref="field"
        v-model="input"
        type="text"
        :placeholder="t('practice.typeHere')"
        autocomplete="off"
        autocapitalize="none"
        spellcheck="false"
        @keyup.enter="check()"
      )
      .text-center(v-else)
        p.text-2xl.font-bold(class="animate-feedback" :class="isCorrect ? 'text-success' : 'text-error'")
          | {{ isCorrect ? '✓' : '✗' }} {{ input.trim() }}
        p(class="text-sm text-base-content/60 mt-1" v-if="!isCorrect") {{ t('practice.answerWas') }}
        .flex.items-center.justify-center.gap-2.mt-1
          span.text-2xl.font-bold.text-primary {{ canonical }}
          SpeakButton(:text="answerEs")
        // Совпадение без ударений: верно, но ударение в форме значимо
        p.text-xs.mt-1(v-if="accentMiss" class="text-warning")
          | {{ t('conj.accentNote') }} {{ canonical }}
        p(class="text-sm mt-1" v-if="explanation" :class="isCorrect ? 'text-base-content/60' : 'text-base-content/70'") {{ explanation }}

    // Кнопка: «Проверить» → «Дальше» на том же месте
    button.btn.text-lg(
      :class="revealed ? 'btn-primary' : 'bg-green-800 text-white'"
      :disabled="!revealed && !input.trim()"
      @click="revealed ? onNext() : check()"
    ) {{ revealed ? t('practice.next') : t('practice.check') }}
</template>
