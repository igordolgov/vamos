<script setup lang="ts">
// ============================================================
// SessionResult.vue — итог тренировочной сессии.
//
// Сундук (props.chest — сессия заслужила награду): переменное
// подкрепление в конце сессии — случайный бонус XP, бустер ×2 или
// заморозка серии (см. shared/gamify.ts). Открытие применяется
// claimChest() из useProgress: награда в прогрессе и синке сразу.
// ============================================================
import { computed, ref } from 'vue'
import { useT } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { useSound } from '~/composables/useSound'
import { useSwipeActions } from '~/composables/useSwipe'
import { sessionSelfNote, type SelfRating, type SessionBias } from '#shared/feedback'
import type { ChestReward } from '#shared/gamify'

const props = defineProps<{
  correct: number
  wrong: number
  newWords: Array<{ es: string; ru: string[] }>
  /** Сессия заслужила сундук (≥ CHEST_MIN_ANSWERS ответов) */
  chest?: boolean
  /** XP, заработанный в сессии (без бонуса сундука) — «+N XP» под кольцом */
  xp?: number
}>()

const emit = defineEmits<{ again: []; finish: []; rated: [bias: SessionBias] }>()

const t = useT()
const { claimChest } = useProgress()
const total = props.correct + props.wrong
const percent = total > 0 ? Math.round((props.correct / total) * 100) : 0

// Свайп справа налево по карточке итогов = «Ещё сессия» — дубль
// основной кнопки: сессия пролистана свайпом до конца, тем же
// жестом и повторяется (кнопка остаётся запасным способом)
const { onSwipeStart, onSwipeEnd, onSwipeCancel } = useSwipeActions({
  onLeft: () => emit('again'),
})

// ============================================================
// Сундук: закрытый — до клика, открытый — показывает награду.
// rollChest/applyChest внутри claimChest; компонент только
// отображает то, что вернул стор.
//
// АНИМАЦИЯ ОТКРЫТИЯ (запрос пользователя: «анимировать открытие
// сундука, с мотивирующими (или поясняющими) фразами»): крышка
// откидывается с лёгкой пружиной, из сундука вылетает иконка
// награды, вокруг искры, за ними — победная фанфара (playChest,
// Настройки → «Звуки ответов» выключает). Под наградой
// — случайная фраза из шести: три мотивирующие, три поясняют
// механику наград (бустер ×2, заморозка серии, случайность бонуса).
// prefers-reduced-motion: сундук открывается мгновенно, без искр.
// ============================================================
const opened = ref(false)
const reward = ref<ChestReward | null>(null)
const { playChest } = useSound()

function openChest(): void {
  if (opened.value) return
  reward.value = claimChest()
  chestPhrase.value = t(`game.chestPhrase${1 + Math.floor(Math.random() * 6)}`)
  opened.value = true
  playChest()
}

/** Мотивирующая/поясняющая фраза при открытии (случайная из шести) */
const chestPhrase = ref('')

/** Разлёт искр: у каждой свой угол и дистанция (transform-only) */
const SPARKS = [
  { dx: '-34px', dy: '-38px' },
  { dx: '-14px', dy: '-52px' },
  { dx: '10px', dy: '-50px' },
  { dx: '30px', dy: '-36px' },
  { dx: '-26px', dy: '-20px' },
  { dx: '22px', dy: '-18px' },
]

const rewardIcon = computed(() => {
  if (reward.value?.kind === 'xp') return 'zap'
  if (reward.value?.kind === 'boost') return 'rocket'
  return 'flame'
})

const rewardText = computed(() => {
  const r = reward.value
  if (!r) return ''
  if (r.kind === 'xp') return t('game.chestXp', { n: r.xp ?? 0 })
  if (r.kind === 'boost') return t('game.chestBoost', { n: r.boost ?? 0 })
  return t('game.chestFreeze')
})

/** Пояснение награды СНИЗУ, конкретно для выпавшего вида (запрос
 *  пользователя: «что значит „×2 XP на 20 ответов“? нужно пояснение
 *  снизу») — случайная фраза сундука не объясняет выпавшую награду */
