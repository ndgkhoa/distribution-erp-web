import { fileURLToPath } from 'node:url'

import { sentryVitePlugin } from '@sentry/bundler-plugins/vite'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'
import vueRouter from 'vue-router/vite'

import { readSecurityHeaders } from './tools/read-security-headers.ts'

export default defineConfig({
  plugins: [
    vueRouter({ routesFolder: 'src/pages', dts: 'src/route-map.d.ts', caseSensitive: true }),
    vue(),
    tailwindcss(),
    Boolean(process.env.SENTRY_AUTH_TOKEN) &&
      sentryVitePlugin({
        org: 'ndgkhoa',
        project: 'distribution-erp',
        telemetry: false,
      }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    proxy: { '/v1': 'http://localhost:9090' },
  },
  preview: { headers: readSecurityHeaders() },
  test: {
    coverage: {
      include: ['src/**', 'kernel/**', 'mock-api/**'],
      exclude: ['src/shared/{ui,api/generated}/**'],
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: ['{kernel,mock-api}/**/*.test.ts', 'tools/**/*.test.js'],
        },
      },
      { extends: true, test: { name: 'dom', environment: 'jsdom', include: ['src/**/*.test.ts'] } },
    ],
  },
})
