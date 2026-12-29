<script setup lang="ts">
// ============================================================
// pages/review.vue — «Повторение»: флешки по интервалам (SRS)
// и слабые слова.
//
// Карточки: лицо — русский перевод, оборот — испанское слово
// с озвучкой, самооценка «Знаю / Не помню» двигает карточку по
// уровням Лейтнера (1→2→4→8→16→32 дня; ошибка — повтор сегодня).
// Ошибочная карточка показывается в этой же сессии ещё раз —
// в конце очереди, но не более одного повторного показа.
//
// Слабые слова: слова с ошибками из тестов и практики —
// кнопка запускает отдельную сессию практики по ним
// (/practice?pool=weak).
// ============================================================
import { computed, onMounted, ref } from 'vue'
import { useT, useLocale } from '~/composables/useI18n'
import { useProgress, applySrsReview } from '~/composables/useProgress'
import { unlockSpeech } from '~/composables/useSpeech'
import { useSwipeActions } from '~/composables/useSwipe'
import { srsQueue, srsFreshWaiting } from '#shared/srs-queue'
import { srsDueCount, SRS_SESSION_LIMIT, SRS_NEW_PER_DAY } from '#shared/srs'
import { weakWords, knownWordsCount, conjAxisStats, weakConjAxes } from '#shared/stats'
import { duePhraseKeys, parsePhraseKey } from '#shared/phrases/review'
import { templateById } from '#shared/phrases/templates'
import { KIND_LABELS } from '#shared/phrases/schema'
import type { PhraseKind } from '#shared/phrases/schema'
import { pluralRu } from '#shared/i18n/plural'
import type { Word } from '#shared/types'
import Flashcard from '~/components/Flashcard.vue'
import SpeakButton from '~/components/SpeakButton.vue'
import EmptyState from '~/components/EmptyState.vue'

const router = useRouter()
const t = useT()
const { progress, progressReady, ensureLoaded, setProgressSetting } = useProgress()
onMounted(() => {
  void ensureLoaded()
})

// Озвучка карточек (запрос пользователя: «в Карточках добавь
// переключатель отключения озвучивания»): переворот произносит слово
// сам; выключенная — тишина, ручная кнопка 🔊 на обороте остаётся.
// Переключатели — в карточке меню (рядом с «Повторить») и в шапке
// сессии (иконка 🔊: приглушена/жёлтая); настройка синхронизируется,
// по умолчанию включена
const cardAutoVoice = computed(() => progress.value.settings.cardAutoVoice !== false)

function toggleCardVoice() {
  setProgressSetting('cardAutoVoice', !cardAutoVoice.value)
}

// ============================================================
// Сессия карточек
// ============================================================
const mode = ref<'menu' | 'session' | 'done'>('menu')
/** Очередь сессии (может расти: ошибка возвращает карточку в конец) */
const list = ref<Word[]>([])
const hand = ref(0)
/** Монотонный счётчик — ключ компонента карточки (чистый переворот) */
const seq = ref(0)
/** Карточки, которые уже показали повторно (не более раза за сессию) */
const retried = ref(new Set<string>())
const knownCount = ref(0)
const unknownCount = ref(0)

const due = computed(() => srsDueCount(progress.value, Date.now()))
const dueWord = computed(() => pluralRu(due.value, ['карточка', 'карточки', 'карточек']))
// Новые карточки ждут за пределами дневной квоты — очередь вводится
// порциями (SRS_NEW_PER_DAY в день), поэтому после сессии счётчик
// «к повторению» честно доходит до нуля
const freshWaiting = computed(() => srsFreshWaiting(progress.value, Date.now()))
const hasKnown = computed(() => knownWordsCount(progress.value) > 0)

const current = computed(() => list.value[hand.value] ?? null)

function start() {
  const queue = srsQueue(progress.value, Date.now(), SRS_SESSION_LIMIT)
  if (!queue.length) return
  // iOS/Safari: озвучка на перевороте работает, только если первый
  // speak() случился в жесте клика (кнопка «Повторить»)
  unlockSpeech()
  list.value = queue
  hand.value = 0
  knownCount.value = 0
  unknownCount.value = 0
  retried.value = new Set()
  seq.value++
  mode.value = 'session'
}

function rate(ok: boolean) {
  const word = current.value
  if (!word) return
  applySrsReview(word.id, ok)
  if (ok) knownCount.value++
  else {
    unknownCount.value++
    // Не вспомнил — карточка вернётся в конце этой же сессии (один раз),
    // после сессии она останется первой в очереди (срок = сейчас)
    if (!retried.value.has(word.id)) {
      retried.value.add(word.id)
      list.value = [...list.value, word]
    }
  }
  if (hand.value + 1 >= list.value.length) {
    mode.value = 'done'
    return
  }
  hand.value++
  seq.value++
}

