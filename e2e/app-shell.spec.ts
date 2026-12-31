import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const PASSWORD = 'demo-password-2027'

async function signIn(page: Page, password = PASSWORD): Promise<void> {
  await page.getByLabel('Email').fill('buyer@erp.example')
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password)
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
  await expect(page.getByRole('heading', { name: 'Việc cần làm' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Chào Phạm Gia Hân' })).toBeVisible()
  await expectAccessible(page)
})

test('wrong details are explained', async ({ page }) => {
  await page.goto('/login')

  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page.getByLabel('Mật khẩu', { exact: true })).toHaveAccessibleDescription(
    'Không được để trống',
  )

  await signIn(page, 'wrong')
  await expect(page.getByRole('alert')).toHaveText('Email hoặc mật khẩu không đúng')
})

test('signing out ends the session', async ({ page }) => {
  await page.goto('/')
  await signIn(page)

  await page.getByRole('button', { name: 'Phạm Gia Hân' }).click()
  await page.getByRole('menuitem', { name: 'Đăng xuất' }).click()

  await expect(page).toHaveURL('/login')
  await page.goto('/')
  await expect(page).toHaveURL(/\/login/)
})

test('the theme and language are kept after a reload', async ({ page }) => {
  await page.goto('/login')
  await expect(page).toHaveTitle('Đăng nhập · ERP phân phối')
  await page.getByRole('button', { name: 'Giao diện' }).click()
  await page.getByRole('menuitemradio', { name: 'Tối' }).click()
  await page.getByRole('button', { name: 'Ngôn ngữ' }).click()
  await page.getByRole('menuitemradio', { name: 'English' }).click()
  await expect(page).toHaveTitle('Sign in · Distribution ERP')

  await page.reload()

  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await expect(page.locator('html')).toHaveClass('dark')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expectAccessible(page)
})

test('a phone opens the menu, which shows only what the role may see', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.setViewportSize({ width: 375, height: 700 })
  await page.goto('/')
  await signIn(page)

  await page.getByRole('button', { name: 'Ẩn hoặc hiện menu' }).click()

  const menu = page.getByRole('navigation', { name: 'Menu chính' })
  await expect(menu.getByText('Đơn mua hàng')).toBeVisible()
  await expect(menu.getByText('Đơn bán hàng')).toBeHidden()
  await expectAccessible(page)
})
