import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const SALT = 'Muối i-ốt Biển Xanh 500 g'

async function signIn(page: Page, email: string): Promise<void> {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

async function changeUser(page: Page, user: string, path: string): Promise<void> {
  await page.getByRole('banner').getByRole('button').last().click()
  await page.getByRole('menuitem', { name: 'Đăng xuất' }).click()
  await signIn(page, `${user}@erp.example`)
  await page.goto(path)
}

async function takeStep(page: Page, action: string): Promise<void> {
  await page.getByRole('main').getByRole('button', { name: action }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: action }).click()
}

async function writeOrder(page: Page, partner: string, cartons: string): Promise<string> {
  await page.getByRole('combobox', { name: /^Tìm (nhà cung cấp|khách hàng)/ }).fill(partner)
  await page.getByRole('option').first().click()
  await page.getByRole('combobox', { name: /^Kho (nhận|xuất)$/ }).click()
  await page.getByRole('option', { name: 'Kho Bình Tân' }).click()
  await page.getByRole('combobox', { name: /^Tìm sản phẩm/ }).fill('GV-004')
  await page.getByRole('option', { name: SALT }).click()
  await page.getByLabel(`Số lượng của ${SALT}`).fill(cartons)
  await page.getByRole('button', { name: 'Lưu đơn' }).click()
  await expect(page.getByRole('heading', { name: /^(PO|SO)-/ })).toBeVisible()
  return new URL(page.url()).pathname
}

async function saveAndPost(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Lưu phiếu' }).click()
  await expect(page.getByRole('heading', { name: /^(GR|DO)-/ })).toBeVisible()
  await takeStep(page, 'Ghi sổ')
  await expect(page.getByRole('main').getByText('Đã ghi sổ', { exact: true })).toBeVisible()
}

test('goods are bought, received, promised and delivered', async ({ page }) => {
  test.slow()
  await page.goto('/sales-orders/new')
  await signIn(page, 'sales@erp.example')
  const sale = await writeOrder(page, 'gia dinh vui', '15')
  await expect(page.getByRole('button', { name: 'Xác nhận đơn' })).toBeDisabled()

  await changeUser(page, 'buyer', '/purchase-orders/new')
  const purchase = await writeOrder(page, 'lang chai', '5')
  await takeStep(page, 'Gửi duyệt')
  await expect(page.getByRole('main').getByText('Chờ duyệt')).toBeVisible()
  await changeUser(page, 'manager', purchase)
  await takeStep(page, 'Duyệt đơn')
  await expect(page.getByRole('main').getByText('Đã duyệt', { exact: true })).toBeVisible()
  await changeUser(page, 'warehouse.hcm', purchase)
  await page.getByRole('link', { name: 'Nhận hàng' }).click()
  await saveAndPost(page)

  await changeUser(page, 'sales', sale)
  await takeStep(page, 'Xác nhận đơn')
  await expect(page.getByRole('main').getByText('Đã xác nhận', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Giao hàng' })).toHaveCount(0)

  await changeUser(page, 'warehouse.hcm', sale)
  await page.getByRole('link', { name: 'Giao hàng' }).click()
  const delivered = page.getByLabel(`Số giao của ${SALT}`)
  await expect(delivered).toHaveValue('600')
  await delivered.fill('601')
  await page.getByRole('button', { name: 'Lưu phiếu' }).click()
  await expect(page.getByText('Vượt số còn chờ')).toBeVisible()
  await delivered.fill('400')
  await saveAndPost(page)

  await page.getByRole('main').getByRole('link', { name: /^SO-/ }).click()
  await expect(page.getByText('Giao một phần')).toBeVisible()
  await page.getByRole('link', { name: 'Giao hàng' }).click()
  await expect(delivered).toHaveValue('200')
  await saveAndPost(page)
  await page.getByRole('main').getByRole('link', { name: /^SO-/ }).click()
  await expect(page.getByRole('main').getByText('Hoàn tất', { exact: true })).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: /^DO-/ })).toHaveCount(2)
})

test('a manager takes a posted delivery back and the order waits again', async ({ page }) => {
  await page.goto('/deliveries')
  await signIn(page, 'manager@erp.example')
  await page.getByRole('link', { name: 'DO-2026-00001' }).click()
  await page.getByRole('main').getByRole('button', { name: 'Hủy phiếu' }).click()
  const dialog = page.getByRole('dialog', { name: 'Hủy DO-2026-00001?' })
  await dialog.getByRole('textbox').fill('Khách không nhận')
  await dialog.getByRole('button', { name: 'Hủy phiếu' }).click()
  await expect(page.getByRole('main').getByText('Đã hủy', { exact: true })).toBeVisible()

  await page.getByRole('main').getByRole('link', { name: 'SO-2026-00001' }).click()
  await expect(page.getByText('Chưa giao')).toBeVisible()
})
