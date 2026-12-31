import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const PASSWORD = 'demo-password-2027'

async function signIn(page: Page, password = PASSWORD): Promise<void> {
  await page.getByLabel('Email').fill('buyer@erp.example')
  await page.getByLabel('Mật khẩu').fill(password)
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
}

async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations).toEqual([])
}

test('signing in opens the page that was asked for and survives a reload', async ({ page }) => {
  await page.goto('/khong-co-trang-nay')
  await expect(page).toHaveURL(/\/login\?next=/)
  await expectAccessible(page)

  await signIn(page)

  await expect(page).toHaveURL('/khong-co-trang-nay')
  await page.getByRole('link', { name: 'Về trang tổng quan' }).click()
  await expect(page.getByRole('status')).toHaveText('API đang hoạt động')
  await page.reload()
  await expect(page.getByText('Phạm Gia Hân')).toBeVisible()
  await expectAccessible(page)
})

test('wrong details are explained', async ({ page }) => {
  await page.goto('/login')

  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page.getByLabel('Mật khẩu')).toHaveAccessibleDescription('Không được để trống')

  await signIn(page, 'wrong')
  await expect(page.getByRole('alert')).toHaveText('Email hoặc mật khẩu không đúng')
})

test('signing out ends the session', async ({ page }) => {
  await page.goto('/')
  await signIn(page)

  await page.getByRole('button', { name: 'Đăng xuất' }).click()

  await expect(page).toHaveURL('/login')
  await page.goto('/')
  await expect(page).toHaveURL(/\/login/)
})
