import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const CUSTOMER = 'Công ty CP Bán lẻ Phố Xanh'

async function openAs(page: Page, user: string, path: string): Promise<void> {
  await page.goto(path)
  await page.getByLabel('Email').fill(`${user}@erp.example`)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

test('an accountant goes from the debts by age to a ledger and its documents', async ({ page }) => {
  await openAs(page, 'accountant', '/receivables')
  await expect(page.getByRole('row', { name: new RegExp(CUSTOMER) })).toContainText('416.558 đ')
  await page.getByRole('link', { name: CUSTOMER }).click()

  await expect(page.getByRole('heading', { name: CUSTOMER })).toBeVisible()
  await expect(page.getByRole('row', { name: /^Số dư cuối kỳ/ })).toContainText('416.558 đ')
  await page.getByLabel('Từ ngày').fill('2099-01-01')
  await expect(page.getByRole('row', { name: /^Số dư đầu kỳ/ })).toContainText('416.558 đ')
  await expect(page.getByRole('link', { name: 'DO-2026-00001' })).toHaveCount(0)
  await page.getByLabel('Từ ngày').fill('')
  await page.getByRole('link', { name: 'PM-2026-00001' }).click()
  await expect(page.getByRole('heading', { name: 'PM-2026-00001' })).toBeVisible()
})

test('a debt past its due date reaches the dashboard and the accountant', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByLabel('Email')).toBeVisible()
  await page.clock.setFixedTime(new Date('2027-03-15T03:00:00Z'))
  await openAs(page, 'manager', '/')
  await page.getByRole('link', { name: /^Công nợ quá hạn/ }).click()
  await expect(page).toHaveURL('/receivables?age=overdue')
  await expect(page.getByRole('link', { name: CUSTOMER })).toBeVisible()
})

test('a salesperson cannot open the debts of every customer', async ({ page }) => {
  await openAs(page, 'sales', '/receivables')
  await expect(page.getByText('Bạn không có quyền xem trang này')).toBeVisible()
})

test('a manager finds the orders that wait for credit', async ({ page }) => {
  await openAs(page, 'manager', '/sales-orders?hold=credit')
  await expect(page.getByRole('combobox', { name: 'Vướng mắc' })).toContainText('Chờ duyệt cho nợ')
  await expect(page.getByText('Không có kết quả phù hợp')).toBeVisible()
})
