import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  timeout: 15_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    contextOptions: { reducedMotion: 'reduce' },
    baseURL: 'http://localhost:4173',
    locale: 'vi-VN',
    trace: 'on-first-retry',
    actionTimeout: 5_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'bun run build:bundle && bun run preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    env: { VITE_API_MODE: 'mock', VITE_SAMPLE_DATA: 'fixed' },
    reuseExistingServer: !process.env.CI,
  },
})
