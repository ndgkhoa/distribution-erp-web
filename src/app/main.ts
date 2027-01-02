import '@/app/zod-without-eval'
import '@/shared/styles/theme.css'

import { VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import { createApp } from 'vue'

import App from '@/app/app.vue'
import { recoverFromPageLoadFailure } from '@/app/page-load-failure'
import { queryClient } from '@/app/query-client'
import { router } from '@/app/router'
import { guardSession } from '@/app/session-guard'
import { configureApiClient } from '@/shared/api/api-client'
import { usePreferencesStore } from '@/shared/composables/use-preferences-store'
import { RESET_SAMPLE_DATA } from '@/shared/composables/use-sample-data'
import { i18n } from '@/shared/i18n/i18n'

const app = createApp(App)

await Promise.all([loadErrorMonitoring(), loadMockApi()])

configureApiClient(() => {
  queryClient.clear()
  void router.push({ path: '/login', query: { next: router.currentRoute.value.fullPath } })
})
guardSession(router, queryClient)
recoverFromPageLoadFailure(router)

app.use(createPinia()).use(VueQueryPlugin, { queryClient }).use(i18n).use(router)
usePreferencesStore()
await router.isReady()
app.mount('#app')

async function loadErrorMonitoring(): Promise<void> {
  if (!import.meta.env.VITE_SENTRY_DSN) return
  const { startErrorMonitoring } = await import('@/app/error-monitoring')
  startErrorMonitoring(app, import.meta.env.VITE_SENTRY_DSN)
}

async function loadMockApi(): Promise<void> {
  if (import.meta.env.VITE_API_MODE !== 'mock') return
  const { startMockApi } = await import('#mock-api/browser.ts')
  app.provide(RESET_SAMPLE_DATA, await startMockApi(import.meta.env.VITE_SAMPLE_DATA === 'fixed'))
}
