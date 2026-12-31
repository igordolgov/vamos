<script setup lang="ts">
// ============================================================
// pages/settings.vue — язык интерфейса, тема, размер шрифта,
// сброс прогресса и справка о приложении.
// Регистрация/вход убраны: прогресс хранится локально и не требует
// профиля (панель AuthPanel удалена по просьбе пользователя)
// ============================================================
import { computed, onMounted, ref } from 'vue'
import { useT, setLocale, useLocale } from '~/composables/useI18n'
import { setTheme, useTheme, readTheme } from '~/composables/useTheme'
import { applyFontSize, setProgressSetting, useProgress, unfixPhrase } from '~/composables/useProgress'
import { useSound } from '~/composables/useSound'
import { pluralRu } from '#shared/i18n/plural'
import { useInstall } from '~/composables/useInstall'
import type { Locale } from '#shared/i18n'
import type { Theme } from '~/composables/useTheme'
import type { PhraseFix } from '#shared/types'

const t = useT()
const locale = useLocale()
const theme = useTheme()
const {progress, resetProgress, ensureLoaded, exportProgressJson, exportFileName, importProgressJson} = useProgress()
const {canInstall, isIOS, isStandalone, install} = useInstall()
// Карточка установки PWA видна не всем (Chromium-десктоп/Android/iOS);
// рядом с ней «Импорт/экспорт» встаёт в 2 колонки на lg+, а когда
// карточки нет — импорт/экспорт остаётся во всю ширину
const installCard = computed(() => !!(canInstall.value || (isIOS.value && !isStandalone.value)))

// ============================================================
// Версия сборки: коммит + дата вшиваются при `bun run build`
// (nuxt.config → runtimeConfig.public.buildCommit/buildTime).
// Строка в «О приложении» — так видно, какая версия реально крутится
// на сервере, и проверяется самообновление (после ночной сборки
// коммит должен совпасть с последним на GitHub). Сборка вне git
// ('unknown') — строка не показывается
// ============================================================
const rc = useRuntimeConfig()
const buildLabel = computed(() => {
  const commit = (rc.public.buildCommit as string | undefined) ?? ''
  if (!commit || commit === 'unknown') return ''
  const builtAt = (rc.public.buildTime as string | undefined) ?? ''
  const day = /^\d{4}-\d{2}-\d{2}/.test(builtAt) ? builtAt.slice(0, 10) : ''
  return day ? `${commit} · ${day}` : commit
})
const confirmReset = ref(false)
type FontSize = 's' | 'm' | 'l'
const fontSize = ref<FontSize>('m')

// ============================================================
// Импорт/экспорт прогресса: экспорт — файл JSON, импорт —
// восстановление из файла с подтверждением замены
// ============================================================
const fileInput = ref<HTMLInputElement | null>(null)
/** Подтверждение импорта показано + имя файла */
const confirmImport = ref(false)
const importName = ref('')
/** Содержимое файла, ждущее подтверждения */
let pendingRaw: string | null = null

function toast(text: string, icon = 'save'): void {
  ;(window as unknown as { __vamosToast?: (text: string, icon?: string) => void }).__vamosToast?.(text, icon)
}

/** Экспорт: скачать прогресс файлом vamos-progress-YYYY-MM-DD.json */
function onExport() {
  const blob = new Blob([exportProgressJson()], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = exportFileName()
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
  toast(t('set.exportOk'))
}

/** Выбран файл: прочитать и проверить ДО подтверждения замены */
function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // тот же файл можно выбрать повторно
  if (!file) return
  void file.text().then((raw) => {
    const check = importPreview(raw)
    if (!check) {
      toast(t('set.importBad'), 'triangle-alert')
      return
    }
    pendingRaw = raw
    importName.value = file.name
    confirmImport.value = true
  })
}

