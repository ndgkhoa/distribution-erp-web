import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const SALT = 'Muối i-ốt Biển Xanh 500 g'

async function signIn(page: Page, email: string): Promise<void> {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

async function confirmStep(page: Page, action: string): Promise<void> {
  await page.getByRole('main').getByRole('button', { name: action }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: action }).click()
}

async function fillOrder(page: Page, cartons: string, customer = 'Gia Đình Vui'): Promise<void> {
  await page.getByRole('combobox', { name: /^Tìm khách hàng/ }).fill(customer)
  await page.getByRole('option', { name: new RegExp(customer) }).click()
  await page.getByRole('combobox', { name: 'Kho xuất' }).click()
  await page.getByRole('option', { name: 'Kho Bình Tân' }).click()
  await page.getByRole('combobox', { name: /^Tìm sản phẩm/ }).fill('GV-004')
  await page.getByRole('option', { name: SALT }).click()
  await page.getByLabel(`Số lượng của ${SALT}`).fill(cartons)
}

test('a salesperson promises goods and the warehouse keeps them', async ({ page }) => {
  await page.goto('/sales-orders/new')
  await signIn(page, 'sales@erp.example')
  await fillOrder(page, '2')
  await expect(page.getByLabel('Địa chỉ giao')).not.toHaveValue('')
  await expect(page.getByText(/^Bán được/)).toBeVisible()

  await page.getByLabel(`Chiết khấu % của ${SALT}`).fill('12')
  await page.getByRole('button', { name: 'Lưu đơn' }).click()
  await expect(page.getByText('Chiết khấu vượt mức được phép')).toBeVisible()
  await page.getByLabel(`Chiết khấu % của ${SALT}`).fill('5')
  await page.getByRole('button', { name: 'Lưu đơn' }).click()
  await expect(page.getByRole('heading', { name: /^SO-/ })).toBeVisible()
  await expect(page.getByText('440.800 đ').first()).toBeVisible()

  await confirmStep(page, 'Xác nhận đơn')
  await expect(page.getByRole('main').getByText('Đã xác nhận', { exact: true })).toBeVisible()
  await page.goto('/stock?q=GV-004')
  await expect(
    page.getByRole('row', { name: /Kho Bình Tân/ }).getByRole('cell', { name: '80' }),
  ).toBeVisible()
})

test('an order short of stock names the short line and cannot be confirmed', async ({ page }) => {
  await page.goto('/sales-orders/new')
  await signIn(page, 'sales@erp.example')
  await fillOrder(page, '9999')
  await page.getByRole('button', { name: 'Lưu đơn' }).click()

  await expect(page.getByRole('row', { name: new RegExp(SALT) }).getByText(/^Thiếu/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Xác nhận đơn' })).toBeDisabled()
  await expect(page.getByText(/^Kho không đủ hàng/)).toBeVisible()
})

test('sales staff cannot open the order of a colleague by its address', async ({ page }) => {
  await page.goto('/sales-orders/so-2026-00002')
  await signIn(page, 'sales@erp.example')
  await expect(page.getByText(/Không còn tìm thấy|Không tìm thấy/).first()).toBeVisible()

  await page.goto('/sales-orders')
  await expect(page.getByRole('link', { name: 'SO-2026-00001' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'SO-2026-00002' })).toHaveCount(0)
})

test('the list of sales orders fits a laptop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/sales-orders')
  await signIn(page, 'manager@erp.example')
  await expect(page.getByRole('columnheader', { name: 'Tổng cộng' })).toBeInViewport({ ratio: 1 })
})

test('an order above the credit limit waits for a manager and a reason', async ({ page }) => {
  await page.goto('/sales-orders/new')
  await signIn(page, 'sales@erp.example')
  await fillOrder(page, '1', 'Tạp hóa Bến Đò')
  await page.getByRole('button', { name: 'Lưu đơn' }).click()
  await expect(page.getByRole('heading', { name: 'Công nợ của khách hàng' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Xác nhận đơn' })).toBeDisabled()
  await expect(page.getByText(/^Đơn làm khách hàng vượt hạn mức nợ/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Duyệt cho nợ' })).toHaveCount(0)
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations).toEqual([])
  const path = new URL(page.url()).pathname

  await page.getByRole('banner').getByRole('button').last().click()
  await page.getByRole('menuitem', { name: 'Đăng xuất' }).click()
  await page.goto(path)
  await signIn(page, 'manager@erp.example')
  await page.getByRole('button', { name: 'Duyệt cho nợ' }).click()
  await page.getByLabel('Lý do').fill('Khách trả khi nhận hàng')
  await page.getByRole('dialog').getByRole('button', { name: 'Duyệt cho nợ' }).click()
  await expect(page.getByRole('main').getByText('Đã xác nhận', { exact: true })).toBeVisible()
  await expect(page.getByText('Khách trả khi nhận hàng')).toBeVisible()
})
