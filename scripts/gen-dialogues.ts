// ============================================================
// Генератор 12 диалогов выживания (P4) для vamos и davai.
// Данные: 12 сцен × ходы; для каждого хода — базовый и
// альтернативный вариант (запрос теста: alt у КАЖДОЙ реплики).
// vamos: партнёр говорит по-испански (gloss RU), учащийся отвечает
// испанскими фразами. davai: партнёр по-русски (gloss ES), учащийся
// отвечает русскими фразами (gloss — испанский перевод).
// Запуск: bun run scripts/gen-dialogues.ts
// ============================================================

/** Ход партнёра: базовая реплика + альтернатива */
interface P { es: string; ru: string; esAlt: string; ruAlt: string }
/** Ход учащегося: задание + верный ответ + 2 отвлекающих + альтернатива */
interface M {
  task: string; cEs: string; cRu: string
  w1Es: string; w1Ru: string; w2Es: string; w2Ru: string
  taskAlt: string; cEsAlt: string; cRuAlt: string
  w1EsAlt: string; w1RuAlt: string; w2EsAlt: string; w2RuAlt: string
}
interface D { id: string; title: string; scene: string; partner: string; level: number; turns: Array<{ kind: 'p' } & P | { kind: 'm' } & M> }

const p = (es: string, ru: string, esAlt: string, ruAlt: string) => ({ kind: 'p' as const, es, ru, esAlt, ruAlt })
const m = (
  task: string, cEs: string, cRu: string, w1Es: string, w1Ru: string, w2Es: string, w2Ru: string,
  taskAlt: string, cEsAlt: string, cRuAlt: string, w1EsAlt: string, w1RuAlt: string, w2EsAlt: string, w2RuAlt: string,
) => ({ kind: 'm' as const, task, cEs, cRu, w1Es, w1Ru, w2Es, w2Ru, taskAlt, cEsAlt, cRuAlt, w1EsAlt, w1RuAlt, w2EsAlt, w2RuAlt })

