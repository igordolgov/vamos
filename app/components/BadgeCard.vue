<script setup lang="ts">
// ============================================================
// BadgeCard.vue — карточка достижения.
// ============================================================
import { useT, useLocale } from '~/composables/useI18n'
import type { Achievement } from '#shared/achievements'

const props = defineProps<{
  achievement: Achievement
  unlocked: boolean
  /** Компактный режим (дашборд): без описания */
  compact?: boolean
}>()

const t = useT()
const locale = useLocale()
</script>

<template lang="pug">
.card(:class="unlocked ? 'bg-base-100 shadow-sm border border-accent/40' : 'bg-base-200 opacity-60'")
  .card-body.gap-1.items-center.text-center(class="p-2.5 lg:p-1.5")
    //- На десктопе иконка и поля компактнее: бейджи сеткой 7×4
    //- должны умещаться в один экран (768px высоты)
    AppIcon(:name="achievement.icon" class="text-4xl lg:text-2xl" :class="unlocked ? 'text-primary' : 'opacity-40 text-base-content/40'")
    h3.font-semibold.text-sm(:class="unlocked ? 'text-primary' : 'text-base-content/50'")
      | {{ locale === 'es' ? achievement.titleEs : achievement.titleRu }}
    p.text-xs(v-if="!compact" class="text-base-content/60 lg:line-clamp-2") {{ achievement.descRu }}
    //- Чип статуса («Получено»/«Не получено») — только на странице
    //- достижений; на главной (compact) он не нужен: там и так только
    //- полученные, а чип выглядит лишней кнопкой (запрос пользователя)
    span.badge.badge-sm(v-if="!compact" :class="unlocked ? 'badge-success' : 'badge-ghost'")
      | {{ unlocked ? t('ach.unlocked') : t('ach.locked') }}
</template>
