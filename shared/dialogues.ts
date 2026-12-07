// ============================================================
// shared/dialogues.ts — мини-диалоги (Волна 3).
//
// Короткие кураторские разговоры: партнёр говорит по-испански
// (реплика + русский перевод), учащийся отвечает, выбирая
// испанскую фразу из трёх вариантов. Задача каждого хода —
// русское предложение («что нужно сказать»), верный вариант —
// его испанское выражение, отвлекающие — правильный испанский,
// но не в тему/не тот смысл (учат читать варианты вдумчиво).
//
// Словарь — из первых уроков курса (приветствия, кафе, дорога,
// покупки, погода), грамматика A1. Контент русскоязычный:
// диалоги — материал учащегося (русский UI), в переводчике
// интерфейса ES перевод реплик скрыт не будет — осознанный
// компромисс v1.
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
}

/** Ход учащегося: что сказать (по-русски) и варианты ответа */
export interface DialogueMeTurn {
  who: 'me'
  /** Задание: предложение, которое нужно выразить по-испански */
  task: string
  correct: DialogueOption
  /** Отвлекающие варианты — ровно два (итого 3 кнопки) */
  wrong: DialogueOption[]
}

export type DialogueTurn = DialoguePartnerTurn | DialogueMeTurn

export interface Dialogue {
  id: string
  title: string
  /** Сценка: где происходит разговор и с кем */
  scene: string
  turns: DialogueTurn[]
}

