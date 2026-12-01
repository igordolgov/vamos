// ============================================================
// setup.ts — глобальная настройка компонентных тестов.
// AppIcon в приложении регистрируется Nuxt автоматически
// (папка app/components), при прямом mount() — нет,
// поэтому регистрируем глобально для всех тестов.
// ============================================================
import { config } from '@vue/test-utils'
import AppIcon from '../../app/components/AppIcon.vue'

config.global.components = { AppIcon }
