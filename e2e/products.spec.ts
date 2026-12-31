import { Buffer } from 'node:buffer'

import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const RED_PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
  'base64',
)

async function openAs(page: Page, path: string, email: string): Promise<void> {
  await page.goto(path)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

async function choose(page: Page, field: string, option: string): Promise<void> {
  await page.getByRole('combobox', { name: field, exact: true }).last().click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

async function chooseAction(page: Page, name: string, action: string): Promise<void> {
  await page.getByRole('button', { name: `Thao tác với ${name}`, exact: true }).click()
  await page.getByRole('menuitem', { name: action, exact: true }).click()
}

test('products are found without marks, filtered and opened', async ({ page }) => {
  await openAs(page, '/products', 'manager@erp.example')
  await expect(page.getByText('1–20 trong 36')).toBeVisible()

  await page.getByRole('searchbox').fill('sua tuoi')
  await expect(page.getByText('1–3 trong 3')).toBeVisible()
  await page.getByRole('searchbox').fill('')
  await choose(page, 'Trạng thái', 'Ngừng bán')
  await expect(page.getByRole('row', { name: /Cà phê sữa Phố Núi/ })).toContainText('11.500 đ')

  await page.getByRole('link', { name: 'Cà phê sữa Phố Núi 180 ml' }).click()
  await expect(page.getByRole('heading', { name: 'Cà phê sữa Phố Núi 180 ml' })).toBeVisible()
  await expect(page.getByRole('row', { name: /Thùng/ })).toContainText('276.000 đ')
  await expect(page.getByRole('link', { name: 'Sản phẩm' }).first()).toHaveAttribute('data-active', 'true')
})

test('a salesperson sees no cost and cannot change products', async ({ page }) => {
  await openAs(page, '/products', 'sales@erp.example')

  await expect(page.getByRole('link', { name: 'Bánh quy bơ Hoa Cúc 300 g' })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Giá bán' })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Giá mua' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Thêm sản phẩm' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Thao tác với/ })).toHaveCount(0)

  await page.goto('/products/new')
  await expect(page.getByRole('button', { name: 'Lưu' })).toHaveCount(0)
})

test('a manager creates, changes, stops and deletes a product', async ({ page }) => {
  await openAs(page, '/products/new', 'manager@erp.example')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByLabel('Tên sản phẩm')).toHaveAccessibleDescription('Không được để trống')
  await expect(page.getByRole('combobox', { name: 'Nhóm hàng' })).toHaveAccessibleDescription(
    'Không được để trống',
  )
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations).toEqual([])

  await page.getByLabel('Tên sản phẩm').fill('Nước dừa Xiêm 330 ml')
  await page.getByLabel('SKU').fill('du-001')
  await choose(page, 'Nhóm hàng', 'Đồ uống')
  await choose(page, 'Đơn vị cơ bản', 'Lon')
  await choose(page, 'Nhóm thuế VAT', 'Thuế suất phổ thông')
  await page.getByLabel('Giá mua').fill('9000')
  await page.getByLabel('Giá bán').fill('12000')
  await page.getByRole('button', { name: 'Thêm đơn vị' }).click()
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByText('Mỗi dòng cần một đơn vị và số lượng từ 2 trở lên')).toBeVisible()
  await choose(page, 'Đơn vị', 'Thùng')
  await page.getByLabel('Số lượng quy đổi').fill('24')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByLabel('SKU')).toHaveAccessibleDescription('Đã được sử dụng')
  await page.getByLabel('SKU').fill('du-100')
  await page.getByRole('button', { name: 'Lưu' }).click()

  await expect(page.getByRole('heading', { name: 'Nước dừa Xiêm 330 ml' })).toBeVisible()
  await expect(page.getByRole('row', { name: /Thùng/ })).toContainText('288.000 đ')
  await page.getByRole('link', { name: 'Sửa sản phẩm' }).click()
  await page.getByLabel('Giá mua').focus()
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Giá bán')).toBeFocused()
  await page.keyboard.type('12500')
  await page.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByRole('row', { name: /Thùng/ })).toContainText('300.000 đ')

  await chooseAction(page, 'Nước dừa Xiêm 330 ml', 'Ngừng bán')
  await expect(page.getByRole('main').getByText('Ngừng bán', { exact: true })).toBeVisible()
  await chooseAction(page, 'Nước dừa Xiêm 330 ml', 'Xóa')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa' }).click()
  await expect(page).toHaveURL(/\/products$/)
  await expect(page.getByText('1–20 trong 36')).toBeVisible()
})

test('an image is uploaded, shown and refused when it is not a picture', async ({ page }) => {
  await openAs(page, '/products/product-gd-004/edit', 'manager@erp.example')
  const file = page.getByLabel('Tệp hình sản phẩm')
  await expect(page.getByRole('button', { name: 'Chọn hình' })).toBeVisible()

  await file.setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') })
  await expect(page.getByText('Chỉ nhận hình JPG, PNG hoặc WebP.')).toBeVisible()
  await file.setInputFiles({ name: 'b.png', mimeType: 'image/png', buffer: RED_PIXEL })
  await expect(page.getByRole('button', { name: 'Đổi hình' })).toBeVisible()
  await page.getByRole('button', { name: 'Lưu' }).click()

  await expect(page.getByRole('heading', { name: 'Giấy vệ sinh Mây Mềm 10 cuộn' })).toBeVisible()
  const image = page.getByRole('main').locator('img')
  await expect(image).toHaveJSProperty('naturalWidth', 1)
})
