import { defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'distribution-erp',
    compatibilityDate: '2026-12-31',
    assets: { notFoundHandling: 'single-page-application' },
    workersDev: true,
  },
})
