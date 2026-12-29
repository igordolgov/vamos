<script setup lang="ts">
// ============================================================
// WordCard.vue — карточка слова: испанское слово, перевод,
// грамматические данные, статус и озвучка. Пилюля статуса
// («выучено»/«в процессе»/«новое») — крайний правый элемент строки;
// кнопка «Уже знал» видна, пока слово НЕ выучено (слово считается
// выученным и включается во фразы, как пройденное в уроках).
// ============================================================
import { computed } from 'vue'
import type { PartOfSpeech, Word } from '#shared/types'
import { POS_LABELS } from '#shared/pos'
import { useT, useLocale } from '~/composables/useI18n'
import { phrasesWord } from '#shared/i18n/plural'
import SpeakButton from './SpeakButton.vue'

const props = defineProps<{
  word: Word
  /** Статус: known / progress / new */
  status?: 'known' | 'progress' | 'new'
  /** Сколько фраз откроет это слово (проекция) */
  unlock?: number | null
  /** Слово уже помечено «Уже знал» — кнопка показывает состояние */
  starred?: boolean
}>()

const emit = defineEmits<{ 'toggle-star': [] }>()

const t = useT()
const locale = useLocale()
const posLabel = computed(() => POS_LABELS[props.word.pos])
const statusBadge = computed(() => {
  if (props.status === 'known') return 'badge-success'
  if (props.status === 'progress') return 'badge-warning'
  return 'badge-ghost'
})
const statusText = computed(() => {
  if (props.status === 'known') return t('words.known')
  if (props.status === 'progress') return t('words.inProgress')
  return t('words.new')
})

/** Часть речи в единственном числе — для мета-строки карточки */
const POS_SINGULAR: Record<PartOfSpeech, { ru: string; es: string }> = {
  pronoun: { ru: 'местоимение', es: 'pronombre' },
  determiner: { ru: 'артикль', es: 'artículo' },
  verb: { ru: 'глагол', es: 'verbo' },
  noun: { ru: 'существительное', es: 'sustantivo' },
  adjective: { ru: 'прилагательное', es: 'adjetivo' },
  preposition: { ru: 'предлог', es: 'preposición' },
  adverb: { ru: 'наречие', es: 'adverbio' },
  question: { ru: 'вопрос', es: 'pregunta' },
  conjunction: { ru: 'союз', es: 'conjunción' },
  number: { ru: 'числительное', es: 'número' },
  construction: { ru: 'конструкция', es: 'construcción' },
}
const posSingular = computed(() => POS_SINGULAR[props.word.pos][locale.value === 'es' ? 'es' : 'ru'])

/** Латиноамериканская парадигма: yo, tú, él/ella/Ud., nosotros,
 *  ellos/ellas/Uds. — пять лиц (usted спрягается как él/ella,
 *  ustedes — как ellos: подпись показывает это) */
const persons = ['yo', 'tú', 'él/ella/Ud.', 'nosotros', 'ellos/ellas/Uds.'] as const

/** Спряжение глагола в настоящем времени (без 2p — слот хранится
 *  в данных, но в латиноамериканском курсе не показывается).
 *  Безличные глаголы (llueve, nieva): формы других лиц НЕ существуют
 *  («yo nievo» — не испанский) — показывается единственная форма */
const conjugationRows = computed(() => {
  const v = props.word.verb
  if (!v) return []
  if (v.impersonal) {
    return [{ person: t('words.impersonal'), form: v.forms['3s'] }]
  }
  const keys = ['1s', '2s', '3s', '1p', '3p'] as const
  return persons.map((p, i) => ({
    person: p,
    form: v.forms[keys[i]!],
  }))
})

/** Формы прилагательного / определителя */
const adjForms = computed(() => {
  if (!props.word.adj) return null
  return [
    props.word.adj!.m,
    props.word.adj!.f,
    props.word.adj!.mp,
    props.word.adj!.fp,
  ]
})

/** Род и мн.ч. существительного */
const nounInfo = computed(() => {
  if (props.word.pos !== 'noun') return null
  return {
    gender: props.word.gender === 'f' ? 'ж.р. (la)' : 'м.р. (el)',
    plural: props.word.nounPlural,
  }
})
</script>

