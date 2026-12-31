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

async function chooseAction(page: Page, name: string, action: string): Promise<void> {
  await page.getByRole('button', { name: `Thao tác với ${name}`, exact: true }).click()
  await page.getByRole('menuitem', { name: action, exact: true }).click()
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
  await chooseAction(page, 'Cái', 'Sửa tên')
  await page.getByLabel('Tên', { exact: true }).fill('Chiếc')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await chooseAction(page, 'Chiếc', 'Ngừng dùng')

  await expect(page.getByRole('row', { name: 'Chiếc' })).toContainText('Ngừng dùng')
  await page.reload()
  await expect(page.getByRole('row', { name: 'Chiếc' })).toContainText('Ngừng dùng')
})

test('a warehouse in use is kept, and taking it out of use asks first', async ({ page }) => {
  const dialog = page.getByRole('alertdialog')
  const row = page.getByRole('row', { name: 'Kho Bình Tân' })
  await chooseAction(page, 'Kho Bình Tân', 'Xóa')
  await expectAccessible(page)
  await dialog.getByRole('button', { name: 'Xóa' }).click()
  await expect(page.getByText('Đang được dùng nên không xóa được')).toBeVisible()

  await chooseAction(page, 'Kho Bình Tân', 'Ngừng dùng')
  await dialog.getByRole('button', { name: 'Hủy' }).click()
  await expect(row).toContainText('Đang dùng')
  await chooseAction(page, 'Kho Bình Tân', 'Ngừng dùng')
  await dialog.getByRole('button', { name: 'Ngừng dùng' }).click()
  await expect(page.getByText('Kho còn hàng nên chưa ngừng dùng được')).toBeVisible()
  await expect(row).toContainText('Đang dùng')
})

test('an empty warehouse is taken out of use', async ({ page }) => {
  await page.getByRole('button', { name: 'Thêm kho' }).click()
  await page.getByLabel('Mã', { exact: true }).fill('DN')
  await page.getByLabel('Tên', { exact: true }).fill('Kho Đà Nẵng')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await chooseAction(page, 'Kho Đà Nẵng', 'Ngừng dùng')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Ngừng dùng' }).click()
  await expect(page.getByRole('row', { name: 'Kho Đà Nẵng' })).toContainText('Ngừng dùng')
})

test('a category made by mistake is deleted', async ({ page }) => {
  await openTab(page, 'Nhóm hàng')
  await page.getByRole('button', { name: 'Thêm nhóm hàng' }).click()
  await page.getByLabel('Tên', { exact: true }).fill('Đồ uốngg')
  await page.getByRole('button', { name: 'Lưu' }).click()

  await chooseAction(page, 'Đồ uốngg', 'Xóa')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa' }).click()

  await expect(page.getByText('Đã xóa Đồ uốngg')).toBeVisible()
  await expect(page.getByRole('row', { name: 'Đồ uốngg' })).toHaveCount(0)
})

test('a future VAT rate follows the current one', async ({ page }) => {
  await openTab(page, 'Thuế VAT')
  const rates = page.getByRole('table', { name: 'Thuế suất phổ thông', exact: true })
  await expect(rates.getByRole('row', { name: '10%' })).toContainText('Đang áp dụng')
  await expect(rates.getByRole('row', { name: '8%' })).toContainText('Đã hết hạn')
  await expectAccessible(page)

  await chooseAction(page, 'Mức 10% từ 01/01/2027', 'Sửa ngày kết thúc')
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

  await chooseAction(page, 'Mức 8% từ 01/07/2027', 'Xóa')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa mức thuế' }).click()
  await expect(rates).not.toContainText('Sắp áp dụng')
})

test('limits are typed as numbers and kept', async ({ page }) => {
  await openTab(page, 'Công ty')
  await page.getByLabel('Đơn mua cần duyệt từ').fill('5000000')
  await page.getByLabel('Chiết khấu bán hàng tối đa').fill('2.5')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByLabel('Chiết khấu bán hàng tối đa')).toHaveAccessibleDescription(
    'Giá trị không hợp lệ',
  )
  await expectAccessible(page)
  await page.getByLabel('Chiết khấu bán hàng tối đa').fill('15')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByText('Đã lưu thông tin công ty')).toBeVisible()

  await page.reload()

  await expect(page.getByLabel('Đơn mua cần duyệt từ')).toHaveValue('5.000.000')
})
