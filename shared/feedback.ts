// ============================================================
// shared/feedback.ts — вероятностная обратная связь.
//
// Принцип из педагогической психологии (запрос пользователя:
// «фичи из области педагогической психологии», п. ①): вердикт не
// обязан быть механическим циклом «правильно/неправильно». Иногда
// обратная связь должна быть НЕЧЁТКОЙ, но НАПРАВЛЯЮЩЕЙ следующий
// шаг: не «неверно», а «почти — сверь окончание»; не одна и та же
// метка при каждом промахе, а вариации тона. Ошибка при этом не
// звучит приговором способности (принцип психологической
// безопасности): «ещё не закрепилось — повторим в конце» честно
// описывает механику очереди ошибок, а не ставит оценку.
//
// Модуль чистый: без словаря и без i18n — возвращает КЛЮЧИ строк,
// словари в shared/i18n (ru/es). Решения детерминированы от
// подмешанного rand — тестируются без случайности.
// ============================================================

/** Нормализация для сверки набранного с эталоном: нижний регистр,
 *  пунктуация → пробел, двойные пробелы схлопнуты. УДАРЕНИЯ и ñ
 *  СОХРАНЕНЫ — по ним классифицируем 'accent' (пометка «проверь
 *  ударение» — существующий путь conj.accentNote).
 *  Многоточие «…» (U+2026) — тоже пунктуация: конструкторы
 *  («me molesta que…») содержат хвостовое «…», и без вычищения
 *  подводка классифицировала ответ без точек как «серь окончание»,
 *  хотя отличались ТОЛЬКО они (скриншоты урока 83) */
function collapseTyped(s: string): string {
  return s.toLowerCase().replace(/[¿?¡!.,;:…]/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Снять диакритику (á → a, ñ → n): сравнение «без меток» */
function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '')
}

/**
 * Чем набранный ответ отличается от эталона:
 * — 'exact': совпадает (до проверки дойти не должно — эталон уже
 *   посчитан верным по своим правилам; оставлено для полноты);
 * — 'accent': буквы совпадают, расходятся только ударения;
 * — 'ending': расходится ХВОСТ — одно слово различается на концах
 *   или одно-два последних символа: в испанском окончание несёт
 *   лицо/время/род, подсказка «сверь окончание» направляет именно
 *   туда, не раскрывая ответ;
 * — 'near': правка ≤ 2 символов, расхождение НЕ на хвосте (основа
 *   дифтонгуется и т.п.) — «пара букв не сходится»;
 * — 'far': далёкий текст — конкретной направляющей нет, тон выбирает
 *   вероятностная подводка (pickWrongLead).
 */
export type AnswerDiff = 'exact' | 'accent' | 'ending' | 'near' | 'far'

/** Расстояние Левенштейна: слова и короткие фразы, O(n·m) достаточно */
function editDistance(a: string, b: string): number {
  if (a === b) return 0
  const m = b.length
  let prev = Array.from({ length: m + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= m; j++) {
      cur[j] = Math.min(
        prev[j]! + 1, // удаление
        cur[j - 1]! + 1, // вставка
        prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1), // замена
      )
    }
    prev = cur
  }
  return prev[m]!
}

/** Индекс первого различающегося символа равных по префиксу строк */
function firstDiffIndex(a: string, b: string): number {
  const n = Math.min(a.length, b.length)
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i
  return n
}

/** «Хвост» для пары равной длины основы: расхождение на последних
 *  1–3 символах (основа совпадает) — то, что по-испански зовётся
 *  окончанием. tailStart — граница хвоста по короткой строке */
function isTailDiff(a: string, b: string): boolean {
  const i = firstDiffIndex(a, b)
  const tailStart = Math.max(1, Math.min(a.length, b.length) - 3)
  return i >= tailStart
}

/**
 * Классификация промаха против ЛУЧШЕГО из допустимых эталонов.
 * answers — все варианты (typeAnswer + альтернативы, для запретных
 * осей и «No …», и без частицы). Возвращает самый информативный
 * класс: exact важнее accent, accent важнее ending/near.
 */
