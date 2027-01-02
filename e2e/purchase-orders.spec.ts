import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const WATER = 'Nước suối Hồ Mây 500 ml'

async function signIn(page: Page, email: string): Promise<void> {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

async function signOut(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name }).click()
  await page.getByRole('menuitem', { name: 'Đăng xuất' }).click()
}

async function confirm(page: Page, action: string): Promise<void> {
  await page.getByRole('main').getByRole('button', { name: action }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: action }).click()
}

async function fillOrder(page: Page): Promise<void> {
  await page.getByRole('combobox', { name: /^Tìm nhà cung cấp/ }).fill('ho may')
  await page.getByRole('option', { name: /Hồ Mây/ }).click()
  await page.getByRole('combobox', { name: 'Kho nhận' }).click()
  await page.getByRole('option', { name: 'Kho Bình Tân' }).click()
  await page.getByRole('combobox', { name: /^Tìm sản phẩm/ }).fill('DU-001')
  await page.getByRole('option', { name: WATER }).click()
  await page.getByLabel(`Số lượng của ${WATER}`).fill('10')
}

test('a buyer orders and a manager approves', async ({ page }) => {
  await page.goto('/purchase-orders/new')
  await signIn(page, 'buyer@erp.example')
  await page.getByRole('button', { name: 'Lưu đơn' }).click()
  await expect(page.getByText('Thêm ít nhất một sản phẩm')).toBeVisible()

  await fillOrder(page)
  await page.getByLabel(`Chiết khấu % của ${WATER}`).fill('200')
  await page.getByRole('button', { name: 'Lưu đơn' }).click()
  await expect(page.getByLabel(`Chiết khấu % của ${WATER}`)).toHaveAttribute('aria-invalid', 'true')
  await page.getByLabel(`Chiết khấu % của ${WATER}`).fill('2,5')
  await expect(page.getByText('748.800 đ').first()).toBeVisible()
  await page.getByRole('button', { name: 'Lưu đơn' }).click()
  await expect(page.getByRole('heading', { name: /^PO-/ })).toBeVisible()
  await expect(page.getByText('= 240 Chai')).toBeVisible()
  await confirm(page, 'Gửi duyệt')
  await expect(page.getByRole('main').getByText('Chờ duyệt')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Duyệt đơn' })).toHaveCount(0)
  const path = new URL(page.url()).pathname

  await signOut(page, 'Phạm Gia Hân')
  await signIn(page, 'manager@erp.example')
  await page.goto(path)
  await confirm(page, 'Duyệt đơn')
  await expect(page.getByRole('main').getByText('Đã duyệt', { exact: true })).toBeVisible()
})

test('a manager cannot approve an own order and sees why', async ({ page }) => {
  await page.goto('/purchase-orders/new')
  await signIn(page, 'manager@erp.example')
  await fillOrder(page)
  await page.getByRole('button', { name: 'Lưu đơn' }).click()
  await confirm(page, 'Gửi duyệt')

  await expect(page.getByRole('main').getByRole('button', { name: 'Duyệt đơn' })).toBeDisabled()
  await expect(page.getByText('Bạn đã lập hoặc tham gia phiếu này')).toBeVisible()
})

test('the list fits a laptop, totals included', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/purchase-orders')
  await signIn(page, 'manager@erp.example')
  await expect(page.getByRole('cell', { name: '6.477.408 đ' })).toBeInViewport({ ratio: 1 })
})

test('leaving an unsaved order asks first', async ({ page }) => {
  await page.goto('/purchase-orders/new')
  await signIn(page, 'buyer@erp.example')
  await fillOrder(page)
  await page.getByRole('link', { name: 'Tồn kho' }).click()
  const question = page.getByRole('alertdialog', { name: 'Rời trang mà chưa lưu?' })
  await question.getByRole('button', { name: 'Hủy' }).click()
  await expect(page.getByLabel(`Số lượng của ${WATER}`)).toHaveValue('10')

  await page.getByRole('link', { name: 'Tồn kho' }).click()
  await question.getByRole('button', { name: 'Rời trang' }).click()
  await expect(page.getByRole('heading', { name: 'Tồn kho' })).toBeVisible()
})

test('warehouse staff see orders of their warehouse without prices', async ({ page }) => {
  await page.goto('/purchase-orders')
  await signIn(page, 'warehouse.hcm@erp.example')
  await expect(page.getByRole('link', { name: 'PO-2026-00001' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'PO-2026-00002' })).toHaveCount(0)
  await expect(page.getByRole('columnheader', { name: 'Tổng cộng' })).toHaveCount(0)
})
