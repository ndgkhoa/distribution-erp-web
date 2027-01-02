import type { BrowserContext, Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const OFFLINE = 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'

const DRAFT_ORDER = '/purchase-orders/po-2026-00003/edit'

async function open(page: Page, path: string): Promise<void> {
  await page.addInitScript(() => {
    const send = window.fetch.bind(window)
    window.fetch = (input, init) =>
      navigator.onLine ? send(input, init) : Promise.reject(new TypeError('Failed to fetch'))
  })
  await page.goto(path)
  await page.getByLabel('Email').fill('manager@erp.example')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

async function losing(context: BrowserContext, act: () => Promise<void>): Promise<void> {
  await context.setOffline(true)
  await act()
  await context.setOffline(false)
}

test('a list says the connection is lost and loads once it is back', async ({ page, context }) => {
  await open(page, '/partners')
  await expect(page.getByRole('table')).toBeVisible()

  await losing(context, async () => {
    await page.getByRole('searchbox').or(page.getByPlaceholder(/^Tìm/)).first().fill('ho may')
    await expect(page.getByText(OFFLINE)).toBeVisible({ timeout: 10_000 })
  })

  await expect(page.getByRole('link', { name: /Hồ Mây/ }).first()).toBeVisible({ timeout: 10_000 })
})

test('a form keeps what was typed when it cannot be saved', async ({ page, context }) => {
  await open(page, DRAFT_ORDER)
  const quantity = page.getByLabel(/^Số lượng của/).first()
  await quantity.fill('77')

  await losing(context, async () => {
    await page.getByRole('button', { name: 'Lưu đơn' }).click()
    await expect(page.getByText(OFFLINE)).toBeVisible()
  })
  await expect(quantity).toHaveValue('77')

  await page.getByRole('button', { name: 'Lưu đơn' }).click()
  await expect(page.getByRole('heading', { name: 'PO-2026-00003' })).toBeVisible()
})

test('a screen that was never opened explains why it does not open', async ({ page, context }) => {
  await open(page, '/partners')
  await losing(context, async () => {
    await page.getByRole('link', { name: 'Sổ kho' }).click()
    await expect(page.getByText(OFFLINE)).toBeVisible()
  })
})
