import '@/shared/styles/theme.css'

import { VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import { createApp } from 'vue'

import App from '@/app/app.vue'
import { router } from '@/app/router'
import { configureApiClient } from '@/shared/api/api-client'
import { i18n } from '@/shared/i18n/i18n'

if (import.meta.env.VITE_API_MODE === 'mock') {
  const { startMockApi } = await import('#mock-api/browser.ts')
  await startMockApi()
}

configureApiClient()

createApp(App).use(createPinia()).use(VueQueryPlugin).use(i18n).use(router).mount('#app')
