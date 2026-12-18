// ============================================================
// shared/dialogues.ts — мини-диалоги (волна 3).
//
// Короткие кураторские разговоры: партнёр говорит по-испански
// (реплика + русский перевод), учащийся отвечает, выбирая
// испанскую фразу из трёх вариантов. Задача каждого хода —
// русское предложение («что нужно сказать»), верный вариант —
// его испанское выражение, отвлекающие — правильный испанский,
// но не в тему/не тот смысл (учат читать варианты вдумчиво).
//
// Плеер оформлен как переписка в WhatsApp: партнёр слева
// (белые пузыри), учащийся справа (зелёные пузыри с галочками),
// у каждой фразы кнопка озвучки.
//
// ПОРЯДОК МАССИВА = порядок в списке: сначала «выживание»
// (знакомство, еда, дорога, деньги, жильё, здоровье), потом
// социум (друзья, приглашения, small talk). Внутри блоков —
// по возрастанию сложности: level 1 — простые фразы A1,
// level 2 — стандартные ситуации (длиннее словарь), level 3 —
// сложнее (прошедшее время, длинные реплики партнёра).
//
// Словарь — из первых уроков курса (приветствия, кафе, дорога,
// покупки, погода), грамматика A1–A2. Контент русскоязычный:
// диалоги — материал учащегося (русский UI), в переводчике
// интерфейса ES перевод реплик скрыт не будет — осознанный
// компромисс v1.
//
// Разнообразие при повторах (просьба: «при повторении этого же
// диалога вопросы и ответы были немного другими»): у каждой
// реплики могут быть варианты-альтернативы (alt) — та же мысль
// другими словами. При каждом запуске/«Ещё раз» плеер случайно
// берёт базовый или альтернативный вариант каждого хода.
// Варианты хода согласованы так, что любое сочетание остаётся
// связным разговором (имена, числа и места во всех вариантах
// хода совпадают).
// ============================================================

/** Вариант ответа: испанская фраза + русский перевод */
export interface DialogueOption {
  /** Фраза на языке обучения (испанский) */
  text: string
  /** Перевод на язык учащегося (русский) */
  gloss: string
}

/** Реплика партнёра: он говорит по-испански, перевод рядом */
export interface DialoguePartnerTurn {
  who: 'partner'
  text: string
  gloss: string
  /** Другие формулировки той же реплики — при повторном прохождении
   *  диалог звучит «немного другими словами» (выбор случаен) */
  alt?: DialogueOption[]
}

/** Ход учащегося: что сказать (по-русски) и варианты ответа */
export interface DialogueMeTurn {
  who: 'me'
  /** Задание: предложение, которое нужно выразить по-испански */
  task: string
  correct: DialogueOption
  /** Отвлекающие варианты — ровно два (итого 3 кнопки) */
  wrong: DialogueOption[]
  /** Другие формулировки того же хода: то же самое — другими словами
   *  (задание + верный ответ + отвлекающие, согласованный набор).
   *  Имена/числа/места во всех вариантах хода совпадают, чтобы
   *  соседние реплики не теряли связь при любом сочетании вариантов */
  alt?: Array<{ task: string; correct: DialogueOption; wrong: DialogueOption[] }>
}

export type DialogueTurn = DialoguePartnerTurn | DialogueMeTurn

export interface Dialogue {
  id: string
  title: string
  /** Сценка: где происходит разговор и с кем */
  scene: string
  /** Имя партнёра — заголовок чата (как контакт в WhatsApp) */
  partner: string
  /** Сложность: 1 — простые фразы, 2 — стандартные ситуации, 3 — сложнее */
  level: 1 | 2 | 3
  turns: DialogueTurn[]
}

