import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const FIRST_WORKDAY = new Date('2027-01-04T09:00:00+07:00')

async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations).toEqual([])
}

async function openTab(page: Page, tab: string): Promise<void> {
  await page.getByRole('tab', { name: tab }).click()
  await expect(page.getByRole('tab', { name: tab })).toHaveAttribute('aria-selected', 'true')
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(FIRST_WORKDAY)
  await page.goto('/settings')
  await page.getByLabel('Email').fill('admin@erp.example')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page.getByRole('heading', { name: 'Cài đặt' })).toBeVisible()
})

test('a new warehouse can be given to a user at once', async ({ page }) => {
  await page.getByRole('button', { name: 'Thêm kho' }).click()
  await page.getByLabel('Mã', { exact: true }).fill('hcm')
  await page.getByLabel('Tên', { exact: true }).fill('Kho Đà Nẵng')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByLabel('Mã', { exact: true })).toHaveAccessibleDescription('Đã được sử dụng')
  await expectAccessible(page)
  await page.getByLabel('Mã', { exact: true }).fill('dn')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByRole('row', { name: 'DN Kho Đà Nẵng' })).toBeVisible()

  await page.getByRole('link', { name: 'Người dùng' }).click()
  await page.getByRole('button', { name: 'Thao tác với Đỗ Văn Nam' }).click()
  await page.getByRole('menuitem', { name: 'Sửa vai trò và kho' }).click()
  await expect(page.getByRole('checkbox', { name: 'Kho Đà Nẵng' })).toBeVisible()
})

test('a unit is renamed and taken out of use', async ({ page }) => {
  await openTab(page, 'Đơn vị tính')
  await page.getByRole('button', { name: 'Sửa Cái' }).click()
  await page.getByLabel('Tên', { exact: true }).fill('Chiếc')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await page.getByRole('button', { name: 'Ngừng dùng Chiếc' }).click()

  await expect(page.getByRole('row', { name: 'Chiếc' })).toContainText('Ngừng dùng')
  await page.reload()
  await expect(page.getByRole('row', { name: 'Chiếc' })).toContainText('Dùng lại')
})

test('a future VAT rate follows the current one', async ({ page }) => {
  await openTab(page, 'Thuế VAT')
  const rates = page.getByRole('table', { name: 'Thuế suất phổ thông', exact: true })
  await expect(rates.getByRole('row', { name: '10%' })).toContainText('Đang áp dụng')
  await expect(rates.getByRole('row', { name: '8%' })).toContainText('Đã hết hạn')
  await expectAccessible(page)

  await rates.getByRole('button', { name: 'Sửa ngày kết thúc' }).click()
  await page.getByLabel('Đến hết ngày').fill('2027-06-30')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(rates).toContainText('30/06/2027')
  await page.getByRole('button', { name: 'Thêm mức thuế cho Thuế suất phổ thông', exact: true }).click()
  await page.getByLabel('Thuế suất', { exact: true }).fill('8')
  await page.getByLabel('Từ ngày').fill('2027-06-30')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByLabel('Từ ngày')).toHaveAccessibleDescription(/Trùng với một mức thuế khác/)
  await page.getByLabel('Từ ngày').fill('2027-07-01')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(rates).toContainText('Sắp áp dụng')

  await rates.getByRole('button', { name: 'Xóa' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa mức thuế' }).click()
  await expect(rates).not.toContainText('Sắp áp dụng')
})

test('limits are typed as numbers and kept', async ({ page }) => {
  await openTab(page, 'Hạn mức')
  await page.getByLabel('Đơn mua cần duyệt từ').fill('5000000')
  await page.getByLabel('Chiết khấu bán hàng tối đa').fill('2.5')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByLabel('Chiết khấu bán hàng tối đa')).toHaveAccessibleDescription(
    'Giá trị không hợp lệ',
  )
  await expectAccessible(page)
  await page.getByLabel('Chiết khấu bán hàng tối đa').fill('15')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByText('Đã lưu hạn mức')).toBeVisible()

  await page.reload()

  await expect(page.getByLabel('Đơn mua cần duyệt từ')).toHaveValue('5.000.000')
})
