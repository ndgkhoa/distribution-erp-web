import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const TODAY = new Date('2026-12-31T03:00:00Z')

async function signIn(page: Page, user: string): Promise<void> {
  await page.getByLabel('Email').fill(`${user}@erp.example`)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(TODAY)
  await page.goto('/')
})

test('every figure opens the list it was counted from', async ({ page }) => {
  await signIn(page, 'manager')
  await page.getByRole('link', { name: /^Doanh thu/ }).click()
  await expect(page).toHaveURL('/deliveries?status=posted&from=2026-12-02&to=2026-12-31')
  await expect(page.getByRole('main').getByText('663.480 đ').first()).toBeVisible()
  await expect(page.getByText('147.480 đ')).toBeVisible()

  await page.goBack()
  const stockTile = page.getByRole('link', { name: /^Giá trị tồn kho/ })
  const value = /[\d.]+ đ/.exec((await stockTile.textContent()) ?? '')?.[0] ?? 'missing'
  await stockTile.click()
  await expect(page.getByRole('main').getByText(value, { exact: true })).toBeVisible()
})

test('the period is kept in the address and changes every figure', async ({ page }) => {
  await signIn(page, 'manager')
  await expect(page.getByText('Cao nhất ngày 30/12/2026: 663.480 đ')).toBeVisible()
  await page.getByRole('combobox', { name: 'Kỳ xem' }).click()
  await page.getByRole('option', { name: 'Hôm nay' }).click()

  await expect(page).toHaveURL('/?period=today')
  await expect(page.getByText('Chưa giao đơn nào trong kỳ này').first()).toBeVisible()
  await expect(page.getByRole('link', { name: /^Doanh thu/ })).toContainText('0 đ')
})

test('the chart has a description and a table with the same figures', async ({ page }) => {
  await signIn(page, 'manager')
  await expect(
    page.getByRole('img', { name: /Doanh thu theo ngày. Cao nhất ngày 30\/12\/2026/ }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Xem dạng bảng' }).click()
  await expect(page.getByRole('row', { name: /30\/12\/2026/ })).toContainText('663.480 đ')
})

test('the chart library is loaded only for who sees the chart', async ({ page }) => {
  const scripts: string[] = []
  page.on('request', (request) => scripts.push(request.url()))
  await signIn(page, 'sales')
  await expect(page.getByRole('heading', { name: 'Việc cần làm' })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Doanh thu/ })).toHaveCount(0)
  expect(scripts.filter((url) => url.includes('revenue-chart'))).toEqual([])

  await page.getByRole('link', { name: /Đơn bán nháp chưa xác nhận/ }).click()
  await expect(page.getByRole('link', { name: 'SO-2026-00003' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'SO-2026-00001' })).toHaveCount(0)
})