/** «Завершить» посреди сессии: оценённые карточки уже сохранены */
function finish() {
  mode.value = 'done'
}

// Свайп справа налево по карточке итогов = «Ещё карточки» —
// если есть что повторять (due > 0). Внутри сессии жеста нет:
// оценка («Знаю»/«Учить ещё») — решение, а не листание, и листается
// самой карточкой (Flashcard: влево «Знаю», вправо «Учить ещё»)
const { onSwipeStart, onSwipeEnd, onSwipeCancel } = useSwipeActions({
  onLeft: () => start(),
  guard: () => mode.value === 'done' && due.value > 0,
})

// ============================================================
// Слабые слова: весь список (weakWords без лимита) — ровно то, что
// тренирует «Потренировать слабые»: список на экране и сессия работают
// с одним набором, и после тренировки список честно уменьшается
// (верный ответ снимает все накопленные ошибки сразу — recordAnswer)
// ============================================================
const weak = computed(() => weakWords(progress.value))

// ============================================================
// Ошибки по временам: статистика осей дрилла «Спряжений» —
// рейтинг «какие времена чаще ошибаются» + неразобранные
// (кнопка «Исправить ошибки»). Один верный ответ снимает время
// со счёта (recordAnswer) — список и целевая сессия ?pool=conj-weak
// работают с одним набором, как у «Слабых слов»
// ============================================================
const conjStats = computed(() => conjAxisStats(progress.value))
const conjWeak = computed(() => weakConjAxes(progress.value))

function trainConjWeak() {
  void router.push('/practice?pool=conj-weak')
}

// ============================================================
// Фразы к повторению (SM-2 на фразах, план слой E): пары «шаблон ×
// вариант», срок которых наступил (progress.phraseReviews, пишется в
// recordAnswer). Кнопка ведёт в целевую сессию ?pool=phrase-review —
// сборки только из просроченных пар; верный ответ отодвигает фразу
// по интервалам SM-2, ошибка возвращает её на сегодня. Работает с тем
// же набором, что показывает раздел (как у «Слабых слов»)
// ============================================================
const locale = useLocale()
const phraseDue = computed(() =>
  duePhraseKeys(progress.value.phraseReviews, Date.now()).map((key) => {
    const parsed = parsePhraseKey(key)
    const tpl = parsed ? templateById(parsed.templateId) : null
    return {
      key,
      title: tpl?.title ?? parsed?.templateId ?? key,
      kind: parsed?.kind ?? null,
    }
  }),
)
const phraseDueShown = computed(() => phraseDue.value.slice(0, 12))
const phraseDueMore = computed(() => Math.max(0, phraseDue.value.length - phraseDueShown.value.length))
const kindLabel = (k: PhraseKind) => KIND_LABELS[k][locale.value === 'es' ? 'es' : 'ru']

function trainPhraseReview() {
  void router.push('/practice?pool=phrase-review')
}

// Десктоп-разметка меню: колонка «слабых слов» видна, пока прогресс
// не прочитан (скелетон) или если есть выученные слова. Без неё
// карточка SRS растягивается на всю ширину (lg:col-span-12).
const weakColumn = computed(() => !progressReady.value || hasKnown.value)

function trainWeak() {
  void router.push('/practice?pool=weak')
}
</script>

<template lang="pug">
h1.text-2xl.font-bold.text-primary {{ t('review.title') }}
p(class="text-base-content/60 mb-2") {{ t('review.subtitle') }}

