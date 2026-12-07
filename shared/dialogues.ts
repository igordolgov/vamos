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
      { who: 'partner', text: '¡Buenas tardes! ¿Tiene una reservación?', gloss: 'Добрый день! У вас есть бронь?', alt: [{ text: '¡Buenas tardes! ¿Tiene reserva?', gloss: 'Добрый день! У вас есть бронь?' }] },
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
          correct: { text: 'Gracias. ¿Está incluido el desayuno?', gloss: 'Спасибо. Завтрак включён?' },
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
      { who: 'partner', text: '¡Buenas! ¿A dónde viaja?', gloss: 'Здравствуйте! Куда едете?', alt: [{ text: '¡Buenas! ¿A dónde va?', gloss: 'Здравствуйте! Куда едете?' }] },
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
      { who: 'partner', text: 'De nada. ¡Buenas noches!', gloss: 'Не за что. Доброй ночи!', alt: [{ text: 'De nada. ¡Que tenga buenas noches!', gloss: 'Не за что. Доброй ночи!' }] },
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
