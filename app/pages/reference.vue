<script setup lang="ts">
// ============================================================
// pages/reference.vue — Справочник: правила и шпаргалки A1–B1.
// Темы из shared/data/reference.ts: карточки с сводкой.
// Мобильный: тема раскрывается инлайн под карточкой; десктоп
// (lg+): статья открывается в модальном окне — длинные темы
// не растягивают сетку, контент скроллится внутри модалки.
// ============================================================
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { REFERENCE_TOPICS } from '#shared/data/reference'
import type { RefBlock, RefTopic } from '#shared/data/reference'
import { LEVEL_ORDER, LEVELS, type LevelId } from '#shared/data/lessons'
import { speakEs } from '~/composables/useSpeech'
import EmptyState from '~/components/EmptyState.vue'
import RefTopicBody from '~/components/RefTopicBody.vue'

const t = useT()
const { progress, ensureLoaded } = useProgress()
onMounted(() => {
  void ensureLoaded()
})

const userLevel = computed<LevelId>(() => (progress.value.settings.level ?? 'a1') as LevelId)

// Фильтры: уровень (старшие уровни скрыты, пока не включён переключателем
// уроков — LEVEL_ORDER), поиск по заголовку/сводке/примерам.
// Список уровней — из фактических тем справочника (появится B1 — появится кнопка;
// 'all' всегда первый). Объявлен здесь, а не в шаблоне: выражения v-for
// не поддерживают TS-синтаксис («as const» ломает компиляцию Vite)
const LEVEL_FILTERS: Array<LevelId | 'all'> = [
  'all',
  ...LEVELS.filter((lv) => REFERENCE_TOPICS.some((topic) => topic.level === lv)),
]
const levelFilter = ref<LevelId | 'all'>('all')
const query = ref('')
const openId = ref<string | null>(null)

const topics = computed<RefTopic[]>(() => {
  const q = query.value.trim().toLowerCase()
  return REFERENCE_TOPICS.filter((topic) => {
    if (LEVEL_ORDER[topic.level] > LEVEL_ORDER[userLevel.value]) return false
    if (levelFilter.value !== 'all' && topic.level !== levelFilter.value) return false
    if (!q) return true
    const haystack = [topic.title, topic.titleEs, topic.summary, ...blocksText(topic.blocks)].join(' ').toLowerCase()
    return haystack.includes(q)
  })
})

// Открытая тема — для модалки на десктопе
const openedTopic = computed<RefTopic | null>(() => {
  if (!openId.value) return null
  return (
    topics.value.find((tp) => tp.id === openId.value) ??
    REFERENCE_TOPICS.find((tp) => tp.id === openId.value) ??
    null
  )
})

// Десктоп = lg+ (та же граница, что у сетки карточек).
// matchMedia доступен только в браузере, поэтому в onMounted.
const isDesktop = ref(false)
const modalEl = ref<HTMLDialogElement | null>(null)
let mq: MediaQueryList | null = null

function onMqChange(e: MediaQueryListEvent) {
  isDesktop.value = e.matches
  // Сузили окно при открытой модалке — закрываем её
  if (!e.matches && modalEl.value?.open) closeModal()
}

onMounted(() => {
  mq = window.matchMedia('(min-width: 1024px)')
  isDesktop.value = mq.matches
  mq.addEventListener('change', onMqChange)
})

onUnmounted(() => {
  mq?.removeEventListener('change', onMqChange)
  document.documentElement.style.overflow = ''
})

function blocksText(blocks: RefBlock[]): string[] {
  const out: string[] = []
  for (const b of blocks) {
    if (b.kind === 'text') out.push(b.text)
    else if (b.kind === 'points') out.push(...b.items)
    else if (b.kind === 'table') out.push(...b.rows.flat())
    else if (b.kind === 'letters') out.push(...b.items.flatMap((l) => [l.letter, l.name, l.hint, l.example, l.exampleTr]))
    // линия времени — только картинка, текст для поиска не даёт
    else if (b.kind !== 'timeline') out.push(...b.items.flatMap((ex) => [ex.es, ex.ru]))
  }
  return out
}

// DOM-узлы карточек тем — для прокрутки раскрытой статьи под шапку.
// Функциональные ref: при размонтировании карточки (фильтр/поиск)
// Vue вызывает с null — убираем из карты
const cardEls = new Map<string, HTMLElement>()
function setCardRef(id: string, el: unknown) {
  if (el) cardEls.set(id, el as HTMLElement)
  else cardEls.delete(id)
}

/** Мобильный: раскрытая статья уезжает под шапку — плавно. Высоту шапки
 *  измеряем в рантайме (44px + safe-area «ушей» в установленном PWA);
 *  при prefers-reduced-motion — «instant»: глобальный scroll-behavior:smooth
 *  из main.css иначе перебивает «auto» и анимация всё равно играет */
function scrollToTopic(id: string) {
  const el = cardEls.get(id)
  const header = document.querySelector('header')
  if (!el || !header) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const top = el.getBoundingClientRect().top + window.scrollY - header.offsetHeight - 8
  window.scrollTo({ top: Math.max(top, 0), behavior: reduced ? 'instant' : 'smooth' })
}

