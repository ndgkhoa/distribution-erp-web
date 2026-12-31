import { readFile } from 'node:fs/promises'

import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

async function open(page: Page, path: string): Promise<void> {
  await page.goto(path)
  await page.getByLabel('Email').fill('manager@erp.example')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
}

async function exportList(page: Page): Promise<{ name: string; text: string }> {
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Xuất CSV' }).click()
  const download = await downloading
  return { name: download.suggestedFilename(), text: await readFile(await download.path(), 'utf8') }
}

test('the file has what the filters leave, in readable Vietnamese', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-31T03:00:00Z'))
  await open(page, '/sales-orders?status=draft')
  await expect(page.getByRole('link', { name: 'SO-2026-00003' })).toBeVisible()

  const { name, text } = await exportList(page)

  expect(name).toBe('Đơn bán hàng 2026-12-31.csv')
  expect(text.startsWith('\uFEFFSố đơn,Ngày đặt,Trạng thái')).toBe(true)
  expect(text).toContain('SO-2026-00003')
  expect(text).not.toContain('SO-2026-00001')
})

test('the file has every page of a long list', async ({ page }) => {
  await open(page, '/products?page_size=10&page=2')
  const range = await page.getByText(/^11–20 trong \d+$/).textContent()
  const { text } = await exportList(page)

  expect(text.trim().split('\r\n')).toHaveLength(Number(range?.split(' ').at(-1)) + 1)
})

test('there is nothing to export from an empty list', async ({ page }) => {
  await open(page, '/products?q=khong-co-hang-nay')
  await expect(page.getByText('Không có kết quả phù hợp')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Xuất CSV' })).toHaveCount(0)
})
