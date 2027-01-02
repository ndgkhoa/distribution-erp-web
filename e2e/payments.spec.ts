import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

async function openAs(page: Page, user: string, path: string): Promise<void> {
  await page.goto(path)
  await page.getByLabel('Email').fill(`${user}@erp.example`)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

async function chooseCustomer(page: Page): Promise<void> {
  await page.getByRole('combobox', { name: /^Tìm khách hàng/ }).fill('pho xanh')
  await page.getByRole('option', { name: 'Công ty CP Bán lẻ Phố Xanh', exact: false }).first().click()
  await expect(page.getByRole('cell', { name: 'DO-2026-00001' })).toBeVisible()
}

test('an accountant records a payment, splits it again, and a manager cancels it', async ({ page }) => {
  test.slow()
  await openAs(page, 'accountant', '/payments/new')
  await chooseCustomer(page)
  const applied = page.getByLabel('Số tiền trả cho DO-2026-00001')

  await page.getByLabel('Số tiền', { exact: true }).fill('5000')
  await expect(applied).toHaveValue('5.000')
  await applied.fill('3000')
  await expect(page.getByText('Dư ra, giữ làm tiền trả trước 2.000 đ')).toBeVisible()
  await page.getByRole('button', { name: 'Chia lại theo hạn' }).click()
  await expect(applied).toHaveValue('5.000')
  await page.getByRole('button', { name: 'Lưu phiếu thu' }).click()

  await expect(page.getByRole('heading', { name: /^PM-/ })).toBeVisible()
  await expect(page.getByRole('cell', { name: '5.000 đ' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Hủy phiếu' })).toHaveCount(0)
  const path = new URL(page.url()).pathname

  await page.getByRole('link', { name: 'Chia lại tiền' }).click()
  await applied.fill('1000')
  await page.getByRole('button', { name: 'Lưu cách chia' }).click()
  await expect(page.getByRole('heading', { name: 'Đã trả cho' })).toBeVisible()
  await expect(page.getByText('4.000 đ')).toBeVisible()

  await page.getByRole('banner').getByRole('button').last().click()
  await page.getByRole('menuitem', { name: 'Đăng xuất' }).click()
  await openAs(page, 'manager', path)
  await page.getByRole('button', { name: 'Hủy phiếu' }).click()
  await page.getByLabel('Lý do').fill('Nhập nhầm khách hàng')
  await page.getByRole('dialog').getByRole('button', { name: 'Hủy phiếu' }).click()
  await expect(page.getByRole('main').getByText('Đã hủy', { exact: true })).toBeVisible()
})

test('a payment cannot give a delivery more than is owed', async ({ page }) => {
  await openAs(page, 'accountant', '/payments/new')
  await page.getByRole('button', { name: 'Lưu phiếu thu' }).click()
  await expect(page.getByText('Không được để trống')).toBeVisible()
  await expect(page.getByText('Giá trị không hợp lệ')).toBeVisible()

  await chooseCustomer(page)
  await page.getByLabel('Số tiền', { exact: true }).fill('900000000')
  const applied = page.getByLabel('Số tiền trả cho DO-2026-00001')
  await applied.fill('900000000')
  await expect(page.getByText('Vượt số còn nợ')).toBeVisible()
  await applied.fill('0')
  await page.getByLabel('Số tiền', { exact: true }).fill('1000')
  await applied.fill('2000')
  await expect(page.getByText('Tổng tiền trả cho các phiếu lớn hơn số tiền thu')).toBeVisible()
})

test('sales staff see what their customer owes, and no payment', async ({ page }) => {
  await openAs(page, 'sales', '/partners/partner-8')

  await expect(page.getByRole('heading', { name: 'Công nợ' })).toBeVisible()
  await expect(page.getByRole('cell', { name: 'DO-2026-00001' })).toBeVisible()
  await page.goto('/payments')
  await expect(page.getByRole('heading', { name: 'Bạn không có quyền xem trang này' })).toBeVisible()
})