/** Предварительная проверка без замены: валидный ли файл прогресса */
function importPreview(raw: string): boolean {
  try {
    const p = JSON.parse(raw) as Record<string, unknown>
    return (
      p.version === 1 &&
      typeof p.words === 'object' && p.words !== null &&
      typeof p.answers === 'object' && p.answers !== null
    )
  } catch {
    return false
  }
}

/** Подтверждённый импорт: заменить прогресс данными файла */
function doImport() {
  if (!pendingRaw) {
    confirmImport.value = false
    return
  }
  const res = importProgressJson(pendingRaw)
  pendingRaw = null
  confirmImport.value = false
  toast(res.ok ? t('set.importOk') : t('set.importBad'), res.ok ? 'download' : 'triangle-alert')
}

function cancelImport() {
  pendingRaw = null
  confirmImport.value = false
}

onMounted(() => {
  void ensureLoaded()
  readTheme()
  // ensureLoaded синхронно читает localStorage — настройка уже в состоянии
  fontSize.value = progress.value.settings.fontSize ?? 'm'
  dailyGoal.value = progress.value.settings.dailyGoal ?? 20
  reminderTime.value = progress.value.settings.reminderTime ?? '20:00'
})

function onLocale(e: Event) {
  const value = (e.target as HTMLSelectElement).value as Locale
  setLocale(value)
  setProgressSetting('locale', value)
}

function onTheme(e: Event) {
  const value = (e.target as HTMLSelectElement).value as Theme
  setTheme(value)
  setProgressSetting('theme', value)
}

function onFontSize(e: Event) {
  const value = (e.target as HTMLSelectElement).value as FontSize
  fontSize.value = value
  setProgressSetting('fontSize', value)
  applyFontSize()
}

// Звуки отклика на ответ: короткий аккорд при верном, мягкий сигнал
// при ошибке (useSound синтезирует их Web Audio API — без файлов).
// Переключатель читается композаблом при каждом воспроизведении,
// поэтому изменение действует сразу
const { soundOn } = useSound()

function onSound(e: Event) {
  setProgressSetting('soundOn', (e.target as HTMLInputElement).checked)
}

// Цветные плитки «Сборки фразы» (подсветка по части речи): переключатель
// переехал сюда из строки упражнения — на мобильном в строке сессии
// для него не хватало места (рядом с 👍/👎 и «Исправить фразу»).
// В поэтапном режиме («Слова по шагам») цвет выключен всегда:
// цветная плитка выдавала бы верное слово
const colorTiles = computed(() => progress.value.settings.colorTiles ?? true)

function onColorTiles(e: Event) {
  setProgressSetting('colorTiles', (e.target as HTMLInputElement).checked)
}

// ============================================================
// Напоминание о занятии (запрос пользователя): если сегодня ещё нет
// ответов, в выбранное время приложение показывает уведомление
// системы (если разрешено) и тост в приложении. Включение тумблера
// запрашивает разрешение Notification API — из жеста клика,
// как требуют браузеры. Отказ в разрешении не ломает напоминание:
// тост виден внутри приложения всегда
// ============================================================
const reminderOn = computed(() => progress.value.settings.reminderOn ?? false)
const REMINDER_OPTIONS = ['09:00', '12:00', '15:00', '18:00', '20:00', '21:00', '22:00']
const reminderTime = ref('20:00')
const reminderDenied = ref(false)

/** Есть ли смысл показывать кнопку запроса разрешения */
const reminderNeedPermission = computed(
  () =>
    reminderOn.value &&
    typeof Notification !== 'undefined' &&
    Notification.permission === 'default',
)

function onReminder(e: Event) {
  const on = (e.target as HTMLInputElement).checked
  setProgressSetting('reminderOn', on)
  if (typeof Notification === 'undefined') return
  if (on && Notification.permission === 'default') {
    void Notification.requestPermission().then((p) => {
      reminderDenied.value = p === 'denied'
    })
  } else {
    reminderDenied.value = Notification.permission === 'denied'
  }
}

