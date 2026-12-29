<script setup lang="ts">
// ============================================================
// pages/achievements.vue — все бейджи.
// ============================================================
import { computed, onMounted } from 'vue'
import { useT } from '~/composables/useI18n'
import { useProgress } from '~/composables/useProgress'
import { ACHIEVEMENTS } from '#shared/achievements'
import BadgeCard from '~/components/BadgeCard.vue'

const t = useT()
const {progress, progressReady, ensureLoaded} = useProgress()
onMounted(() => {
  void ensureLoaded()
})

const badges = computed(() =>
  ACHIEVEMENTS.map((a) => ({ achievement: a, unlocked: !!progress.value.achievements[a.id] })),
)
const unlockedCount = computed(() => badges.value.filter((b) => b.unlocked).length)
</script>

<template lang="pug">
h1.text-2xl.font-bold.text-primary {{ t('ach.title') }}
//- Счётчик и статусы бейджей зависят от прогресса — до загрузки
//- показываем скелетон сетки (иначе пустая сетка «выпрыгивает» снизу)
p(class="text-base-content/60 mb-2" v-if="progressReady") {{ t('ach.subtitle', { n: unlockedCount, total: ACHIEVEMENTS.length }) }}
div(class="text-base-content/60 mb-2" v-else='')
  .skeleton.h-4.w-64

.grid.grid-cols-2(v-if="progressReady" class="sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7 gap-2 lg:gap-2")
  BadgeCard.anim-pop(
    v-for="(b, i) in badges"
    :key="b.achievement.id"
    :style="{ '--anim-i': Math.min(i, 8) }"
    :achievement="b.achievement"
    :unlocked="b.unlocked"
  )

.grid.grid-cols-2(v-else='' aria-busy="true" class="sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7 gap-2 lg:gap-2")
  .card.bg-base-100.shadow-sm.border.border-base-300(v-for="i in 7" :key="i")
    .card-body.gap-1.items-center.text-center(class="p-2.5")
      .skeleton.rounded-full.size-10
      .skeleton.h-4(class="w-3/4")
      .skeleton.h-5.w-16.rounded-full
</template>
