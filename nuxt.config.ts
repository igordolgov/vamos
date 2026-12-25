// ============================================================
// nuxt.config.ts — конфигурация приложения «¡Vamos!»
// Стек: Nuxt 4 + PWA (@vite-pwa/nuxt) + Tailwind CSS 4 + DaisyUI 5 + Pug
// ============================================================

import { execSync } from 'node:child_process'
import tailwindcss from '@tailwindcss/vite'
import { defineNuxtConfig } from 'nuxt/config'

// ============================================================
// Бейдж сборки: коммит и время, вшитые в сборку. Показывается в
// Настройках → «О приложении» (строка «Версия») — так видно, какая
// версия реально крутится на сервере, и проверяется работа
// самообновления (scripts/auto-update.sh): после ночной сборки
// коммит должен совпасть с последним на GitHub.
// Вне git-репо (архив без .git) — 'unknown', строка версии
// в настройках просто не показывается.
// ============================================================
const buildCommit = ((): string => {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim()
  } catch {
    return 'unknown'
  }
})()
const buildTime = new Date().toISOString()

export default defineNuxtConfig({
  // Дата совместимости API-поведения Nuxt (см. документацию Nuxt 4)
  compatibilityDate: '2025-07-15',

  devtools: { enabled: false },

  // Pug используется в шаблонах .vue SFC (<template lang="pug">).
  // @vitejs/plugin-vue компилирует Pug «из коробки», достаточно пакета pug.
  // Отдельный модуль не нужен.

  modules: [
    // PWA: service worker + веб-манифест (установка на устройство, оффлайн)
    '@vite-pwa/nuxt',
  ],

  // Глобальные стили: Tailwind 4 + кастомные темы DaisyUI 5
  css: ['~/assets/css/main.css'],

  // Строгий TypeScript во всём проекте
  typescript: {
    strict: true,
    typeCheck: false, // проверка выполняется отдельно: bun run typecheck
    tsConfig: {
      compilerOptions: {
        // Индексация массивов защищена порядком данных — строгая
        // noUncheckedIndexedAccess создаёт шум без пользы
        noUncheckedIndexedAccess: false,
      },
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },

  // ============================================================
  // Серверная часть (Nitro): пути и настройки
  // ============================================================
  runtimeConfig: {
    // Путь к файлу SQLite (node:sqlite, без нативных зависимостей).
    // Переопределяется переменной окружения NUXT_DB_PATH.
    dbPath: 'db/custom.db',
    // Бейдж сборки (см. выше): значения вычисляются при `bun run build`
    // и вшиваются в бандл; клиент видит их в Настройках → «О приложении»
    public: {
      buildCommit,
      buildTime,
    },
  },
  // ============================================================
  // Nitro: предварительное сжатие статических ресурсов.
  // Для каждого файла в public/ при сборке создаются .gz и .br —
  // сервер отдаёт их по Accept-Encoding: на медленном интернете
  // бандл приходит в 3–4 раза меньше байт без правок Caddy
  // ============================================================
  nitro: {
    compressPublicAssets: true,
  },


  // ============================================================
  // PWA — манифест и service worker
  // ============================================================
  pwa: {
    // «Prompt»: новый service worker устанавливается и ЖДЁТ, пока
    // пользователь закроет приложение — активируется при следующем
    // запуске. Почему НЕ autoUpdate: при подмене worker посреди сессии
    // cleanupOutdatedCaches удаляет старые чанки, открытая страница
    // продолжает жить со старым кодом, и её ленивый импорт (например
    // #shared/stats на главной) получает 404 — Nuxt перехватывает
    // ошибку чанка и делает полный reload страницы. Пользователь видит
    // это как «программа перезагружается при переходе на главную».
    // Режим prompt держит старые чанки валидными до перезапуска,
    // обновление подхватывается при очередном холодном старте (жалоба)
    registerType: 'prompt',
    includeAssets: ['robots.txt'],

    manifest: {
      id: '/',
      name: '¡Vamos! — учим латиноамериканский испанский',
      short_name: '¡Vamos!',
      description:
        'Изучение латиноамериканского испанского: самые употребительные слова, комбинаторные фразы, статистика и проекции «выучишь — будешь знать».',
      lang: 'ru',
      dir: 'ltr',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      orientation: 'portrait-primary',
      background_color: '#fdf6ec',
      theme_color: '#c25a3a',
      categories: ['education'],
      icons: [
        { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },

    // В dev-режиме service worker тоже включён — можно проверить PWA сразу
    devOptions: { enabled: true },

    // Конфигурация автогенерации service worker (workbox-build).
    // В @vite-pwa/nuxt 2.x ключ называется generateSW (старое имя workbox устарело).
    generateSW: {
      // ВАЖНО: @vite-pwa/nuxt по умолчанию добавляет в sw.js
      // NavigationRoute(createHandlerBoundToURL('/')), но SSR-приложение
      // не имеет готового index.html — «/» нет в прекеше, и
      // createHandlerBoundToURL бросает ошибку при вычислении sw.js:
      // service worker вообще не регистрируется (нет ни офлайна,
      // ни предложения установки). Явно отключаем: офлайн даёт
      // runtime-кеш страниц (NetworkFirst) ниже
      navigateFallback: undefined,
      // Прекеш всех статических ресурсов: чанки JS (в том числе код
      // ленивых маршрутов), стили, иконки, шрифты, полная инструкция
      // ЧаВо (public/vamos-faq.pdf — «Полная инструкция» со страницы
      // /faq). Манифест добавляется модулем сам — включать его в
      // globPatterns не нужно (дубликат)
      globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2,pdf}'],
      // Приложение — SSR (готового index.html в сборке нет), поэтому
      // офлайн-работа страниц обеспечивается runtime-кешем: HTML и
      // пейлоад гидратации кешируются при просмотре онлайн и открываются
      // без сети при следующих визитах (Workbox: NetworkFirst с таймаутом)
      runtimeCaching: [
        {
          // Страницы: сеть с таймаутом 2 с → последний кеш.
          // NetworkFirst (не SWR) — HTML должен обновляться сразу после
          // деплоя: в нём имена входных чанков новой версии
          urlPattern: ({ request }) => request.mode === 'navigate',
          handler: 'NetworkFirst',
          options: {
            cacheName: 'vamos-pages',
            networkTimeoutSeconds: 2,
            expiration: { maxEntries: 64, maxAgeSeconds: 60 * 60 * 24 * 14 },
          },
        },
        {
          // Пейлоады гидратации Nuxt (клиентская навигация):
          // StaleWhileRevalidate — мгновенная отдача из кеша, обновление
          // в фоне. Пейлоад — только данные страниц (без имён чанков),
          // устаревшая копия безвредна, а каждая клиентская навигация
          // больше не ждёт сеть (жалоба: «вкладки открываются долго»
          // на мобильном интернете — до 2 с ожидания на переход)
          urlPattern: /\/_payload\.json(\?.*)?$/,
          handler: 'StaleWhileRevalidate',
          options: {
            cacheName: 'vamos-payload',
            expiration: { maxEntries: 64, maxAgeSeconds: 60 * 60 * 24 * 14 },
          },
        },
        {
          // Метаданные приложения Nuxt (/builds/meta/…): клиентский
          // роутер читает их при навигации — отдаём из кеша мгновенно,
          // обновляем в фоне (аналогично пейлоадам)
          urlPattern: /\/builds\//,
          handler: 'StaleWhileRevalidate',
          options: {
            cacheName: 'vamos-builds',
            expiration: { maxEntries: 8, maxAgeSeconds: 60 * 60 * 24 * 7 },
          },
        },
        {
          // GET /api: последний успешный ответ доступен офлайн.
          // Прогресс при этом и так дублируется в localStorage,
          // POST/PUT прогресса при офлайне повторяются сами
          // (очередь в useProgress)
          urlPattern: ({ url, request }) =>
            url.pathname.startsWith('/api/') && request.method === 'GET',
          handler: 'NetworkFirst',
          options: {
            cacheName: 'vamos-api',
            networkTimeoutSeconds: 2,
            expiration: { maxEntries: 32, maxAgeSeconds: 60 * 60 * 24 },
          },
        },
      ],
    },

    client: {
      // Кнопка «Установить приложение» внутри интерфейса
      installPrompt: true,
      // Часовая проверка sw.js (fetch без кеша + registration.update())
      // при открытой вкладке: долгие сессии узнают о новой версии
      // без перезагрузки страницы, баннер «Доступна новая версия»
      // появляется сам. На смене страниц браузер проверяет sw.js
      // и без этого (раз в сутки)
      periodicSyncForUpdates: 3600,
    },
  },

  // ============================================================
  // HTML «шапка»: заголовок, иконки, мгновенное применение темы.
  // Скрипт до первой отрисовки читает localStorage; если там нет
  // валидного значения — светлая (системную тему НЕ слушаем:
  // тёмная включается только вручную).
  // ============================================================
  app: {
    // Плавная смена экранов: новый подъезжает снизу, старый тает
    // (CSS в main.css, только transform/opacity; query-изменения
    // внутри страницы — например ?mode=… практики — переход
    // не запускают: компонент тот же)
    pageTransition: { name: 'page', mode: 'out-in' },

    head: {
      htmlAttrs: { lang: 'ru' },
      title: '¡Vamos! — учим латиноамериканский испанский',
      meta: [
        { charset: 'utf-8' },
        // viewport-fit=cover: в установленном PWA на iPhone контент
        // заходит под «уши» и хоум-бар — шапка добирает отступ сверху
        // (safe-area-inset-top), нижняя навигация — снизу (уже есть).
        // interactive-widget=resizes-visual (запрос пользователя):
        // при открытии клавиатуры сжимается только ВИЗУАЛЬНЫЙ вьюпорт —
        // фиксированная нижняя навигация остаётся прижатой к настоящему
        // низу страницы и УХОДИТ ПОД КЛАВИАТУРУ, а не поднимается над ней.
        // Прежний resizes-content перестраивал страницу над клавиатурой —
        // футер всплывал и закрывал пол-экрана при вводе. Сфокусированное
        // поле ввода браузер сам подскроллит в видимую область.
        // Белая полоса под клавиатурой на тёмной теме больше не вспыхнет:
        // канва html/body окрашена в цвет темы (main.css, background-color
        // var(--color-base-200) на html и body)
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-visual' },
        { name: 'description', content: 'Латиноамериканский испанский: слова, фразы, статистика и проекции «выучишь — будешь знать».' },
        { name: 'theme-color', content: '#c25a3a' },
      ],
      link: [
        { rel: 'icon', type: 'image/png', href: '/favicon.png' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
        // МАНИФЕСТ: без ссылки в head браузер не считает страницу
        // устанавливаемой PWA — модуль манифест по адресу
        // /manifest.webmanifest отдаёт, но link не вставляет,
        // поэтому предложение установки не появлялось никогда
        { rel: 'manifest', href: '/manifest.webmanifest' },
      ],
      script: [
        {
          // Раннее применение сохранённой темы (до гидратации), дефолт — светлая.
          // Легаси-значение 'dark' из старых версий тоже признаём.
          // Там же — meta theme-color под тему: динамическая правка
          // (useTheme.applyThemeColor) срабатывала только после монтирования,
          // до него Chrome красил зону за клавиатурой светлой терракотой
          // статичной меты — в тёмной теме контрастная полоса при вводе
          innerHTML: `(function(){try{var t=localStorage.getItem('vamos.theme');t=(t==='vamos-dark'||t==='dark')?'vamos-dark':'vamos-light';document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='vamos-dark'?'#101419':'#c25a3a');}catch(e){}})();`,
        },
      ],
    },
  },
})
