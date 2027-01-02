import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const DRAFT_ORDER = '/purchase-orders/po-2026-00003'
const EDIT = `${DRAFT_ORDER}/edit`

async function signIn(page: Page): Promise<void> {
  await page.goto(EDIT)
  await page.getByLabel('Email').fill('manager@erp.example')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page.getByRole('button', { name: 'Lưu đơn' })).toBeVisible()
}

async function saveNote(page: Page, note: string): Promise<void> {
  await page.getByLabel('Ghi chú').fill(note)
  await page.getByRole('button', { name: 'Lưu đơn' }).click()
}

async function comeBackLater(page: Page): Promise<void> {
  const reloading = page.waitForResponse((response) => response.url().endsWith(`/v1${DRAFT_ORDER}`))
  await page.clock.fastForward('01:00')
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')))
  await reloading
}

test('an edit never overwrites what a colleague saved meanwhile', async ({ page, context }) => {
  await page.clock.install()
  await signIn(page)
  const colleague = await context.newPage()
  await colleague.goto(EDIT)
  await saveNote(colleague, 'Giao buổi sáng')
  await expect(colleague.getByRole('heading', { name: 'PO-2026-00003' })).toBeVisible()

  await comeBackLater(page)
  await saveNote(page, 'Giao buổi chiều')

  await expect(page.getByRole('alert')).toContainText('Phiếu vừa được người khác thay đổi')
  await expect(page.getByLabel('Ghi chú')).toHaveValue('Giao buổi chiều')
  await colleague.reload()
  await expect(colleague.getByText('Giao buổi sáng').first()).toBeVisible()
})

test('an edit starts from the newest version, not from the one on the screen', async ({ page, context }) => {
  await page.clock.install()
  await signIn(page)
  await page.getByRole('button', { name: 'Hủy', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Sửa đơn' })).toBeVisible()
  const colleague = await context.newPage()
  await colleague.goto(EDIT)
  await saveNote(colleague, 'Giao buổi sáng')
  await expect(colleague.getByRole('heading', { name: 'PO-2026-00003' })).toBeVisible()

  await page.clock.fastForward('01:00')
  await page.getByRole('link', { name: 'Sửa đơn' }).click()

  await expect(page.getByLabel('Ghi chú')).toHaveValue('Giao buổi sáng')
})