const DIALOGUES_NEW: D[] = [
  {
    id: 'taxi-telefono', title: 'Такси по телефону', scene: 'Вы заказываете такси по телефону', partner: 'Диспетчер', level: 2,
    turns: [
      p('¿Dígame?', 'Алло, слушаю?', '¿Sí, buenas?', 'Да, слушаю?'),
      m('Добрый день! Мне нужно такси.', 'Buenas tardes. Necesito un taxi', 'Добрый день. Мне нужно такси', 'Quiero un menú', 'Я хочу комплексный обед', '¿Dónde está el taxi?', 'Где такси?',
        'Добрый день! Вызовите мне такси.', 'Buenas tardes. ¿Me pide un taxi?', 'Добрый день. Вызовите мне такси?', 'Quiero comer', 'Я хочу есть', '¿Hay un taxi aquí?', 'Здесь есть такси?'),
      p('Sí, ¿para dónde?', 'Да, куда вам?', '¿Y hacia dónde?', 'А в какую сторону?'),
      m('В аэропорт, пожалуйста.', 'Al aeropuerto, por favor', 'В аэропорт, пожалуйста', 'Del aeropuerto, por favor', 'Из аэропорта, пожалуйста', 'En el aeropuerto, por favor', 'В аэропорту, пожалуйста',
        'Пожалуйста, в аэропорт.', 'Quiero ir al aeropuerto, por favor', 'Я хочу в аэропорт, пожалуйста', 'Desde el aeropuerto', 'От аэропорта', 'Sobre el aeropuerto', 'Про аэропорт'),
      p('¿A qué hora?', 'На который час?', '¿Y la hora?', 'А время?'),
      m('В семь утра.', 'A las siete de la mañana', 'В семь утра', 'Son las siete de la mañana', 'Сейчас семь утра', 'La mañana de las siete', 'Утро семи часов',
        'К семи утра.', 'Para las siete de la mañana', 'К семи утра', 'Las siete en la mañana ahora', 'Семь утра сейчас', 'Siete mañanas', 'Семь утр'),
      p('Perfecto. ¿Su nombre y dirección?', 'Отлично. Ваше имя и адрес?', 'De acuerdo. ¿Su nombre y dónde vive?', 'Хорошо. Ваше имя и где вы живёте?'),
      m('Меня зовут Ана, и вот мой адрес.', 'Me llamo Ana y esta es mi dirección', 'Меня зовут Ана, и вот мой адрес', 'Ella se llama Ana', 'Её зовут Ана', 'Tengo una dirección nueva', 'У меня новый адрес',
        'Я Ана. Мой адрес такой.', 'Soy Ana y mi dirección es esta', 'Я Ана, и мой адрес такой', 'Ana se llama ella', 'Ана — её зовут', 'Mi casa está nueva', 'Мой дом новый'),
      p('El taxi llega en diez minutos', 'Такси будет через десять минут', 'El carro viene en diez minutos', 'Машина едет через десять минут'),
      m('Спасибо большое!', 'Muchas gracias', 'Большое спасибо', 'Por favor', 'Пожалуйста', 'Buen provecho', 'Приятного аппетита',
        'Спасибо вам большое!', 'Muchísimas gracias', 'Огромное спасибо', 'Perdón', 'Извините', 'De nada', 'Не за что'),
    ],
  },
  {
    id: 'hotel-telefono', title: 'Номер по телефону', scene: 'Вы бронируете комнату в отеле по телефону', partner: 'Hotel Vista Mar', level: 2,
    turns: [
      p('Hotel Vista Mar, buenas tardes', 'Отель «Виста Мар», добрый день', 'Buenas tardes, hotel Vista Mar', 'Добрый день, отель «Виста Мар»'),
      m('Добрый день! У вас есть свободные номера?', 'Buenas tardes. ¿Tienen habitaciones libres?', 'Добрый день. У вас есть свободные номера?', '¿La habitación es libre?', 'Номер свободный?', '¿Hay mucha gente en el hotel?', 'В отеле много людей?',
        'Здравствуйте! Есть ли у вас номера на сегодня?', 'Buenas tardes. ¿Tienen cuartos para hoy?', 'Добрый день. У вас есть комнаты на сегодня?', '¿El cuarto es de ustedes?', 'Комната — ваша?', '¿Cuánta gente tiene el cuarto?', 'Сколько людей в комнате?'),
      p('Sí, tenemos habitaciones para dos personas', 'Да, у нас есть номера на двоих', 'Sí, hay cuartos para dos personas', 'Да, есть комнаты на двоих'),
      m('Сколько стоит одна ночь?', '¿Cuánto cuesta una noche?', 'Сколько стоит одна ночь?', '¿Cuántas noches cuesta?', 'Сколько ночей стоит?', '¿Cuánto tiempo es una noche?', 'Сколько времени — одна ночь?',
        'А цена за ночь?', '¿Y el precio por noche?', 'А цена за ночь?', '¿Cuántas noches son?', 'Сколько это ночей?', '¿La noche es larga?', 'Ночь длинная?'),
      p('Treinta y cinco dólares la noche, con desayuno', 'Тридцать пять долларов за ночь, с завтраком', 'Son treinta y cinco con desayuno', 'Тридцать пять с завтраком'),
      m('Хорошо. Я хочу номер на два дня.', 'Bien. Quiero una habitación para dos días', 'Хорошо. Я хочу номер на два дня', 'Bien. Quiero dos habitaciones por un día', 'Хорошо. Я хочу два номера на один день', 'Bien. Quiero un menú para dos', 'Хорошо. Я хочу два комплексных обеда',
        'Отлично, беру номер на два дня.', 'Perfecto. Tomo la habitación por dos días', 'Отлично. Беру номер на два дня', 'Perfecto, dos toman la habitación', 'Отлично, двое берут номер', 'Perfecto, quiero dos menús por día', 'Отлично, хочу два обеда за день'),
      p('¿Su nombre, por favor?', 'Ваше имя, пожалуйста?', '¿Y su nombre?', 'А ваше имя?'),
      m('Меня зовут Игорь, с сегодняшнего дня.', 'Me llamo Igor, desde hoy', 'Меня зовут Игорь, с сегодняшнего дня', 'Se llama Igor desde hoy', 'Его зовут Игорь с сегодняшнего дня', 'Igor está hasta hoy', 'Игорь здесь до сегодняшнего дня',
        'Моё имя — Игорь, начиная с сегодняшнего дня.', 'Mi nombre es Igor, desde hoy', 'Моё имя — Игорь, с сегодняшнего дня', 'Igor se llama su amigo', 'Игорь — зовут его друга', 'Hoy está Igor nuevo', 'Сегодня Игорь новый'),
      p('Perfecto, señor. Le esperamos', 'Отлично, сеньор. Ждём вас', 'De acuerdo, señor. Lo esperamos', 'Хорошо, сеньор. Будем вас ждать'),
      m('До вечера!', '¡Hasta la tarde!', 'До вечера!', '¡Buenas noches!', 'Доброй ночи!', '¡De nada!', 'Не за что',
        'Увидимся вечером!', '¡Nos vemos en la tarde!', 'Увидимся вечером!', '¡Buenas noches ahora!', 'Доброй ночи сейчас!', '¡Nada de tarde!', 'Никакого вечера!'),
    ],
  },
  {
    id: 'taxi-precio', title: 'Сколько до центра?', scene: 'Вы садитесь в такси и спрашиваете цену', partner: 'Хосе', level: 2,
    turns: [
      p('¿Taxi? Suba, señor', 'Такси? Садитесь, сеньор', '¿A dónde va? Suba', 'Куда едете? Садитесь'),
      m('Добрый день! До центра, пожалуйста.', 'Buenas. Al centro, por favor', 'Добрый день. До центра, пожалуйста', 'Buenas. Del centro, por favor', 'Добрый день. Из центра, пожалуйста', 'Buenas. En el centro, por favor', 'Добрый день. В центре, пожалуйста',
        'Здравствуйте! В центр города, пожалуйста.', 'Buenas. Al centro de la ciudad, por favor', 'Добрый день. В центр города, пожалуйста', 'Buenas, desde el centro', 'Добрый день, из центра', 'Buenas, la ciudad en el centro', 'Добрый день, город в центре'),
      p('¿A dónde exactamente?', 'Куда точно?', '¿Y exactamente?', 'А точно куда?'),
      m('К главной площади.', 'A la plaza principal', 'К главной площади', 'En la plaza principal', 'На главной площади', 'De la plaza principal', 'От главной площади',
        'На главную площадь города.', 'A la plaza principal de la ciudad', 'На главную площадь города', 'La plaza está principal', 'Площадь главная', 'De la ciudad a la plaza', 'От города к площади'),
      p('Son diez pesos', 'Десять песо', 'Diez pesos, señor', 'Десять песо, сеньор'),
      m('А сколько это в долларах?', '¿Y cuánto es en dólares?', 'А сколько это в долларах?', 'Tengo diez dólares', 'У меня есть десять долларов', '¿Dónde cambia dinero?', 'Где он меняет деньги?',
        'А в долларах сколько будет?', '¿Y cuánto sería en dólares?', 'А в долларах сколько было бы?', 'Tengo dólares solos', 'У меня только доллары', '¿Dónde está el cambio?', 'Где обмен?'),
      p('Ocho dólares, más o menos', 'Восемь долларов, примерно', 'Como ocho dólares', 'Около восьми долларов'),
      m('Хорошо, поехали.', 'Bien, vamos', 'Хорошо, поехали', 'Bueno, no vamos', 'Ладно, не поедем', 'Ya estamos aquí', 'Мы уже здесь',
        'Ладно, едем.', 'Vale, vamos', 'Ладно, едем', 'Vale, no vamos juntos', 'Ладно, не едем вместе', 'Ya llegamos todos', 'Мы все уже приехали'),
      p('Vale. Póngase el cinturón', 'Хорошо. Пристегнитесь', 'Bien. El cinturón, por favor', 'Хорошо. Ремень, пожалуйста'),
      m('Да, конечно.', 'Sí, claro', 'Да, конечно', 'No, gracias', 'Нет, спасибо', 'Tal vez mañana', 'Может быть, завтра',
        'Конечно, сейчас.', 'Claro, ahora mismo', 'Конечно, сейчас же', 'Gracias por nada', 'Спасибо за ничего', 'Mañana tal vez sí', 'Завтра может быть да'),
    ],
  },
  {
    id: 'taxi-dir', title: 'Не по адресу', scene: 'Вы объясняете таксистке дорогу', partner: 'Марта', level: 2,
    turns: [
      p('Buenas tardes. ¿Su dirección?', 'Добрый день. Ваш адрес?', 'Buenas tardes. ¿A dónde le llevo?', 'Добрый день. Куда вас везти?'),
      m('Улица Марти, номер двадцать.', 'Calle Martí, número veinte', 'Улица Марти, номер двадцать', 'Calle veinte, número Martí', 'Улица двадцать, номер Марти', 'Veinte calles de Martí', 'Двадцать улиц от Марти',
        'Мне нужен дом двадцать по улице Марти.', 'Necesito la casa veinte de la calle Martí', 'Мне нужен дом двадцать по улице Марти', 'Necesito veinte casas de Martí', 'Мне нужны двадцать дома Марти', 'Martí necesita mi casa veinte', 'Марти нужен мой дом двадцать'),
      p('Mmm, no conozco esa calle. ¿Está cerca del parque?', 'Мм, я не знаю такую улицу. Это рядом с парком?', 'No sé dónde está. ¿Cerca del parque?', 'Не знаю, где это. Рядом с парком?'),
      m('Да, рядом с рынком.', 'Sí, cerca del mercado', 'Да, рядом с рынком', 'No, lejos del mercado', 'Нет, далеко от рынка', 'Sí, dentro del mercado', 'Да, внутри рынка',
        'Да, совсем рядом с рынком.', 'Sí, muy cerca del mercado', 'Да, очень рядом с рынком', 'No, el mercado está lejos', 'Нет, рынок далеко', 'Sí, el mercado está dentro', 'Да, рынок внутри'),
      p('Ah, ya sé. Vamos por esta calle', 'А, понял. Поедем по этой улице', 'Ah, claro. Tomamos esta calle', 'А, ясно. Поедем по этой улице'),
      m('Едьте прямо и поверните направо.', 'Siga recto y gire a la derecha', 'Идите прямо и поверните направо', 'Siga recto y gire a la izquierda', 'Идите прямо и поверните налево', 'Venga derecha y siga el recto', 'Идите направо и следуйте прямому',
        'Прямо, потом направо.', 'Recto y después a la derecha', 'Прямо и потом направо', 'Después recto y la izquierda', 'Потом прямо и налево', 'La derecha sigue el recto', 'Правая следует прямому'),
      p('¿Aquí?', 'Здесь?', '¿Es por aquí?', 'Здесь поворот?'),
      m('Нет, здесь нет. Ещё немного.', 'No, aquí no. Un poco más', 'Нет, не здесь. Ещё немного', 'Sí, aquí es', 'Да, здесь', 'No más aquí', 'Больше нигде',
        'Не совсем, ещё чуть-чуть.', 'Todavía no. Un poquito más', 'Ещё нет. Ещё чуть-чуть', 'Sí, ya está aquí', 'Да, он уже здесь', 'Nada más de esto', 'Только это'),
      p('Esta casa, ¿verdad?', 'Этот дом, да?', '¿Es esta la casa?', 'Это тот дом?'),
      m('Да, это мой дом. Спасибо!', 'Sí, esta es mi casa. ¡Gracias!', 'Да, это мой дом. Спасибо!', 'No, es mi casa', 'Нет, это мой дом', 'Sí, es su casa', 'Да, это ваш дом',
        'Да, она самая. Спасибо большое!', 'Sí, es esa. ¡Muchas gracias!', 'Да, именно она. Большое спасибо!', 'No, esa es suya', 'Нет, та — ваша', 'Sí, gracias por nada', 'Да, спасибо за ничего'),
    ],
  },
  {
    id: 'farmacia-cabeza', title: 'Что-то от головы', scene: 'Вы в аптеке: болит голова', partner: 'Аптека «Сентраль»', level: 2,
    turns: [
      p('Buenas tardes, ¿en qué le puedo ayudar?', 'Добрый день, чем могу помочь?', 'Buenas tardes. ¿Qué necesita?', 'Добрый день. Что вам нужно?'),
      m('У меня болит голова.', 'Me duele la cabeza', 'У меня болит голова', 'Duele mi cabeza', 'Болит мой голова', 'Me duele el estómago', 'У меня болит живот',
        'Голова болит с утра.', 'La cabeza me duele desde la mañana', 'Голова у меня болит с утра', 'El estómago me duele hoy', 'Живот у меня болит сегодня', 'Duele la cabeza a él', 'Болит голова у него'),
      p('¿Desde cuándo?', 'Как давно?', '¿Y desde cuándo le duele?', 'А с каких пор болит?'),
      m('С сегодняшнего утра.', 'Desde esta mañana', 'С сегодняшнего утра', 'Por la mañana', 'Утром (вообще)', 'Cada mañana', 'Каждое утро',
        'Уже с этого утра.', 'Ya desde esta mañana', 'Уже с этого самого утра', 'Todas las mañanas ahora', 'Все утра сейчас', 'La mañana desde hoy', 'Утро с сегодня'),
      p('¿Tiene fiebre?', 'У вас есть температура?', '¿Y fiebre?', 'А температура?'),
      m('Нет, только голова.', 'No, solo la cabeza', 'Нет, только голова', 'Sí, tengo mucho', 'Да, у меня много', 'No tengo nada de fiebre alta', 'У меня нет ничего высокой температуры',
        'Нет, температура нормальная.', 'No, no tengo fiebre', 'Нет, у меня нет температуры', 'Sí, mucho calor ahora', 'Да, много жары сейчас', 'La cabeza está normal', 'Голова нормальная'),
      p('Le doy estas pastillas. Una cada ocho horas', 'Я даю вам эти таблетки. По одной каждые восемь часов', 'Tome estas pastillas: una cada ocho horas', 'Принимайте эти таблетки: по одной каждые восемь часов'),
      m('Понял. С едой или без?', 'Entiendo. ¿Con comida o sin comida?', 'Понял. С едой или без еды?', '¿Tiene comida?', 'У вас есть еда?', '¿Hay comida en la farmacia?', 'В аптеке есть еда?',
        'Ясно. А до еды или после?', 'Claro. ¿Antes o después de comer?', 'Ясно. До или после еды?', '¿Usted tiene la comida?', 'У вас есть еда?', '¿La comida es de farmacia?', 'Еда — из аптеки?'),
      p('Después de comer', 'После еды', 'Después de la comida', 'После еды (обеда)'),
      m('Спасибо, доктор.', 'Gracias, doctor', 'Спасибо, доктор', 'Por favor, doctor', 'Пожалуйста, доктор', 'De nada, doctor', 'Не за что, доктор',
        'Большое спасибо за помощь.', 'Muchas gracias por la ayuda', 'Большое спасибо за помощь', 'Por favor con ayuda', 'Пожалуйста с помощью', 'La ayuda es de nada', 'Помощь — из ничего'),
    ],
  },
  {
    id: 'farmacia-receta', title: 'По рецепту', scene: 'Вы покупаете лекарство по рецепту врача', partner: 'Аптекарь', level: 3,
    turns: [
      p('Buenas, ¿qué necesita?', 'Добрый день, что вам нужно?', 'Buenas tardes. ¿Le ayudo?', 'Добрый день. Помочь вам?'),
      m('У меня есть рецепт от врача.', 'Tengo una receta del médico', 'У меня есть рецепт от врача', 'Tengo un médico de receta', 'У меня есть врач из рецепта', 'El médico tiene mi receta nueva', 'У врача есть мой новый рецепт',
        'Вот мой рецепт от доктора.', 'Aquí tengo la receta del doctor', 'Вот у меня рецепт от доктора', 'El doctor tiene aquí su receta', 'У доктора здесь его рецепт', 'Tengo un doctor sin receta', 'У меня есть доктор без рецепта'),
      p('Vamos a ver… Es antibiótico. ¿Es alérgico a algo?', 'Смотрим… Это антибиотик. У вас есть аллергия на что-нибудь?', 'A ver… antibiótico. ¿Tiene alguna alergia?', 'Так… антибиотик. У вас есть аллергия?'),
      m('Не думаю. Я не помню.', 'No creo. No recuerdo', 'Не думаю. Я не помню', 'Sí, recuerdo bien', 'Да, я хорошо помню', 'No sé nada de alergia', 'Я не знаю ничего об аллергии',
        'Вроде нет, но не уверен.', 'Creo que no, pero no estoy seguro', 'Кажется нет, но я не уверен', 'Creo que sí, estoy seguro', 'Кажется да, я уверен', 'La alergia no sé nada', 'Про аллергию не знаю ничего'),
      p('Si es alérgico, no lo puede tomar', 'Если у вас аллергия, нельзя его принимать', 'Con alergia no se puede tomar', 'С аллергией нельзя принимать'),
      m('Тогда позвоню врачу.', 'Entonces llamo al médico', 'Тогда я позвоню врачу', 'Entonces el médico llama a mí', 'Тогда врач звонит мне', 'Llamo porque el médico', 'Я звоню потому что врач',
        'В таком случае позвоню доктору.', 'En ese caso llamo al doctor', 'В таком случае я позвоню доктору', 'El doctor llama en ese caso', 'Доктор звонит в этом случае', 'Llamo al caso del médico', 'Звоню в случай врача'),
      p('Bien. Tome una pastilla tres veces al día', 'Хорошо. Принимайте таблетку три раза в день', 'OK. Una pastilla, tres veces al día', 'Ок. Одна таблетка три раза в день'),
      m('А после еды?', '¿Y después de comer?', 'А после еды?', 'Tres pastillas al día', 'Три таблетки в день', 'Comer tres veces pastillas', 'Есть таблетки три раза',
        'А её надо есть после еды?', '¿Y se toma después de comer?', 'А принимается после еды?', 'Come tres pastillas después', 'Ест три таблетки после', 'La comida toma tres veces', 'Еда принимает три раза'),
      p('Sí, con mucha agua', 'Да, с большим количеством воды', 'Con bastante agua', 'С достаточным количеством воды'),
      m('Сколько это стоит?', '¿Cuánto cuesta?', 'Сколько это стоит?', '¿Cuántos tiene?', 'Сколько у вас их?', '¿Cuánto tiempo toma?', 'Сколько времени принимает?',
        'А цена какая?', '¿Y cuál es el precio?', 'А какая цена?', '¿Cuántos precios tiene?', 'Сколько у него цен?', 'El tiempo es el precio', 'Время — это цена'),
    ],
  },
  {
    id: 'mercado-mango', title: 'Полкило манго', scene: 'Вы покупаете фрукты на агрорынке', partner: 'Роза', level: 2,
    turns: [
      p('¿Qué le doy, señora?', 'Что вам дать, сеньора?', '¿Busca algo, señora?', 'Ищете что-нибудь, сеньора?'),
      m('Мне полкило манго, пожалуйста.', 'Medio kilo de mango, por favor', 'Полкило манго, пожалуйста', 'Un kilo de media, por favor', 'Килограмм половины, пожалуйста', 'Media de kilo mango, por favor', 'Половина из килограмма манго, пожалуйста',
        'Дайте полкило манго, пожалуйста.', 'Deme medio kilo de mango, por favor', 'Дайте полкило манго, пожалуйста', 'Deme un kilo de media', 'Дайте килограмм половины', 'El mango demedia por favor', 'Манго-половина, пожалуйста'),
      p('¿Solo mango?', 'Только манго?', '¿Nada más?', 'Больше ничего?'),
      m('И пять апельсинов.', 'Y cinco naranjas también', 'И ещё пять апельсинов', 'Cinco naranjas no', 'Пять апельсинов нет', 'También cinco manzanas ahora', 'Тоже пять яблок сейчас',
        'Ещё пять апельсинов, пожалуйста.', 'Y también cinco naranjas, por favor', 'И тоже пять апельсинов, пожалуйста', 'Naranjas cinco de más', 'Апельсины пять лишних', 'También manzanas de ahora', 'Тоже яблоки сейчас'),
      p('El mango está dulce hoy. ¿Quiere probar?', 'Манго сегодня сладкое. Хотите попробовать?', 'Hoy el mango está muy dulce. ¿Prueba?', 'Сегодня манго очень сладкое. Попробуете?'),
      m('Да, конечно.', 'Sí, claro', 'Да, конечно', 'No, es dulce', 'Нет, оно сладкое', 'Tal vez mañana', 'Может быть, завтра',
        'Конечно, попробую.', 'Claro, pruebo uno', 'Конечно, попробую один', 'No, claro que dulce', 'Нет, конечно сладкое', 'Mañana pruebo tal vez', 'Завтра попробую может быть'),
      p('¿Ve? Doce pesos todo', 'Видите? Двенадцать песо за всё', 'Son doce pesos en total', 'Двенадцать песо всего'),
      m('Хорошо, вот деньги.', 'Bien, aquí tiene el dinero', 'Хорошо, вот деньги', 'Aquí está el cambio', 'Вот сдача', 'El dinero es mío, no suyo', 'Деньги мои, не ваши',
        'Хорошо. Держите, деньги.', 'Bien. Tome, el dinero', 'Хорошо. Возьмите, деньги', 'El cambio aquí tiene', 'Сдачу здесь имеет', 'Su dinero es mío hoy', 'Ваши деньги — мои сегодня'),
      p('Gracias, vuelva pronto', 'Спасибо, приходите ещё', 'Gracias por su compra', 'Спасибо за покупку'),
      m('До завтра!', '¡Hasta mañana!', 'До завтра!', '¡Por la mañana!', 'Утром!', '¡De nada!', 'Не за что',
        'Увидимся завтра!', '¡Nos vemos mañana!', 'Увидимся завтра!', '¡Mañana por la tarde!', 'Завтра вечером!', '¡No nos vemos!', 'Не увидимся!'),
    ],
  },
  {
    id: 'mercado-regateo', title: 'Дорого!', scene: 'Вы торгуетесь на рынке', partner: 'Пепе', level: 2,
    turns: [
      p('¿Busca algo, joven?', 'Ищете что-нибудь, молодой человек?', '¿Qué busca, joven?', 'Что ищете, молодой человек?'),
      m('Сколько стоят эти ананасы?', '¿Cuánto cuestan estas piñas?', 'Сколько стоят эти ананасы?', '¿Cuántas piñas cuestan?', 'Сколько ананасов стоят?', '¿Dónde están las piñas?', 'Где ананасы?',
        'Почём эти ананасы?', '¿A cómo están estas piñas?', 'Почём эти ананасы?', '¿Cuántas piñas a cómo?', 'Сколько ананасов почём?', '¿Dónde cuestan las piñas?', 'Где стоят ананасы?'),
      p('Cuarenta pesos la piña', 'Сорок песо за ананас', 'La piña a cuarenta', 'Ананас по сорок'),
      m('Дорого! Дайте две за шестьдесят.', '¡Es caro! Deme dos por sesenta', 'Дорого! Дайте две за шестьдесят', 'Deme sesenta por dos', 'Дайте шестьдесят за две', 'Es barato, deme una sola', 'Дёшево, дайте только одну',
        'Слишком дорого! Две — за шестьдесят.', '¡Muy caro! Dos por sesenta', 'Очень дорого! Две за шестьдесят', 'Sesenta por dos muy caro', 'Шестьдесят за две очень дорого', 'Una sola es barata', 'Одна — дешёвая'),
      p('No puedo, señor. Setenta y cinco las dos', 'Не могу, сеньор. Две за семьдесят пять', 'Setenta y cinco por las dos', 'Семьдесят пять за две'),
      m('Хорошо, договорились.', 'Está bien. Trato hecho', 'Хорошо, договорились', 'No está bien, no gracias', 'Не хорошо, нет спасибо', 'Sin trato, hasta luego', 'Без сделки, до свидания',
        'Ладно, по рукам.', 'Vale, trato hecho', 'Ладно, по рукам', 'No vale sin trato', 'Не годится без сделки', 'Hasta luego con trato', 'До свидания со сделкой'),
      p('Hecho. ¿Algo más?', 'Договорились. Что-нибудь ещё?', 'Trato hecho. ¿Otra cosa?', 'По рукам. Ещё что-нибудь?'),
      m('Нет, спасибо. Вы очень добры.', 'No, gracias. Es usted muy amable', 'Нет, спасибо. Вы очень добры', 'Sí, gracias por nada', 'Да, спасибо за ничего', 'No es usted amable hoy', 'Вы не добрый сегодня',
        'Спасибо, этого хватит. Вы очень любезны.', 'Gracias, con esto basta. Es muy amable', 'Спасибо, этого достаточно. Вы очень любезны', 'Gracias por nada basta', 'Спасибо за достаточно ничего', 'Hoy es amable de más', 'Сегодня слишком любезен'),
    ],
  },
  {
    id: 'calle-playa', title: 'Как пройти к пляжу?', scene: 'Вы спрашиваете дорогу к пляжу', partner: 'Антонио', level: 2,
    turns: [
      p('Buenas tardes. ¿Busca algo?', 'Добрый день. Ищете что-нибудь?', 'Buenas. ¿Necesita ayuda?', 'Добрый день. Нужна помощь?'),
      m('Да, как пройти к пляжу?', 'Sí, ¿cómo voy a la playa?', 'Да, как мне пройти к пляжу?', '¿Cómo va la playa?', 'Как идёт пляж?', '¿Por qué voy a la playa?', 'Почему я иду к пляжу?',
        'Да. Подскажите, где пляж?', 'Sí. ¿Dónde está la playa?', 'Да. Где пляж?', 'La playa va a mí', 'Пляж идёт ко мне', 'Qué voy a la playa', 'Что я иду к пляжу'),
      p('Está cerca. Siga recto hasta el semáforo', 'Недалеко. Идите прямо до светофора', 'Cerca. Todo recto hasta el semáforo', 'Рядом. Прямо до светофора'),
      m('А потом?', '¿Y después?', 'А потом?', '¿Y ahora?', 'А теперь?', '¿Por qué después?', 'Почему потом?',
        'А дальше как?', '¿Y luego?', 'А затем?', 'Ahora qué más', 'Теперь что ещё', 'Después por qué', 'Потом почему'),
      p('Gire a la izquierda y camine dos cuadras', 'Поверните налево и пройдите два квартала', 'A la izquierda y dos cuadras a pie', 'Налево и два квартала пешком'),
      m('Направо или налево?', '¿A la derecha o a la izquierda?', 'Направо или налево?', '¿Dónde está la izquierda?', 'Где находится левая?', '¿La derecha es la calle?', 'Правая — это улица?',
        'В какую сторону — в правую?', '¿Hacia qué lado, a la derecha?', 'В какую сторону, направо?', 'La izquierda está en la calle', 'Левая на улице', 'La calle es derecha o qué', 'Улица правая или что'),
      p('A la izquierda, junto al mar', 'Налево, у самого моря', 'Izquierda, cerca del mar', 'Налево, близко к морю'),
      m('Долго идти?', '¿Está lejos?', 'Это далеко?', '¿Es largo el mar?', 'Море длинное?', '¿Cuántos minutos son?', 'Сколько это минут?',
        'Много пешком?', '¿Es mucho a pie?', 'Много пешком?', 'El mar es largo lejos', 'Море длинное далёкое', 'Los minutos son pocos qué', 'Минуты — какие, мало?'),
      p('No, diez minutos a pie', 'Нет, десять минут пешком', 'Diez minutos caminando, no más', 'Десять минут ходьбы, не больше'),
      m('Большое спасибо!', '¡Muchas gracias!', 'Большое спасибо!', '¡Muchos gracias!', 'Многие спасибо!', '¡Mucho gusto!', 'Приятно познакомиться!',
        'Спасибо вам большое за помощь!', '¡Gracias por la ayuda!', 'Спасибо за помощь!', '¡Gracias muchos gustos!', 'Спасибо многим удовольствиям!', '¡La ayuda es gusto!', 'Помощь — удовольствие!'),
    ],
  },
  {
    id: 'calle-bus', title: 'Автобус до центра', scene: 'Вы на остановке спрашиваете про автобус', partner: 'Луиса', level: 2,
    turns: [
      p('¿Espera el autobús también?', 'Тоже ждёте автобус?', '¿También espera el bus?', 'Тоже ждёте автобус?'),
      m('Да, до центра. Какой автобус?', 'Sí, al centro. ¿Qué autobús tomo?', 'Да, до центра. Каким автобусом мне ехать?', '¿Cómo tomo el autobús?', 'Как я беру автобус?', '¿Qué autobús está aquí?', 'Какой автобус здесь?',
        'Да, мне в центр. Какой номер?', 'Sí, voy al centro. ¿Cuál número?', 'Да, я в центр. Какой номер?', 'Tomo el centro en autobús', 'Беру центр в автобусе', 'El autobús está al centro', 'Автобус в центре'),
      p('El número tres pasa por aquí', 'Номер три проходит здесь', 'El tres pasa por esta calle', 'Третий проходит по этой улице'),
      m('Где остановка?', '¿Dónde está la parada?', 'Где остановка?', '¿Cuándo es la parada?', 'Когда остановка?', '¿Quién está en la parada?', 'Кто на остановке?',
        'А остановка где?', '¿Y dónde queda la parada?', 'А где находится остановка?', 'La parada es cuándo', 'Остановка — когда', 'La parada tiene gente', 'На остановке люди'),
      p('Aquí mismo, en la esquina', 'Здесь же, на углу', 'Justo aquí, en la esquina', 'Прямо здесь, на углу'),
      m('Сколько стоит билет?', '¿Cuánto cuesta el boleto?', 'Сколько стоит билет?', '¿Cuántos boletos tiene?', 'Сколько у вас билетов?', 'El boleto es muy caro', 'Билет очень дорогой',
        'А сколько стоит проезд?', '¿Y cuánto cuesta el pasaje?', 'А сколько стоит проезд?', 'El pasaje tiene boletos', 'Проезд имеет билеты', 'Muy caro cuesta el boleto hoy', 'Дорого стоит билет сегодня'),
      p('Cinco pesos. El pago es al chofer', 'Пять песо. Платите водителю', 'Cinco pesos, se paga al chofer', 'Пять песо, платится водителю'),
      m('Понял. А как часто ходит?', 'Entiendo. ¿Y cada cuánto pasa?', 'Понял. А как часто он ходит?', '¿Cuántos años pasa?', 'Сколько лет он ходит?', '¿Cómo pasa cada día?', 'Как он проходит каждый день?',
        'Ясно. Как часто он идёт?', 'Claro. ¿Con qué frecuencia pasa?', 'Ясно. С какой частотой ходит?', 'Pasa cada años cuántos', 'Проходит каждый сколько лет', 'Cada día cómo pasa esto', 'Каждый день как проходит это'),
      p('Cada diez minutos, no espere mucho', 'Каждые десять минут, долго не ждите', 'Cada diez minutos, casi ya viene', 'Каждые десять минут, вот-вот будет'),
      m('Отлично, спасибо за помощь!', 'Perfecto, gracias por la ayuda', 'Отлично, спасибо за помощь', 'Gracias por todo el autobús', 'Спасибо за весь автобус', 'Sin ayuda, gracias', 'Без помощи, спасибо',
        'Супер, большое спасибо!', 'Genial, muchas gracias', 'Супер, большое спасибо', 'El autobús ayuda perfecto', 'Автобус помогает отлично', 'Sin gracias y sin ayuda', 'Без спасибо и без помощи'),
    ],
  },
  {
    id: 'hotel-llegada', title: 'Заселение', scene: 'Вы приходите в отель вечером', partner: 'Карлос', level: 2,
    turns: [
      p('Buenas noches. ¿Tiene reserva?', 'Добрый вечер. У вас есть бронь?', 'Buenas noches. ¿Reservó habitación?', 'Добрый вечер. Вы бронировали номер?'),
      m('Нет, я ищу комнату на одну ночь.', 'No, busco una habitación por una noche', 'Нет, я ищу комнату на одну ночь', 'Sí, busco una noche por habitación', 'Да, я ищу ночь на комнату', 'No tengo noche hoy', 'У меня нет ночи сегодня',
        'Не брони́ровал. Мне нужна комната на ночь.', 'No reservé. Necesito un cuarto por la noche', 'Не бронировал. Мне нужна комната на ночь', 'Reservé una noche sin cuarto', 'Бронировал ночь без комнаты', 'La noche no tiene cuarto', 'У ночи нет комнаты'),
      p('Tenemos una habitación con aire acondicionado', 'У нас есть номер с кондиционером', 'Hay un cuarto con aire acondicionado', 'Есть комната с кондиционером'),
      m('Отлично. Сколько стоит?', 'Perfecto. ¿Cuánto cuesta?', 'Отлично. Сколько стоит?', '¿Cuántos aires tiene?', 'Сколько у него кондиционеров?', 'Tengo el dinero aquí', 'У меня деньги здесь',
        'Хорошо. А цена?', 'Bien. ¿Y el precio?', 'Хорошо. А цена?', 'El aire tiene cuántos', 'Кондиционер имеет сколько', 'Aquí está mi precio', 'Вот моя цена'),
      p('Veinte dólares, con desayuno incluido', 'Двадцать долларов, с завтраком включительно', 'Veinte dólares y el desayuno va incluido', 'Двадцать долларов, и завтрак включён'),
      m('Хорошо. Беру на два дня.', 'Bien. La tomo por dos días', 'Хорошо. Беру её на два дня', 'Bien. Dos días toman la', 'Хорошо. Два дня берут её', 'Tomo dos dólares por día', 'Беру два доллара за день',
        'Договорились, на два дня.', 'Trato hecho, por dos días', 'Договорились, на два дня', 'Dos días hacen tratos', 'Два дня делают договоры', 'El día toma dos dólares', 'Деньг берёт два доллара'),
      p('Su pasaporte, por favor', 'Ваш паспорт, пожалуйста', 'El pasaporte, por favor', 'Паспорт, пожалуйста'),
      m('Вот, пожалуйста.', 'Aquí tiene', 'Вот, пожалуйста', 'Aquí estoy', 'Вот я здесь', 'Lo tengo en la casa', 'Он у меня дома',
        'Вот он.', 'Aquí lo tiene', 'Вот он', 'Estoy con mi casa', 'Я с моим домом', 'La casa lo tiene a él', 'Дом имеет его'),
      p('Habitación doce, segundo piso. Aquí está la llave', 'Номер двенадцать, второй этаж. Вот ключ', 'La doce, segundo piso. Su llave', 'Двенадцатый, второй этаж. Ваш ключ'),
      m('Спасибо. А во сколько завтрак?', 'Gracias. ¿A qué hora es el desayuno?', 'Спасибо. А в какое время завтрак?', '¿Qué hora tiene el desayuno?', 'Сколько времени у завтрака?', '¿Dónde desayuna la hora?', 'Где завтракает время?',
        'Спасибо. Когда завтрак?', 'Gracias. ¿Cuándo es el desayuno?', 'Спасибо. Когда завтрак?', 'El desayuno tiene qué horas', 'Завтрак имеет какие часы', 'La hora desayuna aquí', 'Время завтракает здесь'),
      p('De ocho a diez en la terraza', 'С восьми до десяти на террасе', 'En la terraza, de ocho a diez', 'На террасе, с восьми до десяти'),
      m('Отлично, доброй ночи.', 'Perfecto, buenas noches', 'Отлично, доброй ночи', 'Perfecto, buenos días', 'Отлично, добрый день', 'Perfecto, buenas tardes', 'Отлично, добрый вечер',
        'Понял, спокойной ночи.', 'Entendido, que descanses', 'Понял, отдыхайте', 'Buenos días entendidos', 'Добрые дни понятые', 'La noche es perfecta tarde', 'Ночь — идеальный вечер'),
    ],
  },
  {
    id: 'hotel-agua', title: 'Нет горячей воды', scene: 'Вы звоните на ресепшен из номера', partner: 'Рауль', level: 3,
    turns: [
      p('Recepción, buenas noches. ¿Todo bien?', 'Ресепшен, добрый вечер. Всё хорошо?', 'Recepción. ¿Necesita algo?', 'Ресепшен. Что-то нужно?'),
      m('Нет. В моей комнате нет горячей воды.', 'No. En mi habitación no hay agua caliente', 'Нет. В моей комнате нет горячей воды', 'Mi habitación no es agua caliente', 'Моя комната — не горячая вода', 'No hay mi agua en la habitación', 'В комнате нет моей воды',
        'Проблема: нет горячей воды в номере.', 'Un problema: no hay agua caliente en el cuarto', 'Проблема: в комнате нет горячей воды', 'El cuarto es agua sin problema', 'Комната — вода без проблемы', 'Mi agua caliente no hay cuarto', 'Моя горячая вода не есть комната'),
      p('¿En cuál habitación está usted?', 'В каком вы номере?', '¿Y su número de cuarto?', 'А ваш номер комнаты?'),
      m('В двенадцатом, на втором этаже.', 'En la doce, en el segundo piso', 'В двенадцатом, на втором этаже', 'En el doce, en la segunda piso', 'В двенадцатом, во второй этаж', 'En dos, en el piso doce', 'В два, на двенадцатом этаже',
        'Номер двенадцать, второй этаж.', 'La habitación doce, segundo piso', 'Номер двенадцать, второй этаж', 'El piso doce, número segundo', 'Этаж двенадцать, номер второй', 'Dos pisos en la doce', 'Два этажа в двенадцатом'),
      p('Ahora mismo mando al técnico', 'Сейчас же отправлю техника', 'Ya mismo voy a mandar al técnico', 'Вот прямо сейчас отправлю техника'),
      m('Спасибо. И ещё: не работает кондиционер.', 'Gracias. Y el aire acondicionado no funciona', 'Спасибо. И ещё: кондиционер не работает', 'El aire funciona no acondicionado', 'Кондиционер работает не кондиционированный', 'No funciona el técnico nuevo', 'Новый техник не работает',
        'Благодарю. И кондиционер тоже сломан.', 'Gracias. Y el aire también está roto', 'Спасибо. И кондиционер тоже сломан', 'El técnico rompe el aire', 'Техник ломает кондиционер', 'También funciona el aire roto', 'Тоже работает сломанный кондиционер'),
      p('Es un problema hoy, lo siento. ¿Quiere otra habitación?', 'Сегодня это проблема, извините. Хотите другой номер?', 'Lo siento. ¿Le cambio de cuarto?', 'Извините. Переселить вас в другую комнату?'),
      m('Если можно, да.', 'Si es posible, sí', 'Если возможно, да', 'Es posible que no', 'Возможно, что нет', 'Sí es imposible', 'Да, это невозможно',
        'Да, если есть возможность.', 'Sí, si hay posibilidad', 'Да, если есть возможность', 'La posibilidad es que no', 'Возможность — что нет', 'Es imposible que sí', 'Невозможно, что да'),
      p('Le doy la catorce, más grande', 'Даю вам четырнадцатый, побольше', 'La catorce está libre, es más grande', 'Четырнадцатый свободен, он больше'),
      m('Договорились. Большое спасибо.', 'Trato hecho. Muchas gracias', 'Договорились. Большое спасибо', 'Trato mal, gracias', 'Договор плохо, спасибо', 'Gracias por nada hoy', 'Спасибо за ничего сегодня',
        'По рукам. Спасибо вам!', 'De acuerdo. ¡Gracias!', 'Согласен. Спасибо!', 'Las manos hacen tratos malos', 'Руки делают плохие договоры', 'Hoy nada de gracias', 'Сегодня никакого спасибо'),
    ],
  },
]

