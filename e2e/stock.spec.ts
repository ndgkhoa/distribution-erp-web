import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

async function openAs(page: Page, path: string, email: string): Promise<void> {
  await page.goto(path)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

async function choose(page: Page, field: string, option: string): Promise<void> {
  await page.getByRole('combobox', { name: field, exact: true }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

test('a manager follows a product from its stock to the ledger', async ({ page }) => {
  await openAs(page, '/stock', 'manager@erp.example')
  await choose(page, 'Kho', 'Kho Bình Tân')
  await page.getByRole('searchbox').fill('nuoc suoi')
  const row = page.getByRole('row', { name: /Nước suối Hồ Mây 500 ml/ })
  await expect(row).toContainText('1.666')
  await expect(row).toContainText('3.200 đ')
  await expect(row).toContainText('Đủ hàng')

  await expect(page.getByRole('columnheader', { name: 'Mức tồn' })).toBeInViewport({ ratio: 1 })

  await row.getByRole('link').click()
  await expect(page.getByRole('heading', { name: 'Nước suối Hồ Mây 500 ml' })).toBeVisible()
  await expect(page.getByRole('row', { name: /Kho Bình Tân/ })).toContainText('1.666')
  await page.getByRole('link', { name: 'Xem sổ kho' }).click()
  await expect(page.getByText('1–3 trong 3')).toBeVisible()
  await expect(page.getByRole('row', { name: /SC-2026-00003/ })).toContainText('-14')
  await expect(page.getByRole('row', { name: /SC-2026-00003/ })).toContainText('15/12/2026')

  await page.getByLabel('Đến ngày').fill('2026-12-10')
  await page.getByLabel('Đến ngày').press('Tab')
  await expect(page.getByText('1–2 trong 2')).toBeVisible()
})

test('missing stock is filtered', async ({ page }) => {
  await openAs(page, '/stock', 'manager@erp.example')
  await choose(page, 'Mức tồn', 'Hết hàng')

  await expect(page).toHaveURL(/level=out/)
  await expect(page.getByRole('row', { name: /Đủ hàng/ })).toHaveCount(0)
  await expect(page.getByRole('row', { name: /Hết hàng/ }).first()).toBeVisible()
})

test('warehouse staff see their own warehouse without costs', async ({ page }) => {
  await openAs(page, '/stock', 'warehouse.hn@erp.example')

  await expect(page.getByRole('row', { name: /Kho Long Biên/ }).first()).toBeVisible()
  await expect(page.getByRole('row', { name: /Kho Bình Tân/ })).toHaveCount(0)
  await expect(page.getByRole('columnheader', { name: 'Giá vốn' })).toHaveCount(0)
  await expect(page.getByRole('combobox', { name: 'Kho', exact: true })).toHaveCount(0)
})
