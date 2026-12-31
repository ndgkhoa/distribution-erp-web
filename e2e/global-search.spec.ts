import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

async function signIn(page: Page, user: string): Promise<void> {
  await page.goto('/')
  await page.getByLabel('Email').fill(`${user}@erp.example`)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page.getByRole('button', { name: 'Tìm kiếm' })).toBeVisible()
}

test('a document is found and opened with the keyboard alone', async ({ page }) => {
  await signIn(page, 'manager')
  await page.keyboard.press('Control+k')
  await page.keyboard.type('2026-00001')
  await expect(page.getByRole('option', { name: /SO-2026-00001/ })).toBeVisible()
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations).toEqual([])

  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/purchase-orders/po-2026-00001')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('Enter opens the first result and Escape closes the search', async ({ page }) => {
  await signIn(page, 'sales')
  await page.getByRole('button', { name: 'Tìm kiếm' }).click()
  await page.getByRole('textbox', { name: 'Tìm kiếm' }).fill('nuoc cam')
  await expect(page.getByRole('option').first()).toHaveAttribute('data-highlighted', '')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/products/product-du-005')

  await page.keyboard.press('Control+k')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('sales staff do not find what they may not open', async ({ page }) => {
  await signIn(page, 'sales')
  await page.keyboard.press('Control+k')
  await page.keyboard.type('po-2026')
  await expect(page.getByText('Không tìm thấy kết quả nào')).toBeVisible()
  await expect(page.getByRole('option')).toHaveCount(0)
})

test('the search fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await signIn(page, 'manager')
  await page.getByRole('button', { name: 'Tìm kiếm' }).click()
  await page.getByRole('textbox', { name: 'Tìm kiếm' }).fill('cong ty')
  await expect(page.getByRole('option').first()).toBeVisible()
  const list = page.getByRole('listbox')
  expect(await list.evaluate((box) => box.scrollWidth - box.clientWidth)).toBe(0)
  await expect(page.getByText('9900000094', { exact: true })).toBeInViewport({ ratio: 1 })
})
