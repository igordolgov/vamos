// router.options.ts
import type { RouterConfig } from '@nuxt/schema'

export default <RouterConfig>{
  scrollBehavior(to, from, savedPosition) {
    // Если пользователь вернулся кнопкой «Назад» — сохраняем позицию
    if (savedPosition) return savedPosition
    // Во всех остальных случаях — скроллим наверх
    return { top: 0 }
  },
}