<template lang="pug">
.card.bg-base-100.border.border-base-300.shadow-sm(
  class="hover:shadow-md hover:border-primary/40 transition-all duration-200"
)
  .card-body.p-3(class="gap-1.5 lg:gap-1 lg:p-2.5")
    //- Заголовок: слово, озвучка и пилюли статуса — в одной строке
    .flex.flex-wrap.items-center(class="gap-x-2 gap-y-1")
      h3.font-bold.text-xl.leading-tight.text-primary(class="break-words") {{ word.es }}
      SpeakButton(:text="word.es")
      .flex.items-center.gap-1(class="ml-auto shrink-0")
        //- «Уже знал»: пометка знания слова прямо из словаря — только пока
        //- слово НЕ выучено (у выученного кнопка не нужна и не показывается).
        //- Повторный клик снимает пометку (случайный клик не лишает контроля)
        button.btn.btn-xs.px-2(
          v-if="status !== 'known'"
          :class="starred ? 'btn-success btn-outline font-medium' : 'btn-ghost text-base-content/45'"
          :aria-pressed="!!starred"
          :aria-label="t('words.markKnown') + ': ' + word.es"
          @click.stop="emit('toggle-star')"
        )
          AppIcon(:name="starred ? 'check' : 'sparkle'" class="mr-1 inline-block align-[-0.15em]")
          | {{ t('words.markKnown') }}
        //- Пилюля степени выученности — крайний правый элемент строки
        span.badge.badge-sm.font-medium(:class="statusBadge") {{ statusText }}

    //- Перевод (+ альтернативные испанские варианты, если есть)
    p.font-medium(class="text-base-content/85")
      | {{ word.ru.join(', ') }}
      span(
        v-if="word.esAlt && word.esAlt.length"
        class="ml-1.5 font-normal text-[0.8125rem] text-base-content/45"
      )
        | = {{ word.esAlt.join(', ') }}

    //- Подсказка
    p(v-if="word.ruHint" class="text-[0.8125rem] leading-snug text-base-content/55") {{ word.ruHint }}

    //- Часть речи + грамматика существительного (род, мн.ч.)
    p(class="text-[0.8125rem] text-base-content/60")
      AppIcon(:name="posLabel.icon" class="mr-1 inline-block align-[-0.15em] opacity-80")
      | {{ posSingular }}
      template(v-if="nounInfo")
        | &nbsp;· {{ nounInfo.gender }} · мн.ч.: {{ nounInfo.plural }}

    //- Грамматика (спряжение глагола, формы прилагательного) —
    //- СВОРАЧИВАЕМАЯ и закрыта по умолчанию (внешний аудит UI/UX:
    //- «технические метки — в подсказку», «длинные грамматические
    //- таблицы без визуальных пауз»): полная парадигма на каждой
    //- карточке превращала урок в технический дашборд, а слова
    //- отодвигала под фолд. Теперь карточка компактна, а формы —
    //- одним тапом. <details> — нативные доступность и клавиатура,
    //- без JS; содержимое остаётся в DOM (поиск/скринридеры)
    details.grammar(v-if="conjugationRows.length || adjForms" class="mt-0.5")
      summary.grammar-sum {{ t('words.grammar') }}
      .pt-1
        //- Прилагательное: формы
        p(v-if="adjForms" class="text-[0.8125rem] text-base-content/60")
          | {{ t('words.forms') }}: {{ adjForms.join(' · ') }}
        //- Глагол: спряжение (настоящее время, все лица)
        template(v-if="conjugationRows.length")
          p(class="mb-1 text-[0.8125rem] text-base-content/60") {{ t('words.conjugation') }}
          .grid.grid-cols-2(class="gap-x-3 gap-y-0.5 sm:grid-cols-3")
            //- min-w-0 + break-words: длинная форма не должна расширять ячейку
            //- и выталкивать грид за край узкой карточки (4–5 колонок на десктопе)
            p(v-for="row in conjugationRows" :key="row.person" class="min-w-0 text-[0.8125rem]")
              span(class="text-base-content/45") {{ row.person }}
              span.font-medium.ml-1(class="break-words") {{ row.form }}

    //- Проекция «выучишь — узнаешь» (мотивирующая — остаётся видимой)
    p(v-if="unlock && unlock > 0" class="mt-0.5 text-[0.8125rem] text-secondary")
      AppIcon(name="zap" class="mr-1.5 inline-block align-[-0.15em]")
      | {{ t('words.youLearn', { n: unlock.toLocaleString('ru-RU'), w: phrasesWord(unlock, locale) }) }}
</template>

<style scoped>
/* Сворачиваемая грамматика: системный маркер <summary> спрятан,
   вместо него — CSS-каретка (повёрнутый квадрат с правой/нижней
   границей), вращающаяся при открытии. 180ms на easing анимаций
   приложения; prefers-reduced-motion — мгновенно */
.grammar-sum {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  cursor: pointer;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--color-base-content);
  opacity: 0.55;
  list-style: none;
}

.grammar-sum::-webkit-details-marker {
  display: none;
}

.grammar-sum::after {
  content: '';
  width: 0.4rem;
  height: 0.4rem;
  margin-top: -0.15rem;
  border-right: 1.5px solid currentColor;
  border-bottom: 1.5px solid currentColor;
  transform: rotate(45deg);
  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
}

.grammar[open] .grammar-sum {
  opacity: 0.7;
}

.grammar[open] .grammar-sum::after {
  transform: rotate(225deg);
}

@media (prefers-reduced-motion: reduce) {
  .grammar-sum::after {
    transition: none;
  }
}
</style>
