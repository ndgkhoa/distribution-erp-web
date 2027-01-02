import { expect, test } from '@playwright/test'

const PHONE_WIDTH = 375
const PATHS_WITHOUT_TABLE = ['/settings?tab=limits', '/partners/partner-8']

test.use({ viewport: { width: PHONE_WIDTH, height: 720 } })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Email').fill('admin@erp.example')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).not.toHaveURL(/\/login/)
})

for (const { path, action } of [
  { path: '/users', action: 'Thêm người dùng' },
  { path: '/products', action: 'Cột' },
  { path: '/products/product-du-005', action: 'Thao tác với Nước cam Vườn Nắng 330 ml' },
  { path: '/partners', action: 'Cột' },
  { path: '/partners/partner-8', action: 'Thao tác với Công ty CP Bán lẻ Phố Xanh' },
  { path: '/purchase-orders', action: 'Cột' },
  { path: '/purchase-orders/po-2026-00002', action: 'Duyệt đơn' },
  { path: '/purchase-orders/po-2026-00003/edit', action: 'Lưu đơn' },
  { path: '/receipts', action: 'Cột' },
  { path: '/receipts/gr-2026-00002', action: 'Ghi sổ' },
  { path: '/receipts/gr-2026-00002/edit', action: 'Lưu phiếu' },
  { path: '/sales-orders', action: 'Cột' },
  { path: '/sales-orders/so-2026-00003', action: 'Xác nhận đơn' },
  { path: '/sales-orders/so-2026-00003/edit', action: 'Lưu đơn' },
  { path: '/deliveries', action: 'Cột' },
  { path: '/deliveries/do-2026-00002', action: 'Ghi sổ' },
  { path: '/deliveries/do-2026-00002/edit', action: 'Lưu phiếu' },
  { path: '/payments', action: 'Cột' },
  { path: '/payments/pm-2026-00001', action: 'Hủy phiếu' },
  { path: '/payments/pm-2026-00001/allocations', action: 'Lưu cách chia' },
  { path: '/receivables', action: 'Cột' },
  { path: '/receivables/partner-8', action: 'Xuất CSV' },
  { path: '/stock', action: 'Cột' },
  { path: '/stock/movements', action: 'Cột' },
  { path: '/stock/counts', action: 'Cột' },
  { path: '/stock/transfers', action: 'Cột' },
  { path: '/settings?tab=warehouses', action: 'Thêm kho' },
  { path: '/settings?tab=categories', action: 'Thêm nhóm hàng' },
  { path: '/settings?tab=units', action: 'Thêm đơn vị tính' },
  { path: '/settings?tab=vat', action: 'Thêm mức thuế cho Hàng xuất khẩu' },
  { path: '/settings?tab=limits', action: 'Lưu' },
]) {
  test(`${path} fits a phone`, async ({ page }) => {
    await page.goto(path)
    const button = page.getByRole('button', { name: action })
    await expect(button).toBeVisible()
    if (!PATHS_WITHOUT_TABLE.includes(path)) await expect(page.getByRole('table').first()).toBeVisible()

    const buttonBox = await button.boundingBox()
    const contentWidth = await page.locator('#content').evaluate((content) => content.scrollWidth)

    expect((buttonBox?.x ?? 0) + (buttonBox?.width ?? Infinity)).toBeLessThanOrEqual(PHONE_WIDTH)
    expect(contentWidth).toBeLessThanOrEqual(PHONE_WIDTH)
  })
}
