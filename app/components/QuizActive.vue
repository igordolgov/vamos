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
// import { useKbReveal } from '~/composables/useKbReveal'
import { useLeadMemory } from '~/composables/useLeadMemory'
import { normalizeTyped } from '#shared/progress-core'
import { classifyTypedDiff, pickWrongLead, hintMask, type Scaffold } from '#shared/feedback'
import { splitRuPrompt } from '#shared/phrases/ru'
import SpeakButton from './SpeakButton.vue'
import AppIcon from './AppIcon.vue'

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
  /** Лестница опор (ZPD, Волна 2): уровень подсказок перед ответом —
   *  по серии верных подряд в сессии (practice.vue → scaffoldLevel):
   *  full — обе ступени, light — только лёгкая, none — без кнопки */
  scaffold?: Scaffold
}>()

const emit = defineEmits<{ answered: [correct: boolean]; next: []; guessed: [] }>()

const t = useT()
const fb = useLeadMemory()
const input = ref('')
const revealed = ref(false)
const field = ref<HTMLInputElement | null>(null)
/** Кнопка «Проверить/Дальше» — useKbReveal подводит её над клавиатуру */
// const btn = ref<HTMLButtonElement | null>(null)
// // Пока поле в фокусе, клавиатура сжимает визуальный вьюпорт: запас
// // прокрутки (--kb-inset) + scrollIntoView — кнопка не остаётся за
// // клавиатурой (запрос пользователя, resizes-visual не перестраивает
// // страницу)
// useKbReveal(btn, field)
/** Подводка к верному ответу при промахе (вероятностная обратная
 *  связь, shared/feedback.ts): направляющая «почти — сверь конец
 *  слова» / мягкая «ещё не закрепилось» / обычная метка. В строгом
 *  режиме (экзамен) не меняется — остаётся нейтральной меткой */
const leadKey = ref('practice.answerWas')

// ============================================================
// ЛЕСТНИЦА ОПОР (ZPD, Волна 2): подсказка ПЕРЕД ответом — ступень 1
// «N букв, на -X» (направляющая: длина и последняя буква, ответ не
// раскрывает), ступень 2 — маска «T ••••». Доступность ступеней —
// из практики (scaffold — по серии верных подряд; снятая опора
// возвращается после промаха); в экзамене (strict) подсказок нет.
// Строка живёт внутри зарезервированной зоны ввода — «Проверить»
// не сдвигается
// ============================================================
const scaffoldLv = computed(() => props.scaffold ?? 'full')
const canHint = computed(() => !props.strict && scaffoldLv.value !== 'none')
const hintMax = computed(() => (scaffoldLv.value === 'full' ? 2 : 1))
const hintLevel = ref(0)
const hintText = computed(() => {
  if (hintLevel.value <= 0) return ''
  if (hintLevel.value === 1) {
    // Только буквы: у ответов-фраз («Oye, ¿qué pasa?») пунктуация
    // считалась буквами, и знак вопроса становился «последней
    // буквой» подсказки (жалоба) — «10 букв, на -a» вместо «13
    // букв, на -?»
    const a = props.typeAnswer.replace(/\P{L}/gu, '')
    return t('practice.hintLen', { n: a.length, ch: a.slice(-1) })
  }
  return hintMask(props.typeAnswer)
})
const hintMore = computed(() => hintLevel.value < hintMax.value)
function showHint() {
  if (hintLevel.value < hintMax.value) hintLevel.value++
}

// ============================================================
// SRL-мониторинг (Волна 3): честная метка после ВЕРНОГО ответа —
// «Знал» или «Догадался». «Догадался» emit('guessed') → практика
// добавит упражнение в очередь повторения сессии: верный ответ с
// низкой уверенностью — не закрепление. Ряд НИЖЕ кнопки — карточка
// дорастает вниз, «Дальше» не сдвигается. В экзамене (strict) метки
// нет — измерение, а не учёба
// ============================================================
const tagged = ref(false)
function tag(knew: boolean) {
  tagged.value = true
  if (!knew) emit('guessed')
}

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
      Math.random,
      fb.recentLeads(),
    )
    fb.rememberLead(leadKey.value)
  }
  revealed.value = true
  emit('answered', ok)
}

