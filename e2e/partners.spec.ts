import AxeBuilder from '@axe-core/playwright'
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

async function chooseAction(page: Page, name: string, action: string): Promise<void> {
  await page.getByRole('button', { name: `Thao tác với ${name}`, exact: true }).click()
  await page.getByRole('menuitem', { name: action, exact: true }).click()
}

test('partners are searched, filtered and opened', async ({ page }) => {
  await openAs(page, '/partners', 'manager@erp.example')
  await expect(page.getByText('1–20 trong 23')).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Trạng thái' })).toBeInViewport({ ratio: 1 })

  await choose(page, 'Vai trò', 'Nhà cung cấp')
  await expect(page.getByText('1–9 trong 9')).toBeVisible()
  await page.getByRole('searchbox').fill('mien tay')
  await page.getByRole('link', { name: 'Công ty TNHH Phân phối Miền Tây' }).click()

  await expect(page.getByRole('heading', { name: 'Công ty TNHH Phân phối Miền Tây' })).toBeVisible()
  await expect(page.getByText('Kho Cái Răng')).toBeVisible()
})

test('a salesperson sees customers and changes only those that are no supplier', async ({ page }) => {
  await openAs(page, '/partners', 'sales@erp.example')
  await expect(page.getByText('1–16 trong 16')).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Vai trò' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Thao tác với Tạp hóa Cô Ba' })).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Thao tác với Công ty TNHH Phân phối Miền Tây' }),
  ).toHaveCount(0)

  await page.goto('/partners/new')
  await expect(page.getByRole('checkbox', { name: 'Khách hàng' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Nhà cung cấp' })).toHaveCount(0)
})

test('warehouse staff cannot open partners', async ({ page }) => {
  await openAs(page, '/partners', 'warehouse.hcm@erp.example')

  await expect(page.getByRole('heading', { name: 'Bạn không có quyền xem trang này' })).toBeVisible()
  await expect(
    page.getByRole('navigation', { name: 'Menu chính' }).getByRole('link', { name: 'Đối tác' }),
  ).toHaveCount(0)
})

test('a customer is created, changed, stopped and deleted', async ({ page }) => {
  await openAs(page, '/partners/new', 'sales@erp.example')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByLabel('Tên đối tác')).toHaveAccessibleDescription('Không được để trống')
  await expect(page.getByLabel('Mã số thuế')).toHaveAccessibleDescription('Không được để trống')
  await expect(page.getByText('Chọn ít nhất một vai trò')).toBeVisible()
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations).toEqual([])

  await page.getByLabel('Tên đối tác').fill('Tạp hóa Mới')
  await page.getByRole('checkbox', { name: 'Khách hàng' }).click()
  await page.getByLabel('Địa chỉ xuất hóa đơn').fill('1 đường Mới')
  await page.getByLabel('Mã số thuế').fill('0100233480')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByLabel('Mã số thuế')).toHaveAccessibleDescription(
    'Không đúng mã số thuế của loại đối tác này',
  )
  await choose(page, 'Loại', 'Hộ kinh doanh, cá nhân')
  await page.getByLabel('Mã số thuế').fill('099000000001')
  await page.getByRole('button', { name: 'Thêm địa chỉ' }).click()
  await page.getByLabel('Tên nơi nhận').fill('Quầy chợ')
  await page.getByLabel('Địa chỉ', { exact: true }).fill('2 đường Chợ')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByLabel('Mã số thuế')).toHaveAccessibleDescription('Đã được sử dụng')
  await page.getByLabel('Mã số thuế').fill('')
  await page.getByRole('button', { name: 'Lưu' }).click()

  await expect(page.getByRole('heading', { name: 'Tạp hóa Mới' })).toBeVisible()
  await expect(page.getByText('Quầy chợ')).toBeVisible()
  await page.getByRole('link', { name: 'Sửa đối tác' }).click()
  await expect(page.getByText('do quản lý đặt')).toBeVisible()
  await page.getByLabel('Điện thoại').fill('028 0000 0099')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByText('028 0000 0099')).toBeVisible()

  await chooseAction(page, 'Tạp hóa Mới', 'Ngừng giao dịch')
  await expect(page.getByRole('main').getByText('Ngừng giao dịch', { exact: true })).toBeVisible()
  await chooseAction(page, 'Tạp hóa Mới', 'Xóa')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa' }).click()
  await expect(page).toHaveURL(/\/partners$/)
  await expect(page.getByText('1–16 trong 16')).toBeVisible()
})

test('a manager gives a customer payment terms and a credit limit', async ({ page }) => {
  await openAs(page, '/partners/partner-10/edit', 'manager@erp.example')
  await page.getByLabel('Hạn thanh toán').fill('20')
  await page.getByLabel('Hạn mức nợ').fill('75000000')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByText('20 ngày')).toBeVisible()
  await expect(page.getByText('75.000.000 đ')).toBeVisible()

  await page.getByRole('link', { name: 'Sửa đối tác' }).click()
  await choose(page, 'Bán chịu', 'Không giới hạn')
  await expect(page.getByLabel('Hạn mức nợ')).toHaveCount(0)
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByText('Không giới hạn')).toBeVisible()
})
