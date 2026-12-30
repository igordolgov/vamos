// ============================================================
// app/composables/useSpeech.ts — озвучка через Web Speech API.
//
// Латиноамериканское произношение: предпочитаем es-MX, затем
// es-419 / es-US и остальные es-*. Если синтеза речи нет — кнопки
// не показываем.
//
// ФИКС ЗАДЕРЖКИ 2-3 с: раньше speakEs ждал загрузки списка голосов
// до 2 с (setInterval 100 мс). На холодном табе (Android Chrome,
// Safari) это заметно. Теперь opts.immediate пропускает ожидание:
// движок говорит доступным голосом, а предупреждение об отсутствии
// испанского голоса выводится как раньше. Для listen-режима
// («Испанский за рулём») пауза недопустима — immediate: true.
//
// ФИКС СИНХРОНИЗАЦИИ ФАЗ: speakEs/speakRu принимают onEnd — колбэк
// срабатывает после onend/onerror (или через страховочный таймаут
// по длине текста, если браузер промолчал). Это позволяет играть
// «ES → пауза → RU → пауза → next» без setTimeout-магии.
// ============================================================

export interface SpeakOptions {
  /** Колбэк срабатывает, когда речь закончилась (onend/onerror/fallback) */
  onEnd?: () => void
  /** Не ждать загрузки голосов (0-100 мс вместо до 2000 мс).
   *  Для listen-режима: первая фраза должна звучать сразу */
  immediate?: boolean
  /** Скорость речи (0.92 — как раньше) */
  rate?: number
}

export function speechAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

declare global {
  interface Window {
    __vamosToast?: (text: string, icon?: string) => void
  }
}

const PREFERRED_LANGS_ES = ['es-mx', 'es-419', 'es-us', 'es-co', 'es-ar', 'es-cl', 'es-pe', 'es-es']
const PREFERRED_LANGS_RU = ['ru-ru', 'ru']

export function pickSpanishVoice(voices: Array<{ lang?: string }>): { lang?: string } | null {
  for (const lang of PREFERRED_LANGS_ES) {
    const voice = voices.find((v) => v.lang?.toLowerCase().replace('_', '-').startsWith(lang))
    if (voice) return voice
  }
  return voices.find((v) => v.lang?.toLowerCase().startsWith('es')) ?? null
}

export function pickRussianVoice(voices: Array<{ lang?: string }>): { lang?: string } | null {
  for (const lang of PREFERRED_LANGS_RU) {
    const voice = voices.find((v) => v.lang?.toLowerCase().replace('_', '-').startsWith(lang))
    if (voice) return voice
  }
  return voices.find((v) => v.lang?.toLowerCase().startsWith('ru')) ?? null
}

let cachedVoices: SpeechSynthesisVoice[] = []
let listenerBound = false

function refreshVoices(): void {
  if (!speechAvailable()) return
  const list = window.speechSynthesis.getVoices()
  if (list.length) cachedVoices = list
}

function bindVoiceEvents(): void {
  if (!speechAvailable() || listenerBound) return
  listenerBound = true
  refreshVoices()
  window.speechSynthesis.addEventListener('voiceschanged', refreshVoices)
  setTimeout(refreshVoices, 300)
  setTimeout(refreshVoices, 1500)
}

export function warmUpVoices(): void {
  bindVoiceEvents()
}

export function hasSpanishVoice(): boolean {
  if (!speechAvailable()) return false
  if (!cachedVoices.length) refreshVoices()
  return pickSpanishVoice(cachedVoices) !== null
}

function currentLocale(): 'ru' | 'es' {
  try {
    const m = document.cookie.match(/vamos\.locale=(ru|es)/)
    return m?.[1] === 'es' ? 'es' : 'ru'
  } catch {
    return 'ru'
  }
}

const NO_VOICE_WARN: Record<'ru' | 'es', string> = {
  ru: 'В системе не найден испанский голос — озвучка может звучать неправильно. Установите испанский TTS-голос (es-MX / es-419).',
  es: 'No se encontró voz en español en el sistema — la pronunciación puede ser incorrecta. Instala una voz TTS en español (es-MX / es-419).',
}

let warnedNoVoice = false

export function unlockSpeech(): void {
  if (!speechAvailable()) return
  try {
    const u = new SpeechSynthesisUtterance(' ')
    u.volume = 0
    u.lang = 'es-MX'
    window.speechSynthesis.speak(u)
  } catch { /* синтеза нет — кнопка 🔊 останется как fallback */ }
}

/** Убрать из текста пояснения в скобках — они для UI, не для уха:
 *  «(la) mesa» → «mesa», «сказать (вежл.)» → «сказать»,
 *  «Hola (informal)» → «Hola». Круглые, квадратные, полноширинные. */
function stripParentheses(text: string): string {
  return text
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/（[^）]*）/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// ============================================================
// Общий внутренний «speak с языком и опциями»
// ============================================================

async function speakWithLang(text: string, lang: 'es' | 'ru', opts: SpeakOptions = {}): Promise<void> {
  const fire = (() => {
    let fired = false
    return () => { if (!fired) { fired = true; opts.onEnd?.() } }
  })()
  if (!speechAvailable()) { fire(); return }
  try {
    bindVoiceEvents()
    window.speechSynthesis.cancel()

    // Ждём voices только если не включён immediate
    if (!cachedVoices.length && !opts.immediate) {
      const started = Date.now()
      await new Promise<void>((resolve) => {
        const timer = setInterval(() => {
          refreshVoices()
          if (cachedVoices.length || Date.now() - started > 2000) {
            clearInterval(timer)
            resolve()
          }
        }, 100)
      })
    } else if (!cachedVoices.length) {
      refreshVoices()
    }

    // ФИКС: убираем скобочные пояснения — они для глаз, не для уха
    const clean = stripParentheses(text)
    if (!clean) { fire(); return }           // нечего произносить — тихо

    const utter = new SpeechSynthesisUtterance(clean)
    const voice = lang === 'es'
      ? pickSpanishVoice(cachedVoices) as SpeechSynthesisVoice | null
      : pickRussianVoice(cachedVoices) as SpeechSynthesisVoice | null

    if (voice) {
      utter.voice = voice
      utter.lang = voice.lang
    } else {
      utter.lang = lang === 'es' ? 'es-MX' : 'ru-RU'
      if (lang === 'es' && !warnedNoVoice) {
        warnedNoVoice = true
        window.__vamosToast?.(NO_VOICE_WARN[currentLocale()], 'volume-x')
      }
    }
    utter.rate = opts.rate ?? 0.92
    utter.pitch = 1

    if (opts.onEnd) {
      utter.onend = fire
      utter.onerror = fire
      const maxMs = Math.max(3000, clean.length * 200)   // длина уже без скобок
      setTimeout(fire, maxMs)
    }

    window.speechSynthesis.speak(utter)
  } catch {
    fire()
  }
}

/** Озвучить текст на испанском (совместимо с прежним вызовом) */
export async function speakEs(text: string, opts?: SpeakOptions): Promise<void> {
  return speakWithLang(text, 'es', opts)
}

/** Озвучить текст на русском — для listen-режима (перевод) */
export async function speakRu(text: string, opts?: SpeakOptions): Promise<void> {
  return speakWithLang(text, 'ru', opts)
}
