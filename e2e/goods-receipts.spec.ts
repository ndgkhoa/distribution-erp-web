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

async function orderWater(page: Page): Promise<string> {
  await page.getByRole('combobox', { name: /^Tìm nhà cung cấp/ }).fill('ho may')
  await page.getByRole('option', { name: /Hồ Mây/ }).click()
  await page.getByRole('combobox', { name: 'Kho nhận' }).click()
  await page.getByRole('option', { name: 'Kho Bình Tân' }).click()
  await page.getByRole('combobox', { name: /^Tìm sản phẩm/ }).fill('DU-001')
  await page.getByRole('option', { name: WATER }).click()
  await page.getByLabel(`Số lượng của ${WATER}`).fill('10')
  await page.getByRole('button', { name: 'Lưu đơn' }).click()
  await confirm(page, 'Gửi duyệt')
  await expect(page.getByRole('main').getByText('Chờ duyệt')).toBeVisible()
  return new URL(page.url()).pathname
}

async function saveAndPost(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Lưu phiếu' }).click()
  await expect(page.getByRole('heading', { name: /^GR-/ })).toBeVisible()
  await confirm(page, 'Ghi sổ')
  await expect(page.getByRole('main').getByText('Đã ghi sổ', { exact: true })).toBeVisible()
}

test('an approved order is received in two parts', async ({ page }) => {
  test.slow()
  await page.goto('/purchase-orders/new')
  await signIn(page, 'buyer@erp.example')
  const orderPath = await orderWater(page)
  await signOut(page, 'Phạm Gia Hân')
  await signIn(page, 'manager@erp.example')
  await page.goto(orderPath)
  await confirm(page, 'Duyệt đơn')
  await expect(page.getByRole('main').getByText('Đã duyệt', { exact: true })).toBeVisible()
  await signOut(page, 'Trần Quốc Bảo')

  await signIn(page, 'warehouse.hcm@erp.example')
  await page.goto(orderPath)
  await page.getByRole('link', { name: 'Nhận hàng' }).click()
  const accepted = page.getByLabel(`Số nhận đạt của ${WATER}`)
  await expect(accepted).toHaveValue('240')
  await accepted.fill('300')
  await page.getByRole('button', { name: 'Lưu phiếu' }).click()
  await expect(page.getByText('Vượt số còn chờ')).toBeVisible()
  await accepted.fill('100')
  await page.getByLabel(`Số hàng lỗi của ${WATER}`).fill('8')
  await saveAndPost(page)

  await page.getByRole('main').getByRole('link', { name: /^PO-/ }).click()
  await expect(page.getByText('Nhận một phần')).toBeVisible()
  await page.getByRole('link', { name: 'Nhận hàng' }).click()
  await expect(accepted).toHaveValue('140')
  await saveAndPost(page)

  await page.getByRole('main').getByRole('link', { name: /^PO-/ }).click()
  await expect(page.getByRole('main').getByText('Hoàn tất', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Nhận hàng' })).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('link', { name: /^GR-/ })).toHaveCount(2)
})

test('a manager cancels a posted receipt with a reason', async ({ page }) => {
  await page.goto('/receipts')
  await signIn(page, 'manager@erp.example')
  await page.getByRole('link', { name: 'GR-2026-00001' }).click()
  await page.getByRole('main').getByRole('button', { name: 'Hủy phiếu' }).click()
  const dialog = page.getByRole('dialog', { name: 'Hủy GR-2026-00001?' })
  await dialog.getByRole('textbox').fill('Nhập nhầm phiếu')
  await dialog.getByRole('button', { name: 'Hủy phiếu' }).click()
  await expect(page.getByRole('main').getByText('Đã hủy', { exact: true })).toBeVisible()
})

test('rejected goods are in stock apart and cannot be sold', async ({ page }) => {
  await page.goto('/stock?q=TP-002')
  await signIn(page, 'warehouse.hcm@erp.example')
  const row = page.getByRole('row').filter({ hasText: 'Hàng lỗi Kho Bình Tân' })
  await expect(row).toBeVisible()
  await expect(row.getByRole('cell', { name: '4', exact: true })).toBeVisible()
})

test('rejected goods go back to the supplier and leave the stock', async ({ page }) => {
  await page.goto('/receipts/gr-2026-00001')
  await signIn(page, 'warehouse.hcm@erp.example')
  await expect(page.getByRole('button', { name: 'Xuất hủy hàng lỗi' })).toHaveCount(0)
  await page.getByRole('main').getByRole('button', { name: 'Trả hàng lỗi' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Lý do').fill('Thùng bị móp')
  await dialog.getByRole('button', { name: 'Trả hàng lỗi' }).click()
  await expect(page.getByRole('main').getByText('Đã trả nhà cung cấp')).toBeVisible()
  await expect(page.getByRole('main').getByRole('button', { name: 'Trả hàng lỗi' })).toHaveCount(0)

  await page.goto('/stock?q=TP-002')
  await expect(page.getByRole('row').filter({ hasText: 'Kho Bình Tân' }).first()).toBeVisible()
  await expect(page.getByRole('row').filter({ hasText: 'Hàng lỗi Kho Bình Tân' })).toHaveCount(0)
})