const rewardHint = computed(() => {
  const r = reward.value
  if (!r) return ''
  if (r.kind === 'xp') return t('game.chestXpHint')
  if (r.kind === 'boost') return t('game.chestBoostHint', { n: r.boost ?? 0 })
  return t('game.chestFreezeHint')
})

// ============================================================
// SRL-ОЦЕНИВАНИЕ (Волна 3): самооценка сессии — «легко / в самый
// раз / сложно». Метакогнитивное суждение сравнивается с
// фактическим процентом верных: sessionSelfNote возвращает
// калибровочный ответ (подтверждение / бережная калибровка /
// защита заниженной самооценки) и смещение сложности (bias),
// которое практика применит к следующей сессии «микса» (@rated):
// самооценка питает планирование следующего шага — петля SRL
// замкнулась. Один ответ — без передумывания: суждение честнее
// ============================================================
const rated = ref(false)
const note = ref('')
function rate(r: SelfRating) {
  if (rated.value) return
  const res = sessionSelfNote(r, percent)
  note.value = t(res.key, { n: percent })
  rated.value = true
  emit('rated', res.bias)
}
</script>

<template lang="pug">
.card.bg-base-100.shadow-lg.border.border-base-300.w-full.max-w-md.mx-auto(
  class="touch-pan-y select-none"
  @pointerdown.passive="onSwipeStart"
  @pointerup.passive="onSwipeEnd"
  @pointercancel.passive="onSwipeCancel"
)
  .card-body(class="p-4 sm:p-5 gap-3 sm:gap-4 items-center text-center")
    h2.text-2xl.font-bold.text-primary.anim-pop {{ t('practice.result') }}

    //- Кольцо результата на «шкале»: трек (--value 100, приглушённый)
    //- виден и при 0%, дуги совпадают по геометрии
    .relative.h-24.w-24
      .radial-progress.absolute.inset-0(
        style="--value: 100; --thickness: 0.5rem; --size: 100%; opacity: 0.14"
        aria-hidden="true"
      )
      .radial-progress.absolute.inset-0.text-primary.font-semibold.anim-pop(
        :style="{ '--value': percent, '--thickness': '0.5rem', '--size': '100%', '--anim-i': 1 }"
        role="progressbar"
        :aria-valuenow="percent"
      )
        span.text-lg {{ percent }}%

    //- XP сессии: очки за каждое действие — итог сразу под кольцом.
    //- «XP» — универсальное сокращение, без ключа i18n. Бонус сундука
    //- показывается отдельно ниже — он добавляется после этой строки
    p.flex.items-center.justify-center.gap-1.font-bold.anim-pop(
      v-if="xp && xp > 0"
      class="text-warning"
    )
      AppIcon(name="zap" class="text-lg")
      | +{{ xp }} XP

    p(class="text-base-content/70")
      | {{ t('practice.resultCorrect') }}: {{ correct }} ·
      | {{ t('practice.resultWrong') }}: {{ wrong }}

    //- SRL-оценивание: самооценка сессии → калибровочный ответ.
    //- Блок появляется после счёта (итог уже виден) — суждение
    //- informed, а раскладка карточки растёт вниз без сдвига кнопок
    .w-full(v-if="!rated")
      p.text-sm(class="text-base-content/60") {{ t('srl.rateTitle') }}
      .flex.justify-center.gap-1.flex-wrap(class="mt-1")
        button.btn.btn-outline.btn-xs(@click="rate('easy')") {{ t('srl.rateEasy') }}
        button.btn.btn-outline.btn-xs(@click="rate('ok')") {{ t('srl.rateOk') }}
        button.btn.btn-outline.btn-xs(@click="rate('hard')") {{ t('srl.rateHard') }}
    p.text-sm(v-else class="text-base-content/70 px-2") {{ note }}

    //- Новые выученные слова
    .w-full(v-if="newWords.length")
      p.text-success.font-semibold.anim-pop {{ t('practice.newWords', { n: newWords.length }) }}
      .flex.flex-wrap.gap-1.justify-center(class="mt-1.5")
        span.badge.badge-success.badge-outline.anim-pop(
          v-for="(w, i) in newWords"
          :key="w.es"
          :style="{ '--anim-i': Math.min(i, 8) + 2 }"
        )
          | {{ w.es }} — {{ w.ru[0] }}

    //- Сундук: закрытый (качается, приглашает открыть) → открытие:
    //- крышка откидывается, награда вылетает, искры, фанфара, фраза.
    //- Переменное подкрепление — самый цепляющий механизм: награда
    //- случайная, поэтому сессию хочется завершить снова
    .w-full(v-if="chest")
      //- Закрытый: большая цель — сам сундук + подпись
      button.chest-btn.anim-pop(v-if="!opened" @click="openChest()" :aria-label="t('game.chest')")
        .chest.anim-swing
          .chest-lid
            .chest-lock
          .chest-base
        span.chest-cta {{ t('game.chest') }}
      //- Открытый: крышка откинута, награда всплывает из сундука
      .chest-wrap(v-else='')
        .chest.chest--open
          .chest-glow
          .chest-lid.chest-lid--open
            .chest-lock
          .chest-base
          AppIcon(:name="rewardIcon" class="chest-reward")
          span.chest-spark(
            v-for="(s, i) in SPARKS"
            :key="i"
            :style="{ '--dx': s.dx, '--dy': s.dy, '--i': i }"
          )
        .flex.items-center.justify-center.gap-2.rounded-xl.px-3.py-2.border(
          class="bg-warning/15 border-warning/40 anim-pop"
        )
          p.font-semibold {{ rewardText }}
        //- Пояснение награды: что именно это значит (бустер — «следующие
        //- N ответов дают вдвое больше XP», бонус — «уже зачислен»,
        //- заморозка — «серия не сгорит сама»), без этого непонятно
        p.chest-hint(class="text-xs text-base-content/60 mt-1 px-3 text-center") {{ rewardHint }}
        p.chest-phrase(class="text-xs text-base-content/60 mt-1") {{ chestPhrase }}

    //- Три кнопки: на узком экране переносятся (flex-wrap).
    //- «Слушать в дороге» замыкает цикл практика → плеер: только что
    //- собранные фразы сразу уходят в «Слушать за рулём» (/listen).
    //- Размер как у соседних кнопок ряда — btn-sm выбился бы по высоте
    .flex.gap-2.flex-wrap.justify-center(class="mt-1.5")
      button.btn.btn-primary(@click="emit('again')") {{ t('practice.again') }}
      NuxtLink.btn.btn-outline(to="/listen" class="gap-2")
        AppIcon(name="volume-2" class="w-4 h-4")
        | {{ t('practice.listenInCar') }}
      button.btn.btn-ghost(@click="emit('finish')") {{ t('practice.toDashboard') }}

    //- Подсказка жеста: свайп обнаруживается плохо — честно показываем
    p(class="text-xs text-base-content/45") {{ t('practice.swipeHint') }}
