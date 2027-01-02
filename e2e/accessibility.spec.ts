import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const SCREENS = [
  { path: '/', shows: 'Việc cần làm' },
  { path: '/users', shows: 'Đỗ Văn Nam' },
  { path: '/products', shows: 'Bánh quy bơ' },
  { path: '/products/new', shows: 'Đơn vị' },
  { path: '/products/product-du-005', shows: 'Nước cam Vườn Nắng' },
  { path: '/products/product-du-005/edit', shows: 'Số lượng quy đổi' },
  { path: '/partners', shows: 'Công ty CP Bán lẻ Phố Xanh' },
  { path: '/partners/new', shows: 'Mã số thuế' },
  { path: '/partners/partner-8', shows: 'Kho tổng Bình Tân' },
  { path: '/partners/partner-8/edit', shows: 'Địa chỉ giao hàng' },
  { path: '/stock', shows: 'Kho Bình Tân' },
  { path: '/stock/movements', shows: 'SC-2026-00003' },
  { path: '/stock/counts', shows: 'SC-2026-00004' },
  { path: '/stock/counts/new', shows: 'Kho' },
  { path: '/stock/counts/sc-2026-00004', shows: 'Lịch sử' },
  { path: '/stock/transfers', shows: 'TF-2026-00002' },
  { path: '/stock/transfers/new', shows: 'Kho nhận' },
  { path: '/stock/transfers/tf-2026-00002', shows: 'Lịch sử' },
  { path: '/purchase-orders', shows: 'PO-2026-00003' },
  { path: '/purchase-orders/new', shows: 'Hàng đặt' },
  { path: '/purchase-orders/po-2026-00002', shows: 'Lịch sử' },
  { path: '/purchase-orders/po-2026-00003/edit', shows: 'Tổng cộng' },
  { path: '/receipts', shows: 'GR-2026-00001' },
  { path: '/receipts/new?order=po-2026-00001', shows: 'Hàng nhận' },
  { path: '/receipts/gr-2026-00001', shows: 'Lịch sử' },
  { path: '/receipts/gr-2026-00002/edit', shows: 'Hàng nhận' },
  { path: '/sales-orders', shows: 'SO-2026-00003' },
  { path: '/sales-orders/new', shows: 'Hàng đặt' },
  { path: '/sales-orders/so-2026-00001', shows: 'Lịch sử' },
  { path: '/sales-orders/so-2026-00003/edit', shows: 'Tổng cộng' },
  { path: '/deliveries', shows: 'DO-2026-00001' },
  { path: '/deliveries/new?order=so-2026-00001', shows: 'Hàng giao' },
  { path: '/deliveries/do-2026-00001', shows: 'Lịch sử' },
  { path: '/deliveries/do-2026-00002/edit', shows: 'Hàng giao' },
  { path: '/payments', shows: 'PM-2026-00001' },
  { path: '/payments/new', shows: 'Trả cho phiếu xuất nào' },
  { path: '/payments/pm-2026-00001', shows: 'Lịch sử' },
  { path: '/payments/pm-2026-00001/allocations', shows: 'DO-2026-00001' },
  { path: '/receivables', shows: 'Công ty CP Bán lẻ Phố Xanh' },
  { path: '/receivables/partner-8', shows: 'Số dư cuối kỳ' },
  { path: '/account', shows: 'admin@erp.example' },
  { path: '/settings?tab=warehouses', shows: 'Kho Long Biên' },
  { path: '/settings?tab=categories', shows: 'Thực phẩm khô' },
  { path: '/settings?tab=units', shows: 'Thùng' },
  { path: '/settings?tab=vat', shows: 'Đang áp dụng' },
  { path: '/settings?tab=limits', shows: 'Đơn mua cần duyệt từ' },
  { path: '/missing-page', shows: 'Không tìm thấy' },
]

async function signInByKeyboard(page: Page): Promise<void> {
  await page.getByLabel('Email').focus()
  await page.keyboard.type('admin@erp.example')
  await page.keyboard.press('Tab')
  await page.keyboard.type('demo-password-2027')
  await page.keyboard.press('Enter')
  await expect(page).not.toHaveURL(/\/login/)
}

async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ html }) => html) }))).toEqual([])
}

async function expectAccessibleInBothThemes(page: Page): Promise<void> {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    await expect(page.locator('html')).toHaveClass(colorScheme)
    await expectAccessible(page)
  }
}

async function switchToEnglish(page: Page): Promise<void> {
  await page.evaluate(() => {
    localStorage.setItem('locale', 'en')
  })
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
}

test('/login is accessible', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByRole('button', { name: 'Đăng nhập' })).toBeVisible()
  await expectAccessibleInBothThemes(page)
  await switchToEnglish(page)
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
  await expectAccessibleInBothThemes(page)
})

for (const { path, shows } of SCREENS) {
  test(`${path} is accessible`, async ({ page }) => {
    test.setTimeout(30_000)
    await page.goto(path)
    await signInByKeyboard(page)
    await expect(page.getByRole('main').getByText(shows).first()).toBeVisible()
    await expectAccessibleInBothThemes(page)
    await switchToEnglish(page)
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('[aria-busy=true]')).toHaveCount(0)
    await expectAccessibleInBothThemes(page)
  })
}

test('settings work with the keyboard alone', async ({ page }) => {
  await page.goto('/settings')
  await signInByKeyboard(page)
  const actions = page.getByRole('button', { name: 'Thao tác với Kho Bình Tân' })
  await expect(actions).toBeVisible()

  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Đến nội dung chính' })).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('tab', { name: 'Kho' })).toBeFocused()

  await actions.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menuitem', { name: 'Sửa tên' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alertdialog').getByRole('button', { name: 'Hủy' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(actions).toBeFocused()

  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Tên', { exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(actions).toBeFocused()

  await page.getByRole('tab', { name: 'Kho' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Nhóm hàng' })).toBeFocused()
  await expect(page.getByText('Thực phẩm khô')).toBeVisible()
})
