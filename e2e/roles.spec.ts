import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const APP_NAME = 'ERP phân phối'
const EVERYONE = ['Tổng quan', 'Tồn kho', 'Sổ kho', 'Sản phẩm']

const ROLES = [
  {
    email: 'admin@erp.example',
    menu: [
      ...EVERYONE,
      'Đơn mua hàng',
      'Phiếu nhập kho',
      'Chuyển kho',
      'Kiểm kê',
      'Đơn bán hàng',
      'Phiếu xuất kho',
      'Công nợ phải thu',
      'Phiếu thu',
      'Đối tác',
      'Người dùng',
      'Cài đặt',
    ],
    refused: [],
  },
  {
    email: 'manager@erp.example',
    menu: [
      ...EVERYONE,
      'Đơn mua hàng',
      'Phiếu nhập kho',
      'Kiểm kê',
      'Đơn bán hàng',
      'Phiếu xuất kho',
      'Công nợ phải thu',
      'Phiếu thu',
      'Đối tác',
    ],
    refused: [
      '/users',
      '/settings',
      '/receipts/new',
      '/deliveries/new',
      '/stock/transfers',
      '/stock/counts/new',
      '/payments/new',
    ],
  },
  {
    email: 'accountant@erp.example',
    menu: [...EVERYONE, 'Đơn bán hàng', 'Phiếu xuất kho', 'Công nợ phải thu', 'Phiếu thu', 'Đối tác'],
    refused: ['/users', '/purchase-orders', '/receipts', '/deliveries/new', '/sales-orders/new'],
  },
  {
    email: 'buyer@erp.example',
    menu: [...EVERYONE, 'Đơn mua hàng', 'Phiếu nhập kho', 'Đối tác'],
    refused: ['/users', '/sales-orders', '/deliveries', '/products/new', '/receipts/new', '/stock/counts'],
  },
  {
    email: 'warehouse.hcm@erp.example',
    menu: [
      ...EVERYONE,
      'Đơn mua hàng',
      'Phiếu nhập kho',
      'Chuyển kho',
      'Kiểm kê',
      'Đơn bán hàng',
      'Phiếu xuất kho',
    ],
    refused: ['/users', '/partners', '/purchase-orders/new', '/sales-orders/new', '/products/new'],
  },
  {
    email: 'sales@erp.example',
    menu: [...EVERYONE, 'Đơn bán hàng', 'Phiếu xuất kho', 'Đối tác'],
    refused: [
      '/receivables',
      '/users',
      '/purchase-orders',
      '/receipts',
      '/deliveries/new',
      '/stock/counts',
      '/products/new',
      '/payments',
    ],
  },
]

async function signIn(page: Page, email: string): Promise<void> {
  await page.goto('/')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page.getByRole('heading', { name: /^Chào/ })).toBeVisible()
}

for (const { email, menu, refused } of ROLES) {
  test(`${email} opens every screen of the menu and no other`, async ({ page }) => {
    test.setTimeout(30_000)
    await signIn(page, email)
    const links = page.getByRole('navigation').first().getByRole('link')
    const names = (await links.allTextContents()).map((name) => name.trim())
    expect(names.toSorted()).toEqual([APP_NAME, ...menu].toSorted())

    for (const name of menu) {
      await links.getByText(name, { exact: true }).click()
      await expect(page).toHaveTitle(`${name} · ${APP_NAME}`)
      await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.locator('[aria-busy=true]')).toHaveCount(0)
      await expect(page.getByRole('alert')).toHaveCount(0)
    }

    for (const path of refused) {
      await page.goto(path)
      await expect(page.getByRole('heading', { name: 'Bạn không có quyền xem trang này' })).toBeVisible()
    }
  })
}