function onNext() {
  emit('next')
}

// ============================================================
// «Время вышло» (экзамен): ввод не проверялся — раскрываем ответ
// как неверный (набранное остаётся как есть: пусто или черновик).
// Подводка остаётся нейтральной «Верный ответ», как в strict.
// Экзамен-страница после этого сама переходит к следующему вопросу
// ============================================================
function revealTimeout() {
  if (revealed.value) return
  revealed.value = true
  emit('answered', false)
}

defineExpose({ revealTimeout })

onMounted(() => {
  // Автофокус: режим ввода — клавиатура нужна сразу
  void nextTick(() => field.value?.focus())
})
</script>

<template lang="pug">
.card.bg-base-100.shadow-lg.border.border-base-300.w-full
  .card-body(class="gap-2 sm:gap-3 p-3 sm:p-4")
    //- Задание: вспомни и введи слово
    .text-center
      p(class="text-sm text-base-content/60") {{ t('practice.questionRuEs') }}
      h2.text-xl.font-bold.text-base-content(class="sm:text-2xl")
        span(
          v-for="(p, i) in promptParts"
          :key="i"
          :class="p.hint ? 'font-normal text-base-content/50' : ''"
        ) {{ p.text }}

    //- Поле ввода: до проверки — ввод, после — результат. Зона
    //- зарезервирована (min-h на высоту результата с подписью и
    //- озвучкой): карточка НЕ вырастает при проверке и кнопка
    //- «Проверить»→«Дальше» не сдвигается (запрос пользователя —
    //- появляющиеся блоки не должны двигать соседние)
    div(class="flex flex-col justify-center min-h-[92px]")
      template(v-if="!revealed")
        input.input.input-lg.w-full.text-center.text-xl(
          ref="field"
          v-model="input"
          type="text"
          :placeholder="t('practice.typeHere')"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          @keyup.enter="check()"
        )
        //- Лестница опор: кнопка/подсказка в зарезервированной строке —
        //- карточка не прыгает при показе ступеней. Пока подсказка не
        //- открыта, строку занимает ПЛАН (SRL, Волна 3): планирование
        //- перед ответом. План — не опора: ответ не раскрывает и живёт
        //- на всех уровнях лестницы; в экзамене строки нет
        .flex.items-center.justify-center.gap-2.min-h-7.mt-1(v-if="!strict")
          p.text-sm.font-medium(class="text-primary/80" v-if="hintText") {{ hintText }}
          p.text-xs(v-else class="text-base-content/40") {{ t('srl.planActive') }}
          button.btn.btn-ghost.btn-xs(v-if="canHint && hintMore" @click="showHint()")
            AppIcon(name="lightbulb" class="text-sm")
            | {{ hintLevel === 0 ? t('practice.hint') : t('practice.hintMore') }}
      .text-center(v-else)
        p.text-2xl.font-bold(class="animate-feedback" :class="isCorrect ? 'text-success' : 'text-error'")
          | {{ isCorrect ? '✓' : '✗' }} {{ input.trim() }}
        p(class="mt-1 text-sm text-base-content/60" v-if="!isCorrect") {{ t(leadKey) }}
        .flex.items-center.justify-center.gap-2.mt-1
          span.text-2xl.font-bold.text-primary {{ typeAnswer }}
          SpeakButton(:text="typeAnswer")

    //- Кнопка: «Проверить» → «Дальше» на том же месте
    button.btn.text-lg(
      ref="btn"
      :class="revealed ? 'btn-primary' : 'bg-green-800 text-white'"
      :disabled="!revealed && !input.trim()"
      @click="revealed ? onNext() : check()"
    ) {{ revealed ? t('practice.next') : t('practice.check') }}

    //- SRL-мониторинг: честная метка после верного ответа — ниже
    //- кнопки («Дальше» не сдвигается), в экзамене нет
    .flex.items-center.justify-center.gap-2(v-if="revealed && isCorrect && !strict && !tagged")
      p.text-xs(class="text-base-content/50") {{ t('srl.tagTitle') }}
      button.btn.btn-ghost.btn-xs(@click="tag(true)") {{ t('srl.knew') }}
      button.btn.btn-ghost.btn-xs(@click="tag(false)") {{ t('srl.guessed') }}
</template>