// ---------- генерация TS ----------

function partnerVamos(t: { kind: 'p' } & P): string {
  return `      { who: 'partner', text: ${JSON.stringify(t.es)}, gloss: ${JSON.stringify(t.ru)}, alt: [{ text: ${JSON.stringify(t.esAlt)}, gloss: ${JSON.stringify(t.ruAlt)} }] },`
}
function meVamos(t: { kind: 'm' } & M): string {
  return [
    '      {',
    `        who: 'me',`,
    `        task: ${JSON.stringify(t.task)},`,
    `        correct: { text: ${JSON.stringify(t.cEs)}, gloss: ${JSON.stringify(t.cRu)} },`,
    `        wrong: [`,
    `          { text: ${JSON.stringify(t.w1Es)}, gloss: ${JSON.stringify(t.w1Ru)} },`,
    `          { text: ${JSON.stringify(t.w2Es)}, gloss: ${JSON.stringify(t.w2Ru)} },`,
    `        ],`,
    `        alt: [{`,
    `          task: ${JSON.stringify(t.taskAlt)},`,
    `          correct: { text: ${JSON.stringify(t.cEsAlt)}, gloss: ${JSON.stringify(t.cRuAlt)} },`,
    `          wrong: [`,
    `            { text: ${JSON.stringify(t.w1EsAlt)}, gloss: ${JSON.stringify(t.w1RuAlt)} },`,
    `            { text: ${JSON.stringify(t.w2EsAlt)}, gloss: ${JSON.stringify(t.w2RuAlt)} },`,
    `          ],`,
    `        }],`,
    '      },',
  ].join('\n')
}

