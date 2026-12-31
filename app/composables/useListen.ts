// ============================================================
// app/composables/useListen.ts — «Испанский за рулём»
//
// Очередь фраз: ТОЛЬКО практикованные пользователем
// (progress.phrases[key].practiced > 0). Приоритет:
//   1) due по SM-2 (progress.phraseReviews, nextReview <= now)  — x10
//   2) слабость = 1 - correct/practiced                          — x0..1
//   3) контраст-группа (ser↔estar, imperf↔indef)                 — x1.5
//
// Текст фразы НЕ хранится в схеме — пере-сэмплируется: templateById +
// sampleFill + render/ru. Тот же приём, что в phraseReviewPick
// (shared/practice.ts). Пользователь слышит фразы того же шаблона,
// что и практиковал — точное совпадение fill не гарантируется (это
// не влияет на узнавание: контекст и структура те же).
//
// Плеер: цикл «chime → ES → пауза recall → RU → пауза → next».
// Темп (паузы, скорость речи, формат es-ru / es-only) — из настроек
// (settings.listen*), применяются на лету. Wake Lock держит экран
// включённым, пока играет плеер — гаснущий экран за рулём убивает
// весь смысл режима.
// Прерывание на visibilitychange — при сворачивании pause (не терять
// позицию), resume перезапускает текущую фазу.
// ============================================================
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useProgress } from './useProgress'
import { knownSet } from '#shared/progress-core'
import { duePhraseKeys, parsePhraseKey } from '#shared/phrases/review'
import { allTemplates } from '#shared/phrases/templates'
import { sampleFill, countTemplate } from '#shared/phrases/engine'
import { normalizePhraseKey } from '#shared/progress-core'
import type { PhraseKind, Template } from '#shared/phrases/schema'
import type { Progress } from '#shared/types'
import { speakEs, speakRu, warmUpVoices } from './useSpeech'
import { playChime } from './useSound'

export interface ListenItem {
  templateId: string
  kind: PhraseKind
  es: string
  ru: string
}

/**
 * Очередь для «Испанского за рулём». Пусто — нет практикованных фраз
 * (новичок) или все шаблоны скрыты/не собираются.
 */
export function buildListenQueue(
  progress: Progress,
  max = 25,
  rand: () => number = Math.random,
): ListenItem[] {
  const seen = knownSet(progress)
  const templates = allTemplates().filter((t) => countTemplate(t, seen) > 0)
  const byId = new Map(templates.map((t) => [t.id, t]))

  // SM-2 due — база приоритета (может быть пусто — это OK)
  const due = duePhraseKeys(progress.phraseReviews, Date.now())
  const duePairs = new Set<string>()
  for (const k of due) {
    const p = parsePhraseKey(k)
    if (p) duePairs.add(`${p.templateId}|${p.kind}`)
  }

  // Кандидаты: все практикованные пары «шаблон × kind»
  const candidates: Array<{ tpl: Template; kind: PhraseKind; priority: number }> = []
  const seenPairs = new Set<string>()
  for (const [key, pp] of Object.entries(progress.phrases ?? {})) {
    const parsed = parsePhraseKey(key)
    if (!parsed) continue
    const tpl = byId.get(parsed.templateId)
    if (!tpl || !tpl.variants.includes(parsed.kind)) continue
    const pairKey = `${parsed.templateId}|${parsed.kind}`
    if (seenPairs.has(pairKey)) continue
    seenPairs.add(pairKey)
    if (!pp.practiced) continue
    const weakness = 1 - pp.correct / pp.practiced   // 0..1, больше = слабее
    const isDue = duePairs.has(pairKey)
    let priority = (isDue ? 10 + weakness : weakness)
    if (tpl.contrastGroup) priority *= 1.5          // контраст — важнее
    candidates.push({ tpl, kind: parsed.kind, priority })
  }

  candidates.sort((a, b) => b.priority - a.priority)

  // Очередь с интерливингом: не 2 подряд одного шаблона
  const queue: ListenItem[] = []
  const pending = [...candidates]
  while (queue.length < max && pending.length) {
    const last = queue[queue.length - 1]
    let idx = pending.findIndex((c) => c.tpl.id !== last?.templateId)
    if (idx < 0) idx = 0
    const pick = pending.splice(idx, 1)[0]!

    // Пере-сэмплируем заливку. 👎-скрытые фразы пропускаем — ищем другую
    let item: ListenItem | null = null
    for (let i = 0; i < 6; i++) {
      const fill = sampleFill(pick.tpl, seen, rand)
      if (!fill) break
      const es = pick.tpl.render(fill, pick.kind)
      const ru = pick.tpl.ru(fill, pick.kind)
      if (!es || !ru) continue
      const hiddenKey = normalizePhraseKey(es)
      if (progress.hiddenPhrases?.[hiddenKey]) continue
      item = { templateId: pick.tpl.id, kind: pick.kind, es, ru }
      break
    }
    if (item) queue.push(item)
  }
  return queue
}

