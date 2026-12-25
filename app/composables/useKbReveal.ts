// ============================================================
// useKbReveal.ts — клавиатура не прячет кнопку действия под полем
// ввода (запрос пользователя: «при вводе слова клавиатура закрывает
// кнопку Проверить»).
//
// Meta interactive-widget=resizes-visual (nuxt.config.ts, прошлый
// запрос) держит нижнюю навигацию прижатой к настоящему низу страницы
// — она уходит ПОД клавиатуру, а не всплывает над ней. Обратная
// сторона: страница НЕ перестраивается над клавиатурой, и браузер
// подскролливает к видимому только само поле ввода — кнопка
// «Проверить», стоящая под полем, остаётся за клавиатурой.
//
// Решение: пока поле в фокусе, визуальный вьюпорт сжат ровно на
// высоту клавиатуры — выставляем --kb-inset на :root. main.css отдаёт
// эту переменную body (padding-bottom — запас прокрутки под кнопкой)
// и html (scroll-padding-bottom — scrollIntoView считает зону
// клавиатуры невидимой). Кнопка сама подводится над клавиатуру,
// поле (выше кнопки) видно вместе с ней; клавиатура ушла — запас
// снят, разметка возвращается к исходной.
// ============================================================
// import { onMounted, onUnmounted, nextTick, type Ref } from 'vue'

// export function useKbReveal(btn: Ref<HTMLElement | null>, field: Ref<HTMLElement | null>): void {
//   /** Запас выставлен (клавиатура открыта при нашем поле) */
//   let active = false
//   let blurTimer: ReturnType<typeof setTimeout> | null = null

//   /**
//    * Высота клавиатуры = высота ЛЕЙАУТ-вьюпорта минус видимая зона.
//    * clientHeight, а не innerHeight: на iOS innerHeight сжимается вместе
//    * с клавиатурой (даёт ~0), лейаут-вьюпорт при interactive-widget=
//    * resizes-visual на Android и в Safari остаётся постоянным.
//    * offsetTop — панировка визуального вьюпорта в лейаут-координатах.
//    */
//   // function insetPx(): number {
//   //   const vv = window.visualViewport
//   //   if (!vv) return 0
//   //   return Math.max(0, Math.round(document.documentElement.clientHeight - vv.offsetTop - vv.height))
//   // }

//   // function sync(): void {
//   //   const focused = document.activeElement !== null && document.activeElement === field.value
//   //   const inset = focused ? insetPx() : 0
//   //   if (inset > 80) {
//   //     // Порог 80px: клавиатура всегда выше; отсеивает пинч-зум,
//   //     // который тоже сжимает визуальный вьюпорт
//   //     active = true
//   //     document.documentElement.style.setProperty('--kb-inset', `${inset}px`)
//   //     // Кнопка — под полем: подводим её к кромке клавиатуры (nearest:
//   //     // если кнопка уже видна, сдвига нет). Поведение 'auto' —
//   //     // гладкость решает CSS scroll-behavior html (main.css), с
//   //     // prefers-reduced-motion прокрутка мгновенная
//   //     void nextTick(() =>
//   //       btn.value?.scrollIntoView({ block: 'nearest', behavior: 'auto' }),
//   //     )
//   //   } else if (active) {
//   //     active = false
//   //     document.documentElement.style.setProperty('--kb-inset', '0px')
//   //   }
//   // }

//   // focusin — на случай, когда клавиатура УЖЕ открыта и просто
//   // переносится на новое поле (высота не меняется — resize не придёт)
//   // const onFocusIn = (): void => void sync()
//   // // focusout — резерв: у клавиатуры закрытия resize-событие приходит
//   // // всегда, но с задержкой; таймер страхует рассинхрон
//   // const onFocusOut = (): void => {
//   //   if (blurTimer) clearTimeout(blurTimer)
//   //   blurTimer = setTimeout(sync, 180)
//   // }

//   // onMounted(() => {
//   //   const vv = window.visualViewport
//   //   vv?.addEventListener('resize', sync)
//   //   vv?.addEventListener('scroll', sync, { passive: true })
//   //   window.addEventListener('focusin', onFocusIn)
//   //   window.addEventListener('focusout', onFocusOut)
//   //   void sync()
//   // })

//   // onUnmounted(() => {
//   //   const vv = window.visualViewport
//   //   vv?.removeEventListener('resize', sync)
//   //   vv?.removeEventListener('scroll', sync)
//   //   window.removeEventListener('focusin', onFocusIn)
//   //   window.removeEventListener('focusout', onFocusOut)
//   //   if (blurTimer) clearTimeout(blurTimer)
//   //   // Уходя, снять запас — компонент мог размонтироваться с открытым
//   //   // полем (переход на другую страницу)
//   //   if (active) document.documentElement.style.setProperty('--kb-inset', '0px')
//   // })
// }