export const DIALOGUES: Dialogue[] = [
  // ---------- Выживание: знакомство и коммуникация ----------
  {
    id: 'd-hola',
    title: 'Знакомство',
    scene: 'Вы встретили Марию в парке',
    partner: 'Мария',
    level: 1,
    turns: [
      { who: 'partner', text: '¡Hola! ¿Qué tal?', gloss: 'Привет! Как дела?', alt: [{ text: '¡Buenas! ¿Cómo estás?', gloss: 'Привет! Как ты?' }] },
      {
        who: 'me',
        task: 'Хорошо, спасибо. А у тебя?',
        correct: { text: 'Bien, gracias. ¿Y tú?', gloss: 'Хорошо, спасибо. А у тебя?' },
        wrong: [
          { text: 'Soy de México', gloss: 'Я из Мексики' },
          { text: 'Tengo dos hermanos', gloss: 'У меня два брата' },
        ],
        alt: [{
          task: 'Всё отлично, спасибо. А у тебя?',
          correct: { text: 'Muy bien, gracias. ¿Y tú?', gloss: 'Всё отлично, спасибо. А у тебя?' },
          wrong: [
            { text: 'Soy de México', gloss: 'Я из Мексики' },
            { text: 'Tengo dos hermanos', gloss: 'У меня два брата' },
          ],
        }],
      },
      { who: 'partner', text: 'Muy bien. ¿Cómo te llamas?', gloss: 'Отлично. Как тебя зовут?', alt: [{ text: '¡Qué bien! ¿Cómo te llamas?', gloss: 'Здорово! Как тебя зовут?' }] },
      {
        who: 'me',
        task: 'Меня зовут Ана.',
        correct: { text: 'Me llamo Ana', gloss: 'Меня зовут Ана' },
        wrong: [
          { text: 'Tengo veinte años', gloss: 'Мне двадцать лет' },
          { text: 'Ella se llama Ana', gloss: 'Её зовут Ана' },
        ],
        alt: [{
          task: 'Моё имя — Ана.',
          correct: { text: 'Mi nombre es Ana', gloss: 'Моё имя — Ана' },
          wrong: [
            { text: 'Ella se llama Ana', gloss: 'Её зовут Ана' },
            { text: 'Tengo veinte años', gloss: 'Мне двадцать лет' },
          ],
        }],
      },
      { who: 'partner', text: 'Mucho gusto, Ana. Soy María.', gloss: 'Очень приятно, Ана. Я Мария.', alt: [{ text: 'Encantada, Ana. Yo soy María.', gloss: 'Приятно познакомиться, Ана. Я Мария.' }] },
      {
        who: 'me',
        task: 'Взаимно (тоже приятно).',
        correct: { text: 'Igualmente', gloss: 'Взаимно' },
        wrong: [
          { text: 'De nada', gloss: 'Не за что' },
          { text: 'Perdón', gloss: 'Извините' },
        ],
        alt: [{
          task: 'Приятно познакомиться (в ответ).',
          correct: { text: 'Mucho gusto', gloss: 'Приятно познакомиться' },
          wrong: [
            { text: 'De nada', gloss: 'Не за что' },
            { text: 'Perdón', gloss: 'Извините' },
          ],
        }],
      },
      { who: 'partner', text: '¿De dónde eres?', gloss: 'Откуда ты?', alt: [{ text: '¿Y de dónde eres?', gloss: 'А откуда ты?' }] },
      {
        who: 'me',
        task: 'Я из России.',
        correct: { text: 'Soy de Rusia', gloss: 'Я из России' },
        wrong: [
          { text: 'Voy a Rusia', gloss: 'Я еду в Россию' },
          { text: 'Hablo ruso', gloss: 'Я говорю по-русски' },
        ],
        alt: [{
          task: 'Я приехала из России.',
          correct: { text: 'Vengo de Rusia', gloss: 'Я приехала из России' },
          wrong: [
            { text: 'Voy a Rusia', gloss: 'Я еду в Россию' },
            { text: 'Hablo ruso', gloss: 'Я говорю по-русски' },
          ],
        }],
      },
      { who: 'partner', text: '¡Qué bonito! ¡Hasta luego, Ana!', gloss: 'Как здорово! До встречи, Ана!', alt: [{ text: '¡Qué bien! ¡Nos vemos, Ana!', gloss: 'Здорово! До встречи, Ана!' }] },
      {
        who: 'me',
        task: 'До встречи!',
        correct: { text: '¡Hasta luego!', gloss: 'До встречи!' },
        wrong: [
          { text: '¡Buenas noches!', gloss: 'Доброй ночи!' },
          { text: '¡Mucho gusto!', gloss: 'Очень приятно!' },
        ],
        alt: [{
          task: 'Увидимся!',
          correct: { text: '¡Nos vemos!', gloss: 'Увидимся!' },
          wrong: [
            { text: '¡Buenas noches!', gloss: 'Доброй ночи!' },
            { text: '¡Mucho gusto!', gloss: 'Очень приятно!' },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-despacio',
    title: 'Повторите, пожалуйста',
    scene: 'Луис говорит слишком быстро — вы просите повторить',
    partner: 'Луис',
    level: 2,
    turns: [
      {
        who: 'partner',
        text: '¡Hola! ¿Ya conoces el mercado nuevo? Está increíble, vende de todo y está cerca de la plaza...',
        gloss: 'Привет! Ты уже знаешь новый рынок? Он потрясающий, там продаётся всё и он рядом с площадью…',
        alt: [{
          text: '¡Hola! ¿Ya fuiste al mercado nuevo? Es increíble, venden de todo, está cerca de la plaza...',
          gloss: 'Привет! Ты уже был на новом рынке? Он потрясающий, там продаётся всё, он рядом с площадью…',
        }],
      },
      {
        who: 'me',
        task: 'Извините, я не понимаю. Медленнее, пожалуйста.',
        correct: {
          text: 'Perdón, no entiendo. Más despacio, por favor',
          gloss: 'Извините, я не понимаю. Медленнее, пожалуйста',
        },
        wrong: [
          { text: 'Perdón, no tengo tiempo', gloss: 'Извините, у меня нет времени' },
          { text: '¡Sí, el mercado es increíble!', gloss: 'Да, рынок потрясающий!' },
        ],
        alt: [{
          task: 'Простите, я не понял. Повторите, пожалуйста.',
          correct: {
            text: 'Perdón, no entendí. ¿Puede repetir, por favor?',
            gloss: 'Простите, я не понял. Повторите, пожалуйста',
          },
          wrong: [
            { text: 'Perdón, no tengo tiempo', gloss: 'Извините, у меня нет времени' },
            { text: '¡Sí, el mercado es increíble!', gloss: 'Да, рынок потрясающий!' },
          ],
        }],
      },
      {
        who: 'partner',
        text: '¡Claro! Pregunto: ¿ya conoces... el mercado... nuevo?',
        gloss: 'Конечно! Спрашиваю: ты уже знаешь… новый… рынок?',
        alt: [{
          text: '¡Claro! Repito: ¿ya conoces... el mercado... nuevo?',
          gloss: 'Конечно! Повторяю: ты уже знаешь… новый… рынок?',
        }],
      },
      {
        who: 'me',
        task: 'Нет, ещё нет. Он далеко?',
        correct: { text: 'No, todavía no. ¿Está lejos?', gloss: 'Нет, ещё нет. Он далеко?' },
        wrong: [
          { text: 'Sí, ya conozco el mercado', gloss: 'Да, я уже знаю рынок' },
          { text: '¿Cómo llego al mercado?', gloss: 'Как добраться до рынка?' },
        ],
        alt: [{
          task: 'Нет, пока нет. Он близко?',
          correct: { text: 'No, aún no. ¿Está cerca?', gloss: 'Нет, пока нет. Он близко?' },
          wrong: [
            { text: 'Sí, ya conozco el mercado', gloss: 'Да, я уже знаю рынок' },
            { text: '¿Cómo llego al mercado?', gloss: 'Как добраться до рынка?' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'No, está aquí, a dos calles. Vamos juntos si quieres.',
        gloss: 'Нет, он здесь, в двух кварталах. Пойдём вместе, если хочешь.',
        alt: [{
          text: 'Está aquí, a dos calles. Vamos juntos si quieres.',
          gloss: 'Он здесь, в двух кварталах. Пойдём вместе, если хочешь.',
        }],
      },
      {
        who: 'me',
        task: 'Спасибо! Пойдём.',
        correct: { text: '¡Gracias! Vamos', gloss: 'Спасибо! Пойдём' },
        wrong: [
          { text: '¡Gracias! ¡Adiós!', gloss: 'Спасибо! До свидания!' },
          { text: '¡Gracias por el café!', gloss: 'Спасибо за кофе!' },
        ],
        alt: [{
          task: 'Спасибо, с удовольствием!',
          correct: { text: 'Gracias, con mucho gusto', gloss: 'Спасибо, с удовольствием' },
          wrong: [
            { text: '¡Gracias! ¡Adiós!', gloss: 'Спасибо! До свидания!' },
            { text: '¡Gracias por el café!', gloss: 'Спасибо за кофе!' },
          ],
        }],
      },
      {
        who: 'partner',
        text: '¡Vale, vamos! Yo también quiero comprar fruta.',
        gloss: 'Хорошо, пойдём! Мне тоже нужно купить фруктов.',
        alt: [{
          text: '¡Vale, vamos! Yo también necesito fruta.',
          gloss: 'Хорошо, пойдём! Мне тоже нужны фрукты.',
        }],
      },
      {
        who: 'me',
        task: 'Отлично! А после — кофе?',
        correct: { text: '¡Perfecto! ¿Y después un café?', gloss: 'Отлично! А после — кофе?' },
        wrong: [
          { text: 'El café está frío', gloss: 'Кофе холодный' },
          { text: 'No quiero fruta', gloss: 'Я не хочу фрукты' },
        ],
        alt: [{
          task: 'Здорово! А потом кофе выпьем?',
          correct: { text: '¡Genial! ¿Y luego tomamos un café?', gloss: 'Здорово! А потом выпьем кофе?' },
          wrong: [
            { text: 'El café está frío', gloss: 'Кофе холодный' },
            { text: 'No quiero fruta', gloss: 'Я не хочу фрукты' },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-cafe',
    title: 'В кафе',
    scene: 'Вы заказываете кофе у официанта',
    partner: 'Официант',
    level: 1,
    turns: [
      { who: 'partner', text: '¡Buenos días! ¿Qué desea?', gloss: 'Добрый день! Что желаете?', alt: [{ text: '¡Buenas! ¿Qué le pongo?', gloss: 'Здравствуйте! Что вам заказать?' }] },
      {
        who: 'me',
        task: 'Кофе с молоком, пожалуйста.',
        correct: { text: 'Un café con leche, por favor', gloss: 'Кофе с молоком, пожалуйста' },
        wrong: [
          { text: 'Un café sin leche', gloss: 'Кофе без молока' },
          { text: 'Quiero comer un pan', gloss: 'Я хочу съесть хлеб' },
        ],
        alt: [{
          task: 'Для меня — кофе с молоком, пожалуйста.',
          correct: { text: 'Para mí, un café con leche, por favor', gloss: 'Для меня — кофе с молоком, пожалуйста' },
          wrong: [
            { text: 'Un café sin leche', gloss: 'Кофе без молока' },
            { text: 'Quiero comer un pan', gloss: 'Я хочу съесть хлеб' },
          ],
        }],
      },
      { who: 'partner', text: '¿Algo más?', gloss: 'Что-нибудь ещё?', alt: [{ text: '¿Quiere algo más?', gloss: 'Хотите что-нибудь ещё?' }] },
      {
        who: 'me',
        task: 'Тостаду. Сколько это стоит?',
        correct: { text: 'Una tostada. ¿Cuánto cuesta?', gloss: 'Тостада. Сколько это стоит?' },
        wrong: [
          { text: 'Una mesa cerca de la ventana', gloss: 'Столик у окна' },
          { text: 'No, gracias', gloss: 'Нет, спасибо' },
        ],
        alt: [{
          task: 'Тостаду. Сколько с меня?',
          correct: { text: 'Una tostada. ¿Cuánto es?', gloss: 'Тостада. Сколько с меня (всего)?' },
          wrong: [
            { text: 'Una mesa cerca de la ventana', gloss: 'Столик у окна' },
            { text: 'No, gracias', gloss: 'Нет, спасибо' },
          ],
        }],
      },
      { who: 'partner', text: 'La tostada son cinco pesos.', gloss: 'Тостада — пять песо.', alt: [{ text: 'Son cinco pesos por la tostada.', gloss: 'Пять песо за тостаду.' }] },
      {
        who: 'me',
        task: 'Хорошо. И воду, пожалуйста.',
        correct: { text: 'Vale. Y agua, por favor', gloss: 'Хорошо. И воду, пожалуйста' },
        wrong: [
          { text: 'Vale. Y agua está fría', gloss: 'Хорошо. И вода холодная' },
          { text: 'No quiero agua', gloss: 'Я не хочу воду' },
        ],
        alt: [{
          task: 'Хорошо. И тоже воду, пожалуйста.',
          correct: { text: 'Vale. Y también agua, por favor', gloss: 'Хорошо. И тоже воду, пожалуйста' },
          wrong: [
            { text: 'Vale. Y agua está fría', gloss: 'Хорошо. И вода холодная' },
            { text: 'No quiero agua', gloss: 'Я не хочу воду' },
          ],
        }],
      },
      { who: 'partner', text: 'Ahora mismo. ¡Buen provecho!', gloss: 'Сейчас принесу. Приятного аппетита!', alt: [{ text: 'Enseguida. ¡Que aproveche!', gloss: 'Мгновенно. Приятного аппетита!' }] },
      {
        who: 'me',
        task: 'Спасибо!',
        correct: { text: '¡Gracias!', gloss: 'Спасибо!' },
        wrong: [
          { text: '¡Perdón!', gloss: 'Извините!' },
          { text: '¡Salud!', gloss: 'Будь здоров! (за чихание или тост)' },
        ],
        alt: [{
          task: 'Большое спасибо!',
          correct: { text: '¡Muchas gracias!', gloss: 'Большое спасибо!' },
          wrong: [
            { text: '¡Perdón!', gloss: 'Извините!' },
            { text: '¡Salud!', gloss: 'Будь здоров! (за чихание или тост)' },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-calle',
    title: 'Как пройти',
    scene: 'Вы ищете рынок в незнакомом городе и обращаетесь к прохожему',
    partner: 'Прохожий',
    level: 1,
    turns: [
      { who: 'partner', text: '¡Buenas! ¿Necesita ayuda?', gloss: 'Здравствуйте! Вам нужна помощь?', alt: [{ text: '¡Buenas tardes! ¿Le ayudo?', gloss: 'Добрый день! Вам помочь?' }] },
      {
        who: 'me',
        task: 'Да. Где рынок?',
        correct: { text: 'Sí. ¿Dónde está el mercado?', gloss: 'Да. Где рынок?' },
        wrong: [
          { text: 'Sí. ¿Dónde está el baño?', gloss: 'Да. Где туалет?' },
          { text: 'No, soy turista', gloss: 'Нет, я турист' },
        ],
        alt: [{
          task: 'Да, спасибо. Где рынок?',
          correct: { text: 'Sí, gracias. ¿Dónde está el mercado?', gloss: 'Да, спасибо. Где рынок?' },
          wrong: [
            { text: 'Sí. ¿Dónde está el baño?', gloss: 'Да. Где туалет?' },
            { text: 'No, soy turista', gloss: 'Нет, я турист' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'El mercado está cerca. Todo recto y a la derecha.',
        gloss: 'Рынок близко. Всё прямо и потом направо.',
        alt: [{
          text: 'Está muy cerca. Siga recto y luego a la derecha.',
          gloss: 'Это совсем близко. Идите прямо и потом направо.',
        }],
      },
      {
        who: 'me',
        task: 'А аптека далеко?',
        correct: { text: '¿Y la farmacia, está lejos?', gloss: 'А аптека далеко?' },
        wrong: [
          { text: '¿La farmacia es grande?', gloss: 'Аптека большая?' },
          { text: '¿La farmacia está abierta?', gloss: 'Аптека открыта?' },
        ],
        alt: [{
          task: 'А далеко ли до аптеки?',
          correct: { text: '¿Está lejos la farmacia?', gloss: 'Аптека далеко?' },
          wrong: [
            { text: '¿La farmacia es grande?', gloss: 'Аптека большая?' },
            { text: '¿La farmacia está abierta?', gloss: 'Аптека открыта?' },
          ],
        }],
      },
      { who: 'partner', text: 'No, cinco minutos a pie.', gloss: 'Нет, пять минут пешком.', alt: [{ text: 'No, cinco minutos caminando.', gloss: 'Нет, пять минут ходьбы.' }] },
      {
        who: 'me',
        task: 'Большое спасибо!',
        correct: { text: 'Muchas gracias', gloss: 'Большое спасибо' },
        wrong: [
          { text: 'De nada', gloss: 'Не за что' },
          { text: 'Lo siento', gloss: 'Мне жаль' },
        ],
        alt: [{
          task: 'Спасибо, очень любезно!',
          correct: { text: 'Gracias, muy amable', gloss: 'Спасибо, очень любезно' },
          wrong: [
            { text: 'De nada', gloss: 'Не за что' },
            { text: 'Lo siento', gloss: 'Мне жаль' },
          ],
        }],
      },
      { who: 'partner', text: '¡De nada! ¡Buen día!', gloss: 'Не за что! Хорошего дня!', alt: [{ text: '¡No hay de qué! ¡Que tenga buen día!', gloss: 'Не стоит благодарности! Хорошего дня!' }] },
      {
        who: 'me',
        task: 'И вам хорошего дня!',
        correct: { text: '¡Igualmente!', gloss: 'И вам того же!' },
        wrong: [
          { text: '¡Buen provecho!', gloss: 'Приятного аппетита!' },
          { text: '¡Perdón!', gloss: 'Извините!' },
        ],
        alt: [{
          task: 'И вы тоже — хорошего дня!',
          correct: { text: '¡Usted también! ¡Buen día!', gloss: 'И вы тоже! Хорошего дня!' },
          wrong: [
            { text: '¡Buen provecho!', gloss: 'Приятного аппетита!' },
            { text: '¡Perdón!', gloss: 'Извините!' },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-taxi',
    title: 'В такси',
    scene: 'Вы садитесь в такси и едете в отель',
    partner: 'Водитель',
    level: 1,
    turns: [
      { who: 'partner', text: '¡Buenas! ¿A dónde vamos?', gloss: 'Здравствуйте! Куда едем?', alt: [{ text: '¡Buenas! ¿A dónde le llevo?', gloss: 'Здравствуйте! Куда вас отвезти?' }] },
      {
        who: 'me',
        task: 'К отелю «Ацтека», пожалуйста.',
        correct: { text: 'Al hotel Azteca, por favor', gloss: 'К отелю «Ацтека», пожалуйста' },
        wrong: [
          { text: '¿Dónde está el hotel Azteca?', gloss: 'Где отель «Ацтека»?' },
          { text: 'Vengo del hotel Azteca', gloss: 'Я из отеля «Ацтека»' },
        ],
        alt: [{
          task: 'В отель «Ацтека», пожалуйста.',
          correct: { text: 'Voy al hotel Azteca, por favor', gloss: 'В отель «Ацтека», пожалуйста' },
          wrong: [
            { text: '¿Dónde está el hotel Azteca?', gloss: 'Где отель «Ацтека»?' },
            { text: 'Vengo del hotel Azteca', gloss: 'Я из отеля «Ацтека»' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'Vale. Son unos veinte minutos, la calle está llena.',
        gloss: 'Хорошо. Минут двадцать — улица забита.',
        alt: [{
          text: 'Vale. Son como veinte minutos, hay mucho tráfico.',
          gloss: 'Хорошо. Минут двадцать — большие пробки.',
        }],
      },
      {
        who: 'me',
        task: 'Хорошо. Сколько это стоит?',
        correct: { text: 'Vale. ¿Cuánto cuesta?', gloss: 'Хорошо. Сколько это стоит?' },
        wrong: [
          { text: 'Son veinte pesos', gloss: 'Это двадцать песо' },
          { text: '¿La calle está llena?', gloss: 'Улица полная?' },
        ],
        alt: [{
          task: 'Хорошо. Сколько с меня?',
          correct: { text: 'Vale. ¿Cuánto es?', gloss: 'Хорошо. Сколько с меня?' },
          wrong: [
            { text: 'Son veinte pesos', gloss: 'Это двадцать песо' },
            { text: '¿La calle está llena?', gloss: 'Улица полная?' },
          ],
        }],
      },
      { who: 'partner', text: 'Unos doscientos pesos.', gloss: 'Около двухсот песо.', alt: [{ text: 'Como doscientos pesos.', gloss: 'Приблизительно двести песо.' }] },
      {
        who: 'me',
        task: 'Хорошо. Остановитесь здесь, пожалуйста.',
        correct: { text: 'Vale. Pare aquí, por favor', gloss: 'Хорошо. Остановитесь здесь, пожалуйста' },
        wrong: [
          { text: 'Pare en el hotel, por favor', gloss: 'Остановитесь в отеле, пожалуйста' },
          { text: '¿El hotel es caro?', gloss: 'Отель дорогой?' },
        ],
        alt: [{
          task: 'Хорошо. Здесь можно остановиться?',
          correct: { text: 'Vale. ¿Puede parar aquí?', gloss: 'Хорошо. Можете остановиться здесь?' },
          wrong: [
            { text: 'Pare en el hotel, por favor', gloss: 'Остановитесь в отеле, пожалуйста' },
            { text: '¿El hotel es caro?', gloss: 'Отель дорогой?' },
          ],
        }],
      },
      { who: 'partner', text: 'Aquí está. Doscientos pesos, por favor.', gloss: 'Мы на месте. Двести песо, пожалуйста.', alt: [{ text: 'Ya llegamos. Son doscientos pesos, por favor.', gloss: 'Мы приехали. Двести песо, пожалуйста.' }] },
      {
        who: 'me',
        task: 'Держите. Спасибо!',
        correct: { text: 'Tome. ¡Gracias!', gloss: 'Держите. Спасибо!' },
        wrong: [
          { text: '¿Cuánto es?', gloss: 'Сколько с меня?' },
          { text: 'De nada', gloss: 'Не за что' },
        ],
        alt: [{
          task: 'Вот, пожалуйста. Спасибо большое!',
          correct: { text: 'Aquí tiene. ¡Muchas gracias!', gloss: 'Вот, пожалуйста. Спасибо большое!' },
          wrong: [
            { text: '¿Cuánto es?', gloss: 'Сколько с меня?' },
            { text: 'De nada', gloss: 'Не за что' },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-tienda',
    title: 'На рынке',
    scene: 'Вы покупаете фрукты у продавца',
    partner: 'Продавец',
    level: 1,
    turns: [
      { who: 'partner', text: '¡Hola! ¿Qué quiere?', gloss: 'Здравствуйте! Что хотите?', alt: [{ text: '¡Buenas! ¿Qué le doy?', gloss: 'Здравствуйте! Что вам дать (что взять)?' }] },
      {
        who: 'me',
        task: 'Я хочу манго, пожалуйста.',
        correct: { text: 'Quiero mangos, por favor', gloss: 'Я хочу манго, пожалуйста' },
        wrong: [
          { text: 'Quiero ir al mercado', gloss: 'Я хочу на рынок' },
          { text: 'Tengo un mango', gloss: 'У меня есть манго' },
        ],
        alt: [{
          task: 'Дайте манго, пожалуйста.',
          correct: { text: 'Me da mangos, por favor', gloss: 'Дайте мне манго, пожалуйста' },
          wrong: [
            { text: 'Quiero ir al mercado', gloss: 'Я хочу на рынок' },
            { text: 'Tengo un mango', gloss: 'У меня есть манго' },
          ],
        }],
      },
      { who: 'partner', text: '¿Cuántos mangos?', gloss: 'Сколько манго?', alt: [{ text: '¿Cuántos mangos quiere?', gloss: 'Сколько манго хотите?' }] },
      {
        who: 'me',
        task: 'Четыре. Сколько они стоят?',
        correct: { text: 'Cuatro. ¿Cuánto cuestan?', gloss: 'Четыре. Сколько они стоят?' },
        wrong: [
          { text: 'Cuatro. ¿Cuántos tiene?', gloss: 'Четыре. Сколько у вас их?' },
          { text: 'Tres. ¿Cómo está usted?', gloss: 'Три. Как вы себя чувствуете?' },
        ],
        alt: [{
          task: 'Четыре. Сколько всего с меня?',
          correct: { text: 'Cuatro. ¿Cuánto es?', gloss: 'Четыре. Сколько всего (с меня)?' },
          wrong: [
            { text: 'Cuatro. ¿Cuántos tiene?', gloss: 'Четыре. Сколько у вас их?' },
            { text: 'Tres. ¿Cómo está usted?', gloss: 'Три. Как вы себя чувствуете?' },
          ],
        }],
      },
      { who: 'partner', text: 'Son diez pesos.', gloss: 'Десять песо.', alt: [{ text: 'Diez pesos por los cuatro.', gloss: 'Десять песо за четыре.' }] },
      {
        who: 'me',
        task: 'Хорошо. И хлеб, пожалуйста.',
        correct: { text: 'Vale. Y pan, por favor', gloss: 'Хорошо. И хлеб, пожалуйста' },
        wrong: [
          { text: 'Vale. El pan está aquí', gloss: 'Хорошо. Хлеб здесь' },
          { text: 'No quiero pan', gloss: 'Я не хочу хлеб' },
        ],
        alt: [{
          task: 'Хорошо. А ещё хлеб, пожалуйста.',
          correct: { text: 'Vale. Y también pan, por favor', gloss: 'Хорошо. И тоже хлеб, пожалуйста' },
          wrong: [
            { text: 'Vale. El pan está aquí', gloss: 'Хорошо. Хлеб здесь' },
            { text: 'No quiero pan', gloss: 'Я не хочу хлеб' },
          ],
        }],
      },
      { who: 'partner', text: '¿Algo más?', gloss: 'Что-нибудь ещё?', alt: [{ text: '¿Quiere algo más?', gloss: 'Хотите что-нибудь ещё?' }] },
      {
        who: 'me',
        task: 'Нет, это всё. Спасибо!',
        correct: { text: 'No, esto es todo. ¡Gracias!', gloss: 'Нет, это всё. Спасибо!' },
        wrong: [
          { text: 'Sí, quiero más', gloss: 'Да, я хочу ещё' },
          { text: '¿Dónde está?', gloss: 'Где это?' },
        ],
        alt: [{
          task: 'Нет, достаточно. Спасибо!',
          correct: { text: 'No, ya está. ¡Gracias!', gloss: 'Нет, уже всё (достаточно). Спасибо!' },
          wrong: [
            { text: 'Sí, quiero más', gloss: 'Да, я хочу ещё' },
            { text: '¿Dónde está?', gloss: 'Где это?' },
          ],
        }],
      },
    ],
  },
  // ---------- Выживание: более длинные ситуации ----------
  {
    id: 'd-restaurante',
    title: 'В ресторане',
    scene: 'Вы ужинаете в ресторане: заказ и счёт',
    partner: 'Официант',
    level: 2,
    turns: [
      { who: 'partner', text: '¡Buenas noches! ¿Una mesa para dos?', gloss: 'Добрый вечер! Столик на двоих?', alt: [{ text: '¡Buenas noches! ¿Mesa para dos personas?', gloss: 'Добрый вечер! Столик на две персоны?' }] },
      {
        who: 'me',
        task: 'Да, на двоих, пожалуйста.',
        correct: { text: 'Sí, para dos, por favor', gloss: 'Да, на двоих, пожалуйста' },
        wrong: [
          { text: 'No, soy solo uno', gloss: 'Нет, я один' },
          { text: 'Sí, para mañana', gloss: 'Да, на завтра' },
        ],
        alt: [{
          task: 'Да, столик на двоих, пожалуйста.',
          correct: { text: 'Sí, una mesa para dos, por favor', gloss: 'Да, столик на двоих, пожалуйста' },
          wrong: [
            { text: 'No, soy solo uno', gloss: 'Нет, я один' },
            { text: 'Sí, para mañana', gloss: 'Да, на завтра' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'Aquí tienen el menú. ¿Qué van a tomar?',
        gloss: 'Вот меню. Что будете брать?',
        alt: [{
          text: 'Aquí tienen el menú. ¿Qué van a comer?',
          gloss: 'Вот меню. Что будете есть?',
        }],
      },
      {
        who: 'me',
        task: 'Я хочу курицу с рисом и лимонад.',
        correct: { text: 'Quiero pollo con arroz y una limonada', gloss: 'Я хочу курицу с рисом и лимонад' },
        wrong: [
          { text: '¿Tienen pollo con arroz?', gloss: 'У вас есть курица с рисом?' },
          { text: 'Quiero ver el menú', gloss: 'Я хочу посмотреть меню' },
        ],
        alt: [{
          task: 'Мне, пожалуйста, курицу с рисом и лимонад.',
          correct: { text: 'Para mí, pollo con arroz y una limonada', gloss: 'Для меня — курица с рисом и лимонад' },
          wrong: [
            { text: '¿Tienen pollo con arroz?', gloss: 'У вас есть курица с рисом?' },
            { text: 'Quiero ver el menú', gloss: 'Я хочу посмотреть меню' },
          ],
        }],
      },
      { who: 'partner', text: 'Muy bien. ¿Algo de postre?', gloss: 'Отлично. Что-нибудь на десерт?', alt: [{ text: 'Muy bien. ¿Quieren postre?', gloss: 'Отлично. Хотите десерт?' }] },
      {
        who: 'me',
        task: 'Спасибо, ничего больше. Счёт, пожалуйста.',
        correct: { text: 'Gracias, nada más. La cuenta, por favor', gloss: 'Спасибо, ничего больше. Счёт, пожалуйста' },
        wrong: [
          { text: 'Sí, quiero un postre', gloss: 'Да, я хочу десерт' },
          { text: '¿Cuánto cuesta el postre?', gloss: 'Сколько стоит десерт?' },
        ],
        alt: [{
          task: 'Спасибо, это всё. Счёт, пожалуйста.',
          correct: { text: 'Gracias, eso es todo. La cuenta, por favor', gloss: 'Спасибо, это всё. Счёт, пожалуйста' },
          wrong: [
            { text: 'Sí, quiero un postre', gloss: 'Да, я хочу десерт' },
            { text: '¿Cuánto cuesta el postre?', gloss: 'Сколько стоит десерт?' },
          ],
        }],
      },
      { who: 'partner', text: 'Son cuatrocientos pesos.', gloss: 'Четыреста песо.', alt: [{ text: 'La cuenta son cuatrocientos pesos.', gloss: 'Счёт — четыреста песо.' }] },
      {
        who: 'me',
        task: 'Вот. Всё было очень вкусно!',
        correct: { text: 'Aquí tiene. ¡Muy rico, gracias!', gloss: 'Вот. Очень вкусно, спасибо!' },
        wrong: [
          { text: '¿Dónde está la comida?', gloss: 'Где еда?' },
          { text: 'La cuenta es pequeña', gloss: 'Счёт маленький' },
        ],
        alt: [{
          task: 'Держите. Было очень вкусно, спасибо!',
          correct: { text: 'Tome. Estaba muy rico, ¡gracias!', gloss: 'Держите. Было очень вкусно, спасибо!' },
          wrong: [
            { text: '¿Dónde está la comida?', gloss: 'Где еда?' },
            { text: 'La cuenta es pequeña', gloss: 'Счёт маленький' },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-hotel',
    title: 'В отеле',
    scene: 'Вы заселяетесь в отель: номер, ключ, завтрак',
    partner: 'Администратор',
    level: 2,
    turns: [
      { who: 'partner', text: '¡Buenas tardes! ¿Tiene una reservación?', gloss: 'Добрый день! У вас есть бронь?', alt: [{ text: '¿Reservó usted una habitación?', gloss: 'Вы бронировали номер?' }] },
      {
        who: 'me',
        task: 'Да, на имя Иванов, на две ночи.',
        correct: { text: 'Sí, a nombre de Ivanov, dos noches', gloss: 'Да, на имя Иванов, на две ночи' },
        wrong: [
          { text: 'Sí, tengo dos maletas', gloss: 'Да, у меня два чемодана' },
          { text: 'No, estoy de vacaciones', gloss: 'Нет, я в отпуске' },
        ],
        alt: [{
          task: 'Да, у меня бронь на Иванова, две ночи.',
          correct: {
            text: 'Sí, tengo reserva a nombre de Ivanov, dos noches',
            gloss: 'Да, у меня бронь на имя Иванов, две ночи',
          },
          wrong: [
            { text: 'Sí, tengo dos maletas', gloss: 'Да, у меня два чемодана' },
            { text: 'No, estoy de vacaciones', gloss: 'Нет, я в отпуске' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'Perfecto. Su habitación es la 210, aquí tiene la llave.',
        gloss: 'Отлично. Ваш номер — 210, вот ключ.',
        alt: [{
          text: 'Perfecto. La habitación 210 es suya. Aquí tiene la llave.',
          gloss: 'Отлично. Номер 210 — ваш. Вот ключ.',
        }],
      },
      {
        who: 'me',
        task: 'Спасибо. Завтрак включён?',
        correct: { text: 'Gracias. ¿El desayuno está incluido?', gloss: 'Спасибо. Завтрак включён?' },
        wrong: [
          { text: '¿Dónde está el desayuno?', gloss: 'Где завтрак?' },
          { text: 'Quiero dos llaves', gloss: 'Мне нужны два ключа' },
        ],
        alt: [{
          task: 'Спасибо. А завтрак входит?',
          correct: { text: 'Gracias. ¿Está incluido el desayuno?', gloss: 'Спасибо. А завтрак входит?' },
          wrong: [
            { text: '¿Dónde está el desayuno?', gloss: 'Где завтрак?' },
            { text: 'Quiero dos llaves', gloss: 'Мне нужны два ключа' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'Sí, está incluido, de siete a diez en el comedor.',
        gloss: 'Да, включён — с семи до десяти, в столовой.',
        alt: [{
          text: 'Sí, está incluido. Es de siete a diez, en el comedor.',
          gloss: 'Да, включён. С семи до десяти, в столовой.',
        }],
      },
      {
        who: 'me',
        task: 'Отлично. А во сколько выезд?',
        correct: { text: 'Perfecto. ¿Y a qué hora es la salida?', gloss: 'Отлично. А во сколько выезд?' },
        wrong: [
          { text: '¿A qué hora llega el autobús?', gloss: 'Во сколько приходит автобус?' },
          { text: '¿La salida está lejos?', gloss: 'Выход далеко?' },
        ],
        alt: [{
          task: 'Отлично. Когда выезд?',
          correct: { text: 'Perfecto. ¿Y cuándo es la salida?', gloss: 'Отлично. Когда выезд?' },
          wrong: [
            { text: '¿A qué hora llega el autobús?', gloss: 'Во сколько приходит автобус?' },
            { text: '¿La salida está lejos?', gloss: 'Выход далеко?' },
          ],
        }],
      },
      { who: 'partner', text: 'A las once. ¡Que descansen!', gloss: 'В одиннадцать. Хорошего отдыха!', alt: [{ text: 'A las once de la mañana. ¡Que descansen!', gloss: 'В одиннадцать утра. Хорошего отдыха!' }] },
      {
        who: 'me',
        task: 'Спасибо, доброй ночи!',
        correct: { text: 'Gracias, ¡buenas noches!', gloss: 'Спасибо, доброй ночи!' },
        wrong: [
          { text: '¡Buen provecho!', gloss: 'Приятного аппетита!' },
          { text: '¡Hasta el desayuno!', gloss: 'До завтрака!' },
        ],
        alt: [{
          task: 'Большое спасибо, доброй ночи!',
          correct: { text: 'Muchas gracias, ¡buenas noches!', gloss: 'Большое спасибо, доброй ночи!' },
          wrong: [
            { text: '¡Buen provecho!', gloss: 'Приятного аппетита!' },
            { text: '¡Hasta el desayuno!', gloss: 'До завтрака!' },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-farmacia',
    title: 'В аптеке',
    scene: 'У вас болит голова — вы просите лекарство в аптеке',
    partner: 'Фармацевт',
    level: 2,
    turns: [
      { who: 'partner', text: '¡Buenas! ¿En qué le puedo ayudar?', gloss: 'Здравствуйте! Чем могу помочь?', alt: [{ text: '¡Buenas! ¿Qué necesita?', gloss: 'Здравствуйте! Что вам нужно?' }] },
      {
        who: 'me',
        task: 'У меня болит голова. Что-нибудь от боли, пожалуйста.',
        correct: {
          text: 'Me duele la cabeza. Algo para el dolor, por favor',
          gloss: 'У меня болит голова. Что-нибудь от боли, пожалуйста',
        },
        wrong: [
          { text: '¿Le duele la cabeza?', gloss: 'У вас болит голова?' },
          { text: 'Me duele el pie', gloss: 'У меня болит ступня' },
        ],
        alt: [{
          task: 'У меня головная боль. Дайте что-нибудь от боли, пожалуйста.',
          correct: {
            text: 'Tengo dolor de cabeza. Algo para el dolor, por favor',
            gloss: 'У меня головная боль. Что-нибудь от боли, пожалуйста',
          },
          wrong: [
            { text: '¿Le duele la cabeza?', gloss: 'У вас болит голова?' },
            { text: 'Me duele el pie', gloss: 'У меня болит ступня' },
          ],
        }],
      },
      { who: 'partner', text: '¿Desde cuándo le duele?', gloss: 'Как давно болит?', alt: [{ text: '¿Desde cuándo tiene el dolor?', gloss: 'Как давно у вас боль?' }] },
      {
        who: 'me',
        task: 'Со вчера, ночью.',
        correct: { text: 'Desde ayer, en la noche', gloss: 'Со вчера, ночью' },
        wrong: [
          { text: 'Desde las siete de la mañana', gloss: 'С семи утра' },
          { text: '¿Desde cuándo toma medicina?', gloss: 'Как давно вы принимаете лекарство?' },
        ],
        alt: [{
          task: 'С вчерашнего вечера.',
          correct: { text: 'Desde ayer por la noche', gloss: 'Со вчера вечером' },
          wrong: [
            { text: 'Desde las siete de la mañana', gloss: 'С семи утра' },
            { text: '¿Desde cuándo toma medicina?', gloss: 'Как давно вы принимаете лекарство?' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'Tengo estas pastillas. Tome una cada ocho horas.',
        gloss: 'Есть такие таблетки. Принимайте по одной каждые восемь часов.',
        alt: [{
          text: 'Le puedo dar estas pastillas. Tome una cada ocho horas.',
          gloss: 'Могу дать вам эти таблетки. Принимайте по одной каждые восемь часов.',
        }],
      },
      {
        who: 'me',
        task: 'Хорошо. А есть что-нибудь от кашля?',
        correct: { text: 'Vale. ¿Y hay algo para la tos?', gloss: 'Хорошо. А есть что-нибудь от кашля?' },
        wrong: [
          { text: 'Quiero veinte pastillas', gloss: 'Мне нужны двадцать таблеток' },
          { text: 'No tomo medicina', gloss: 'Я не принимаю лекарства' },
        ],
        alt: [{
          task: 'Хорошо. А от кашля у вас что-нибудь есть?',
          correct: { text: 'Vale. ¿Tiene algo para la tos?', gloss: 'Хорошо. У вас есть что-нибудь от кашля?' },
          wrong: [
            { text: 'Quiero veinte pastillas', gloss: 'Мне нужны двадцать таблеток' },
            { text: 'No tomo medicina', gloss: 'Я не принимаю лекарства' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'Sí, aquí tiene. Jarabe para la tos, treinta pesos.',
        gloss: 'Да, вот. Сироп от кашля — тридцать песо.',
        alt: [{
          text: 'Sí, tengo jarabe para la tos. Son treinta pesos.',
          gloss: 'Да, есть сироп от кашля. Тридцать песо.',
        }],
      },
      {
        who: 'me',
        task: 'Возьму оба. Спасибо!',
        correct: { text: 'Me llevo los dos. ¡Gracias!', gloss: 'Возьму оба. Спасибо!' },
        wrong: [
          { text: 'Solo el jarabe, gracias', gloss: 'Только сироп, спасибо' },
          { text: '¿Cuánto cuesta todo?', gloss: 'Сколько стоит всё вместе?' },
        ],
        alt: [{
          task: 'Беру и то, и другое. Спасибо!',
          correct: { text: 'Me llevo ambos. ¡Gracias!', gloss: 'Беру оба. Спасибо!' },
          wrong: [
            { text: 'Solo el jarabe, gracias', gloss: 'Только сироп, спасибо' },
            { text: '¿Cuánto cuesta todo?', gloss: 'Сколько стоит всё вместе?' },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-ropa',
    title: 'В магазине одежды',
    scene: 'Вы выбираете рубашку в магазине',
    partner: 'Продавщица',
    level: 2,
    turns: [
      { who: 'partner', text: '¡Pase! ¿Puedo ayudarle en algo?', gloss: 'Заходите! Могу вам чем-то помочь?', alt: [{ text: '¡Pase! ¿Busca algo en especial?', gloss: 'Заходите! Ищете что-то особенное?' }] },
      {
        who: 'me',
        task: 'Да, я ищу рубашку. Есть размер М?',
        correct: { text: 'Sí, busco una camisa. ¿Tiene talla M?', gloss: 'Да, я ищу рубашку. Есть размер М?' },
        wrong: [
          { text: 'Busco una tienda', gloss: 'Я ищу магазин' },
          { text: '¿La camisa es para mí?', gloss: 'Рубашка для меня?' },
        ],
        alt: [{
          task: 'Да, нужна рубашка размера М.',
          correct: { text: 'Sí, necesito una camisa de talla M', gloss: 'Да, нужна рубашка размера М' },
          wrong: [
            { text: 'Busco una tienda', gloss: 'Я ищу магазин' },
            { text: '¿La camisa es para mí?', gloss: 'Рубашка для меня?' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'Sí, aquí hay camisas de todas las tallas. ¿Qué color quiere?',
        gloss: 'Да, здесь есть рубашки всех размеров. Какой цвет хотите?',
        alt: [{
          text: 'Sí, tenemos camisas de todas las tallas. ¿Qué color prefiere?',
          gloss: 'Да, у нас есть рубашки всех размеров. Какой цвет предпочитаете?',
        }],
      },
      {
        who: 'me',
        task: 'Синюю, пожалуйста.',
        correct: { text: 'Azul, por favor', gloss: 'Синюю, пожалуйста' },
        wrong: [
          { text: 'No, gracias', gloss: 'Нет, спасибо' },
          { text: 'Quiero dos camisas', gloss: 'Я хочу две рубашки' },
        ],
        alt: [{
          task: 'Синюю, если есть.',
          correct: { text: 'Azul, si tienen', gloss: 'Синюю, если есть' },
          wrong: [
            { text: 'No, gracias', gloss: 'Нет, спасибо' },
            { text: 'Quiero dos camisas', gloss: 'Я хочу две рубашки' },
          ],
        }],
      },
      { who: 'partner', text: 'Aquí tiene. ¿Quiere probársela?', gloss: 'Вот. Хотите примерить?', alt: [{ text: 'Aquí tiene. ¿La quiere probar?', gloss: 'Вот. Хотите её примерить?' }] },
      {
        who: 'me',
        task: 'Да. Где примерочная?',
        correct: { text: 'Sí. ¿Dónde está el probador?', gloss: 'Да. Где примерочная?' },
        wrong: [
          { text: '¿La camisa es azul?', gloss: 'Рубашка синяя?' },
          { text: '¿Dónde está la camisa?', gloss: 'Где рубашка?' },
        ],
        alt: [{
          task: 'Да. А примерочная где?',
          correct: { text: 'Sí. ¿Y dónde está el probador?', gloss: 'Да. А где примерочная?' },
          wrong: [
            { text: '¿La camisa es azul?', gloss: 'Рубашка синяя?' },
            { text: '¿Dónde está la camisa?', gloss: 'Где рубашка?' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'Allí, en la esquina... ¿Cómo le queda?',
        gloss: 'Там, в углу… Как вам сидит?',
        alt: [{
          text: 'Allí, en la esquina... ¿Le queda bien?',
          gloss: 'Там, в углу… Вам хорошо сидит?',
        }],
      },
      {
        who: 'me',
        task: 'Очень хорошо! Сколько стоит?',
        correct: { text: '¡Muy bien! ¿Cuánto cuesta?', gloss: 'Очень хорошо! Сколько стоит?' },
        wrong: [
          { text: '¿Dónde está el probador?', gloss: 'Где примерочная?' },
          { text: 'La camisa es azul', gloss: 'Рубашка синяя' },
        ],
        alt: [{
          task: 'Отлично сидит! Сколько с меня?',
          correct: { text: '¡Me queda muy bien! ¿Cuánto es?', gloss: 'Сидит очень хорошо! Сколько с меня?' },
          wrong: [
            { text: '¿Dónde está el probador?', gloss: 'Где примерочная?' },
            { text: 'La camisa es azul', gloss: 'Рубашка синяя' },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-bus',
    title: 'На автобусной станции',
    scene: 'Вы покупаете билет на автобус',
    partner: 'Кассир',
    level: 2,
    turns: [
      { who: 'partner', text: '¡Buenas! ¿A dónde viaja?', gloss: 'Здравствуйте! Куда едете?', alt: [{ text: '¡Buenas! ¿A dónde va?', gloss: 'Здравствуйте! Куда направляетесь?' }] },
      {
        who: 'me',
        task: 'В Оахаку, завтра утром.',
        correct: { text: 'A Oaxaca, mañana por la mañana', gloss: 'В Оахаку, завтра утром' },
        wrong: [
          { text: 'Vengo de Oaxaca', gloss: 'Я из Оахаки' },
          { text: '¿Este autobús va a Oaxaca?', gloss: 'Этот автобус идёт в Оахаку?' },
        ],
        alt: [{
          task: 'Один билет в Оахаку на завтра, утро.',
          correct: {
            text: 'Un boleto a Oaxaca para mañana por la mañana',
            gloss: 'Один билет в Оахаку на завтра, утро',
          },
          wrong: [
            { text: 'Vengo de Oaxaca', gloss: 'Я из Оахаки' },
            { text: '¿Este autobús va a Oaxaca?', gloss: 'Этот автобус идёт в Оахаку?' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'Hay uno a las siete y otro a las diez. ¿Cuál quiere?',
        gloss: 'Есть рейс в семь и в десять. Какой хотите?',
        alt: [{
          text: 'Tengo uno a las siete y otro a las diez. ¿Cuál prefiere?',
          gloss: 'Есть рейс в семь и в десять. Какой предпочитаете?',
        }],
      },
      {
        who: 'me',
        task: 'В семь. Сколько стоит билет?',
        correct: { text: 'El de las siete. ¿Cuánto cuesta el boleto?', gloss: 'В семь. Сколько стоит билет?' },
        wrong: [
          { text: 'El boleto cuesta doscientos pesos', gloss: 'Билет стоит двести песо' },
          { text: '¿El autobús es grande?', gloss: 'Автобус большой?' },
        ],
        alt: [{
          task: 'Рейс в семь. По чём билет?',
          correct: { text: 'El de las siete. ¿A cuánto el boleto?', gloss: 'В семь. По чём билет?' },
          wrong: [
            { text: 'El boleto cuesta doscientos pesos', gloss: 'Билет стоит двести песо' },
            { text: '¿El autobús es grande?', gloss: 'Автобус большой?' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'Doscientos pesos. ¿Ventanilla o pasillo?',
        gloss: 'Двести песо. У окна или у прохода?',
        alt: [{
          text: 'Doscientos pesos. ¿Prefiere ventanilla o pasillo?',
          gloss: 'Двести песо. Предпочитаете у окна или у прохода?',
        }],
      },
      {
        who: 'me',
        task: 'У окна, пожалуйста.',
        correct: { text: 'Ventanilla, por favor', gloss: 'У окна, пожалуйста' },
        wrong: [
          { text: 'La ventana está abierta', gloss: 'Окно открыто' },
          { text: 'No, en el asiento', gloss: 'Нет, на сиденье' },
        ],
        alt: [{
          task: 'У окна, если можно.',
          correct: { text: 'En ventanilla, si es posible', gloss: 'У окна, если можно' },
          wrong: [
            { text: 'La ventana está abierta', gloss: 'Окно открыто' },
            { text: 'No, en el asiento', gloss: 'Нет, на сиденье' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'Aquí tiene su boleto. Sale del andén cinco.',
        gloss: 'Вот ваш билет. Отправление с платформы пять.',
        alt: [{
          text: 'Su boleto. El autobús sale del andén cinco.',
          gloss: 'Ваш билет. Автобус отправляется с платформы пять.',
        }],
      },
      {
        who: 'me',
        task: 'Спасибо! А автобус приходит вовремя?',
        correct: { text: 'Gracias. ¿El autobús llega a tiempo?', gloss: 'Спасибо! А автобус приходит вовремя?' },
        wrong: [
          { text: '¿Dónde llega el autobús?', gloss: 'Куда приходит автобус?' },
          { text: '¿El andén está lejos?', gloss: 'Платформа далеко?' },
        ],
        alt: [{
          task: 'Спасибо! Он отправляется вовремя?',
          correct: { text: 'Gracias. ¿Sale a tiempo?', gloss: 'Спасибо! Отправляется вовремя?' },
          wrong: [
            { text: '¿Dónde llega el autobús?', gloss: 'Куда приходит автобус?' },
            { text: '¿El andén está lejos?', gloss: 'Платформа далеко?' },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-perdido',
    title: 'Потерянный телефон',
    scene: 'Вы не находите телефон и просите помочь на стойке отеля',
    partner: 'Администратор',
    level: 3,
    turns: [
      { who: 'partner', text: '¡Buenas noches! ¿En qué puedo ayudarle?', gloss: 'Добрый вечер! Чем могу вам помочь?', alt: [{ text: '¡Buenas noches! ¿Puedo ayudarle en algo?', gloss: 'Добрый вечер! Могу вам чем-то помочь?' }] },
      {
        who: 'me',
        task: 'Извините, я не нахожу мой телефон.',
        correct: { text: 'Disculpe, no encuentro mi teléfono', gloss: 'Извините, я не нахожу мой телефон' },
        wrong: [
          { text: '¿Dónde está mi llave?', gloss: 'Где мой ключ?' },
          { text: 'Mi teléfono está apagado', gloss: 'Мой телефон выключен' },
        ],
        alt: [{
          task: 'Простите, я потерял телефон.',
          correct: { text: 'Perdón, perdí mi teléfono', gloss: 'Простите, я потерял телефон' },
          wrong: [
            { text: '¿Dónde está mi llave?', gloss: 'Где мой ключ?' },
            { text: 'Mi teléfono está apagado', gloss: 'Мой телефон выключен' },
          ],
        }],
      },
      {
        who: 'partner',
        text: '¿Cree que lo dejó aquí, en el hotel?',
        gloss: 'Думаете, вы оставили его здесь, в отеле?',
        alt: [{
          text: '¿Se le quedó aquí, en el hotel?',
          gloss: 'Может, он остался у вас здесь, в отеле?',
        }],
      },
      {
        who: 'me',
        task: 'Думаю, в ресторане отеля.',
        correct: { text: 'Creo que en el restaurante del hotel', gloss: 'Думаю, в ресторане отеля' },
        wrong: [
          { text: 'Creo que el restaurante es grande', gloss: 'Думаю, ресторан большой' },
          { text: 'No, yo no vivo aquí', gloss: 'Нет, я здесь не живу' },
        ],
        alt: [{
          task: 'Может быть, в ресторане отеля.',
          correct: { text: 'Tal vez en el restaurante del hotel', gloss: 'Может быть, в ресторане отеля' },
          wrong: [
            { text: 'Creo que el restaurante es grande', gloss: 'Думаю, ресторан большой' },
            { text: 'No, yo no vivo aquí', gloss: 'Нет, я здесь не живу' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'Un momento... ¡Mire, aquí está! En la mesa tres.',
        gloss: 'Одну минуту… Смотрите, вот он! На столе номер три.',
        alt: [{
          text: 'Un momento... ¡Aquí está! Sobre la mesa tres.',
          gloss: 'Одну минуту… Вот он! На столе номер три.',
        }],
      },
      {
        who: 'me',
        task: 'Какое счастье! Спасибо большое!',
        correct: { text: '¡Qué alegría! ¡Muchas gracias!', gloss: 'Какое счастье! Спасибо большое!' },
        wrong: [
          { text: '¡Qué pena!', gloss: 'Как неловко!' },
          { text: '¿Dónde está la mesa tres?', gloss: 'Где стол номер три?' },
        ],
        alt: [{
          task: 'Ура! Огромное спасибо!',
          correct: { text: '¡Genial! ¡Muchísimas gracias!', gloss: 'Здорово! Огромное спасибо!' },
          wrong: [
            { text: '¡Qué pena!', gloss: 'Как неловко!' },
            { text: '¿Dónde está la mesa tres?', gloss: 'Где стол номер три?' },
          ],
        }],
      },
      { who: 'partner', text: 'De nada. ¡Buenas noches!', gloss: 'Не за что. Доброй ночи!', alt: [{ text: 'De nada. ¡Que tenga buenas noches!', gloss: 'Не за что. Хорошей ночи!' }] },
      {
        who: 'me',
        task: 'Доброй ночи!',
        correct: { text: '¡Buenas noches!', gloss: 'Доброй ночи!' },
        wrong: [
          { text: '¡Buenos días!', gloss: 'Добрый день!' },
          { text: '¡Buen provecho!', gloss: 'Приятного аппетита!' },
        ],
        alt: [{
          task: 'Спасибо ещё раз! Доброй ночи!',
          correct: { text: '¡Gracias de nuevo! ¡Buenas noches!', gloss: 'Спасибо ещё раз! Доброй ночи!' },
          wrong: [
            { text: '¡Buenos días!', gloss: 'Добрый день!' },
            { text: '¡Buen provecho!', gloss: 'Приятного аппетита!' },
          ],
        }],
      },
    ],
  },
  // ---------- Выживание: телефон, такси, аптека, рынок, дорога, отель
  // (P4, аудит A1–A2: +12 сцен) ----------
  {
    id: 'd-taxi-telefono',
    title: "Такси по телефону",
    scene: "Вы заказываете такси по телефону",
    partner: "Диспетчер",
    level: 2,
    turns: [
      { who: 'partner', text: "¿Dígame?", gloss: "Алло, слушаю?", alt: [{ text: "¿Sí, buenas?", gloss: "Да, слушаю?" }] },
      {
        who: 'me',
        task: "Добрый день! Мне нужно такси.",
        correct: { text: "Buenas tardes. Necesito un taxi", gloss: "Добрый день. Мне нужно такси" },
        wrong: [
          { text: "Quiero un menú", gloss: "Я хочу комплексный обед" },
          { text: "¿Dónde está el taxi?", gloss: "Где такси?" },
        ],
        alt: [{
          task: "Добрый день! Вызовите мне такси.",
          correct: { text: "Buenas tardes. ¿Me pide un taxi?", gloss: "Добрый день. Вызовите мне такси?" },
          wrong: [
            { text: "Quiero comer", gloss: "Я хочу есть" },
            { text: "¿Hay un taxi aquí?", gloss: "Здесь есть такси?" },
          ],
        }],
      },
      { who: 'partner', text: "Sí, ¿para dónde?", gloss: "Да, куда вам?", alt: [{ text: "¿Y hacia dónde?", gloss: "А в какую сторону?" }] },
      {
        who: 'me',
        task: "В аэропорт, пожалуйста.",
        correct: { text: "Al aeropuerto, por favor", gloss: "В аэропорт, пожалуйста" },
        wrong: [
          { text: "Del aeropuerto, por favor", gloss: "Из аэропорта, пожалуйста" },
          { text: "En el aeropuerto, por favor", gloss: "В аэропорту, пожалуйста" },
        ],
        alt: [{
          task: "Пожалуйста, в аэропорт.",
          correct: { text: "Quiero ir al aeropuerto, por favor", gloss: "Я хочу в аэропорт, пожалуйста" },
          wrong: [
            { text: "Desde el aeropuerto", gloss: "От аэропорта" },
            { text: "Sobre el aeropuerto", gloss: "Про аэропорт" },
          ],
        }],
      },
      { who: 'partner', text: "¿A qué hora?", gloss: "На который час?", alt: [{ text: "¿Y la hora?", gloss: "А время?" }] },
      {
        who: 'me',
        task: "В семь утра.",
        correct: { text: "A las siete de la mañana", gloss: "В семь утра" },
        wrong: [
          { text: "Son las siete de la mañana", gloss: "Сейчас семь утра" },
          { text: "La mañana de las siete", gloss: "Утро семи часов" },
        ],
        alt: [{
          task: "К семи утра.",
          correct: { text: "Para las siete de la mañana", gloss: "К семи утра" },
          wrong: [
            { text: "Las siete en la mañana ahora", gloss: "Семь утра сейчас" },
            { text: "Siete mañanas", gloss: "Семь утр" },
          ],
        }],
      },
      { who: 'partner', text: "Perfecto. ¿Su nombre y dirección?", gloss: "Отлично. Ваше имя и адрес?", alt: [{ text: "De acuerdo. ¿Su nombre y dónde vive?", gloss: "Хорошо. Ваше имя и где вы живёте?" }] },
      {
        who: 'me',
        task: "Меня зовут Ана, и вот мой адрес.",
        correct: { text: "Me llamo Ana y esta es mi dirección", gloss: "Меня зовут Ана, и вот мой адрес" },
        wrong: [
          { text: "Ella se llama Ana", gloss: "Её зовут Ана" },
          { text: "Tengo una dirección nueva", gloss: "У меня новый адрес" },
        ],
        alt: [{
          task: "Я Ана. Мой адрес такой.",
          correct: { text: "Soy Ana y mi dirección es esta", gloss: "Я Ана, и мой адрес такой" },
          wrong: [
            { text: "Ana se llama ella", gloss: "Ана — её зовут" },
            { text: "Mi casa está nueva", gloss: "Мой дом новый" },
          ],
        }],
      },
      { who: 'partner', text: "El taxi llega en diez minutos", gloss: "Такси будет через десять минут", alt: [{ text: "El carro viene en diez minutos", gloss: "Машина едет через десять минут" }] },
      {
        who: 'me',
        task: "Спасибо большое!",
        correct: { text: "Muchas gracias", gloss: "Большое спасибо" },
        wrong: [
          { text: "Por favor", gloss: "Пожалуйста" },
          { text: "Buen provecho", gloss: "Приятного аппетита" },
        ],
        alt: [{
          task: "Спасибо вам большое!",
          correct: { text: "Muchísimas gracias", gloss: "Огромное спасибо" },
          wrong: [
            { text: "Perdón", gloss: "Извините" },
            { text: "De nada", gloss: "Не за что" },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-hotel-telefono',
    title: "Номер по телефону",
    scene: "Вы бронируете комнату в отеле по телефону",
    partner: "Hotel Vista Mar",
    level: 2,
    turns: [
      { who: 'partner', text: "Hotel Vista Mar, buenas tardes", gloss: "Отель «Виста Мар», добрый день", alt: [{ text: "Buenas tardes, hotel Vista Mar", gloss: "Добрый день, отель «Виста Мар»" }] },
      {
        who: 'me',
        task: "Добрый день! У вас есть свободные номера?",
        correct: { text: "Buenas tardes. ¿Tienen habitaciones libres?", gloss: "Добрый день. У вас есть свободные номера?" },
        wrong: [
          { text: "¿La habitación es libre?", gloss: "Номер свободный?" },
          { text: "¿Hay mucha gente en el hotel?", gloss: "В отеле много людей?" },
        ],
        alt: [{
          task: "Здравствуйте! Есть ли у вас номера на сегодня?",
          correct: { text: "Buenas tardes. ¿Tienen cuartos para hoy?", gloss: "Добрый день. У вас есть комнаты на сегодня?" },
          wrong: [
            { text: "¿El cuarto es de ustedes?", gloss: "Комната — ваша?" },
            { text: "¿Cuánta gente tiene el cuarto?", gloss: "Сколько людей в комнате?" },
          ],
        }],
      },
      { who: 'partner', text: "Sí, tenemos habitaciones para dos personas", gloss: "Да, у нас есть номера на двоих", alt: [{ text: "Sí, hay cuartos para dos personas", gloss: "Да, есть комнаты на двоих" }] },
      {
        who: 'me',
        task: "Сколько стоит одна ночь?",
        correct: { text: "¿Cuánto cuesta una noche?", gloss: "Сколько стоит одна ночь?" },
        wrong: [
          { text: "¿Cuántas noches cuesta?", gloss: "Сколько ночей стоит?" },
          { text: "¿Cuánto tiempo es una noche?", gloss: "Сколько времени — одна ночь?" },
        ],
        alt: [{
          task: "А цена за ночь?",
          correct: { text: "¿Y el precio por noche?", gloss: "А цена за ночь?" },
          wrong: [
            { text: "¿Cuántas noches son?", gloss: "Сколько это ночей?" },
            { text: "¿La noche es larga?", gloss: "Ночь длинная?" },
          ],
        }],
      },
      { who: 'partner', text: "Treinta y cinco dólares la noche, con desayuno", gloss: "Тридцать пять долларов за ночь, с завтраком", alt: [{ text: "Son treinta y cinco con desayuno", gloss: "Тридцать пять с завтраком" }] },
      {
        who: 'me',
        task: "Хорошо. Я хочу номер на два дня.",
        correct: { text: "Bien. Quiero una habitación para dos días", gloss: "Хорошо. Я хочу номер на два дня" },
        wrong: [
          { text: "Bien. Quiero dos habitaciones por un día", gloss: "Хорошо. Я хочу два номера на один день" },
          { text: "Bien. Quiero un menú para dos", gloss: "Хорошо. Я хочу два комплексных обеда" },
        ],
        alt: [{
          task: "Отлично, беру номер на два дня.",
          correct: { text: "Perfecto. Tomo la habitación por dos días", gloss: "Отлично. Беру номер на два дня" },
          wrong: [
            { text: "Perfecto, dos toman la habitación", gloss: "Отлично, двое берут номер" },
            { text: "Perfecto, quiero dos menús por día", gloss: "Отлично, хочу два обеда за день" },
          ],
        }],
      },
      { who: 'partner', text: "¿Su nombre, por favor?", gloss: "Ваше имя, пожалуйста?", alt: [{ text: "¿Y su nombre?", gloss: "А ваше имя?" }] },
      {
        who: 'me',
        task: "Меня зовут Игорь, с сегодняшнего дня.",
        correct: { text: "Me llamo Igor, desde hoy", gloss: "Меня зовут Игорь, с сегодняшнего дня" },
        wrong: [
          { text: "Se llama Igor desde hoy", gloss: "Его зовут Игорь с сегодняшнего дня" },
          { text: "Igor está hasta hoy", gloss: "Игорь здесь до сегодняшнего дня" },
        ],
        alt: [{
          task: "Моё имя — Игорь, начиная с сегодняшнего дня.",
          correct: { text: "Mi nombre es Igor, desde hoy", gloss: "Моё имя — Игорь, с сегодняшнего дня" },
          wrong: [
            { text: "Igor se llama su amigo", gloss: "Игорь — зовут его друга" },
            { text: "Hoy está Igor nuevo", gloss: "Сегодня Игорь новый" },
          ],
        }],
      },
      { who: 'partner', text: "Perfecto, señor. Le esperamos", gloss: "Отлично, сеньор. Ждём вас", alt: [{ text: "De acuerdo, señor. Lo esperamos", gloss: "Хорошо, сеньор. Будем вас ждать" }] },
      {
        who: 'me',
        task: "До вечера!",
        correct: { text: "¡Hasta la tarde!", gloss: "До вечера!" },
        wrong: [
          { text: "¡Buenas noches!", gloss: "Доброй ночи!" },
          { text: "¡De nada!", gloss: "Не за что" },
        ],
        alt: [{
          task: "Увидимся вечером!",
          correct: { text: "¡Nos vemos en la tarde!", gloss: "Увидимся вечером!" },
          wrong: [
            { text: "¡Buenas noches ahora!", gloss: "Доброй ночи сейчас!" },
            { text: "¡Nada de tarde!", gloss: "Никакого вечера!" },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-taxi-precio',
    title: "Сколько до центра?",
    scene: "Вы садитесь в такси и спрашиваете цену",
    partner: "Хосе",
    level: 2,
    turns: [
      { who: 'partner', text: "¿Taxi? Suba, señor", gloss: "Такси? Садитесь, сеньор", alt: [{ text: "¿A dónde va? Suba", gloss: "Куда едете? Садитесь" }] },
      {
        who: 'me',
        task: "Добрый день! До центра, пожалуйста.",
        correct: { text: "Buenas. Al centro, por favor", gloss: "Добрый день. До центра, пожалуйста" },
        wrong: [
          { text: "Buenas. Del centro, por favor", gloss: "Добрый день. Из центра, пожалуйста" },
          { text: "Buenas. En el centro, por favor", gloss: "Добрый день. В центре, пожалуйста" },
        ],
        alt: [{
          task: "Здравствуйте! В центр города, пожалуйста.",
          correct: { text: "Buenas. Al centro de la ciudad, por favor", gloss: "Добрый день. В центр города, пожалуйста" },
          wrong: [
            { text: "Buenas, desde el centro", gloss: "Добрый день, из центра" },
            { text: "Buenas, la ciudad en el centro", gloss: "Добрый день, город в центре" },
          ],
        }],
      },
      { who: 'partner', text: "¿A dónde exactamente?", gloss: "Куда точно?", alt: [{ text: "¿Y exactamente?", gloss: "А точно куда?" }] },
      {
        who: 'me',
        task: "К главной площади.",
        correct: { text: "A la plaza principal", gloss: "К главной площади" },
        wrong: [
          { text: "En la plaza principal", gloss: "На главной площади" },
          { text: "De la plaza principal", gloss: "От главной площади" },
        ],
        alt: [{
          task: "На главную площадь города.",
          correct: { text: "A la plaza principal de la ciudad", gloss: "На главную площадь города" },
          wrong: [
            { text: "La plaza está principal", gloss: "Площадь главная" },
            { text: "De la ciudad a la plaza", gloss: "От города к площади" },
          ],
        }],
      },
      { who: 'partner', text: "Son diez pesos", gloss: "Десять песо", alt: [{ text: "Diez pesos, señor", gloss: "Десять песо, сеньор" }] },
      {
        who: 'me',
        task: "А сколько это в долларах?",
        correct: { text: "¿Y cuánto es en dólares?", gloss: "А сколько это в долларах?" },
        wrong: [
          { text: "Tengo diez dólares", gloss: "У меня есть десять долларов" },
          { text: "¿Dónde cambia dinero?", gloss: "Где он меняет деньги?" },
        ],
        alt: [{
          task: "А в долларах сколько будет?",
          correct: { text: "¿Y cuánto sería en dólares?", gloss: "А в долларах сколько было бы?" },
          wrong: [
            { text: "Tengo dólares solos", gloss: "У меня только доллары" },
            { text: "¿Dónde está el cambio?", gloss: "Где обмен?" },
          ],
        }],
      },
      { who: 'partner', text: "Ocho dólares, más o menos", gloss: "Восемь долларов, примерно", alt: [{ text: "Como ocho dólares", gloss: "Около восьми долларов" }] },
      {
        who: 'me',
        task: "Хорошо, поехали.",
        correct: { text: "Bien, vamos", gloss: "Хорошо, поехали" },
        wrong: [
          { text: "Bueno, no vamos", gloss: "Ладно, не поедем" },
          { text: "Ya estamos aquí", gloss: "Мы уже здесь" },
        ],
        alt: [{
          task: "Ладно, едем.",
          correct: { text: "Vale, vamos", gloss: "Ладно, едем" },
          wrong: [
            { text: "Vale, no vamos juntos", gloss: "Ладно, не едем вместе" },
            { text: "Ya llegamos todos", gloss: "Мы все уже приехали" },
          ],
        }],
      },
      { who: 'partner', text: "Vale. Póngase el cinturón", gloss: "Хорошо. Пристегнитесь", alt: [{ text: "Bien. El cinturón, por favor", gloss: "Хорошо. Ремень, пожалуйста" }] },
      {
        who: 'me',
        task: "Да, конечно.",
        correct: { text: "Sí, claro", gloss: "Да, конечно" },
        wrong: [
          { text: "No, gracias", gloss: "Нет, спасибо" },
          { text: "Tal vez mañana", gloss: "Может быть, завтра" },
        ],
        alt: [{
          task: "Конечно, сейчас.",
          correct: { text: "Claro, ahora mismo", gloss: "Конечно, сейчас же" },
          wrong: [
            { text: "Gracias por nada", gloss: "Спасибо за ничего" },
            { text: "Mañana tal vez sí", gloss: "Завтра может быть да" },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-taxi-dir',
    title: "Не по адресу",
    scene: "Вы объясняете таксистке дорогу",
    partner: "Марта",
    level: 2,
    turns: [
      { who: 'partner', text: "Buenas tardes. ¿Su dirección?", gloss: "Добрый день. Ваш адрес?", alt: [{ text: "Buenas tardes. ¿A dónde le llevo?", gloss: "Добрый день. Куда вас везти?" }] },
      {
        who: 'me',
        task: "Улица Марти, номер двадцать.",
        correct: { text: "Calle Martí, número veinte", gloss: "Улица Марти, номер двадцать" },
        wrong: [
          { text: "Calle veinte, número Martí", gloss: "Улица двадцать, номер Марти" },
          { text: "Veinte calles de Martí", gloss: "Двадцать улиц от Марти" },
        ],
        alt: [{
          task: "Мне нужен дом двадцать по улице Марти.",
          correct: { text: "Necesito la casa veinte de la calle Martí", gloss: "Мне нужен дом двадцать по улице Марти" },
          wrong: [
            { text: "Necesito veinte casas de Martí", gloss: "Мне нужны двадцать дома Марти" },
            { text: "Martí necesita mi casa veinte", gloss: "Марти нужен мой дом двадцать" },
          ],
        }],
      },
      { who: 'partner', text: "Mmm, no conozco esa calle. ¿Está cerca del parque?", gloss: "Мм, я не знаю такую улицу. Это рядом с парком?", alt: [{ text: "No sé dónde está. ¿Cerca del parque?", gloss: "Не знаю, где это. Рядом с парком?" }] },
      {
        who: 'me',
        task: "Да, рядом с рынком.",
        correct: { text: "Sí, cerca del mercado", gloss: "Да, рядом с рынком" },
        wrong: [
          { text: "No, lejos del mercado", gloss: "Нет, далеко от рынка" },
          { text: "Sí, dentro del mercado", gloss: "Да, внутри рынка" },
        ],
        alt: [{
          task: "Да, совсем рядом с рынком.",
          correct: { text: "Sí, muy cerca del mercado", gloss: "Да, очень рядом с рынком" },
          wrong: [
            { text: "No, el mercado está lejos", gloss: "Нет, рынок далеко" },
            { text: "Sí, el mercado está dentro", gloss: "Да, рынок внутри" },
          ],
        }],
      },
      { who: 'partner', text: "Ah, ya sé. Vamos por esta calle", gloss: "А, понял. Поедем по этой улице", alt: [{ text: "Ah, claro. Tomamos esta calle", gloss: "А, ясно. Поедем по этой улице" }] },
      {
        who: 'me',
        task: "Едьте прямо и поверните направо.",
        correct: { text: "Siga recto y gire a la derecha", gloss: "Идите прямо и поверните направо" },
        wrong: [
          { text: "Siga recto y gire a la izquierda", gloss: "Идите прямо и поверните налево" },
          { text: "Venga derecha y siga el recto", gloss: "Идите направо и следуйте прямому" },
        ],
        alt: [{
          task: "Прямо, потом направо.",
          correct: { text: "Recto y después a la derecha", gloss: "Прямо и потом направо" },
          wrong: [
            { text: "Después recto y la izquierda", gloss: "Потом прямо и налево" },
            { text: "La derecha sigue el recto", gloss: "Правая следует прямому" },
          ],
        }],
      },
      { who: 'partner', text: "¿Aquí?", gloss: "Здесь?", alt: [{ text: "¿Es por aquí?", gloss: "Здесь поворот?" }] },
      {
        who: 'me',
        task: "Нет, здесь нет. Ещё немного.",
        correct: { text: "No, aquí no. Un poco más", gloss: "Нет, не здесь. Ещё немного" },
        wrong: [
          { text: "Sí, aquí es", gloss: "Да, здесь" },
          { text: "No más aquí", gloss: "Больше нигде" },
        ],
        alt: [{
          task: "Не совсем, ещё чуть-чуть.",
          correct: { text: "Todavía no. Un poquito más", gloss: "Ещё нет. Ещё чуть-чуть" },
          wrong: [
            { text: "Sí, ya está aquí", gloss: "Да, он уже здесь" },
            { text: "Nada más de esto", gloss: "Только это" },
          ],
        }],
      },
      { who: 'partner', text: "Esta casa, ¿verdad?", gloss: "Этот дом, да?", alt: [{ text: "¿Es esta la casa?", gloss: "Это тот дом?" }] },
      {
        who: 'me',
        task: "Да, это мой дом. Спасибо!",
        correct: { text: "Sí, esta es mi casa. ¡Gracias!", gloss: "Да, это мой дом. Спасибо!" },
        wrong: [
          { text: "No, es mi casa", gloss: "Нет, это мой дом" },
          { text: "Sí, es su casa", gloss: "Да, это ваш дом" },
        ],
        alt: [{
          task: "Да, она самая. Спасибо большое!",
          correct: { text: "Sí, es esa. ¡Muchas gracias!", gloss: "Да, именно она. Большое спасибо!" },
          wrong: [
            { text: "No, esa es suya", gloss: "Нет, та — ваша" },
            { text: "Sí, gracias por nada", gloss: "Да, спасибо за ничего" },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-farmacia-cabeza',
    title: "Что-то от головы",
    scene: "Вы в аптеке: болит голова",
    partner: "Аптека «Сентраль»",
    level: 2,
    turns: [
      { who: 'partner', text: "Buenas tardes, ¿en qué le puedo ayudar?", gloss: "Добрый день, чем могу помочь?", alt: [{ text: "Buenas tardes. ¿Qué necesita?", gloss: "Добрый день. Что вам нужно?" }] },
      {
        who: 'me',
        task: "У меня болит голова.",
        correct: { text: "Me duele la cabeza", gloss: "У меня болит голова" },
        wrong: [
          { text: "Duele mi cabeza", gloss: "Болит мой голова" },
          { text: "Me duele el estómago", gloss: "У меня болит живот" },
        ],
        alt: [{
          task: "Голова болит с утра.",
          correct: { text: "La cabeza me duele desde la mañana", gloss: "Голова у меня болит с утра" },
          wrong: [
            { text: "El estómago me duele hoy", gloss: "Живот у меня болит сегодня" },
            { text: "Duele la cabeza a él", gloss: "Болит голова у него" },
          ],
        }],
      },
      { who: 'partner', text: "¿Desde cuándo?", gloss: "Как давно?", alt: [{ text: "¿Y desde cuándo le duele?", gloss: "А с каких пор болит?" }] },
      {
        who: 'me',
        task: "С сегодняшнего утра.",
        correct: { text: "Desde esta mañana", gloss: "С сегодняшнего утра" },
        wrong: [
          { text: "Por la mañana", gloss: "Утром (вообще)" },
          { text: "Cada mañana", gloss: "Каждое утро" },
        ],
        alt: [{
          task: "Уже с этого утра.",
          correct: { text: "Ya desde esta mañana", gloss: "Уже с этого самого утра" },
          wrong: [
            { text: "Todas las mañanas ahora", gloss: "Все утра сейчас" },
            { text: "La mañana desde hoy", gloss: "Утро с сегодня" },
          ],
        }],
      },
      { who: 'partner', text: "¿Tiene fiebre?", gloss: "У вас есть температура?", alt: [{ text: "¿Y fiebre?", gloss: "А температура?" }] },
      {
        who: 'me',
        task: "Нет, только голова.",
        correct: { text: "No, solo la cabeza", gloss: "Нет, только голова" },
        wrong: [
          { text: "Sí, tengo mucho", gloss: "Да, у меня много" },
          { text: "No tengo nada de fiebre alta", gloss: "У меня нет ничего высокой температуры" },
        ],
        alt: [{
          task: "Нет, температура нормальная.",
          correct: { text: "No, no tengo fiebre", gloss: "Нет, у меня нет температуры" },
          wrong: [
            { text: "Sí, mucho calor ahora", gloss: "Да, много жары сейчас" },
            { text: "La cabeza está normal", gloss: "Голова нормальная" },
          ],
        }],
      },
      { who: 'partner', text: "Le doy estas pastillas. Una cada ocho horas", gloss: "Я даю вам эти таблетки. По одной каждые восемь часов", alt: [{ text: "Tome estas pastillas: una cada ocho horas", gloss: "Принимайте эти таблетки: по одной каждые восемь часов" }] },
      {
        who: 'me',
        task: "Понял. С едой или без?",
        correct: { text: "Entiendo. ¿Con comida o sin comida?", gloss: "Понял. С едой или без еды?" },
        wrong: [
          { text: "¿Tiene comida?", gloss: "У вас есть еда?" },
          { text: "¿Hay comida en la farmacia?", gloss: "В аптеке есть еда?" },
        ],
        alt: [{
          task: "Ясно. А до еды или после?",
          correct: { text: "Claro. ¿Antes o después de comer?", gloss: "Ясно. До или после еды?" },
          wrong: [
            { text: "¿Usted tiene la comida?", gloss: "У вас есть еда?" },
            { text: "¿La comida es de farmacia?", gloss: "Еда — из аптеки?" },
          ],
        }],
      },
      { who: 'partner', text: "Después de comer", gloss: "После еды", alt: [{ text: "Después de la comida", gloss: "После еды (обеда)" }] },
      {
        who: 'me',
        task: "Спасибо, доктор.",
        correct: { text: "Gracias, doctor", gloss: "Спасибо, доктор" },
        wrong: [
          { text: "Por favor, doctor", gloss: "Пожалуйста, доктор" },
          { text: "De nada, doctor", gloss: "Не за что, доктор" },
        ],
        alt: [{
          task: "Большое спасибо за помощь.",
          correct: { text: "Muchas gracias por la ayuda", gloss: "Большое спасибо за помощь" },
          wrong: [
            { text: "Por favor con ayuda", gloss: "Пожалуйста с помощью" },
            { text: "La ayuda es de nada", gloss: "Помощь — из ничего" },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-farmacia-receta',
    title: "По рецепту",
    scene: "Вы покупаете лекарство по рецепту врача",
    partner: "Аптекарь",
    level: 3,
    turns: [
      { who: 'partner', text: "Buenas, ¿qué necesita?", gloss: "Добрый день, что вам нужно?", alt: [{ text: "Buenas tardes. ¿Le ayudo?", gloss: "Добрый день. Помочь вам?" }] },
      {
        who: 'me',
        task: "У меня есть рецепт от врача.",
        correct: { text: "Tengo una receta del médico", gloss: "У меня есть рецепт от врача" },
        wrong: [
          { text: "Tengo un médico de receta", gloss: "У меня есть врач из рецепта" },
          { text: "El médico tiene mi receta nueva", gloss: "У врача есть мой новый рецепт" },
        ],
        alt: [{
          task: "Вот мой рецепт от доктора.",
          correct: { text: "Aquí tengo la receta del doctor", gloss: "Вот у меня рецепт от доктора" },
          wrong: [
            { text: "El doctor tiene aquí su receta", gloss: "У доктора здесь его рецепт" },
            { text: "Tengo un doctor sin receta", gloss: "У меня есть доктор без рецепта" },
          ],
        }],
      },
      { who: 'partner', text: "Vamos a ver… Es antibiótico. ¿Es alérgico a algo?", gloss: "Смотрим… Это антибиотик. У вас есть аллергия на что-нибудь?", alt: [{ text: "A ver… antibiótico. ¿Tiene alguna alergia?", gloss: "Так… антибиотик. У вас есть аллергия?" }] },
      {
        who: 'me',
        task: "Не думаю. Я не помню.",
        correct: { text: "No creo. No recuerdo", gloss: "Не думаю. Я не помню" },
        wrong: [
          { text: "Sí, recuerdo bien", gloss: "Да, я хорошо помню" },
          { text: "No sé nada de alergia", gloss: "Я не знаю ничего об аллергии" },
        ],
        alt: [{
          task: "Вроде нет, но не уверен.",
          correct: { text: "Creo que no, pero no estoy seguro", gloss: "Кажется нет, но я не уверен" },
          wrong: [
            { text: "Creo que sí, estoy seguro", gloss: "Кажется да, я уверен" },
            { text: "La alergia no sé nada", gloss: "Про аллергию не знаю ничего" },
          ],
        }],
      },
      { who: 'partner', text: "Si es alérgico, no lo puede tomar", gloss: "Если у вас аллергия, нельзя его принимать", alt: [{ text: "Con alergia no se puede tomar", gloss: "С аллергией нельзя принимать" }] },
      {
        who: 'me',
        task: "Тогда позвоню врачу.",
        correct: { text: "Entonces llamo al médico", gloss: "Тогда я позвоню врачу" },
        wrong: [
          { text: "Entonces el médico llama a mí", gloss: "Тогда врач звонит мне" },
          { text: "Llamo porque el médico", gloss: "Я звоню потому что врач" },
        ],
        alt: [{
          task: "В таком случае позвоню доктору.",
          correct: { text: "En ese caso llamo al doctor", gloss: "В таком случае я позвоню доктору" },
          wrong: [
            { text: "El doctor llama en ese caso", gloss: "Доктор звонит в этом случае" },
            { text: "Llamo al caso del médico", gloss: "Звоню в случай врача" },
          ],
        }],
      },
      { who: 'partner', text: "Bien. Tome una pastilla tres veces al día", gloss: "Хорошо. Принимайте таблетку три раза в день", alt: [{ text: "OK. Una pastilla, tres veces al día", gloss: "Ок. Одна таблетка три раза в день" }] },
      {
        who: 'me',
        task: "А после еды?",
        correct: { text: "¿Y después de comer?", gloss: "А после еды?" },
        wrong: [
          { text: "Tres pastillas al día", gloss: "Три таблетки в день" },
          { text: "Comer tres veces pastillas", gloss: "Есть таблетки три раза" },
        ],
        alt: [{
          task: "А её надо есть после еды?",
          correct: { text: "¿Y se toma después de comer?", gloss: "А принимается после еды?" },
          wrong: [
            { text: "Come tres pastillas después", gloss: "Ест три таблетки после" },
            { text: "La comida toma tres veces", gloss: "Еда принимает три раза" },
          ],
        }],
      },
      { who: 'partner', text: "Sí, con mucha agua", gloss: "Да, с большим количеством воды", alt: [{ text: "Con bastante agua", gloss: "С достаточным количеством воды" }] },
      {
        who: 'me',
        task: "Сколько это стоит?",
        correct: { text: "¿Cuánto cuesta?", gloss: "Сколько это стоит?" },
        wrong: [
          { text: "¿Cuántos tiene?", gloss: "Сколько у вас их?" },
          { text: "¿Cuánto tiempo toma?", gloss: "Сколько времени принимает?" },
        ],
        alt: [{
          task: "А цена какая?",
          correct: { text: "¿Y cuál es el precio?", gloss: "А какая цена?" },
          wrong: [
            { text: "¿Cuántos precios tiene?", gloss: "Сколько у него цен?" },
            { text: "El tiempo es el precio", gloss: "Время — это цена" },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-mercado-mango',
    title: "Полкило манго",
    scene: "Вы покупаете фрукты на агрорынке",
    partner: "Роза",
    level: 2,
    turns: [
      { who: 'partner', text: "¿Qué le doy, señora?", gloss: "Что вам дать, сеньора?", alt: [{ text: "¿Busca algo, señora?", gloss: "Ищете что-нибудь, сеньора?" }] },
      {
        who: 'me',
        task: "Мне полкило манго, пожалуйста.",
        correct: { text: "Medio kilo de mango, por favor", gloss: "Полкило манго, пожалуйста" },
        wrong: [
          { text: "Un kilo de media, por favor", gloss: "Килограмм половины, пожалуйста" },
          { text: "Media de kilo mango, por favor", gloss: "Половина из килограмма манго, пожалуйста" },
        ],
        alt: [{
          task: "Дайте полкило манго, пожалуйста.",
          correct: { text: "Deme medio kilo de mango, por favor", gloss: "Дайте полкило манго, пожалуйста" },
          wrong: [
            { text: "Deme un kilo de media", gloss: "Дайте килограмм половины" },
            { text: "El mango demedia por favor", gloss: "Манго-половина, пожалуйста" },
          ],
        }],
      },
      { who: 'partner', text: "¿Solo mango?", gloss: "Только манго?", alt: [{ text: "¿Nada más?", gloss: "Больше ничего?" }] },
      {
        who: 'me',
        task: "И пять апельсинов.",
        correct: { text: "Y cinco naranjas también", gloss: "И ещё пять апельсинов" },
        wrong: [
          { text: "Cinco naranjas no", gloss: "Пять апельсинов нет" },
          { text: "También cinco manzanas ahora", gloss: "Тоже пять яблок сейчас" },
        ],
        alt: [{
          task: "Ещё пять апельсинов, пожалуйста.",
          correct: { text: "Y también cinco naranjas, por favor", gloss: "И тоже пять апельсинов, пожалуйста" },
          wrong: [
            { text: "Naranjas cinco de más", gloss: "Апельсины пять лишних" },
            { text: "También manzanas de ahora", gloss: "Тоже яблоки сейчас" },
          ],
        }],
      },
      { who: 'partner', text: "El mango está dulce hoy. ¿Quiere probar?", gloss: "Манго сегодня сладкое. Хотите попробовать?", alt: [{ text: "Hoy el mango está muy dulce. ¿Prueba?", gloss: "Сегодня манго очень сладкое. Попробуете?" }] },
      {
        who: 'me',
        task: "Да, конечно.",
        correct: { text: "Sí, claro", gloss: "Да, конечно" },
        wrong: [
          { text: "No, es dulce", gloss: "Нет, оно сладкое" },
          { text: "Tal vez mañana", gloss: "Может быть, завтра" },
        ],
        alt: [{
          task: "Конечно, попробую.",
          correct: { text: "Claro, pruebo uno", gloss: "Конечно, попробую один" },
          wrong: [
            { text: "No, claro que dulce", gloss: "Нет, конечно сладкое" },
            { text: "Mañana pruebo tal vez", gloss: "Завтра попробую может быть" },
          ],
        }],
      },
      { who: 'partner', text: "¿Ve? Doce pesos todo", gloss: "Видите? Двенадцать песо за всё", alt: [{ text: "Son doce pesos en total", gloss: "Двенадцать песо всего" }] },
      {
        who: 'me',
        task: "Хорошо, вот деньги.",
        correct: { text: "Bien, aquí tiene el dinero", gloss: "Хорошо, вот деньги" },
        wrong: [
          { text: "Aquí está el cambio", gloss: "Вот сдача" },
          { text: "El dinero es mío, no suyo", gloss: "Деньги мои, не ваши" },
        ],
        alt: [{
          task: "Хорошо. Держите, деньги.",
          correct: { text: "Bien. Tome, el dinero", gloss: "Хорошо. Возьмите, деньги" },
          wrong: [
            { text: "El cambio aquí tiene", gloss: "Сдачу здесь имеет" },
            { text: "Su dinero es mío hoy", gloss: "Ваши деньги — мои сегодня" },
          ],
        }],
      },
      { who: 'partner', text: "Gracias, vuelva pronto", gloss: "Спасибо, приходите ещё", alt: [{ text: "Gracias por su compra", gloss: "Спасибо за покупку" }] },
      {
        who: 'me',
        task: "До завтра!",
        correct: { text: "¡Hasta mañana!", gloss: "До завтра!" },
        wrong: [
          { text: "¡Por la mañana!", gloss: "Утром!" },
          { text: "¡De nada!", gloss: "Не за что" },
        ],
        alt: [{
          task: "Увидимся завтра!",
          correct: { text: "¡Nos vemos mañana!", gloss: "Увидимся завтра!" },
          wrong: [
            { text: "¡Mañana por la tarde!", gloss: "Завтра вечером!" },
            { text: "¡No nos vemos!", gloss: "Не увидимся!" },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-mercado-regateo',
    title: "Дорого!",
    scene: "Вы торгуетесь на рынке",
    partner: "Пепе",
    level: 2,
    turns: [
      { who: 'partner', text: "¿Busca algo, joven?", gloss: "Ищете что-нибудь, молодой человек?", alt: [{ text: "¿Qué busca, joven?", gloss: "Что ищете, молодой человек?" }] },
      {
        who: 'me',
        task: "Сколько стоят эти ананасы?",
        correct: { text: "¿Cuánto cuestan estas piñas?", gloss: "Сколько стоят эти ананасы?" },
        wrong: [
          { text: "¿Cuántas piñas cuestan?", gloss: "Сколько ананасов стоят?" },
          { text: "¿Dónde están las piñas?", gloss: "Где ананасы?" },
        ],
        alt: [{
          task: "Почём эти ананасы?",
          correct: { text: "¿A cómo están estas piñas?", gloss: "Почём эти ананасы?" },
          wrong: [
            { text: "¿Cuántas piñas a cómo?", gloss: "Сколько ананасов почём?" },
            { text: "¿Dónde cuestan las piñas?", gloss: "Где стоят ананасы?" },
          ],
        }],
      },
      { who: 'partner', text: "Cuarenta pesos la piña", gloss: "Сорок песо за ананас", alt: [{ text: "La piña a cuarenta", gloss: "Ананас по сорок" }] },
      {
        who: 'me',
        task: "Дорого! Дайте две за шестьдесят.",
        correct: { text: "¡Es caro! Deme dos por sesenta", gloss: "Дорого! Дайте две за шестьдесят" },
        wrong: [
          { text: "Deme sesenta por dos", gloss: "Дайте шестьдесят за две" },
          { text: "Es barato, deme una sola", gloss: "Дёшево, дайте только одну" },
        ],
        alt: [{
          task: "Слишком дорого! Две — за шестьдесят.",
          correct: { text: "¡Muy caro! Dos por sesenta", gloss: "Очень дорого! Две за шестьдесят" },
          wrong: [
            { text: "Sesenta por dos muy caro", gloss: "Шестьдесят за две очень дорого" },
            { text: "Una sola es barata", gloss: "Одна — дешёвая" },
          ],
        }],
      },
      { who: 'partner', text: "No puedo, señor. Setenta y cinco las dos", gloss: "Не могу, сеньор. Две за семьдесят пять", alt: [{ text: "Setenta y cinco por las dos", gloss: "Семьдесят пять за две" }] },
      {
        who: 'me',
        task: "Хорошо, договорились.",
        correct: { text: "Está bien. Trato hecho", gloss: "Хорошо, договорились" },
        wrong: [
          { text: "No está bien, no gracias", gloss: "Не хорошо, нет спасибо" },
          { text: "Sin trato, hasta luego", gloss: "Без сделки, до свидания" },
        ],
        alt: [{
          task: "Ладно, по рукам.",
          correct: { text: "Vale, trato hecho", gloss: "Ладно, по рукам" },
          wrong: [
            { text: "No vale sin trato", gloss: "Не годится без сделки" },
            { text: "Hasta luego con trato", gloss: "До свидания со сделкой" },
          ],
        }],
      },
      { who: 'partner', text: "Hecho. ¿Algo más?", gloss: "Договорились. Что-нибудь ещё?", alt: [{ text: "Trato hecho. ¿Otra cosa?", gloss: "По рукам. Ещё что-нибудь?" }] },
      {
        who: 'me',
        task: "Нет, спасибо. Вы очень добры.",
        correct: { text: "No, gracias. Es usted muy amable", gloss: "Нет, спасибо. Вы очень добры" },
        wrong: [
          { text: "Sí, gracias por nada", gloss: "Да, спасибо за ничего" },
          { text: "No es usted amable hoy", gloss: "Вы не добрый сегодня" },
        ],
        alt: [{
          task: "Спасибо, этого хватит. Вы очень любезны.",
          correct: { text: "Gracias, con esto basta. Es muy amable", gloss: "Спасибо, этого достаточно. Вы очень любезны" },
          wrong: [
            { text: "Gracias por nada basta", gloss: "Спасибо за достаточно ничего" },
            { text: "Hoy es amable de más", gloss: "Сегодня слишком любезен" },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-calle-playa',
    title: "Как пройти к пляжу?",
    scene: "Вы спрашиваете дорогу к пляжу",
    partner: "Антонио",
    level: 2,
    turns: [
      { who: 'partner', text: "Buenas tardes. ¿Busca algo?", gloss: "Добрый день. Ищете что-нибудь?", alt: [{ text: "Buenas. ¿Necesita ayuda?", gloss: "Добрый день. Нужна помощь?" }] },
      {
        who: 'me',
        task: "Да, как пройти к пляжу?",
        correct: { text: "Sí, ¿cómo voy a la playa?", gloss: "Да, как мне пройти к пляжу?" },
        wrong: [
          { text: "¿Cómo va la playa?", gloss: "Как идёт пляж?" },
          { text: "¿Por qué voy a la playa?", gloss: "Почему я иду к пляжу?" },
        ],
        alt: [{
          task: "Да. Подскажите, где пляж?",
          correct: { text: "Sí. ¿Dónde está la playa?", gloss: "Да. Где пляж?" },
          wrong: [
            { text: "La playa va a mí", gloss: "Пляж идёт ко мне" },
            { text: "Qué voy a la playa", gloss: "Что я иду к пляжу" },
          ],
        }],
      },
      { who: 'partner', text: "Está cerca. Siga recto hasta el semáforo", gloss: "Недалеко. Идите прямо до светофора", alt: [{ text: "Cerca. Todo recto hasta el semáforo", gloss: "Рядом. Прямо до светофора" }] },
      {
        who: 'me',
        task: "А потом?",
        correct: { text: "¿Y después?", gloss: "А потом?" },
        wrong: [
          { text: "¿Y ahora?", gloss: "А теперь?" },
          { text: "¿Por qué después?", gloss: "Почему потом?" },
        ],
        alt: [{
          task: "А дальше как?",
          correct: { text: "¿Y luego?", gloss: "А затем?" },
          wrong: [
            { text: "Ahora qué más", gloss: "Теперь что ещё" },
            { text: "Después por qué", gloss: "Потом почему" },
          ],
        }],
      },
      { who: 'partner', text: "Gire a la izquierda y camine dos cuadras", gloss: "Поверните налево и пройдите два квартала", alt: [{ text: "A la izquierda y dos cuadras a pie", gloss: "Налево и два квартала пешком" }] },
      {
        who: 'me',
        task: "Направо или налево?",
        correct: { text: "¿A la derecha o a la izquierda?", gloss: "Направо или налево?" },
        wrong: [
          { text: "¿Dónde está la izquierda?", gloss: "Где находится левая?" },
          { text: "¿La derecha es la calle?", gloss: "Правая — это улица?" },
        ],
        alt: [{
          task: "В какую сторону — в правую?",
          correct: { text: "¿Hacia qué lado, a la derecha?", gloss: "В какую сторону, направо?" },
          wrong: [
            { text: "La izquierda está en la calle", gloss: "Левая на улице" },
            { text: "La calle es derecha o qué", gloss: "Улица правая или что" },
          ],
        }],
      },
      { who: 'partner', text: "A la izquierda, junto al mar", gloss: "Налево, у самого моря", alt: [{ text: "Izquierda, cerca del mar", gloss: "Налево, близко к морю" }] },
      {
        who: 'me',
        task: "Долго идти?",
        correct: { text: "¿Está lejos?", gloss: "Это далеко?" },
        wrong: [
          { text: "¿Es largo el mar?", gloss: "Море длинное?" },
          { text: "¿Cuántos minutos son?", gloss: "Сколько это минут?" },
        ],
        alt: [{
          task: "Много пешком?",
          correct: { text: "¿Es mucho a pie?", gloss: "Много пешком?" },
          wrong: [
            { text: "El mar es largo lejos", gloss: "Море длинное далёкое" },
            { text: "Los minutos son pocos qué", gloss: "Минуты — какие, мало?" },
          ],
        }],
      },
      { who: 'partner', text: "No, diez minutos a pie", gloss: "Нет, десять минут пешком", alt: [{ text: "Diez minutos caminando, no más", gloss: "Десять минут ходьбы, не больше" }] },
      {
        who: 'me',
        task: "Большое спасибо!",
        correct: { text: "¡Muchas gracias!", gloss: "Большое спасибо!" },
        wrong: [
          { text: "¡Muchos gracias!", gloss: "Многие спасибо!" },
          { text: "¡Mucho gusto!", gloss: "Приятно познакомиться!" },
        ],
        alt: [{
          task: "Спасибо вам большое за помощь!",
          correct: { text: "¡Gracias por la ayuda!", gloss: "Спасибо за помощь!" },
          wrong: [
            { text: "¡Gracias muchos gustos!", gloss: "Спасибо многим удовольствиям!" },
            { text: "¡La ayuda es gusto!", gloss: "Помощь — удовольствие!" },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-calle-bus',
    title: "Автобус до центра",
    scene: "Вы на остановке спрашиваете про автобус",
    partner: "Луиса",
    level: 2,
    turns: [
      { who: 'partner', text: "¿Espera el autobús también?", gloss: "Тоже ждёте автобус?", alt: [{ text: "¿También espera el bus?", gloss: "Тоже ждёте автобус?" }] },
      {
        who: 'me',
        task: "Да, до центра. Какой автобус?",
        correct: { text: "Sí, al centro. ¿Qué autobús tomo?", gloss: "Да, до центра. Каким автобусом мне ехать?" },
        wrong: [
          { text: "¿Cómo tomo el autobús?", gloss: "Как я беру автобус?" },
          { text: "¿Qué autobús está aquí?", gloss: "Какой автобус здесь?" },
        ],
        alt: [{
          task: "Да, мне в центр. Какой номер?",
          correct: { text: "Sí, voy al centro. ¿Cuál número?", gloss: "Да, я в центр. Какой номер?" },
          wrong: [
            { text: "Tomo el centro en autobús", gloss: "Беру центр в автобусе" },
            { text: "El autobús está al centro", gloss: "Автобус в центре" },
          ],
        }],
      },
      { who: 'partner', text: "El número tres pasa por aquí", gloss: "Номер три проходит здесь", alt: [{ text: "El tres pasa por esta calle", gloss: "Третий проходит по этой улице" }] },
      {
        who: 'me',
        task: "Где остановка?",
        correct: { text: "¿Dónde está la parada?", gloss: "Где остановка?" },
        wrong: [
          { text: "¿Cuándo es la parada?", gloss: "Когда остановка?" },
          { text: "¿Quién está en la parada?", gloss: "Кто на остановке?" },
        ],
        alt: [{
          task: "А остановка где?",
          correct: { text: "¿Y dónde queda la parada?", gloss: "А где находится остановка?" },
          wrong: [
            { text: "La parada es cuándo", gloss: "Остановка — когда" },
            { text: "La parada tiene gente", gloss: "На остановке люди" },
          ],
        }],
      },
      { who: 'partner', text: "Aquí mismo, en la esquina", gloss: "Здесь же, на углу", alt: [{ text: "Justo aquí, en la esquina", gloss: "Прямо здесь, на углу" }] },
      {
        who: 'me',
        task: "Сколько стоит билет?",
        correct: { text: "¿Cuánto cuesta el boleto?", gloss: "Сколько стоит билет?" },
        wrong: [
          { text: "¿Cuántos boletos tiene?", gloss: "Сколько у вас билетов?" },
          { text: "El boleto es muy caro", gloss: "Билет очень дорогой" },
        ],
        alt: [{
          task: "А сколько стоит проезд?",
          correct: { text: "¿Y cuánto cuesta el pasaje?", gloss: "А сколько стоит проезд?" },
          wrong: [
            { text: "El pasaje tiene boletos", gloss: "Проезд имеет билеты" },
            { text: "Muy caro cuesta el boleto hoy", gloss: "Дорого стоит билет сегодня" },
          ],
        }],
      },
      { who: 'partner', text: "Cinco pesos. El pago es al chofer", gloss: "Пять песо. Платите водителю", alt: [{ text: "Cinco pesos, se paga al chofer", gloss: "Пять песо, платится водителю" }] },
      {
        who: 'me',
        task: "Понял. А как часто ходит?",
        correct: { text: "Entiendo. ¿Y cada cuánto pasa?", gloss: "Понял. А как часто он ходит?" },
        wrong: [
          { text: "¿Cuántos años pasa?", gloss: "Сколько лет он ходит?" },
          { text: "¿Cómo pasa cada día?", gloss: "Как он проходит каждый день?" },
        ],
        alt: [{
          task: "Ясно. Как часто он идёт?",
          correct: { text: "Claro. ¿Con qué frecuencia pasa?", gloss: "Ясно. С какой частотой ходит?" },
          wrong: [
            { text: "Pasa cada años cuántos", gloss: "Проходит каждый сколько лет" },
            { text: "Cada día cómo pasa esto", gloss: "Каждый день как проходит это" },
          ],
        }],
      },
      { who: 'partner', text: "Cada diez minutos, no espere mucho", gloss: "Каждые десять минут, долго не ждите", alt: [{ text: "Cada diez minutos, casi ya viene", gloss: "Каждые десять минут, вот-вот будет" }] },
      {
        who: 'me',
        task: "Отлично, спасибо за помощь!",
        correct: { text: "Perfecto, gracias por la ayuda", gloss: "Отлично, спасибо за помощь" },
        wrong: [
          { text: "Gracias por todo el autobús", gloss: "Спасибо за весь автобус" },
          { text: "Sin ayuda, gracias", gloss: "Без помощи, спасибо" },
        ],
        alt: [{
          task: "Супер, большое спасибо!",
          correct: { text: "Genial, muchas gracias", gloss: "Супер, большое спасибо" },
          wrong: [
            { text: "El autobús ayuda perfecto", gloss: "Автобус помогает отлично" },
            { text: "Sin gracias y sin ayuda", gloss: "Без спасибо и без помощи" },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-hotel-llegada',
    title: "Заселение",
    scene: "Вы приходите в отель вечером",
    partner: "Карлос",
    level: 2,
    turns: [
      { who: 'partner', text: "Buenas noches. ¿Tiene reserva?", gloss: "Добрый вечер. У вас есть бронь?", alt: [{ text: "Buenas noches. ¿Reservó habitación?", gloss: "Добрый вечер. Вы бронировали номер?" }] },
      {
        who: 'me',
        task: "Нет, я ищу комнату на одну ночь.",
        correct: { text: "No, busco una habitación por una noche", gloss: "Нет, я ищу комнату на одну ночь" },
        wrong: [
          { text: "Sí, busco una noche por habitación", gloss: "Да, я ищу ночь на комнату" },
          { text: "No tengo noche hoy", gloss: "У меня нет ночи сегодня" },
        ],
        alt: [{
          task: "Не брони́ровал. Мне нужна комната на ночь.",
          correct: { text: "No reservé. Necesito un cuarto por la noche", gloss: "Не бронировал. Мне нужна комната на ночь" },
          wrong: [
            { text: "Reservé una noche sin cuarto", gloss: "Бронировал ночь без комнаты" },
            { text: "La noche no tiene cuarto", gloss: "У ночи нет комнаты" },
          ],
        }],
      },
      { who: 'partner', text: "Tenemos una habitación con aire acondicionado", gloss: "У нас есть номер с кондиционером", alt: [{ text: "Hay un cuarto con aire acondicionado", gloss: "Есть комната с кондиционером" }] },
      {
        who: 'me',
        task: "Отлично. Сколько стоит?",
        correct: { text: "Perfecto. ¿Cuánto cuesta?", gloss: "Отлично. Сколько стоит?" },
        wrong: [
          { text: "¿Cuántos aires tiene?", gloss: "Сколько у него кондиционеров?" },
          { text: "Tengo el dinero aquí", gloss: "У меня деньги здесь" },
        ],
        alt: [{
          task: "Хорошо. А цена?",
          correct: { text: "Bien. ¿Y el precio?", gloss: "Хорошо. А цена?" },
          wrong: [
            { text: "El aire tiene cuántos", gloss: "Кондиционер имеет сколько" },
            { text: "Aquí está mi precio", gloss: "Вот моя цена" },
          ],
        }],
      },
      { who: 'partner', text: "Veinte dólares, con desayuno incluido", gloss: "Двадцать долларов, с завтраком включительно", alt: [{ text: "Veinte dólares y el desayuno va incluido", gloss: "Двадцать долларов, и завтрак включён" }] },
      {
        who: 'me',
        task: "Хорошо. Беру на два дня.",
        correct: { text: "Bien. La tomo por dos días", gloss: "Хорошо. Беру её на два дня" },
        wrong: [
          { text: "Bien. Dos días toman la", gloss: "Хорошо. Два дня берут её" },
          { text: "Tomo dos dólares por día", gloss: "Беру два доллара за день" },
        ],
        alt: [{
          task: "Договорились, на два дня.",
          correct: { text: "Trato hecho, por dos días", gloss: "Договорились, на два дня" },
          wrong: [
            { text: "Dos días hacen tratos", gloss: "Два дня делают договоры" },
            { text: "El día toma dos dólares", gloss: "Деньг берёт два доллара" },
          ],
        }],
      },
      { who: 'partner', text: "Su pasaporte, por favor", gloss: "Ваш паспорт, пожалуйста", alt: [{ text: "El pasaporte, por favor", gloss: "Паспорт, пожалуйста" }] },
      {
        who: 'me',
        task: "Вот, пожалуйста.",
        correct: { text: "Aquí tiene", gloss: "Вот, пожалуйста" },
        wrong: [
          { text: "Aquí estoy", gloss: "Вот я здесь" },
          { text: "Lo tengo en la casa", gloss: "Он у меня дома" },
        ],
        alt: [{
          task: "Вот он.",
          correct: { text: "Aquí lo tiene", gloss: "Вот он" },
          wrong: [
            { text: "Estoy con mi casa", gloss: "Я с моим домом" },
            { text: "La casa lo tiene a él", gloss: "Дом имеет его" },
          ],
        }],
      },
      { who: 'partner', text: "Habitación doce, segundo piso. Aquí está la llave", gloss: "Номер двенадцать, второй этаж. Вот ключ", alt: [{ text: "La doce, segundo piso. Su llave", gloss: "Двенадцатый, второй этаж. Ваш ключ" }] },
      {
        who: 'me',
        task: "Спасибо. А во сколько завтрак?",
        correct: { text: "Gracias. ¿A qué hora es el desayuno?", gloss: "Спасибо. А в какое время завтрак?" },
        wrong: [
          { text: "¿Qué hora tiene el desayuno?", gloss: "Сколько времени у завтрака?" },
          { text: "¿Dónde desayuna la hora?", gloss: "Где завтракает время?" },
        ],
        alt: [{
          task: "Спасибо. Когда завтрак?",
          correct: { text: "Gracias. ¿Cuándo es el desayuno?", gloss: "Спасибо. Когда завтрак?" },
          wrong: [
            { text: "El desayuno tiene qué horas", gloss: "Завтрак имеет какие часы" },
            { text: "La hora desayuna aquí", gloss: "Время завтракает здесь" },
          ],
        }],
      },
      { who: 'partner', text: "De ocho a diez en la terraza", gloss: "С восьми до десяти на террасе", alt: [{ text: "En la terraza, de ocho a diez", gloss: "На террасе, с восьми до десяти" }] },
      {
        who: 'me',
        task: "Отлично, доброй ночи.",
        correct: { text: "Perfecto, buenas noches", gloss: "Отлично, доброй ночи" },
        wrong: [
          { text: "Perfecto, buenos días", gloss: "Отлично, добрый день" },
          { text: "Perfecto, buenas tardes", gloss: "Отлично, добрый вечер" },
        ],
        alt: [{
          task: "Понял, спокойной ночи.",
          correct: { text: "Entendido, que descanses", gloss: "Понял, отдыхайте" },
          wrong: [
            { text: "Buenos días entendidos", gloss: "Добрые дни понятые" },
            { text: "La noche es perfecta tarde", gloss: "Ночь — идеальный вечер" },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-hotel-agua',
    title: "Нет горячей воды",
    scene: "Вы звоните на ресепшен из номера",
    partner: "Рауль",
    level: 3,
    turns: [
      { who: 'partner', text: "Recepción, buenas noches. ¿Todo bien?", gloss: "Ресепшен, добрый вечер. Всё хорошо?", alt: [{ text: "Recepción. ¿Necesita algo?", gloss: "Ресепшен. Что-то нужно?" }] },
      {
        who: 'me',
        task: "Нет. В моей комнате нет горячей воды.",
        correct: { text: "No. En mi habitación no hay agua caliente", gloss: "Нет. В моей комнате нет горячей воды" },
        wrong: [
          { text: "Mi habitación no es agua caliente", gloss: "Моя комната — не горячая вода" },
          { text: "No hay mi agua en la habitación", gloss: "В комнате нет моей воды" },
        ],
        alt: [{
          task: "Проблема: нет горячей воды в номере.",
          correct: { text: "Un problema: no hay agua caliente en el cuarto", gloss: "Проблема: в комнате нет горячей воды" },
          wrong: [
            { text: "El cuarto es agua sin problema", gloss: "Комната — вода без проблемы" },
            { text: "Mi agua caliente no hay cuarto", gloss: "Моя горячая вода не есть комната" },
          ],
        }],
      },
      { who: 'partner', text: "¿En cuál habitación está usted?", gloss: "В каком вы номере?", alt: [{ text: "¿Y su número de cuarto?", gloss: "А ваш номер комнаты?" }] },
      {
        who: 'me',
        task: "В двенадцатом, на втором этаже.",
        correct: { text: "En la doce, en el segundo piso", gloss: "В двенадцатом, на втором этаже" },
        wrong: [
          { text: "En el doce, en la segunda piso", gloss: "В двенадцатом, во второй этаж" },
          { text: "En dos, en el piso doce", gloss: "В два, на двенадцатом этаже" },
        ],
        alt: [{
          task: "Номер двенадцать, второй этаж.",
          correct: { text: "La habitación doce, segundo piso", gloss: "Номер двенадцать, второй этаж" },
          wrong: [
            { text: "El piso doce, número segundo", gloss: "Этаж двенадцать, номер второй" },
            { text: "Dos pisos en la doce", gloss: "Два этажа в двенадцатом" },
          ],
        }],
      },
      { who: 'partner', text: "Ahora mismo mando al técnico", gloss: "Сейчас же отправлю техника", alt: [{ text: "Ya mismo voy a mandar al técnico", gloss: "Вот прямо сейчас отправлю техника" }] },
      {
        who: 'me',
        task: "Спасибо. И ещё: не работает кондиционер.",
        correct: { text: "Gracias. Y el aire acondicionado no funciona", gloss: "Спасибо. И ещё: кондиционер не работает" },
        wrong: [
          { text: "El aire funciona no acondicionado", gloss: "Кондиционер работает не кондиционированный" },
          { text: "No funciona el técnico nuevo", gloss: "Новый техник не работает" },
        ],
        alt: [{
          task: "Благодарю. И кондиционер тоже сломан.",
          correct: { text: "Gracias. Y el aire también está roto", gloss: "Спасибо. И кондиционер тоже сломан" },
          wrong: [
            { text: "El técnico rompe el aire", gloss: "Техник ломает кондиционер" },
            { text: "También funciona el aire roto", gloss: "Тоже работает сломанный кондиционер" },
          ],
        }],
      },
      { who: 'partner', text: "Es un problema hoy, lo siento. ¿Quiere otra habitación?", gloss: "Сегодня это проблема, извините. Хотите другой номер?", alt: [{ text: "Lo siento. ¿Le cambio de cuarto?", gloss: "Извините. Переселить вас в другую комнату?" }] },
      {
        who: 'me',
        task: "Если можно, да.",
        correct: { text: "Si es posible, sí", gloss: "Если возможно, да" },
        wrong: [
          { text: "Es posible que no", gloss: "Возможно, что нет" },
          { text: "Sí es imposible", gloss: "Да, это невозможно" },
        ],
        alt: [{
          task: "Да, если есть возможность.",
          correct: { text: "Sí, si hay posibilidad", gloss: "Да, если есть возможность" },
          wrong: [
            { text: "La posibilidad es que no", gloss: "Возможность — что нет" },
            { text: "Es imposible que sí", gloss: "Невозможно, что да" },
          ],
        }],
      },
      { who: 'partner', text: "Le doy la catorce, más grande", gloss: "Даю вам четырнадцатый, побольше", alt: [{ text: "La catorce está libre, es más grande", gloss: "Четырнадцатый свободен, он больше" }] },
      {
        who: 'me',
        task: "Договорились. Большое спасибо.",
        correct: { text: "Trato hecho. Muchas gracias", gloss: "Договорились. Большое спасибо" },
        wrong: [
          { text: "Trato mal, gracias", gloss: "Договор плохо, спасибо" },
          { text: "Gracias por nada hoy", gloss: "Спасибо за ничего сегодня" },
        ],
        alt: [{
          task: "По рукам. Спасибо вам!",
          correct: { text: "De acuerdo. ¡Gracias!", gloss: "Согласен. Спасибо!" },
          wrong: [
            { text: "Las manos hacen tratos malos", gloss: "Руки делают плохие договоры" },
            { text: "Hoy nada de gracias", gloss: "Сегодня никакого спасибо" },
          ],
        }],
      },
    ],
  },

  // ---------- Социум: друзья и small talk ----------
  {
    id: 'd-quedar',
    title: 'Договорились',
    scene: 'Вы договариваетесь с Педро о прогулке',
    partner: 'Педро',
    level: 1,
    turns: [
      { who: 'partner', text: '¡Hola, Ana! ¿Qué hacemos hoy?', gloss: 'Привет, Ана! Чем займёмся сегодня?', alt: [{ text: '¡Hola, Ana! ¿Hacemos algo hoy?', gloss: 'Привет, Ана! Сделаем что-нибудь сегодня?' }] },
      {
        who: 'me',
        task: 'Пойдём в парк?',
        correct: { text: '¿Vamos al parque?', gloss: 'Пойдём в парк?' },
        wrong: [
          { text: '¿Está lejos el parque?', gloss: 'Парк далеко?' },
          { text: 'Voy al parque', gloss: 'Я иду в парк' },
        ],
        alt: [{
          task: 'А если пойдём в парк?',
          correct: { text: '¿Y si vamos al parque?', gloss: 'А если пойдём в парк?' },
          wrong: [
            { text: '¿Está lejos el parque?', gloss: 'Парк далеко?' },
            { text: 'Voy al parque', gloss: 'Я иду в парк' },
          ],
        }],
      },
      { who: 'partner', text: 'Vale. ¿A qué hora?', gloss: 'Хорошо. Во сколько?', alt: [{ text: 'Sí, vale. ¿Cuándo?', gloss: 'Да, хорошо. Когда?' }] },
      {
        who: 'me',
        task: 'В четыре часа.',
        correct: { text: 'A las cuatro', gloss: 'В четыре часа' },
        wrong: [
          { text: 'Son las cuatro', gloss: 'Сейчас четыре часа' },
          { text: 'Tengo cuatro años', gloss: 'Мне четыре года' },
        ],
        alt: [{
          task: 'В четыре часа дня.',
          correct: { text: 'A las cuatro de la tarde', gloss: 'В четыре часа дня' },
          wrong: [
            { text: 'Son las cuatro', gloss: 'Сейчас четыре часа' },
            { text: 'Tengo cuatro años', gloss: 'Мне четыре года' },
          ],
        }],
      },
      { who: 'partner', text: '¿Y dónde quedamos?', gloss: 'А где встретимся?', alt: [{ text: '¿Y dónde nos vemos?', gloss: 'А где увидимся?' }] },
      {
        who: 'me',
        task: 'Здесь, у входа.',
        correct: { text: 'Aquí, en la entrada', gloss: 'Здесь, у входа' },
        wrong: [
          { text: 'No sé dónde está', gloss: 'Не знаю, где это' },
          { text: 'Estoy en casa', gloss: 'Я дома' },
        ],
        alt: [{
          task: 'Здесь, у входа в парк.',
          correct: { text: 'Aquí, a la entrada del parque', gloss: 'Здесь, у входа в парк' },
          wrong: [
            { text: 'No sé dónde está', gloss: 'Не знаю, где это' },
            { text: 'Estoy en casa', gloss: 'Я дома' },
          ],
        }],
      },
      { who: 'partner', text: 'Perfecto. ¡Hasta las cuatro!', gloss: 'Отлично. До четырёх!', alt: [{ text: '¡Genial! ¡Hasta las cuatro!', gloss: 'Отлично! До четырёх!' }] },
      {
        who: 'me',
        task: 'До встречи!',
        correct: { text: '¡Hasta luego!', gloss: 'До встречи!' },
        wrong: [
          { text: '¡Buenas tardes!', gloss: 'Добрый день!' },
          { text: '¡De nada!', gloss: 'Не за что!' },
        ],
        alt: [{
          task: 'Увидимся!',
          correct: { text: '¡Nos vemos!', gloss: 'Увидимся!' },
          wrong: [
            { text: '¡Buenas tardes!', gloss: 'Добрый день!' },
            { text: '¡De nada!', gloss: 'Не за что!' },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-tiempo',
    title: 'О погоде',
    scene: 'Соседка спрашивает вас о погоде',
    partner: 'Соседка',
    level: 1,
    turns: [
      { who: 'partner', text: '¡Buenas tardes! ¿Qué tiempo hace hoy?', gloss: 'Добрый день! Какая сегодня погода?', alt: [{ text: '¡Buenas! ¿Cómo está el tiempo hoy?', gloss: 'Здравствуйте! Как сегодня погода?' }] },
      {
        who: 'me',
        task: 'Сегодня жарко.',
        correct: { text: 'Hoy hace calor', gloss: 'Сегодня жарко' },
        wrong: [
          { text: 'Hoy llueve', gloss: 'Сегодня идёт дождь' },
          { text: 'Hace frío', gloss: 'Холодно' },
        ],
        alt: [{
          task: 'Сегодня очень жарко.',
          correct: { text: 'Hoy hace mucho calor', gloss: 'Сегодня очень жарко' },
          wrong: [
            { text: 'Hoy llueve', gloss: 'Сегодня идёт дождь' },
            { text: 'Hace frío', gloss: 'Холодно' },
          ],
        }],
      },
      { who: 'partner', text: '¿Sí? ¡Aquí llueve mucho!', gloss: 'Правда? А здесь часто дождь!', alt: [{ text: '¿De verdad? ¡Aquí llueve muchísimo!', gloss: 'Правда? А здесь дождь идёт очень часто!' }] },
      {
        who: 'me',
        task: 'А в моей стране сейчас лето.',
        correct: { text: 'En mi país ahora es verano', gloss: 'В моей стране сейчас лето' },
        wrong: [
          { text: 'Mi país es verano', gloss: 'Моя страна — лето (так не говорят)' },
          { text: 'Tengo verano', gloss: 'У меня лето (так не говорят)' },
        ],
        alt: [{
          task: 'А в России сейчас лето.',
          correct: { text: 'En Rusia ahora es verano', gloss: 'В России сейчас лето' },
          wrong: [
            { text: 'Mi país es verano', gloss: 'Моя страна — лето (так не говорят)' },
            { text: 'Tengo verano', gloss: 'У меня лето (так не говорят)' },
          ],
        }],
      },
      { who: 'partner', text: '¡Qué bien! ¿Le gusta el verano?', gloss: 'Здорово! Вам нравится лето?', alt: [{ text: '¡Qué bien! ¿Y te gusta el verano?', gloss: 'Здорово! А тебе нравится лето?' }] },
      {
        who: 'me',
        task: 'Да, очень. Но мне не нравится дождь.',
        correct: { text: 'Sí, mucho. Pero no me gusta la lluvia', gloss: 'Да, очень. Но мне не нравится дождь' },
        wrong: [
          { text: 'Sí, mucho. Pero no llueve', gloss: 'Да, очень. Но дождя нет' },
          { text: 'No me gusta el verano', gloss: 'Мне не нравится лето' },
        ],
        alt: [{
          task: 'Да, нравится очень. А дождь — нет.',
          correct: { text: 'Sí, me gusta mucho. Pero la lluvia no', gloss: 'Да, нравится очень. А дождь — нет' },
          wrong: [
            { text: 'Sí, mucho. Pero no llueve', gloss: 'Да, очень. Но дождя нет' },
            { text: 'No me gusta el verano', gloss: 'Мне не нравится лето' },
          ],
        }],
      },
      { who: 'partner', text: '¡Jeje! ¡Hasta mañana!', gloss: 'Ха-ха! До завтра!', alt: [{ text: '¡Jeje! ¡Nos vemos mañana!', gloss: 'Ха-ха! Увидимся завтра!' }] },
      {
        who: 'me',
        task: 'До завтра!',
        correct: { text: '¡Hasta mañana!', gloss: 'До завтра!' },
        wrong: [
          { text: '¡Buenas tardes!', gloss: 'Добрый день!' },
          { text: '¡De nada!', gloss: 'Не за что!' },
        ],
        alt: [{
          task: 'Увидимся завтра!',
          correct: { text: '¡Nos vemos mañana!', gloss: 'Увидимся завтра!' },
          wrong: [
            { text: '¡Buenas tardes!', gloss: 'Добрый день!' },
            { text: '¡De nada!', gloss: 'Не за что!' },
          ],
        }],
      },
    ],
  },
  {
    id: 'd-invitacion',
    title: 'Приглашение в гости',
    scene: 'Соседка Элена приглашает вас на кофе',
    partner: 'Элена',
    level: 2,
    turns: [
      { who: 'partner', text: '¡Hola! ¿Le gusta el barrio?', gloss: 'Привет! Вам нравится район?', alt: [{ text: '¡Hola! ¿Cómo le parece el barrio?', gloss: 'Привет! Как вам район?' }] },
      {
        who: 'me',
        task: 'Да, очень. Люди здесь очень добрые.',
        correct: { text: 'Sí, mucho. La gente aquí es muy amable', gloss: 'Да, очень. Люди здесь очень добрые.' },
        wrong: [
          { text: 'Sí, el barrio es viejo', gloss: 'Да, район старый' },
          { text: 'No, no soy de aquí', gloss: 'Нет, я не отсюда' },
        ],
        alt: [{
          task: 'Да, очень нравится. Люди здесь очень добрые.',
          correct: {
            text: 'Sí, me gusta mucho. La gente aquí es muy amable',
            gloss: 'Да, нравится очень. Люди здесь очень добрые.',
          },
          wrong: [
            { text: 'Sí, el barrio es viejo', gloss: 'Да, район старый' },
            { text: 'No, no soy de aquí', gloss: 'Нет, я не отсюда' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'Me alegra. Oye, ¿quiere venir a mi casa a tomar café el sábado?',
        gloss: 'Рада слышать. Слушайте, не хотите прийти ко мне на кофе в субботу?',
        alt: [{
          text: 'Me alegra. Oye, ¿tiene planes el sábado? ¿Quiere tomar café en mi casa?',
          gloss: 'Рада слышать. Слушайте, у вас есть планы на субботу? Хотите кофе у меня дома?',
        }],
      },
      {
        who: 'me',
        task: 'С удовольствием! Во сколько?',
        correct: { text: '¡Con mucho gusto! ¿A qué hora?', gloss: 'С удовольствием! Во сколько?' },
        wrong: [
          { text: 'Sí, quiero café ahora', gloss: 'Да, я хочу кофе сейчас' },
          { text: 'El sábado es mi cumpleaños', gloss: 'В субботу мой день рождения' },
        ],
        alt: [{
          task: 'Спасибо, с радостью! Когда?',
          correct: { text: '¡Gracias, con gusto! ¿Cuándo?', gloss: 'Спасибо, с радостью! Когда?' },
          wrong: [
            { text: 'Sí, quiero café ahora', gloss: 'Да, я хочу кофе сейчас' },
            { text: 'El sábado es mi cumpleaños', gloss: 'В субботу мой день рождения' },
          ],
        }],
      },
      {
        who: 'partner',
        text: 'A las cinco de la tarde. Mi casa es la puerta verde.',
        gloss: 'В пять вечера. Мой дом — зелёная дверь.',
        alt: [{
          text: 'A las cinco de la tarde. Es la casa de la puerta verde.',
          gloss: 'В пять вечера. Дом с зелёной дверью.',
        }],
      },
      {
        who: 'me',
        task: 'Хорошо. Мне что-нибудь принести?',
        correct: { text: 'Vale. ¿Traigo algo?', gloss: 'Хорошо. Мне что-нибудь принести?' },
        wrong: [
          { text: '¿Dónde está el café?', gloss: 'Где кофе?' },
          { text: 'No puedo traer nada', gloss: 'Я не могу ничего принести' },
        ],
        alt: [{
          task: 'Хорошо. Принести что-нибудь с собой?',
          correct: { text: 'Vale. ¿Llevo algo?', gloss: 'Хорошо. Мне взять что-нибудь (с собой)?' },
          wrong: [
            { text: '¿Dónde está el café?', gloss: 'Где кофе?' },
            { text: 'No puedo traer nada', gloss: 'Я не могу ничего принести' },
          ],
        }],
      },
      { who: 'partner', text: 'Solo usted. ¡Hasta el sábado!', gloss: 'Только вас. До субботы!', alt: [{ text: 'Solo usted, nada más. ¡Nos vemos el sábado!', gloss: 'Только вас, ничего больше. Увидимся в субботу!' }] },
      {
        who: 'me',
        task: 'До субботы! Спасибо!',
        correct: { text: '¡Hasta el sábado! ¡Gracias!', gloss: 'До субботы! Спасибо!' },
        wrong: [
          { text: '¡Hasta mañana!', gloss: 'До завтра!' },
          { text: '¡Buenas noches!', gloss: 'Доброй ночи!' },
        ],
        alt: [{
          task: 'Увидимся в субботу! Спасибо большое!',
          correct: { text: '¡Nos vemos el sábado! ¡Muchas gracias!', gloss: 'Увидимся в субботу! Спасибо большое!' },
          wrong: [
            { text: '¡Hasta mañana!', gloss: 'До завтра!' },
            { text: '¡Buenas noches!', gloss: 'Доброй ночи!' },
          ],
        }],
      },
    ],
  },
]

/** Найти диалог по идентификатору (deep-link ?d=id) */
export function getDialogue(id: string): Dialogue | undefined {
  return DIALOGUES.find((d) => d.id === id)
}

/** Число реплик диалога (для карточки в списке) */
export function dialogueTurnCount(d: Dialogue): number {
  return d.turns.length
}
