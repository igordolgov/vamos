<script setup lang="ts">
// ============================================================
// QuizActive.vue — «Активный перевод» (RU → ES): вспомнить
// испанское слово по русскому и ВВЕСТИ его с клавиатуры.
// Не выбор из вариантов — активное воспроизведение: именно оно
// переводит слово в активный словарь.
//
// Проверка — без придирок: регистр, ¿?¡!. и УДАРЕНИЯ не важны
// («telefono» = «teléfono», клавиатура без испанской раскладки
// не превращается в ошибки). Верный акцентированный вариант
// показывается в фидбеке и озвучивается кнопкой.
// ============================================================
import { computed, nextTick, onMounted, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { normalizeTyped } from '#shared/progress-core'
import { classifyTypedDiff, pickWrongLead } from '#shared/feedback'
import { splitRuPrompt } from '#shared/phrases/ru'
import SpeakButton from './SpeakButton.vue'

const props = defineProps<{
  /** Русский промпт («телефон», «определённый артикль м.р.») */
  questionRu: string
  /** Каноничный ответ для ввода (нижний регистр) */
  typeAnswer: string
  /** Допустимые альтернативы написания (esAlt) */
  altTypeAnswers?: string[]
  /** Краткое пояснение (после ответа) */
  explanation?: string
  /** Строгий режим (экзамен): обратная связь нейтральная — без
   *  вероятностных подводок и подсказок-«почти»: экзамен —
   *  измерение, а не учёба (общий баннер «подсказки отключены») */
  strict?: boolean
}>()

const emit = defineEmits<{ answered: [correct: boolean]; next: [] }>()

const t = useT()
const input = ref('')
const revealed = ref(false)
const field = ref<HTMLInputElement | null>(null)
/** Подводка к верному ответу при промахе (вероятностная обратная
 *  связь, shared/feedback.ts): направляющая «почти — сверь конец
 *  слова» / мягкая «ещё не закрепилось» / обычная метка. В строгом
 *  режиме (экзамен) не меняется — остаётся нейтральной меткой */
const leadKey = ref('practice.answerWas')

/** Подсказки в скобках внутри промпта — серым (как в «Сборке фразы») */
const promptParts = computed(() => splitRuPrompt(props.questionRu ?? ''))

/** Верным считается совпадение с каноничным ответом или esAlt
 *  после нормализации (регистр/ударения/пунктуация не важны) */
const isCorrect = computed(() => {
  const typed = normalizeTyped(input.value)
  if (!typed) return false
  const variants = [props.typeAnswer, ...(props.altTypeAnswers ?? [])]
  return variants.some((v) => normalizeTyped(v) === typed)
})

function check() {
  if (revealed.value || !input.value.trim()) return
  const ok = isCorrect.value
  // Вероятностная подводка: чем набранное отличается от эталона
  // (shared/feedback.ts); в экзамене — нейтральная метка без подсказок
  if (!ok && !props.strict) {
    leadKey.value = pickWrongLead(
      classifyTypedDiff(input.value, [props.typeAnswer, ...(props.altTypeAnswers ?? [])]),
    )
  }
  revealed.value = true
  emit('answered', ok)
}

function onNext() {
  emit('next')
}

onMounted(() => {
  // Автофокус: режим ввода — клавиатура нужна сразу
  void nextTick(() => field.value?.focus())
})
</script>

<template lang="pug">
.card.bg-base-100.shadow-lg.border.border-base-300.w-full
  .card-body(class="gap-2 sm:gap-3 p-3 sm:p-4")
    // Задание: вспомни и введи слово
    .text-center
      p(class="text-sm text-base-content/60") {{ t('practice.questionRuEs') }}
      h2.text-xl.font-bold.text-base-content(class="sm:text-2xl")
        span(
          v-for="(p, i) in promptParts"
          :key="i"
          :class="p.hint ? 'font-normal text-base-content/50' : ''"
        ) {{ p.text }}

    // Поле ввода: до проверки — ввод, после — результат. Зона
    // зарезервирована (min-h на высоту результата с подписью и
    // озвучкой): карточка НЕ вырастает при проверке и кнопка
    // «Проверить»→«Дальше» не сдвигается (запрос пользователя —
    // появляющиеся блоки не должны двигать соседние)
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
        p(class="text-sm text-base-content/60 mt-1" v-if="!isCorrect") {{ t(leadKey) }}
        .flex.items-center.justify-center.gap-2.mt-1
          span.text-2xl.font-bold.text-primary {{ typeAnswer }}
          SpeakButton(:text="typeAnswer")

    // Кнопка: «Проверить» → «Дальше» на том же месте
    button.btn.text-lg(
      :class="revealed ? 'btn-primary' : 'bg-green-800 text-white'"
      :disabled="!revealed && !input.trim()"
      @click="revealed ? onNext() : check()"
    ) {{ revealed ? t('practice.next') : t('practice.check') }}
</template>