export function classifyTypedDiff(typed: string, answers: readonly string[]): AnswerDiff {
  const t = collapseTyped(typed)
  if (!t) return 'far'
  const tPlain = stripAccents(t)
  const rank: Record<AnswerDiff, number> = { exact: 0, accent: 1, ending: 2, near: 3, far: 4 }
  let best: AnswerDiff = 'far'

  for (const raw of answers) {
    const a = collapseTyped(raw)
    if (!a) continue
    if (a === t) return 'exact'
    const aPlain = stripAccents(a)
    if (aPlain === tPlain) {
      // Буквы совпадают — расходятся только ударения/ñ
      if (rank.accent < rank[best]) best = 'accent'
      continue
    }
    const d = editDistance(aPlain, tPlain)
    if (d > 2) continue // 'far' — ближе к эталону другой вариант

    // Расхождение ≤ 2 символов: куда смотрим?
    // Мульти-слово: если различается ровно одно слово по позиции —
    // хвост СЛОВА и есть окончание (buenos→buenas, hablo→hablamos)
    const tw = tPlain.split(' ')
    const aw = aPlain.split(' ')
    let tail = isTailDiff(aPlain, tPlain)
    if (!tail && tw.length === aw.length && tw.length > 1) {
      const diffWords = tw.filter((w, i) => w !== aw[i]).length
      if (diffWords === 1) {
        const idx = tw.findIndex((w, i) => w !== aw[i])
        tail = isTailDiff(aw[idx]!, tw[idx]!)
      }
    }
    if (tail && rank.ending < rank[best]) best = 'ending'
    else if (!tail && rank.near < rank[best]) best = 'near'
  }
  return best
}

/** Вероятностная подводка к верному ответу при промахе — КЛЮЧ i18n.
 *  Направляющие классы (ending/near) показываются всегда: «почти —
 *  сверь окончание» ценнее смены тона. Без классификации — бросок:
 *  ~50% остаётся нейтральная метка «Верный ответ:», ~25% честная
 *  мягкая («ещё не закрепилось — повторим в конце» — так и работает
 *  очередь ошибок сессии), ~25% направляющая на сравнение. Обратная
 *  связь выходит из механического цикла, не теряя действенности. */
/** Мешок вероятностных подводок при промахе без классификации:
 *  нейтральная метка — половина, мягкие тона — по четверти */
const WRONG_LEADS: ReadonlyArray<{ key: string; w: number }> = [
  { key: 'practice.answerWas', w: 0.5 },
  { key: 'feedback.softReturn', w: 0.25 },
  { key: 'feedback.softCompare', w: 0.25 },
]

/**
 * recent — недавние ключи подводки (память сессии,
 * app/composables/useLeadMemory.ts): ОДНА И ТА ЖЕ мягкая формулировка
 * подряд не повторяется (запрос пользователя: «одинаковые сообщения
 * отвлекают и раздражают») — недавние исключаются из мешка, веса
 * перенормируются на оставшиеся; если исключены все — мешок полный.
 */
export function pickWrongLead(
  diff: AnswerDiff,
  rand: () => number = Math.random,
  recent: readonly string[] = [],
): string {
  if (diff === 'ending') return 'feedback.diffEnding'
  if (diff === 'near') return 'feedback.diffNear'
  const fresh = WRONG_LEADS.filter((c) => !recent.includes(c.key))
  const bag = fresh.length > 0 ? fresh : WRONG_LEADS
  const total = bag.reduce((s, c) => s + c.w, 0)
  let r = rand() * total
  for (const c of bag) {
    r -= c.w
    if (r < 0) return c.key
  }
  return bag[bag.length - 1]!.key
}

// ============================================================
// Лестница опор (ZPD + динамическое оценивание, Волна 2).
//
// Принцип (п. ② запроса пользователя): сложность регулируется
// ВНУТРИ задачи, опоры снимаются ПОСТЕПЕННО ПО ТЕКУЩЕМУ
// ВЫПОЛНЕНИЮ, а не фиксируются одним тестом уровня. Серия верных
// ответов — сигнал, что зона ближайшего развития пройдена и опору
// можно убрать; промах возвращает опору сразу. Уровень доступных
// подсказок считает практика (счётчик серии), подсказки строят
// компоненты из этих чистых функций.
// ============================================================

/** Что доступно из подсказок перед ответом:
 *  — 'full': обе ступени (лёгкая направляющая + маска «П ••••»);
 *  — 'light': только лёгкая (маска снята — буквы вспоминай сам);
 *  — 'none': без кнопки подсказки — самостоятельность (возвращается
 *    после следующего промаха) */
export type Scaffold = 'full' | 'light' | 'none'

/**
 * Уровень опоры по серии верных ответов ПОДРЯД (текущее выполнение):
 * 0–1 верных — полная лестница; 2–3 — только лёгкая; 4+ — опора
 * снята. Промах сбрасывает серию — лестница возвращается сама.
 */
export function scaffoldLevel(goodStreak: number): Scaffold {
  if (goodStreak >= 4) return 'none'
  if (goodStreak >= 2) return 'light'
  return 'full'
}

