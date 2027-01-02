import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const WATER = 'Nước suối Hồ Mây 500 ml'

async function signIn(page: Page, email: string): Promise<void> {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

async function confirm(page: Page, action: string): Promise<void> {
  await page.getByRole('main').getByRole('button', { name: action }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: action }).click()
}

async function planTransfer(page: Page, quantity: string): Promise<void> {
  await page.getByRole('combobox', { name: 'Kho nhận' }).click()
  await page.getByRole('option', { name: 'Kho Long Biên' }).click()
  await page.getByRole('combobox', { name: 'Tìm sản phẩm để thêm' }).fill('nuoc suoi')
  await page.getByRole('option', { name: WATER }).click()
  const field = page.getByLabel(`Số lượng chuyển của ${WATER}`)
  await field.fill('0')
  await page.getByRole('button', { name: 'Lưu phiếu' }).click()
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await field.fill(quantity)
  await page.getByRole('button', { name: 'Lưu phiếu' }).click()
  await expect(page.getByRole('heading', { name: /^TF-/ })).toBeVisible()
}

async function deleteProductOnTheServer(page: Page, id: string): Promise<void> {
  await page.evaluate(
    (productId) =>
      new Promise<void>((resolve) => {
        const opening = indexedDB.open('distribution-erp')
        opening.onsuccess = () => {
          const transaction = opening.result.transaction('products', 'readwrite')
          transaction.objectStore('products').delete(productId)
          transaction.oncomplete = () => {
            opening.result.close()
            resolve()
          }
        }
      }),
    id,
  )
}

test('goods leave one warehouse and are received by the other', async ({ page }) => {
  await page.goto('/stock/transfers/new')
  await signIn(page, 'warehouse.hcm@erp.example')
  await page.getByRole('button', { name: 'Lưu phiếu' }).click()
  await expect(page.getByText('Thêm ít nhất một sản phẩm')).toBeVisible()
  await planTransfer(page, '66')
  await confirm(page, 'Xuất đi')
  await expect(page.getByRole('main').getByText('Đang chuyển')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Nhận hàng' })).toHaveCount(0)
  const path = new URL(page.url()).pathname

  await page.getByRole('button', { name: 'Võ Thành Long' }).click()
  await page.getByRole('menuitem', { name: 'Đăng xuất' }).click()
  await signIn(page, 'warehouse.hn@erp.example')
  await page.goto(path)
  await confirm(page, 'Nhận hàng')
  await expect(page.getByRole('main').getByText('Đã nhận', { exact: true })).toBeVisible()

  await page.getByRole('main').getByRole('link', { name: WATER }).click()
  await expect(page.getByRole('row', { name: /Kho Long Biên/ })).toContainText('834')
})

test('a transfer above the stock is planned but not sent, then edited and cancelled', async ({ page }) => {
  await page.goto('/stock/transfers/new')
  await signIn(page, 'warehouse.hcm@erp.example')
  await planTransfer(page, '5.000')
  await confirm(page, 'Xuất đi')
  await expect(page.getByText('Kho không còn đủ hàng')).toBeVisible()

  await page.getByRole('link', { name: 'Sửa phiếu' }).click()
  await expect(page.getByText('Vượt số còn trong kho')).toBeVisible()
  await page.getByLabel(`Số lượng chuyển của ${WATER}`).fill('50')
  await page.getByRole('button', { name: 'Lưu phiếu' }).click()
  await expect(page.getByRole('row', { name: new RegExp(WATER) })).toContainText('50')

  await page.getByRole('button', { name: 'Hủy phiếu' }).click()
  await page.getByRole('dialog').getByLabel('Lý do').fill('Lập nhầm')
  await page.getByRole('dialog').getByRole('button', { name: 'Hủy phiếu' }).click()
  await expect(page.getByRole('main').getByText('Đã hủy')).toBeVisible()
})

test('a product deleted meanwhile is named on its line', async ({ page }) => {
  await page.goto('/stock/transfers/new')
  await signIn(page, 'warehouse.hcm@erp.example')
  await page.getByRole('combobox', { name: 'Kho nhận' }).click()
  await page.getByRole('option', { name: 'Kho Long Biên' }).click()
  await page.getByRole('combobox', { name: 'Tìm sản phẩm để thêm' }).fill('nuoc suoi')
  await page.getByRole('option', { name: WATER }).click()
  await page.getByLabel(`Số lượng chuyển của ${WATER}`).fill('1')

  await deleteProductOnTheServer(page, 'product-du-001')
  await page.getByRole('button', { name: 'Lưu phiếu' }).click()

  await expect(page.getByRole('row', { name: WATER }).getByRole('alert')).toHaveText(
    'Không còn dùng được. Hãy chọn mục khác.',
  )
})