function partnerDavai(t: { kind: 'p' } & P): string {
  return `      { who: 'partner', text: ${JSON.stringify(t.ru)}, gloss: ${JSON.stringify(t.es)},\n      alt: [\n        { text: ${JSON.stringify(t.ruAlt)}, gloss: ${JSON.stringify(t.esAlt)} },\n      ] },`
}
function meDavai(t: { kind: 'm' } & M): string {
  // В davai учащийся отвечает РУССКОЙ фразой; gloss — испанский перевод.
  // Отвлекающие — русские фразы «не в тему»/с другим смыслом.
  return [
    '      {',
    `        who: 'me',`,
    `        task: ${JSON.stringify(t.cEs)},`,
    `        correct: { text: ${JSON.stringify(t.cRu)}, gloss: ${JSON.stringify(t.cEs)} },`,
    `        wrong: [`,
    `          { text: ${JSON.stringify(t.w1Ru)}, gloss: ${JSON.stringify(t.w1Es)} },`,
    `          { text: ${JSON.stringify(t.w2Ru)}, gloss: ${JSON.stringify(t.w2Es)} },`,
    `        ],`,
    `        alt: [{`,
    `          task: ${JSON.stringify(t.cEsAlt)},`,
    `          correct: { text: ${JSON.stringify(t.cRuAlt)}, gloss: ${JSON.stringify(t.cEsAlt)} },`,
    `          wrong: [`,
    `            { text: ${JSON.stringify(t.w1RuAlt)}, gloss: ${JSON.stringify(t.w1EsAlt)} },`,
    `            { text: ${JSON.stringify(t.w2RuAlt)}, gloss: ${JSON.stringify(t.w2EsAlt)} },`,
    `          ],`,
    `        }],`,
    '      },',
  ].join('\n')
}