function onReminderTime(e: Event) {
  setProgressSetting('reminderTime', (e.target as HTMLSelectElement).value)
}

function askNotifications() {
  if (typeof Notification === 'undefined') return
  void Notification.requestPermission().then((p) => {
    reminderDenied.value = p === 'denied'
  })
}

// Дневная цель: ответов в день (кольцо на главной). Select хранит строки
const dailyGoal = ref<number>(20)
const GOAL_OPTIONS = [10, 20, 30, 50, 100]

/** Подпись опции с плюрализацией: «20 ответов» / ES «20 respuestas» */
function goalOption(n: number): string {
  return locale.value === 'es'
    ? `${n} respuestas`
    : `${n} ${pluralRu(n, ['ответ', 'ответа', 'ответов'])}`
}

function onDailyGoal(e: Event) {
  const value = Number((e.target as HTMLSelectElement).value)
  dailyGoal.value = value
  setProgressSetting('dailyGoal', value)
}

// Кольцо дневной цели на дашборде: по умолчанию СКРЫТО (внешний
// аудит UI/UX: «цель дня — необязательной, включение — только в
// настройках»; давление «0/20» мотивирует не всем). Включается
// переключателем ниже; сама цель, серия дней и статистика работают
// независимо от видимости кольца
const goalRingOn = computed(() => progress.value.settings.goalRingOn ?? false)

function onGoalRing(e: Event) {
  setProgressSetting('goalRingOn', (e.target as HTMLInputElement).checked)
}

// ============================================================
// «Слушать за рулём» (/listen): темп плеера — паузы до перевода и
// между фразами, формат (с переводом / только испанский), скорость
// речи. Значения читает композабл useListen через computed на
// каждом переходе, поэтому изменение действует сразу, посреди сессии
// ============================================================
function onListenRecall(e: Event) {
  setProgressSetting('listenRecallMs', Number((e.target as HTMLSelectElement).value))
}

function onListenGap(e: Event) {
  setProgressSetting('listenGapMs', Number((e.target as HTMLSelectElement).value))
}

function onListenPattern(e: Event) {
  setProgressSetting('listenPattern', (e.target as HTMLSelectElement).value)
}

function onListenRate(e: Event) {
  setProgressSetting('listenRate', Number((e.target as HTMLSelectElement).value))
}

function onReset() {
  resetProgress()
  confirmReset.value = false
}

// ============================================================
// Исправленные фразы: пользовательские правки из Практики.
// Карточка видна только когда правки есть — не занимаем место
// у тех, кто ими не пользовался. «Вернуть» откатывает правку
// (фраза снова показывается как была)
// ============================================================
const phraseFixes = computed<Array<[string, PhraseFix]>>(() =>
  Object.entries(progress.value.phraseFixes ?? {}) as Array<[string, PhraseFix]>,
)

function onUnfix(key: string) {
  unfixPhrase(key)
  toast(t('set.fixesRemove'), 'pencil')
}
</script>

<template lang="pug">
h1.text-2xl.font-bold.text-primary.mb-2 {{ t('set.title') }}