//- Меню: на десктопе (lg+) — две колонки: слева карточки SRS (5/12),
//- справа слабые слова (7/12) со строками в два столбца — обе секции
//- целиком в одном экране. Мобильный/планшет — столбиком, как раньше.
//- Пока прогресс не прочитан — скелетоны в тех же колонках:
//- раскладка не прыгает при загрузке
div(v-if="mode === 'menu'" :class="weakColumn ? 'lg:grid lg:grid-cols-12 lg:gap-2' : ''")
  div(:class="weakColumn ? 'lg:col-span-5' : 'lg:col-span-12'")
    //- Карточки: меню сессии. Пока прогресс не прочитан — скелетон той же
    //- высоты: из-за SSR с пустым прогрессом карточка «схлопывается» в
    //- EmptyState, а после загрузки прыгает до настоящей
    section.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.anim-rise(v-if="progressReady")
      .card-body(class="p-3 sm:p-4 gap-2")
        .flex.items-center.justify-between(class="gap-2")
          h2.card-title.text-base
            AppIcon(name="repeat" class="mr-1.5 inline-block align-[-0.15em]")
            | {{ t('review.cardsTitle') }}
          span.badge.badge-primary.font-medium(v-if="due > 0") {{ t('review.dueToday', { n: due, w: dueWord }) }}
        p(class="text-xs text-base-content/55") {{ t('review.intervals') }}
        p(class="text-xs text-base-content/45" v-if="freshWaiting > 0") {{ t('review.newPace', { n: SRS_NEW_PER_DAY }) }}
        button.btn.btn-primary.btn-wide(v-if="due > 0" @click="start()")
          | {{ t('review.start') }} · {{ due }}
        p(class="text-sm text-base-content/60" v-else-if="hasKnown") {{ t('review.allDone') }}
        EmptyState(v-else :text="t('review.empty')" icon="repeat")
        //- Переключатель озвучки: слово произносится при перевороте.
        //- Виден всегда (и без карточек к повторению) — настройка
        //- на месте до начала сессии
        label.flex.items-center.gap-2.cursor-pointer.select-none.mt-2
          input.toggle.toggle-sm.toggle-primary(type="checkbox" :checked="cardAutoVoice" @change="toggleCardVoice()")
          span.text-sm.font-medium {{ t('review.voiceCards') }}
        p(class="text-xs text-base-content/45") {{ t('review.voiceCardsHint') }}

    section.card.bg-base-100.shadow-sm.border.border-base-300.mb-2(v-else aria-busy="true")
      .card-body(class="p-3 sm:p-4 gap-2")
        .flex.items-center.justify-between(class="gap-2")
          .skeleton.h-6.w-44
          .skeleton.h-6.w-24.rounded-full
        .skeleton.h-3(class="w-2/3")
        .skeleton.h-10.w-full.rounded-full

  div(v-if="weakColumn" class="lg:col-span-7")
    //- Слабые слова: слова с ошибками + практика по ним (скелетон —
    //- до загрузки прогресса hasKnown неизвестен и раздел «прыгал»)
    section.card.bg-base-100.shadow-sm.border.border-base-300.mb-2(v-if="!progressReady" aria-busy="true")
      .card-body(class="p-3 sm:p-4 gap-2")
        .skeleton.h-6.w-40
        .skeleton.h-3(class="w-2/3")
        .skeleton.h-5(class="w-1/2")
        .skeleton.h-10.w-40.rounded-full
    section.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.anim-rise(v-else-if="hasKnown")
      .card-body(class="p-3 sm:p-4 gap-2")
        h2.card-title.text-base
          AppIcon(name="dumbbell" class="mr-1.5 inline-block align-[-0.15em]")
          | {{ t('review.weakTitle') }}
        p(class="text-xs text-base-content/55") {{ t('review.weakHint') }}
        //- На десктопе строки в два столбца (список целиком — weakWords
        //- без лимита): карточка вдвое ниже; дивиденды убираются, строка-
        //- «чип» держит свой ряд сама. На мобильном — прежний список
        //- с разделителями
        .divide-y(v-if="weak.length" class="lg:grid lg:grid-cols-2 lg:gap-x-4 lg:gap-y-1 lg:divide-y-0")
          .flex.items-center.gap-2(v-for="w in weak" :key="w.word.id" class="py-1.5 lg:bg-base-200/50 lg:rounded-lg lg:px-2.5")
            span.font-semibold.text-primary {{ w.word.es }}
            span.truncate(class="text-sm text-base-content/60") {{ w.word.ru[0] }}
            span.badge.badge-error.badge-outline.badge-sm.ml-auto.shrink-0 {{ t('review.weakErrors', { n: w.wrong }) }}
            SpeakButton(:text="w.word.es")
        EmptyState(v-else :text="t('review.weakEmpty')" icon="party-popper")
        button.btn.btn-primary.btn-sm(v-if="weak.length" @click="trainWeak()")
          AppIcon(name="target" class="mr-1.5 inline-block align-[-0.15em]")
          | {{ t('review.weakTrain') }}

    //- Ошибки по временам: статистика осей «Спряжений» — рейтинг по
    //- ошибкам (✗ всего · ✓ верных) + неразобранные бейджем; кнопка
    //- ведёт в целевую сессию ?pool=conj-weak. Пока в дрилле не отвечали —
    //- подсказка, что здесь появится (анонс фичи)
    section.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.anim-rise(v-if="progressReady")
      .card-body(class="p-3 sm:p-4 gap-2")
        h2.card-title.text-base
          AppIcon(name="activity" class="mr-1.5 inline-block align-[-0.15em]")
          | {{ t('review.conjTitle') }}
        p(class="text-xs text-base-content/55") {{ t('review.conjHint') }}
        .divide-y(v-if="conjStats.length" class="lg:grid lg:grid-cols-2 lg:gap-x-4 lg:gap-y-1 lg:divide-y-0")
          .flex.items-center.gap-2(v-for="s in conjStats" :key="s.axis" class="py-1.5 lg:bg-base-200/50 lg:rounded-lg lg:px-2.5")
            span.font-semibold.text-primary {{ t('conj.axis.' + s.axis) }}
            span(class="text-sm text-base-content/50 ml-auto shrink-0 tabular-nums") ✗ {{ s.wrong }} · ✓ {{ s.correct }}
            span.badge.badge-error.badge-outline.badge-sm.shrink-0(v-if="s.unresolved > 0") {{ t('review.weakErrors', { n: s.unresolved }) }}
        EmptyState(v-else :text="t('review.conjEmpty')" icon="activity")
        button.btn.btn-primary.btn-sm(v-if="conjWeak.length" @click="trainConjWeak()")
          AppIcon(name="target" class="mr-1.5 inline-block align-[-0.15em]")
          | {{ t('review.conjTrain') }}

    //- Фразы к повторению (SM-2, план слой E): пары «шаблон × вариант»
    //- с наступившим сроком — как у слов (SRS), но на уровне фраз.
    //- Раздел появляется, когда расписание уже ведётся (были ответы на
    //- фразовые упражнения) и есть просроченные
    section.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.anim-rise(v-if="progressReady && phraseDue.length")
      .card-body(class="p-3 sm:p-4 gap-2")
        .flex.items-center.justify-between(class="gap-2")
          h2.card-title.text-base
            AppIcon(name="clock" class="mr-1.5 inline-block align-[-0.15em]")
            | {{ t('review.phrasesTitle') }}
          span.badge.badge-primary.font-medium {{ phraseDue.length }}
        p(class="text-xs text-base-content/55") {{ t('review.phrasesHint') }}
        .divide-y
          .flex.items-center.gap-2(v-for="row in phraseDueShown" :key="row.key" class="py-1.5")
            span.font-semibold.text-primary.truncate {{ row.title }}
            span.badge.badge-ghost.badge-sm.shrink-0(v-if="row.kind") {{ kindLabel(row.kind) }}
            span(class="text-sm text-base-content/50 ml-auto shrink-0") {{ t('review.phrasesDue') }}
        p(v-if="phraseDueMore > 0" class="text-xs text-base-content/45") {{ t('review.phrasesMore', { n: phraseDueMore }) }}
        button.btn.btn-primary.btn-sm(@click="trainPhraseReview()")
          AppIcon(name="target" class="mr-1.5 inline-block align-[-0.15em]")
          | {{ t('review.phrasesTrain') }}

