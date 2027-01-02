import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const PASSWORD = 'demo-password-2027'

interface Account {
  readonly email: string
  readonly password?: string
}

async function openAs(page: Page, path: string, { email, password = PASSWORD }: Account): Promise<void> {
  await page.goto(path)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

async function choose(page: Page, field: string, option: string): Promise<void> {
  await page.getByRole('combobox', { name: field }).click()
  await page.getByRole('option', { name: option }).click()
}

async function chooseAction(page: Page, user: string, action: string): Promise<void> {
  await page.getByRole('button', { name: `Thao tác với ${user}` }).click()
  await page.getByRole('menuitem', { name: action }).click()
}

async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations).toEqual([])
}

test('filters, sorting and page live in the address', async ({ page }) => {
  await openAs(page, '/users?page_size=5', { email: 'admin@erp.example' })
  const rows = page.getByRole('table', { name: 'Người dùng' }).locator('tbody tr')
  await expect(rows).toHaveCount(5)
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Trang sau' }).click()
  await expect(rows).toHaveCount(3)
  await expect(page).toHaveURL('/users?page_size=5&page=2')
  await page.getByRole('button', { name: 'Email' }).click()
  await expect(page).toHaveURL('/users?page_size=5&sort=email')
  await expect(page.getByRole('columnheader', { name: 'Email' })).toHaveAttribute('aria-sort', 'ascending')
  await expect(rows.first()).toContainText('accountant@erp.example')

  await choose(page, 'Vai trò', 'Nhân viên kho')
  await expect(rows).toHaveCount(2)
  await page.getByRole('searchbox').fill('do van')
  await expect(rows).toHaveCount(1)
  await page.reload()
  await expect(page.getByRole('searchbox')).toHaveValue('do van')
  await expect(rows).toHaveCount(1)
  await page.goBack()
  await expect(page).toHaveURL('/users?page_size=5&sort=email')
  await expect(page.getByRole('searchbox')).toHaveValue('')
  await expect(rows).toHaveCount(5)

  await page.getByRole('searchbox').fill('không có ai')
  await page.getByRole('button', { name: 'Xóa bộ lọc' }).click()
  await expect(rows).toHaveCount(5)
})

test('a hidden column stays hidden after a reload', async ({ page }) => {
  await openAs(page, '/users', { email: 'admin@erp.example' })
  await page.getByRole('button', { name: 'Cột' }).click()
  await page.getByRole('menuitemcheckbox', { name: 'Email' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('columnheader', { name: 'Email' })).toBeHidden()

  await page.reload()

  await expect(page.getByRole('columnheader', { name: 'Họ tên' })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Email' })).toBeHidden()
})

test('an administrator changes the role of a user and locks another', async ({ page }) => {
  await openAs(page, '/users', { email: 'admin@erp.example' })
  await expect(page.getByRole('row', { name: 'Nguyễn Minh Anh' })).toContainText('Bạn')

  await chooseAction(page, 'Bùi Ngọc Mai', 'Sửa vai trò và kho')
  await page.getByRole('dialog').getByRole('combobox', { name: 'Vai trò' }).click()
  await page.getByRole('option', { name: 'Nhân viên kho' }).click()
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByText('Chọn ít nhất một kho')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('checkbox', { name: 'Kho Long Biên' }).click()
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByRole('row', { name: 'Bùi Ngọc Mai' })).toContainText('Kho Long Biên')

  await chooseAction(page, 'Trần Quốc Bảo', 'Khóa tài khoản')
  await expect(page.getByRole('row', { name: 'Trần Quốc Bảo' })).toContainText('Đã khóa')
})

test('a new user replaces the temporary password before anything else', async ({ page }) => {
  await openAs(page, '/users', { email: 'admin@erp.example' })
  await page.getByRole('button', { name: 'Thêm người dùng' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Họ tên').fill('Hồ An')
  await form.getByLabel('Email').fill('sales@erp.example')
  await form.getByRole('button', { name: 'Thêm người dùng' }).click()
  await expect(form.getByLabel('Email')).toHaveAccessibleDescription('Đã được sử dụng')
  await expectAccessible(page)
  await form.getByLabel('Email').fill('an@erp.example')
  await form.getByRole('button', { name: 'Thêm người dùng' }).click()
  await expect(page.getByRole('heading', { name: 'Mật khẩu tạm của Hồ An' })).toBeVisible()
  await expectAccessible(page)
  const temporaryPassword = await page.locator('code').innerText()
  await page.getByRole('button', { name: 'Đã ghi lại' }).click()
  await expect(page.getByRole('row', { name: 'Hồ An' })).toBeVisible()
  await page.getByRole('button', { name: 'Nguyễn Minh Anh' }).click()
  await page.getByRole('menuitem', { name: 'Đăng xuất' }).click()

  await openAs(page, '/account', { email: 'an@erp.example', password: temporaryPassword })
  await expect(page).toHaveURL('/change-password?next=/account')
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Đặt mật khẩu của bạn' })).toBeVisible()
  await expectAccessible(page)
  await page.getByLabel('Mật khẩu hiện tại').fill(temporaryPassword)
  await page.getByLabel('Mật khẩu mới', { exact: true }).fill('a-much-better-password')
  await page.getByLabel('Nhập lại mật khẩu mới').fill('a-much-better-password')
  await page.getByRole('button', { name: 'Đổi mật khẩu' }).click()

  await expect(page.getByRole('heading', { name: 'Chào Hồ An' })).toBeVisible()
})

test('resetting a password asks first and shows the new one', async ({ page }) => {
  await openAs(page, '/users', { email: 'admin@erp.example' })
  await chooseAction(page, 'Bùi Ngọc Mai', 'Cấp lại mật khẩu')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cấp lại mật khẩu' }).click()

  await expect(page.getByRole('heading', { name: 'Mật khẩu tạm của Bùi Ngọc Mai' })).toBeVisible()
  await expect(page.locator('code')).toHaveText(/^\w{4}-\w{4}-\w{4}$/)
})

test('signing out of a filtered list ends at the plain sign-in page', async ({ page }) => {
  await openAs(page, '/users?role=sales', { email: 'admin@erp.example' })
  await page.getByRole('button', { name: 'Nguyễn Minh Anh' }).click()
  await page.getByRole('menuitem', { name: 'Đăng xuất' }).click()

  await expect(page.getByRole('button', { name: 'Đăng nhập' })).toBeVisible()
  await expect(page).toHaveURL('/login')
})

test('a typed address without the permission explains the refusal', async ({ page }) => {
  await openAs(page, '/users', { email: 'sales@erp.example' })

  await expect(page.getByRole('heading', { name: 'Bạn không có quyền xem trang này' })).toBeVisible()
  await expect(page).toHaveURL('/users')
})

test('someone who cannot sign in can reset the sample data', async ({ page }) => {
  await openAs(page, '/users', { email: 'admin@erp.example' })
  await chooseAction(page, 'Bùi Ngọc Mai', 'Khóa tài khoản')
  await expect(page.getByRole('row', { name: 'Bùi Ngọc Mai' })).toContainText('Đã khóa')
  await page.getByRole('button', { name: 'Nguyễn Minh Anh' }).click()
  await page.getByRole('menuitem', { name: 'Đăng xuất' }).click()

  await page.getByRole('button', { name: 'Đặt lại dữ liệu mẫu' }).click()
  const reload = page.waitForEvent('load')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Đặt lại dữ liệu mẫu' }).click()
  await reload

  await openAs(page, '/account', { email: 'sales@erp.example' })
  await expect(page.getByRole('heading', { name: 'Tài khoản của tôi' })).toBeVisible()
})