//- Интерфейс, тема и размер шрифта
.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.anim-rise
  .card-body(class="gap-2 sm:gap-3 p-3 sm:p-4")
    .grid.grid-cols-2(class="gap-3 sm:gap-3 sm:grid-cols-2 lg:grid-cols-3")
      label.form-control
        .label.mr-2
          span.label-text {{ t('set.interface') }}
        select.select.select-bordered.select-sm(v-model="locale" @change="onLocale")
          option(value="ru") Русский (RU)
          option(value="es") Español (ES)
      label.form-control
        .label.mr-2
          span.label-text {{ t('set.theme') }}
        select.select.select-bordered.select-sm(v-model="theme" @change="onTheme")
          option(value="light") {{ t('set.theme.light') }}
          option(value="dark") {{ t('set.theme.dark') }}
      label.form-control
        .label.mr-2
          span.label-text {{ t('set.fontSize') }}
        select.select.select-bordered.select-sm(v-model="fontSize" @change="onFontSize")
          option(value="s") {{ t('set.fontSize.s') }}
          option(value="m") {{ t('set.fontSize.m') }}
          option(value="l") {{ t('set.fontSize.l') }}
      label.form-control
        .label.mr-2
          span.label-text {{ t('set.dailyGoal') }}
        select.select.select-bordered.select-sm(v-model="dailyGoal" @change="onDailyGoal")
          option(v-for="n in GOAL_OPTIONS" :key="n" :value="n") {{ goalOption(n) }}
    //- Звуки ответов: переключатель (по умолчанию включены)
    label.flex.items-center.gap-2.cursor-pointer.select-none.mt-1
      input.toggle.toggle-sm.toggle-primary(type="checkbox" :checked="soundOn" @change="onSound($event)")
      span.text-sm.font-medium {{ t('set.sound') }}
    p(class="-mt-1 text-xs text-base-content/50") {{ t('set.soundHint') }}
    //- Цветные плитки «Сборки фразы»: подсветка слов по части речи —
    //- перенесено из строки упражнения (запрос пользователя)
    label.flex.items-center.gap-2.cursor-pointer.select-none.mt-2
      input.toggle.toggle-sm.toggle-primary(type="checkbox" :checked="colorTiles" @change="onColorTiles($event)")
      span.text-sm.font-medium {{ t('set.colorTiles') }}
    p(class="-mt-1 text-xs text-base-content/50") {{ t('practice.colorTilesHint') }}
    p(class="mt-0.5 text-xs text-base-content/50") {{ t('set.dailyGoalHint') }}
    //- Кольцо цели на главной: можно скрыть (аудит UI/UX: давление цели —
    //- не для всех; контроль над нагрузкой остаётся у пользователя)
    label.flex.items-center.gap-2.cursor-pointer.select-none.mt-2
      input.toggle.toggle-sm.toggle-primary(type="checkbox" :checked="goalRingOn" @change="onGoalRing($event)")
      span.text-sm.font-medium {{ t('set.goalRing') }}
    p(class="-mt-1 text-xs text-base-content/50") {{ t('set.goalRingHint') }}
    //- Напоминание о занятии: тумблер + время (Настройки, запрос пользователя)
    label.flex.items-center.gap-2.cursor-pointer.select-none.mt-2
      input.toggle.toggle-sm.toggle-primary(type="checkbox" :checked="reminderOn" @change="onReminder($event)")
      span.text-sm.font-medium {{ t('set.reminder') }}
    p(class="-mt-1 text-xs text-base-content/50") {{ t('set.reminderHint') }}
    label.form-control.mt-2(class="flex flex-row justify-between items-center gap-3 max-w-xs")
      .label.mr-2
        span.label-text {{ t('set.reminderTime') }}
      select.select.select-bordered.select-sm(v-model="reminderTime" @change="onReminderTime")
        option(v-for="h in REMINDER_OPTIONS" :key="h" :value="h") {{ h }}
    button.btn.btn-outline.btn-xs.w-fit.mt-1(v-if="reminderNeedPermission" @click="askNotifications()") {{ t('set.reminderAllow') }}
    p(v-else-if="reminderDenied" class="mt-1 text-xs text-base-content/50") {{ t('set.reminderDenied') }}