/** Направляющая подсказка-окончание: последние 1–2 буквы ответа
 *  (в испанском окончание несёт лицо/время, в русском — род/число).
 *  Ответ не раскрывает: «habló» → «-ó», «hable» → «-le», коротким
 *  словам — только последняя буква («soy» → «-y», «ir» → «-r»):
 *  две из трёх — это уже ответ, не подсказка. Ударная последняя
 *  буква показывается ОДНА — именно ударение различает формы
 *  (hablo/habló, писа́ла/писала), в том числе с диакритикой как
 *  отдельным символом («писала́» → «-а́», без «пустого» знака)
 */
export function hintSuffix(answer: string): string {
  const a = answer.trim()
  if (!a) return ''
  const arr = Array.from(a)
  const last = arr[arr.length - 1]!
  const isMark = /\p{M}/u.test(last)
  if (isMark || stripAccents(last) !== last) {
    return '-' + (isMark ? (arr[arr.length - 2] ?? '') + last : last)
  }
  return arr.length >= 4 ? '-' + arr.slice(-2).join('') : '-' + last
}

/** Маска второй ступени: первая буква слова + точка на каждую
 *  остальную («habló» → «H ••••», «no hables» → «N • H •••••»).
 *  Пунктуация — не буква: не показывается и точкой не считается
 *  (ответы-фразы: «Oye, ¿qué pasa?» → «O •• Q •• P •••», без
 *  «¿» и «?»). Форму узнать можно, собрать — ещё нет: между полной
 *  опорой и ответом */
export function hintMask(answer: string): string {
  const a = answer.trim()
  if (!a) return ''
  let out = ''
  let first = true
  for (const ch of a) {
    if (ch === ' ') {
      out += ' '
      first = true
      continue
    }
    if (!/\p{L}/u.test(ch)) continue
    if (first) {
      out += ch.toUpperCase() + ' '
      first = false
      continue
    }
    out += '•'
  }
  return out.trim()
}

// ============================================================
// Саморегулируемое учение (SRL, Волна 3).
//
// Принцип (п. ③ запроса пользователя): микроструктура «планирование
// — мониторинг — оценивание» повторяется ВНУТРИ каждой задачи, а не
// живёт отдельным курсом. Планирование — строка-план перед ответом
// («кто делает? → время → окончание», ключи srl.plan* — рисуют
// компоненты, без состояний). Мониторинг — честная метка после
// ВЕРНОГО ответа «Знал / Догадался»: догадка отправляет упражнение
// в очередь повторения сессии — метапознание с реальным следствием,
// а не украшение. Оценивание — самооценка сессии на итогах:
// калибровочная строка сравнивает её с фактическим процентом, а
// смещение сложности (bias) честно совпадает с текстом ответа и
// питает планирование следующей сессии.
// ============================================================

/** Самооценка сессии на итогах («легко / в самый раз / сложно») */
export type SelfRating = 'easy' | 'ok' | 'hard'

/** Смещение сложности следующей сессии «микса»: up — усложнение
 *  приходит раньше (с 2 верных подряд), down — позже (с 5),
 *  null — как было (с 3) */
export type SessionBias = 'up' | 'down' | null

/**
 * Калибровка самооценки (оценивание, SRL). Метакогнитивное суждение
 * пользователя сравнивается с фактическим процентом верных: крепкий
 * результат подтверждается, завышенная самооценка бережно
 * калибруется (без приговора способности), заниженная — защищается
 * («сложно — и 90%! это и есть рост»). Возвращает ключ i18n
 * (словари в shared/i18n) и смещение сложности следующей сессии —
 * текст обещает ровно то, что сделает механика.
 */
export function sessionSelfNote(rating: SelfRating, percent: number): { key: string; bias: SessionBias } {
  const hi = percent >= 80
  const mid = percent >= 55
  if (rating === 'easy') {
    if (hi) return { key: 'srl.selfEasyHigh', bias: 'up' }
    if (mid) return { key: 'srl.selfEasyMid', bias: 'up' }
    return { key: 'srl.selfEasyLow', bias: 'down' }
  }
  if (rating === 'hard') {
    // Сложно — и уверенно справился: планку не трогаем, заслуга честная
    if (hi) return { key: 'srl.selfHardHigh', bias: null }
    if (mid) return { key: 'srl.selfHardMid', bias: 'down' }
    return { key: 'srl.selfHardLow', bias: 'down' }
  }
  if (mid) return { key: 'srl.selfOkGood', bias: null }
  return { key: 'srl.selfOkTough', bias: 'down' }
}
