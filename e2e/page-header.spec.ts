import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

async function rightEdgeOf(page: Page, name: string): Promise<number> {
  const link = page.getByRole('main').getByRole('link', { name })
  await expect(link).toBeVisible()
  const box = await link.boundingBox()
  return Math.round((box?.x ?? 0) + (box?.width ?? 0))
}

test('the main button of a page keeps its place from list to detail', async ({ page }) => {
  await page.goto('/products')
  await page.getByLabel('Email').fill('manager@erp.example')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo-password-2027')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()

  const onList = await rightEdgeOf(page, 'Thêm sản phẩm')
  await page.getByRole('link', { name: 'Bánh quy bơ Hoa Cúc 300 g' }).click()

  expect(await rightEdgeOf(page, 'Sửa sản phẩm')).toBe(onList)
})
