// ============================================================
// app/composables/useSound.ts — короткие звуки отклика на ответ
// (верно/неверно), синтезируемые Web Audio API на лету.
//
// Без аудиофайлов: несколько нот генерируют осцилляторы —
// ноль килобайт в бандле, ноль сетевых запросов, воспроизведение
// мгновенное (не ждёт загрузки). AudioContext создаётся лениво
// при первом ответе — ответ всегда случается из жеста клика,
// автоплей-политика браузеров не мешает. Для iOS первый контекст
// открывается заранее (unlockSound в клике «Практика»), поэтому
// звук приходит и на результаты микрофона — они приходят вне
// жеста (ответ распознавания асинхронный).
//
// Переключатель — Настройки → «Звуки ответов» (settings.soundOn,
// по умолчанию включены). Читается при каждом воспроизведении:
// переключение действует сразу, без перезагрузки.
// ============================================================
import { computed } from 'vue'
import { useProgress } from './useProgress'

let ctx: AudioContext | null = null

/** Ленивый AudioContext (создаётся/будится в жесте пользователя) */
function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  try {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    if (!ctx) ctx = new AC()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

/** Заранее создать/будить контекст в жесте (клик «Практика») —
 *  чтобы звук работал и на асинхронных событиях (микрофон) */
export function unlockSound(): void {
  ensureCtx()
}

/** Одна нота: осциллятор + огибающая громкости (атака 8 мс,
 *  экспоненциальное затухание) */
function tone(
  ac: AudioContext,
  freq: number,
  at: number,
  dur: number,
  type: OscillatorType,
  vol: number,
) {
  const t0 = ac.currentTime + at
  const osc = ac.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain)
  gain.connect(ac.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

export function useSound() {
  const { progress } = useProgress()
  /** Переключатель «Настройки → Звуки ответов» (по умолчанию включены) */
  const soundOn = computed(() => progress.value.settings.soundOn ?? true)

  /** Верный ответ: тёплый арпеджио-колокольчик до–ми–соль–до.
   *  Каждая нота — пара слоёв (чистый синус + «отзвук» октавой выше
   *  на четверть громкости): звучит как маленькая награда, а не
   *  системный «дзынь». Медленная атака и длинный хвост — ноты
   *  переливаются друг в друга (запрос: «сделай звук при верном
   *  ответе приятнее») */
  function playCorrect() {
    if (!soundOn.value) return
    const ac = ensureCtx()
    if (!ac) return
    // [частота, задержка старта, громкость] — до5, ми5, соль5, до6
    const notes: Array<[number, number, number]> = [
      [523.25, 0.0, 0.13],
      [659.25, 0.07, 0.13],
      [783.99, 0.14, 0.12],
      [1046.5, 0.21, 0.15],
    ]
    for (const [f, at, vol] of notes) {
      tone(ac, f, at, 0.85, 'sine', vol)
      // «Стеклянный» призвук октавой выше, на 15 мс позже основной
      // ноты и вчетверо тише — колокольная обертоновая окраска
      tone(ac, f * 2, at + 0.015, 0.45, 'sine', vol * 0.25)
    }
  }

  /** Неверный ответ: приглушённый нисходящий «ду-дун»
   *  (мягкая треугольная волна, низкие ноты — без жужжания и
   *  резкости: ошибка не должна пугать) */
  function playWrong() {
    if (!soundOn.value) return
    const ac = ensureCtx()
    if (!ac) return
    tone(ac, 311.13, 0, 0.22, 'triangle', 0.13)
    tone(ac, 233.08, 0.12, 0.3, 'triangle', 0.13)
  }

  /** Рост XP: короткий «блеск» монетки — быстрый восходящий двойной
   *  штрих (ми–соль–до выше октавы). Звучит ЛЕГЧЕ ответного аккорда,
   *  чтобы счётчик в шапке «звенел», а не гудел */
  function playXp() {
    if (!soundOn.value) return
    const ac = ensureCtx()
    if (!ac) return
    tone(ac, 659.25, 0, 0.14, 'triangle', 0.1)
    tone(ac, 987.77, 0.06, 0.18, 'sine', 0.09)
  }

  /** Открытие сундука: победная фанфара из трёх нот — ярче ответного
   *  аккорда, короче уровня: момент награды должен ощущаться */
  function playChest() {
    if (!soundOn.value) return
    const ac = ensureCtx()
    if (!ac) return
    tone(ac, 523.25, 0, 0.18, 'triangle', 0.12)
    tone(ac, 659.25, 0.1, 0.18, 'triangle', 0.12)
    tone(ac, 783.99, 0.2, 0.3, 'triangle', 0.13)
    tone(ac, 1046.5, 0.3, 0.45, 'sine', 0.1)
  }

  /** Звук по факту ответа упражнения */
  function playAnswer(correct: boolean) {
    if (correct) playCorrect()
    else playWrong()
  }

  return { soundOn, playCorrect, playWrong, playXp, playChest, playAnswer }
}

// ============================================================
// ФИКС: playChime — короткий сигнал перед фразой в listen-режиме
// («Испанский за рулём»). Возвращает Promise, резолвится после
// звука (~220 мс) — плеер ждёт перед запуском речи.
//
// НЕ зависит от settings.soundOn: chime — не отклик на ответ,
// а навигационный ориентир в дороге. Без него водитель не понимает,
// когда сейчас заговорит голос. Если понадобится — добавим
// отдельную настройку settings.listenChime (дефолт true).
// ============================================================
export function playChime(): Promise<void> {
  return new Promise((resolve) => {
    const ac = ensureCtx()
    if (!ac) { resolve(); return }
    // Одна мягкая нота — 880 Гц, тихая (0.09), 180 мс
    tone(ac, 880, 0, 0.18, 'sine', 0.09)
    // Резолвимся после затухания — плеер ждёт и запускает речь
    setTimeout(resolve, 220)
  })
}
