import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const OLD_PASSWORD = 'demo-password-2027'
const NEW_PASSWORD = 'a-much-better-password'

async function signIn(page: Page, password: string): Promise<void> {
  await page.getByLabel('Email').fill('sales@erp.example')
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
}

async function chooseInAccountMenu(page: Page, item: string): Promise<void> {
  await page.getByRole('button', { name: 'Bùi Ngọc Mai' }).click()
  await page.getByRole('menuitem', { name: item }).click()
}

async function changePassword(page: Page, current: string, confirmation = NEW_PASSWORD): Promise<void> {
  await page.getByLabel('Mật khẩu hiện tại').fill(current)
  await page.getByLabel('Mật khẩu mới', { exact: true }).fill(NEW_PASSWORD)
  await page.getByLabel('Nhập lại mật khẩu mới').fill(confirmation)
  await page.getByRole('button', { name: 'Đổi mật khẩu' }).click()
}

async function endSessionOnTheServer(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const opening = indexedDB.open('distribution-erp')
        opening.onsuccess = () => {
          const transaction = opening.result.transaction('sessions', 'readwrite')
          transaction.objectStore('sessions').clear()
          transaction.oncomplete = () => {
            opening.result.close()
            resolve()
          }
        }
      }),
  )
}

test.beforeEach(async ({ page }) => {
  await page.goto('/account')
  await signIn(page, OLD_PASSWORD)
  await expect(page.getByRole('heading', { name: 'Tài khoản của tôi' })).toBeVisible()
})

test('the password changes, and resetting the sample data brings the old one back', async ({ page }) => {
  await changePassword(page, OLD_PASSWORD)
  await expect(page.getByText('Đã đổi mật khẩu')).toBeVisible()
  await chooseInAccountMenu(page, 'Đăng xuất')
  await signIn(page, NEW_PASSWORD)
  await expect(page.getByRole('heading', { name: 'Chào Bùi Ngọc Mai' })).toBeVisible()

  await chooseInAccountMenu(page, 'Đặt lại dữ liệu mẫu')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Đặt lại dữ liệu mẫu' }).click()

  await expect(page).toHaveURL('/login')
  await signIn(page, OLD_PASSWORD)
  await expect(page.getByRole('heading', { name: 'Chào Bùi Ngọc Mai' })).toBeVisible()
})

test('a refused password change says why', async ({ page }) => {
  await changePassword(page, OLD_PASSWORD, 'something-else')
  await expect(page.getByText('Hai mật khẩu mới không giống nhau')).toBeVisible()

  await changePassword(page, 'wrong')
  await expect(page.getByRole('alert')).toHaveText('Mật khẩu hiện tại không đúng')
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations).toEqual([])
})

test('an expired session returns to the same page after signing in', async ({ page }) => {
  await endSessionOnTheServer(page)

  await changePassword(page, OLD_PASSWORD)

  await expect(page).toHaveURL('/login?next=/account')
  await signIn(page, OLD_PASSWORD)
  await expect(page).toHaveURL('/account')
})

test('two tabs stay signed in side by side', async ({ page, context }) => {
  await page.goto('/partners')
  await expect(page.getByRole('table')).toBeVisible()
  const second = await context.newPage()
  await second.goto('/partners')
  await expect(second.getByRole('table')).toBeVisible()

  await page.getByRole('link', { name: 'Sản phẩm' }).click()
  await expect(page.getByRole('table')).toBeVisible()
  await second.getByRole('link', { name: 'Sản phẩm' }).click()
  await expect(second.getByRole('table')).toBeVisible()
  await expect(page).toHaveURL('/products')
})
