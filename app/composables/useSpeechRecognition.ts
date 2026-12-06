// ============================================================
// app/composables/useSpeechRecognition.ts — распознавание речи
// через Web Speech API (SpeechRecognition / webkitSpeechRecognition).
//
// Клиентский API: без ключей, без сервера, без оплаты. Chrome/Edge —
// полная поддержка; Safari/iOS — с 14.5 (старт по тапу пользователя —
// у нас так и есть); Firefox — поддержки нет, кнопка микрофона
// просто не показывается (useSpeechRecognitionAvailable() === false).
// Требует HTTPS — прод открывается по https.
//
// Режим continuous=false: движок сам останавливается после финального
// результата — для короткой учебной фразы это ровно то, что нужно:
// тап по микрофону → сказать фразу → текст пришёл → обработка.
//
// Safari может не знать региональный язык (например es-MX) — в этом
// случае (language-not-supported) повторяем запуск с запасным языком.
// ============================================================
import { onBeforeUnmount, ref } from 'vue'

/** Минимальный интерфейс инстанса распознавания (без DOM-типов lib) */
export interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: SpeechRecognitionResultEventLike) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}

/** Урезанный тип результата (jsdom/типизация без lib.dom расширений) */
export interface SpeechRecognitionResultEventLike {
  resultIndex: number
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>
}

type RecognitionCtor = new () => SpeechRecognitionLike

function getCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor
    webkitSpeechRecognition?: RecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/** Доступно ли распознавание речи в этом браузере (FF — нет) */
export function speechRecognitionAvailable(): boolean {
  return getCtor() !== null
}

export interface UseSpeechRecognitionOptions {
  /** BCP-47 язык распознавания, напр. «es-MX» */
  lang: string
  /** Запасной язык, если движок не поддержал основной (Safari) */
  fallbackLang?: string
  /** Финальная распознанная фраза */
  onFinal: (text: string) => void
}

export function useSpeechRecognition(opts: UseSpeechRecognitionOptions) {
  const supported = speechRecognitionAvailable()
  /** Идёт запись (кнопка горит, пользователь говорит) */
  const listening = ref(false)
  /** Промежуточный текст — живая обратная связь, пока говорит */
  const interim = ref('')
  /** Причина незавершённой попытки: denied | nospeech | network | null */
  const failed = ref<'denied' | 'nospeech' | 'network' | null>(null)

  let rec: SpeechRecognitionLike | null = null

  function stop() {
    try {
      rec?.stop()
    } catch {
      // уже остановлено движком — не важно
    }
  }

  function start(lang: string = opts.lang) {
    if (!supported || listening.value) return
    failed.value = null
    interim.value = ''
    const Ctor = getCtor()
    if (!Ctor) return
    rec = new Ctor()
    rec.lang = lang
    rec.continuous = false
    rec.interimResults = true
    rec.maxAlternatives = 1

    rec.onresult = (e) => {
      let finalText = ''
      let partial = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]!
        if (r.isFinal) finalText += r[0].transcript
        else partial += r[0].transcript
      }
      interim.value = partial || finalText
      if (finalText) {
        stop()
        opts.onFinal(finalText.trim())
      }
    }

    rec.onerror = (e) => {
      const kind = e.error
      if (kind === 'not-allowed' || kind === 'service-not-allowed') {
        failed.value = 'denied'
      } else if (kind === 'language-not-supported' && opts.fallbackLang && lang !== opts.fallbackLang) {
        // Safari не знает основной язык — перезапускаем с запасным
        rec = null
        listening.value = false
        start(opts.fallbackLang)
        return
      } else if (kind === 'network') {
        failed.value = 'network'
      } else {
        // no-speech, audio-capture, aborted — фраза не услышана
        failed.value = 'nospeech'
      }
      listening.value = false
    }

    rec.onend = () => {
      listening.value = false
    }

    try {
      rec.start()
      listening.value = true
    } catch {
      // старт не удался (микрофон занят/запрещён) — без креша
      listening.value = false
    }
  }

  onBeforeUnmount(() => {
    try {
      rec?.abort()
    } catch {
      // не было активной сессии
    }
  })

  return { supported, listening, interim, failed, start, stop }
}