export const DIALOGUES: Dialogue[] = [
  {
    id: 'd-hola',
    title: 'Знакомство',
    scene: 'Вы встретили Марию в парке',
    turns: [
      { who: 'partner', text: '¡Hola! ¿Qué tal?', gloss: 'Привет! Как дела?' },
      {
        who: 'me',
        task: 'Хорошо, спасибо. А у тебя?',
        correct: { text: 'Bien, gracias. ¿Y tú?', gloss: 'Хорошо, спасибо. А у тебя?' },
        wrong: [
          { text: 'Soy de México', gloss: 'Я из Мексики' },
          { text: 'Tengo dos hermanos', gloss: 'У меня два брата' },
        ],
      },
      { who: 'partner', text: 'Muy bien. ¿Cómo te llamas?', gloss: 'Отлично. Как тебя зовут?' },
      {
        who: 'me',
        task: 'Меня зовут Ана.',
        correct: { text: 'Me llamo Ana', gloss: 'Меня зовут Ана' },
        wrong: [
          { text: 'Tengo veinte años', gloss: 'Мне двадцать лет' },
          { text: 'Ella se llama Ana', gloss: 'Её зовут Ана' },
        ],
      },
      { who: 'partner', text: 'Mucho gusto, Ana. Soy María.', gloss: 'Очень приятно, Ана. Я Мария.' },
      {
        who: 'me',
        task: 'Взаимно (тоже приятно).',
        correct: { text: 'Igualmente', gloss: 'Взаимно' },
        wrong: [
          { text: 'De nada', gloss: 'Не за что' },
          { text: 'Perdón', gloss: 'Извините' },
        ],
      },
      { who: 'partner', text: '¿De dónde eres?', gloss: 'Откуда ты?' },
      {
        who: 'me',
        task: 'Я из России.',
        correct: { text: 'Soy de Rusia', gloss: 'Я из России' },
        wrong: [
          { text: 'Voy a Rusia', gloss: 'Я еду в Россию' },
          { text: 'Hablo ruso', gloss: 'Я говорю по-русски' },
        ],
      },
      { who: 'partner', text: '¡Qué bonito! ¡Hasta luego, Ana!', gloss: 'Как здорово! До встречи, Ана!' },
      {
        who: 'me',
        task: 'До встречи!',
        correct: { text: '¡Hasta luego!', gloss: 'До встречи!' },
        wrong: [
          { text: '¡Buenas noches!', gloss: 'Доброй ночи!' },
          { text: '¡Mucho gusto!', gloss: 'Очень приятно!' },
        ],
      },
    ],
  },
  {
    id: 'd-cafe',
    title: 'В кафе',
    scene: 'Вы заказываете кофе у официанта',
    turns: [
      { who: 'partner', text: '¡Buenos días! ¿Qué desea?', gloss: 'Добрый день! Что желаете?' },
      {
        who: 'me',
        task: 'Кофе с молоком, пожалуйста.',
        correct: { text: 'Un café con leche, por favor', gloss: 'Кофе с молоком, пожалуйста' },
        wrong: [
          { text: 'Un café sin leche', gloss: 'Кофе без молока' },
          { text: 'Quiero comer un pan', gloss: 'Я хочу съесть хлеб' },
        ],
      },
      { who: 'partner', text: '¿Algo más?', gloss: 'Что-нибудь ещё?' },
      {
        who: 'me',
        task: 'Тостаду. Сколько это стоит?',
        correct: { text: 'Una tostada. ¿Cuánto cuesta?', gloss: 'Тостада. Сколько это стоит?' },
        wrong: [
          { text: 'Una mesa cerca de la ventana', gloss: 'Столик у окна' },
          { text: 'No, gracias', gloss: 'Нет, спасибо' },
        ],
      },
      { who: 'partner', text: 'La tostada son cinco pesos.', gloss: 'Тостада — пять песо.' },
      {
        who: 'me',
        task: 'Хорошо. И воду, пожалуйста.',
        correct: { text: 'Vale. Y agua, por favor', gloss: 'Хорошо. И воду, пожалуйста' },
        wrong: [
          { text: 'Vale. Y agua está fría', gloss: 'Хорошо. И вода холодная' },
          { text: 'No quiero agua', gloss: 'Я не хочу воду' },
        ],
      },
      { who: 'partner', text: 'Ahora mismo. ¡Buen provecho!', gloss: 'Сейчас принесу. Приятного аппетита!' },
      {
        who: 'me',
        task: 'Спасибо!',
        correct: { text: '¡Gracias!', gloss: 'Спасибо!' },
        wrong: [
          { text: '¡Perdón!', gloss: 'Извините!' },
          { text: '¡Salud!', gloss: 'Будь здоров! (за чихание или тост)' },
        ],
      },
    ],
  },
  {
    id: 'd-calle',
    title: 'Как пройти',
    scene: 'Вы ищете рынок в незнакомом городе и обращаетесь к прохожему',
    turns: [
      { who: 'partner', text: '¡Buenas! ¿Necesita ayuda?', gloss: 'Здравствуйте! Вам нужна помощь?' },
      {
        who: 'me',
        task: 'Да. Где рынок?',
        correct: { text: 'Sí. ¿Dónde está el mercado?', gloss: 'Да. Где рынок?' },
        wrong: [
          { text: 'Sí. ¿Dónde está el baño?', gloss: 'Да. Где туалет?' },
          { text: 'No, soy turista', gloss: 'Нет, я турист' },
        ],
      },
      { who: 'partner', text: 'El mercado está cerca. Todo recto y a la derecha.', gloss: 'Рынок близко. Всё прямо и потом направо.' },
      {
        who: 'me',
        task: 'А аптека далеко?',
        correct: { text: '¿Y la farmacia, está lejos?', gloss: 'А аптека далеко?' },
        wrong: [
          { text: '¿La farmacia es grande?', gloss: 'Аптека большая?' },
          { text: '¿La farmacia está abierta?', gloss: 'Аптека открыта?' },
        ],
      },
      { who: 'partner', text: 'No, cinco minutos a pie.', gloss: 'Нет, пять минут пешком.' },
      {
        who: 'me',
        task: 'Большое спасибо!',
        correct: { text: 'Muchas gracias', gloss: 'Большое спасибо' },
        wrong: [
          { text: 'De nada', gloss: 'Не за что' },
          { text: 'Lo siento', gloss: 'Мне жаль' },
        ],
      },
      { who: 'partner', text: '¡De nada! ¡Buen día!', gloss: 'Не за что! Хорошего дня!' },
      {
        who: 'me',
        task: 'И вам хорошего дня!',
        correct: { text: '¡Igualmente!', gloss: 'И вам того же!' },
        wrong: [
          { text: '¡Buen provecho!', gloss: 'Приятного аппетита!' },
          { text: '¡Perdón!', gloss: 'Извините!' },
        ],
      },
    ],
  },
  {
    id: 'd-tienda',
    title: 'На рынке',
    scene: 'Вы покупаете фрукты у продавца',
    turns: [
      { who: 'partner', text: '¡Hola! ¿Qué quiere?', gloss: 'Здравствуйте! Что хотите?' },
      {
        who: 'me',
        task: 'Я хочу манго, пожалуйста.',
        correct: { text: 'Quiero mangos, por favor', gloss: 'Я хочу манго, пожалуйста' },
        wrong: [
          { text: 'Quiero ir al mercado', gloss: 'Я хочу на рынок' },
          { text: 'Tengo un mango', gloss: 'У меня есть манго' },
        ],
      },
      { who: 'partner', text: '¿Cuántos mangos?', gloss: 'Сколько манго?' },
      {
        who: 'me',
        task: 'Четыре. Сколько они стоят?',
        correct: { text: 'Cuatro. ¿Cuánto cuestan?', gloss: 'Четыре. Сколько они стоят?' },
        wrong: [
          { text: 'Cuatro. ¿Cuántos tiene?', gloss: 'Четыре. Сколько у вас их?' },
          { text: 'Tres. ¿Cómo está usted?', gloss: 'Три. Как вы себя чувствуете?' },
        ],
      },
      { who: 'partner', text: 'Son diez pesos.', gloss: 'Десять песо.' },
      {
        who: 'me',
        task: 'Хорошо. И хлеб, пожалуйста.',
        correct: { text: 'Vale. Y pan, por favor', gloss: 'Хорошо. И хлеб, пожалуйста' },
        wrong: [
          { text: 'Vale. El pan está aquí', gloss: 'Хорошо. Хлеб здесь' },
          { text: 'No quiero pan', gloss: 'Я не хочу хлеб' },
        ],
      },
      { who: 'partner', text: '¿Algo más?', gloss: 'Что-нибудь ещё?' },
      {
        who: 'me',
        task: 'Нет, это всё. Спасибо!',
        correct: { text: 'No, esto es todo. ¡Gracias!', gloss: 'Нет, это всё. Спасибо!' },
        wrong: [
          { text: 'Sí, quiero más', gloss: 'Да, я хочу ещё' },
          { text: '¿Dónde está?', gloss: 'Где это?' },
        ],
      },
    ],
  },
  {
    id: 'd-quedar',
    title: 'Договорились',
    scene: 'Вы договариваетесь с Педро о прогулке',
    turns: [
      { who: 'partner', text: '¡Hola, Ana! ¿Qué hacemos hoy?', gloss: 'Привет, Ана! Чем займёмся сегодня?' },
      {
        who: 'me',
        task: 'Пойдём в парк?',
        correct: { text: '¿Vamos al parque?', gloss: 'Пойдём в парк?' },
        wrong: [
          { text: '¿Está lejos el parque?', gloss: 'Парк далеко?' },
          { text: 'Voy al parque', gloss: 'Я иду в парк' },
        ],
      },
      { who: 'partner', text: 'Vale. ¿A qué hora?', gloss: 'Хорошо. Во сколько?' },
      {
        who: 'me',
        task: 'В четыре часа.',
        correct: { text: 'A las cuatro', gloss: 'В четыре часа' },
        wrong: [
          { text: 'Son las cuatro', gloss: 'Сейчас четыре часа' },
          { text: 'Tengo cuatro años', gloss: 'Мне четыре года' },
        ],
      },
      { who: 'partner', text: '¿Y dónde quedamos?', gloss: 'А где встретимся?' },
      {
        who: 'me',
        task: 'Здесь, у входа.',
        correct: { text: 'Aquí, en la entrada', gloss: 'Здесь, у входа' },
        wrong: [
          { text: 'No sé dónde está', gloss: 'Не знаю, где это' },
          { text: 'Estoy en casa', gloss: 'Я дома' },
        ],
      },
      { who: 'partner', text: 'Perfecto. ¡Hasta las cuatro!', gloss: 'Отлично. До четырёх!' },
      {
        who: 'me',
        task: 'До встречи!',
        correct: { text: '¡Hasta luego!', gloss: 'До встречи!' },
        wrong: [
          { text: '¡Buenas tardes!', gloss: 'Добрый день!' },
          { text: '¡De nada!', gloss: 'Не за что!' },
        ],
      },
    ],
  },
  {
    id: 'd-tiempo',
    title: 'О погоде',
    scene: 'Соседка спрашивает вас о погоде',
    turns: [
      { who: 'partner', text: '¡Buenas tardes! ¿Qué tiempo hace hoy?', gloss: 'Добрый день! Какая сегодня погода?' },
      {
        who: 'me',
        task: 'Сегодня жарко.',
        correct: { text: 'Hoy hace calor', gloss: 'Сегодня жарко' },
        wrong: [
          { text: 'Hoy llueve', gloss: 'Сегодня идёт дождь' },
          { text: 'Hace frío', gloss: 'Холодно' },
        ],
      },
      { who: 'partner', text: '¿Sí? ¡Aquí llueve mucho!', gloss: 'Правда? А здесь часто дождь!' },
      {
        who: 'me',
        task: 'А в моей стране сейчас лето.',
        correct: { text: 'En mi país ahora es verano', gloss: 'В моей стране сейчас лето' },
        wrong: [
          { text: 'Mi país es verano', gloss: 'Моя страна — лето (так не говорят)' },
          { text: 'Tengo verano', gloss: 'У меня лето (так не говорят)' },
        ],
      },
      { who: 'partner', text: '¡Qué bien! ¿Le gusta el verano?', gloss: 'Здорово! Вам нравится лето?' },
      {
        who: 'me',
        task: 'Да, очень. Но мне не нравится дождь.',
        correct: { text: 'Sí, mucho. Pero no me gusta la lluvia', gloss: 'Да, очень. Но мне не нравится дождь' },
        wrong: [
          { text: 'Sí, mucho. Pero no llueve', gloss: 'Да, очень. Но дождя нет' },
          { text: 'No me gusta el verano', gloss: 'Мне не нравится лето' },
        ],
      },
      { who: 'partner', text: '¡Jeje! ¡Hasta mañana!', gloss: 'Ха-ха! До завтра!' },
      {
        who: 'me',
        task: 'До завтра!',
        correct: { text: '¡Hasta mañana!', gloss: 'До завтра!' },
        wrong: [
          { text: '¡Buenas tardes!', gloss: 'Добрый день!' },
          { text: '¡De nada!', gloss: 'Не за что!' },
        ],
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