//- Сессия: карточка + самооценка; в шапке — иконка-переключатель
//- озвучки (жёлтая — включена, контурная — выключена; title/aria)
.max-w-xl.mx-auto.w-full(v-else-if="mode === 'session'")
  .flex.items-center.justify-between.mb-2(class="gap-2")
    p(class="text-sm text-base-content/60") {{ t('review.progress', { n: hand + 1, total: list.length }) }}
    .flex.items-center(class="gap-1")
      button.btn.btn-sm(type="button" :class="cardAutoVoice ? 'btn-warning' : 'btn-outline'" :title="t('review.voiceCards')" :aria-label="t('review.voiceCards')" :aria-pressed="cardAutoVoice" @click="toggleCardVoice()")
        AppIcon(name="volume-2" class="text-sm")
      button.btn.btn-ghost.btn-xs(@click="finish()") {{ t('practice.finish') }}
  Flashcard(v-if="current" :key="seq" :word="current" :auto-voice="cardAutoVoice" @rate="rate")

//- Итоги сессии: свайп справа налево = «Ещё карточки» (когда есть что повторять)
.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.anim-pop(
  v-else
  class="touch-pan-y select-none"
  @pointerdown.passive="onSwipeStart"
  @pointerup.passive="onSwipeEnd"
  @pointercancel.passive="onSwipeCancel"
)
  .card-body.items-center(class="p-4 gap-1")
    h2.card-title.text-lg {{ t('review.done') }}
    p.font-medium
      span.text-success ✓ {{ knownCount }}
      span ·
      span.text-error.ml-1 ✗ {{ unknownCount }}
    button.btn.btn-primary.mt-1(v-if="due > 0" @click="start()") {{ t('review.again') }}
    button.btn.btn-ghost(@click="mode = 'menu'") {{ t('review.toMenu') }}
    p(v-if="due > 0" class="mt-1 text-xs text-base-content/45") {{ t('review.swipeAgain') }}
</template>
