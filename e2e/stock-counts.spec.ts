import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

async function signIn(page: Page, email: string): Promise<void> {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

async function changeUser(page: Page, name: string, email: string): Promise<void> {
  await page.getByRole('button', { name }).click()
  await page.getByRole('menuitem', { name: 'Đăng xuất' }).click()
  await signIn(page, email)
}

async function choose(page: Page, field: string, option: string): Promise<void> {
  await page.getByRole('combobox', { name: field, exact: true }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

test('a count is entered by the warehouse and approved by a manager', async ({ page }) => {
  await page.goto('/stock/counts')
  await signIn(page, 'warehouse.hcm@erp.example')
  await expect(page.getByRole('columnheader', { name: 'Người mở' })).toBeInViewport({ ratio: 1 })
  await page.getByRole('link', { name: 'Mở phiếu kiểm kê' }).click()
  await choose(page, 'Sản phẩm cần đếm', 'Đồ uống')
  await page.getByRole('button', { name: 'Bắt đầu đếm' }).click()
  await expect(page.getByRole('heading', { name: /^SC-/ })).toBeVisible()

  await page.getByLabel('Thực đếm của Nước suối Hồ Mây 500 ml').fill('1.660')
  await page.getByRole('button', { name: 'Gửi duyệt' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Gửi duyệt' }).click()
  await expect(page.getByRole('alert')).toContainText('Mỗi dòng lệch cần một lý do')
  const reason = page.getByLabel('Lý do lệch của Nước suối Hồ Mây 500 ml')
  await expect(reason).toHaveAttribute('aria-invalid', 'true')

  await reason.fill('Vỡ khi xếp hàng')
  await page.getByRole('button', { name: 'Gửi duyệt' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Gửi duyệt' }).click()
  await expect(page.getByRole('main').getByText('Chờ duyệt')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Duyệt', exact: true })).toHaveCount(0)

  await changeUser(page, 'Võ Thành Long', 'manager@erp.example')
  await page.goto('/stock/counts?status=pending_approval&warehouse_id=wh-hcm')
  await page.getByRole('link', { name: /^SC-/ }).click()
  const line = page.getByRole('row', { name: /Nước suối Hồ Mây 500 ml/ })
  await expect(line).toContainText('-19.200 đ')
  await page.getByRole('button', { name: 'Duyệt', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Duyệt' }).click()
  await expect(page.getByRole('main').getByText('Đã duyệt', { exact: true })).toBeVisible()

  await line.getByRole('link').click()
  await expect(page.getByRole('row', { name: /Kho Bình Tân/ })).toContainText('1.660')
})

test('a manager sends a count back with a reason', async ({ page }) => {
  await page.goto('/stock/counts/sc-2026-00004')
  await signIn(page, 'manager@erp.example')
  await page.getByRole('button', { name: 'Trả lại' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Trả lại' }).click()
  await expect(dialog.getByText('Không được để trống')).toBeVisible()
  await dialog.getByLabel('Lý do').fill('Đếm lại nước cam')
  await dialog.getByRole('button', { name: 'Trả lại' }).click()

  await expect(page.getByRole('main').getByText('Đang đếm')).toBeVisible()
  await expect(page.getByText('Lý do: Đếm lại nước cam')).toBeVisible()
})

test('the ledger leads to the count that wrote a movement', async ({ page }) => {
  await page.goto('/stock/movements?q=SC-2026-00003')
  await signIn(page, 'manager@erp.example')
  await page.getByRole('link', { name: 'SC-2026-00003' }).first().click()

  await expect(page.getByRole('heading', { name: 'SC-2026-00003' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Hủy phiếu' })).toBeVisible()
})