// ============================================================
// Плеер (стейт-машина)
// ============================================================

export type ListenPhase = 'idle' | 'chime' | 'target' | 'recall' | 'native' | 'gap'

export function useListen() {
  const { progress } = useProgress()
  const queue = ref<ListenItem[]>([])
  const index = ref(0)
  const phase = ref<ListenPhase>('idle')
  const playing = ref(false)
  const loop = ref(true)

  // ============================================================
  // Темп плеера — из настроек (Настройки → «Слушать за рулём»).
  // computed вместо ref: настройка применяется сразу, даже посреди
  // сессии — step() читает .value на каждом переходе
  // ============================================================

  /** Формат проигрывания: 'es-ru' — с переводом (A1–A2),
   *  'es-only' — только испанский, без русской подсказки (B1+) */
  const pattern = computed(
    () => progress.value.settings.listenPattern ?? 'es-ru',
  )
  /** Пауза на «подумай» между ES и RU (мс). Дефолт 2500; в es-only
   *  длиннее — вспоминать без подсказки нужно дольше */
  const recallPauseMs = computed(() => {
    const base = progress.value.settings.listenRecallMs ?? 2500
    return pattern.value === 'es-only' ? Math.max(base, 4000) : base
  })
  /** Пауза перед следующей фразой (мс). Дефолт 3500 */
  const gapPauseMs = computed(
    () => progress.value.settings.listenGapMs ?? 3500,
  )
  /** Скорость речи: 0.85 медленно — 1 быстро. Дефолт 0.92 */
  const speechRate = computed(
    () => progress.value.settings.listenRate ?? 0.92,
  )

  // ============================================================
  // Screen Wake Lock: держит экран включённым, пока играет плеер.
  // API есть в Chrome/Edge/Android, в Safari — с 16.4; где нет —
  // тихий fallback: плеер работает как раньше, просто экран живёт
  // своей жизнью. ОС снимает лок при скрытии вкладки — на возврате
  // пере-захватываем (см. visibilitychange ниже)
  // ============================================================
  let wakeLock: WakeLockSentinel | null = null
  const wakeSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator

  async function acquireWakeLock() {
    if (!wakeSupported || wakeLock) return
    try {
      wakeLock = await navigator.wakeLock.request('screen')
      // Если система сама сняла лок (свернули приложение, окно ушло
      // в фон) — сбрасываем ref, чтобы пере-захват сработал
      wakeLock.addEventListener('release', () => { wakeLock = null })
    } catch {
      // нет разрешения / API недоступен — работаем без wake lock
    }
  }

  function releaseWakeLock() {
    if (wakeLock) {
      try { void wakeLock.release() } catch { /* уже снят системой */ }
      wakeLock = null
    }
  }

  let timer: ReturnType<typeof setTimeout> | null = null
  // Монотонный счётчик поколений — при pause/skip/stop все ждущие
  // колбэки (onEnd из speakEs, setTimeout) проверяют его и становятся
  // no-op, если поколение изменилось. Защищает от гонок.
  let gen = 0

  function clearTimer() { if (timer) { clearTimeout(timer); timer = null } }

  function cancelSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel() } catch { /* ok */ }
    }
  }

  function invalidate() {
    gen++
    clearTimer()
  }

  function stop() {
    invalidate()
    playing.value = false
    phase.value = 'idle'
    releaseWakeLock()
    cancelSpeech()
  }

  function pause() {
    if (!playing.value) return
    invalidate()
    playing.value = false
    releaseWakeLock()
    cancelSpeech()
    // Фазу НЕ сбрасываем — resume начнёт с той же (chime/target/recall/…),
    // чтобы не терять контекст: пользователь вернулся — «а что это было?»
    // → услышит ещё раз с начала текущей фазы
  }

  function resume() {
    if (playing.value) return
    playing.value = true
    void acquireWakeLock()
    // При возврате удобнее начинать с chime (сигнал «поехали»),
    // чем с «половины фразы». Сбрасываем на idle → step переведёт в chime
    phase.value = 'idle'
    step()
  }

  function skip(delta: number) {
    const next = Math.max(0, Math.min(queue.value.length - 1, index.value + delta))
    invalidate()
    cancelSpeech()
    index.value = next
    phase.value = 'idle'
    if (playing.value) step()
  }

  function start(items: ListenItem[]) {
    warmUpVoices() // гарантировать, что голоса уже загружены
    queue.value = items
    index.value = 0
    phase.value = 'idle'
    playing.value = true
    void acquireWakeLock()
    step()
  }

  function step() {
    if (!playing.value) return
    const item = queue.value[index.value]
    if (!item) {
      // Конец очереди
      if (loop.value && queue.value.length > 0) {
        index.value = 0
        phase.value = 'idle'
        step()
        return
      }
      stop()
      return
    }
    const myGen = gen
    const ok = () => gen === myGen && playing.value

    switch (phase.value) {
      case 'idle':
  phase.value = 'chime'
  playChime().then(() => {
    if (!ok()) return
    phase.value = 'target'
    step()
  })
  break

case 'gap':
  // ФИКС: gapPauseMs не применялся — case 'gap' сливался с 'idle'
  // и сразу запускал chime. Теперь между фразами настоящая пауза
  timer = setTimeout(() => {
    if (!ok()) return
    phase.value = 'chime'
    step()
  }, gapPauseMs.value)
  break

      case 'chime':
        // На случай, если попали сюда минуя playChime — просто идём дальше
        phase.value = 'target'
        step()
        break

      case 'target':
        speakEs(item.es, {
          immediate: true, // ФИКС: не ждать 2-секундный polling voices
          rate: speechRate.value,
          onEnd: () => {
            if (!ok()) return
            phase.value = 'recall'
            step()
          },
        })
        break

      case 'recall':
        timer = setTimeout(() => {
          if (!ok()) return
          if (pattern.value === 'es-only') {
            // es-only: русской фазы нет — сразу к следующей фразе.
            // Сдвиг индекса здесь ОБЯЗАТЕЛЕН: в обычном формате его
            // делает фаза 'native', которую мы пропускаем — без
            // сдвига та же фраза проигралась бы дважды
            index.value++
            phase.value = 'gap'
            step()
          } else {
            phase.value = 'native'
            step()
          }
        }, recallPauseMs.value)
        break

      case 'native':
        speakRu(item.ru, {
          immediate: true,
          rate: speechRate.value,
          onEnd: () => {
            if (!ok()) return
            index.value++
            phase.value = 'gap'
            step()
          },
        })
        break
    }
  }

  onMounted(() => {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && playing.value) {
        pause()
      } else if (!document.hidden && playing.value) {
        // Вернулись на вкладку — пере-захватить wake lock: ОС снимает
        // его при скрытии вкладки, без этого экран погас бы сразу
        void acquireWakeLock()
      }
    })
  })
  onUnmounted(stop)

  return {
    queue, index, phase, playing, loop,
    recallPauseMs, gapPauseMs, pattern, speechRate,
    start, pause, resume, skip, stop,
  }
}
