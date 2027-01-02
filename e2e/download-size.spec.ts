import { gzipSync } from 'node:zlib'

import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const BYTES_PER_KILOBYTE = 1000

async function measureScripts(page: Page, open: () => Promise<void>): Promise<number> {
  const sizes: Promise<number>[] = []
  page.on('response', (response) => {
    if (response.request().resourceType() !== 'script') return
    sizes.push(response.body().then((body) => gzipSync(body).byteLength))
  })
  await open()
  await page.waitForLoadState('networkidle')
  const total = (await Promise.all(sizes)).reduce((sum, size) => sum + size, 0)
  return total / BYTES_PER_KILOBYTE
}

test('the sign-in page and the dashboard stay within their download budget', async ({ page }) => {
  const signInPage = await measureScripts(page, async () => {
    await page.goto('/login')
    await expect(page.getByLabel('Email')).toBeVisible()
  })
  expect(signInPage).toBeGreaterThan(100)
  expect(signInPage).toBeLessThan(550)

  await page.getByLabel('Email').fill('manager@erp.example')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  const dashboard = await measureScripts(page, async () => {
    await page.getByRole('button', { name: 'Đăng nhập' }).click()
    await expect(page.getByRole('img', { name: /^Doanh thu/ })).toBeVisible()
  })
  expect(dashboard).toBeGreaterThan(100)
  expect(dashboard).toBeLessThan(210)
})