//- «Слушать за рулём» (/listen): темп плеера. Четыре селекта —
//- пауза до перевода, пауза между фразами, формат, скорость речи.
//- Раскладка как у «Времени напоминания»: label слева, select справа
.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.anim-rise
  .card-body(class="gap-2 p-3 sm:p-4")
    h2.card-title.text-lg
      AppIcon(name="volume-2" class="inline-block mr-1 align-[-0.15em]")
      | {{ t('listen.settingsTitle') }}
    p(class="text-sm text-base-content/60") {{ t('listen.settingsHint') }}
    label.form-control(class="flex flex-row justify-between items-center gap-3 max-w-xs")
      .label.mr-2
        span.label-text {{ t('listen.recallPause') }}
      select.select.select-bordered.select-sm(
        :value="progress.settings.listenRecallMs ?? 2500"
        @change="onListenRecall($event)"
      )
        option(:value="1500") {{ t('listen.recallFast') }}
        option(:value="2500") {{ t('listen.recallNormal') }}
        option(:value="4000") {{ t('listen.recallSlow') }}
    label.form-control(class="flex flex-row justify-between items-center gap-3 max-w-xs")
      .label.mr-2
        span.label-text {{ t('listen.gapPause') }}
      select.select.select-bordered.select-sm(
        :value="progress.settings.listenGapMs ?? 3500"
        @change="onListenGap($event)"
      )
        option(:value="2000") {{ t('listen.gapShort') }}
        option(:value="3500") {{ t('listen.gapNormal') }}
        option(:value="5000") {{ t('listen.gapLong') }}
    label.form-control(class="flex flex-row justify-between items-center gap-3 max-w-xs")
      .label.mr-2
        span.label-text {{ t('listen.pattern') }}
      select.select.select-bordered.select-sm(
        :value="progress.settings.listenPattern ?? 'es-ru'"
        @change="onListenPattern($event)"
      )
        option(value="es-ru") {{ t('listen.patternEsRu') }}
        option(value="es-only") {{ t('listen.patternEsOnly') }}
    label.form-control(class="flex flex-row justify-between items-center gap-3 max-w-xs")
      .label.mr-2
        span.label-text {{ t('listen.rate') }}
      select.select.select-bordered.select-sm(
        :value="progress.settings.listenRate ?? 0.92"
        @change="onListenRate($event)"
      )
        option(:value="0.85") {{ t('listen.rateSlow') }}
        option(:value="0.92") {{ t('listen.rateNormal') }}
        option(:value="1") {{ t('listen.rateFast') }}

//- ЧаВо — вход в краткую инструкцию (страница /faq, запрос
//- «вынеси короткую версию для страницы в самом приложении»)
.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.anim-rise
  .card-body(class="gap-2 p-3 sm:p-4")
    .flex.items-center.justify-between.gap-3(class="flex-wrap")
      .min-w-0
        h2.card-title.text-lg
          AppIcon(name="circle-question-mark" class="inline-block mr-1 align-[-0.15em]")
          | {{ t('set.faq') }}
        p(class="text-sm text-base-content/60") {{ t('set.faqHint') }}
      NuxtLink.btn.btn-primary.btn-sm.flex-shrink-0(to="/faq") {{ t('nav.faq') }}

