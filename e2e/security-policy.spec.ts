import { expect, test } from '@playwright/test'

const PATHS = [
  '/',
  '/users',
  '/products/new',
  '/products/product-du-005/edit',
  '/partners/partner-8',
  '/stock/movements',
  '/stock/counts/sc-2026-00004',
  '/purchase-orders/po-2026-00003/edit',
  '/receipts/gr-2026-00001',
  '/sales-orders/so-2026-00001',
  '/deliveries/do-2026-00001',
  '/settings',
]

test('no screen needs more than the security policy allows', async ({ page }) => {
  test.setTimeout(60_000)
  const refusals: string[] = []
  page.on('console', (message) => {
    if (message.text().includes('Content Security Policy')) refusals.push(`${page.url()} ${message.text()}`)
  })
  const response = await page.goto('/')
  expect(response?.headers()['content-security-policy']).toContain("script-src 'self'")
  await page.getByLabel('Email').fill('admin@erp.example')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  const chart = page.getByRole('img', { name: /^Doanh thu/ })
  await chart.hover()
  await expect(chart.getByText('Lãi gộp')).toBeVisible()

  for (const path of PATHS) {
    await page.goto(path)
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('[aria-busy=true]')).toHaveCount(0)
  }

  await page.getByRole('button', { name: 'Thao tác với Kho Bình Tân' }).click()
  await page.getByRole('menuitem', { name: 'Sửa tên' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(refusals).toEqual([])
})