</template>

<style scoped>
/* «Шляпка» конца дуги у daisyui рисуется через ::after и позиционируется
   translate(calc(var(--size) / 2 - 50%)). Проценты в translate считаются
   от самого псевдоэлемента (его ширина = --thickness), поэтому при
   --size: 100% сдвиг равен нулю: точка остаётся в центре кольца и
   накрывает проценты. Прячем её — дугу рисует ::before, круглая точка
   на 12 часах (начало дуги) сохраняется */
.radial-progress::after {
  display: none;
}

/* Качание закрытого сундука: «живая» приманка без тяжёлой анимации
   (transform-only, композитинг GPU, батарея не жрёт) */
@keyframes chest-swing {
  0%,
  100% {
    transform: rotate(0deg);
  }
  25% {
    transform: rotate(-8deg);
  }
  75% {
    transform: rotate(8deg);
  }
}
.anim-swing {
  animation: chest-swing 1.6s ease-in-out infinite;
}

/* ============================================================
   Сундук: CSS-макет из двух частей (крышка + ящик). Открытие —
   keyframes ОДИН РАЗ при монтаже открытого состояния (v-else):
   крышка откидывается с лёгкой пружиной, награда вылетает вверх,
   искры разлетаются по своим углам, свечение вспыхивает и тает.
   Всё transform/opacity — раскладка не пересчитывается
   ============================================================ */