//- Импорт/экспорт прогресса + сброс прогресса.
//- На десктопе встаёт рядом с карточкой установки PWA (если она есть)
div(:class="installCard ? 'lg:grid lg:grid-cols-2 lg:gap-2 lg:items-start' : ''")
  .card.bg-base-100.shadow-sm.border.border-base-300.mb-2.anim-rise
    .card-body(class="gap-2 p-3 sm:p-4")
      h2.card-title.text-lg
        AppIcon(name="save" class="inline-block mr-1 align-[-0.15em]")
        | {{ t('set.ioTitle') }}
      p(class="text-sm text-base-content/60") {{ t('set.ioHint') }}
      .flex.flex-wrap.gap-2
        button.btn.btn-outline.btn-sm(@click="onExport")
          AppIcon(name="download" class="inline-block mr-1 align-[-0.15em]")
          | {{ t('set.export') }}
        button.btn.btn-outline.btn-sm(@click="fileInput?.click()")
          AppIcon(name="upload" class="inline-block mr-1 align-[-0.15em]")
          | {{ t('set.import') }}
        input(type="file" accept="application/json,.json" hidden ref="fileInput" @change="onFile")
        //- Сброс прогресса — рядом с экспортом/импортом (запрос пользователя).
        //- Кнопка скрывается, пока показано подтверждение (ниже)
        button.btn.btn-error.btn-sm(v-if="!confirmReset" @click="confirmReset = true") {{ t('set.reset') }}
      template(v-if="confirmImport")
        p(class="text-sm text-base-content/80") {{ t('set.importConfirm', { file: importName }) }}
        .flex.gap-2
          button.btn.btn-primary.btn-sm(@click="doImport") {{ t('common.yes') }}
          button.btn.btn-ghost.btn-sm(@click="cancelImport") {{ t('common.cancel') }}
      template(v-if="confirmReset")
        p(class="text-sm text-base-content/80") {{ t('set.resetConfirm') }}
        .flex.gap-2
          button.btn.btn-error.btn-sm(@click="onReset") {{ t('common.yes') }}
          button.btn.btn-ghost.btn-sm(@click="confirmReset = false") {{ t('common.cancel') }}

  //- Установка PWA: Chromium/Android — кнопка системного диалога;
  //- iOS Safari — системного диалога НЕТ, показываем инструкцию
  //- «Поделиться» → «На экран “Домой”». Уже установленное приложение
  //- (standalone) карточку не показывает. На десктопе — вторая колонка
  //- рядом с «Импорт/экспорт»
  .card.bg-base-100.shadow-sm.border.border-base-300.mb-2.anim-rise(v-if="installCard")
    .card-body(class="gap-2 p-3 sm:p-4")
      h2.card-title.text-lg {{ t('set.install') }}
      p(class="text-sm text-base-content/60" v-if="canInstall") {{ t('set.installHint') }}
      p(class="text-sm text-base-content/60" v-else) {{ t('set.installIosHint') }}
      button.btn.btn-primary.btn-sm.w-fit(v-if="canInstall" @click="install()")
        AppIcon(name="smartphone" class="inline-block mr-1 align-[-0.15em]")
        | {{ t('dash.install') }}
      ol.text-sm(class="space-y-1 ml-5 text-base-content/80 list-decimal" v-else)
        li {{ t('set.installIosStep1') }}
        li {{ t('set.installIosStep2') }}

//- Исправленные фразы: правки из Практики (карточка — только при наличии)
.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.anim-rise(v-if="phraseFixes.length")
  .card-body(class="gap-2 p-3 sm:p-4")
    h2.card-title.text-lg
      AppIcon(name="pencil" class="inline-block mr-1 align-[-0.15em]")
      | {{ t('set.fixesTitle') }}
    p(class="text-sm text-base-content/60") {{ t('set.fixesHint') }}
    .flex.flex-col.gap-2
      .flex.items-start.gap-2(v-for="[key, fix] in phraseFixes" :key="key")
        .flex-1.text-sm.min-w-0
          p(class="text-base-content/50 line-through break-words") {{ fix.es }} — {{ fix.ru }}
          p.font-medium.break-words {{ fix.fixedEs ?? fix.es }} — {{ fix.fixedRu ?? fix.ru }}
        button.btn.btn-ghost.btn-xs.shrink-0(@click="onUnfix(key)") {{ t('set.fixesRemove') }}

//- О приложении (раньше стояла в сетке с карточкой «Сброс» — теперь
//- карточка одна, поэтому сетка убрана, карточка во всю ширину)
.card.bg-base-100.shadow-sm.border.border-base-300.mb-2.anim-rise
  .card-body(class="gap-2 p-3 sm:p-4")
    h2.card-title.text-lg {{ t('set.about') }}
    p(class="text-sm text-base-content/70") {{ t('set.aboutText') }}
    p(class="text-xs text-base-content/40") Nuxt 4 · PWA · DaisyUI 5 · Pug · TypeScript · Vitest · node:sqlite
    p(class="text-xs text-base-content/40" v-if="buildLabel") {{ t('set.version') }}: {{ buildLabel }}
</template>