function toggle(id: string) {
  if (openId.value === id) {
    closeModal()
    return
  }
  openId.value = id
  if (isDesktop.value) {
    openModal()
    return
  }
  // Прокрутка после отрисовки раскрытого тела темы (nextTick — DOM уже пересчитан)
  void nextTick(() => scrollToTopic(id))
}

function openModal() {
  const el = modalEl.value
  if (!el || el.open) return
  // Блокируем скролл фона, пока модалка открыта
  document.documentElement.style.overflow = 'hidden'
  el.showModal()
}

// Идемпотентно: @close срабатывает и от Esc/бекдропа нативного dialog
function closeModal() {
  if (modalEl.value?.open) modalEl.value.close()
  onModalClose()
}

function onModalClose() {
  openId.value = null
  document.documentElement.style.overflow = ''
}

const levelLabel = (lv: LevelId | 'all') =>
  lv === 'all' ? t('reference.levelAll') : lv.toUpperCase()
</script>

<template lang="pug">
h1.text-2xl.font-bold.text-primary {{ t('reference.title') }}
p(class="mb-2 text-base-content/60") {{ t('reference.subtitle') }}

//- Фильтры
.flex.flex-wrap.gap-2.mb-3
  .join
    button.join-item.btn.btn-sm(
      v-for="lv in LEVEL_FILTERS"
      :key="lv"
      :class="{ 'btn-primary': levelFilter === lv }"
      :disabled="lv !== 'all' && LEVEL_ORDER[lv] > LEVEL_ORDER[userLevel]"
      @click="levelFilter = lv"
    ) {{ levelLabel(lv) }}
  label.input.input-sm.input-bordered.flex.items-center.gap-2.w-full(class="sm:w-56")
    AppIcon(name="search" class="text-base-content/50")
    input(type="search" :placeholder="t('reference.search')" v-model="query" class="w-full")

//- Сетка тем — каскад появления. На десктопе 4–5 колонок:
//- 26 тем в 3 колонки давали 9 рядов — низ уезжал за фолд
.grid.grid-cols-1(class="gap-2 lg:gap-2 md:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-5" v-if="topics.length")
  .card.bg-base-100.shadow-sm.border.border-base-300.anim-rise(
    v-for="(topic, i) in topics"
    :key="topic.id"
    :ref="(el) => setCardRef(topic.id, el)"
    :style="{ '--anim-i': Math.min(i, 8) }"
    :class="{ 'border-primary/50': openId === topic.id }"
  )
    button.card-body.text-left.w-full.cursor-pointer(class="gap-1.5 p-3 lg:gap-1 lg:p-2.5" @click="toggle(topic.id)")
      .flex.items-start.justify-between.gap-2
        h2.card-title.text-base {{ topic.title }}
        .badge.badge-sm.badge-ghost.flex-shrink-0 {{ topic.level.toUpperCase() }}
      p(class="text-sm text-base-content/60 lg:line-clamp-2") {{ topic.summary }}
      .flex.items-center.gap-2(class="text-xs text-base-content/50")
        AppIcon(name="zap" class="inline-block")
        span {{ topic.titleEs }}
        span(v-if="topic.lesson") · {{ t('reference.lesson') }} {{ topic.lesson }}
        span.ml-auto {{ openId === topic.id ? '▲' : '▼' }}

    //- Раскрытое содержимое темы — только мобильный (на десктопе модалка)
    .px-3.pb-3(class="flex flex-col gap-3 sm:px-4 pt-0 sm:pb-4" v-if="openId === topic.id && !isDesktop")
      RefTopicBody(:blocks="topic.blocks" lang="es" :speak="speakEs" :tap-hint="t('reference.tapToHear')")

EmptyState(v-else :text="t('reference.empty')" icon="library")

//- Модалка статьи — десктоп (lg+)
dialog.modal(ref="modalEl" @close="onModalClose")
  .modal-box(class="max-w-3xl overflow-y-auto lg:max-w-5xl")
    //- Липкая шапка: заголовок и кнопка закрытия видны при скролле
    .sticky.top-0.z-10.flex.items-start.justify-between.gap-3(
      class="bg-base-100 pb-3 mb-3 border-b border-base-300"
    )
      .flex.items-center.gap-2.min-w-0
        h2.card-title.text-lg.truncate {{ openedTopic?.title }}
        .badge.badge-sm.badge-ghost.flex-shrink-0(v-if="openedTopic") {{ openedTopic.level.toUpperCase() }}
      button.btn.btn-ghost.btn-sm.btn-circle(
        :aria-label="t('common.close')"
        :title="t('common.close')"
        @click="closeModal"
      )
        AppIcon(name="x" class="text-base")
    .flex.flex-col.gap-3(v-if="openedTopic")
      RefTopicBody(:blocks="openedTopic.blocks" lang="es" :speak="speakEs" :tap-hint="t('reference.tapToHear')")
      p.text-xs(class="text-base-content/50" v-if="openedTopic.lesson") {{ t('reference.lesson') }} {{ openedTopic.lesson }}
  form(method="dialog").modal-backdrop
    button(:aria-label="t('common.close')")
</template>