function block(list: D[], gen: (d: D) => string): string {
  return list.map((d) => {
    const turns = d.turns.map((t) => (t.kind === 'p' ? partnerVamos(t) : meVamos(t))).join('\n')
    return [
      '  {',
      `    id: 'd-${d.id}',`,
      `    title: ${JSON.stringify(d.title)},`,
      `    scene: ${JSON.stringify(d.scene)},`,
      `    partner: ${JSON.stringify(d.partner)},`,
      `    level: ${d.level},`,
      '    turns: [',
      turns,
      '    ],',
      '  },',
    ].join('\n')
  }).join('\n')
}

function davaiBlock(list: D[]): string {
  return list.map((d) => {
    const turns = d.turns.map((t) => (t.kind === 'p' ? partnerDavai(t) : meDavai(t))).join('\n')
    return [
      '  {',
      `    id: 'd-${d.id}',`,
      `    title: ${JSON.stringify(d.title)},`,
      `    scene: ${JSON.stringify(d.scene)},`,
      `    partner: ${JSON.stringify(d.partner)},`,
      `    level: ${d.level},`,
      '    turns: [',
      turns,
      '    ],',
      '  },',
    ].join('\n')
  }).join('\n')
}

const vamosTs = block(DIALOGUES_NEW, partnerVamos)
const davaiTs = davaiBlock(DIALOGUES_NEW)

const out = process.argv[2] ?? 'vamos'
if (out === 'vamos') console.log(vamosTs)
else if (out === 'davai') console.log(davaiTs)
else { console.error('аргумент: vamos | davai'); process.exit(1) }