.chest-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.5rem 0;
  background: transparent;
  border: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.chest-btn:active .chest {
  transform: scale(0.94);
}

.chest-cta {
  font-weight: 700;
  color: #b45309;
}

.chest {
  position: relative;
  width: 76px;
  height: 58px;
}

.chest-lid {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 26px;
  background: #f59e0b;
  border: 2px solid rgba(180, 83, 9, 0.65);
  border-radius: 12px 12px 4px 4px;
  transform-origin: 50% 100%;
}

.chest-base {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 30px;
  background: #fbbf24;
  border: 2px solid rgba(180, 83, 9, 0.65);
  border-radius: 4px 4px 10px 10px;
}

.chest-lock {
  position: absolute;
  left: 50%;
  bottom: -8px;
  transform: translateX(-50%);
  width: 12px;
  height: 12px;
  background: #b45309;
  border-radius: 3px;
}

.chest-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
}

/* Открытая крышка: откидывается назад-влево с пружинкой */
.chest--open .chest-lid {
  animation: chest-lid-open 0.7s cubic-bezier(0.34, 1.4, 0.64, 1) forwards;
}

@keyframes chest-lid-open {
  0% {
    transform: rotate(0deg) translateY(0);
  }
  60% {
    transform: rotate(-30deg) translateY(-10px);
  }
  100% {
    transform: rotate(-24deg) translateY(-8px);
  }
}

/* Свечение изнутри: вспыхивает и мягко тает */
.chest-glow {
  position: absolute;
  left: 50%;
  bottom: 8px;
  width: 110px;
  height: 70px;
  transform: translateX(-50%);
  border-radius: 9999px;
  background: radial-gradient(closest-side, rgba(251, 191, 36, 0.55), rgba(251, 191, 36, 0));
  pointer-events: none;
  animation: chest-glow 1.1s ease-out forwards;
}

@keyframes chest-glow {
  0% {
    opacity: 0;
    scale: 0.4;
  }
  45% {
    opacity: 1;
  }
  100% {
    opacity: 0.35;
    scale: 1.15;
  }
}

/* Иконка награды вылетает из сундука вверх */
.chest-reward {
  position: absolute;
  left: 50%;
  bottom: 6px;
  font-size: 1.75rem;
  color: #d97706;
  pointer-events: none;
  animation: chest-reward 0.9s cubic-bezier(0.34, 1.45, 0.64, 1) 0.15s backwards;
}

@keyframes chest-reward {
  0% {
    opacity: 0;
    transform: translate(-50%, 10px) scale(0.4);
  }
  55% {
    opacity: 1;
    transform: translate(-50%, -44px) scale(1.25);
  }
  100% {
    opacity: 1;
    transform: translate(-50%, -38px) scale(1);
  }
}

/* Искры: разлёт из сундука по своим углам, каскад через --i */
.chest-spark {
  position: absolute;
  left: 50%;
  bottom: 16px;
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  background: #fbbf24;
  pointer-events: none;
  animation: chest-spark 0.75s ease-out calc(0.15s + var(--i) * 0.05s) backwards;
}

@keyframes chest-spark {
  0% {
    opacity: 0;
    transform: translate(0, 0) scale(0.3);
  }
  35% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translate(var(--dx), var(--dy)) scale(1);
  }
}

.chest-phrase {
  text-align: center;
  animation: chest-phrase-in 0.5s ease-out 0.55s backwards;
}

.chest-hint {
  text-align: center;
  animation: chest-phrase-in 0.5s ease-out 0.45s backwards;
}

@keyframes chest-phrase-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* reduced-motion: открытие мгновенное — крышка откинута, награда
   на месте, без искр и вспышки */
@media (prefers-reduced-motion: reduce) {
  .anim-swing {
    animation: none;
  }
  .chest--open .chest-lid {
    animation: none;
    transform: rotate(-24deg) translateY(-8px);
  }
  .chest-glow,
  .chest-spark {
    display: none;
  }
  .chest-reward {
    animation: none;
    transform: translate(-50%, -38px);
  }
  .chest-phrase,
  .chest-hint {
    animation: none;
  }
}
</style>
