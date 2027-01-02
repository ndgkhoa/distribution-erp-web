import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

async function openToPrint(page: Page, path: string, email: string): Promise<void> {
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto(path)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await page.getByRole('button', { name: 'In', exact: true }).click()
  await page.emulateMedia({ media: 'print' })
}

test('a goods receipt prints on form 01-VT', async ({ page }) => {
  await openToPrint(page, '/receipts/gr-2026-00001', 'manager@erp.example')
  const sheet = page.getByRole('article')

  await expect(sheet.getByRole('heading', { name: 'PHIẾU NHẬP KHO' })).toBeVisible()
  await expect(sheet).toContainText('Mẫu số 01 - VT')
  await expect(sheet).toContainText('Ngày 30 tháng 12 năm 2026')
  await expect(sheet).toContainText('Hai trăm bảy mươi hai nghìn tám trăm ba mươi hai đồng')
  await expect(page.getByRole('navigation')).toHaveCount(0)
})

test('the voucher of warehouse staff leaves the costs to the accountant', async ({ page }) => {
  await openToPrint(page, '/receipts/gr-2026-00001', 'warehouse.hcm@erp.example')

  await expect(page.getByRole('article')).toContainText('Mì gà nấm')
  await expect(page.getByRole('article')).not.toContainText('272.832')
})

test('an order that is not approved says so on paper', async ({ page }) => {
  await openToPrint(page, '/purchase-orders/po-2026-00002', 'buyer@erp.example')
  const sheet = page.getByRole('article')

  await expect(sheet).toContainText('Chưa duyệt')
  await expect(sheet).toContainText('Sáu triệu bốn trăm bảy mươi bảy nghìn bốn trăm lẻ tám đồng')
})

test('a confirmed sales order prints where it goes and what it costs', async ({ page }) => {
  await openToPrint(page, '/sales-orders/so-2026-00001', 'sales@erp.example')
  const sheet = page.getByRole('article')

  await expect(sheet.getByRole('heading', { name: 'ĐƠN BÁN HÀNG' })).toBeVisible()
  await expect(sheet).toContainText('Công ty CP Bán lẻ Phố Xanh')
  await expect(sheet).toContainText('Giao đến:')
  await expect(sheet).not.toContainText('Bản nháp')
})

test('a delivery prints on form 02-VT with its cost', async ({ page }) => {
  await openToPrint(page, '/deliveries/do-2026-00001', 'manager@erp.example')
  const sheet = page.getByRole('article')

  await expect(sheet.getByRole('heading', { name: 'PHIẾU XUẤT KHO' })).toBeVisible()
  await expect(sheet).toContainText('Mẫu số 02 - VT')
  await expect(sheet).toContainText('Lý Hoàng Phúc')
  await expect(sheet).toContainText('bán hàng theo đơn số SO-2026-00001')
  await expect(sheet).toContainText('Giám đốc')
  await expect(sheet).toContainText(/ đồng/)
})

test('the delivery voucher of sales staff shows no cost', async ({ page }) => {
  await openToPrint(page, '/deliveries/do-2026-00001', 'sales@erp.example')

  await expect(page.getByRole('article')).toContainText('Nước rửa chén')
  await expect(page.getByRole('article')).not.toContainText(/ đồng/)
})

test('cash received prints on form 01-TT', async ({ page }) => {
  await openToPrint(page, '/payments/pm-2026-00001', 'accountant@erp.example')
  const sheet = page.getByRole('article')

  await expect(sheet.getByRole('heading', { name: 'PHIẾU THU' })).toBeVisible()
  await expect(sheet).toContainText('Mẫu số 01 - TT')
  await expect(sheet).toContainText('Lý Hoàng Phúc')
  await expect(sheet).toContainText('thanh toán tiền hàng theo phiếu xuất kho DO-2026-00001')
  await expect(sheet).toContainText('Ba trăm nghìn đồng')
  await expect(sheet).toContainText('Thủ quỹ')
})
