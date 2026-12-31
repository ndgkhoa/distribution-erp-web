import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('the first page reaches the mock API and is accessible', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('status')).toHaveText('API đang hoạt động')
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations).toEqual([])
})

test('an unknown address offers the way back', async ({ page }) => {
  await page.goto('/khong-co-trang-nay')

  await page.getByRole('link', { name: 'Về trang tổng quan' }).click()

  await expect(page).toHaveURL('/')
})
