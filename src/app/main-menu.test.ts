import { describe, expect, it } from 'vitest'

import { locate, menuFor } from '@/app/main-menu'
import type { Role } from '@/shared/api/generated/types.gen'
import { ROLE_PERMISSIONS } from '#mock-api/identity/role-permissions.ts'

function pathsFor(role: Role): string[] {
  const groups = menuFor((permission) => ROLE_PERMISSIONS[role].includes(permission))
  return groups.flatMap(({ items }) => items.map(({ path }) => path))
}

describe('menuFor', () => {
  it('shows an administrator everything', () => {
    expect(pathsFor('admin')).toHaveLength(13)
  })

  it('hides sales and administration from a buyer', () => {
    expect(pathsFor('buyer')).toEqual([
      '/',
      '/purchase-orders',
      '/receipts',
      '/stock',
      '/stock/movements',
      '/products',
      '/partners',
    ])
  })

  it('hides purchasing and administration from sales staff', () => {
    expect(pathsFor('sales')).toEqual([
      '/',
      '/stock',
      '/stock/movements',
      '/sales-orders',
      '/deliveries',
      '/products',
      '/partners',
    ])
  })
})

describe('locate', () => {
  it.each([
    { path: '/', key: 'dashboard' },
    { path: '/stock', key: 'stock' },
    { path: '/stock/transfers/t1', key: 'transfers' },
    { path: '/purchase-orders/po1/edit', key: 'purchaseOrders' },
  ])('finds $key for $path', ({ path, key }) => {
    expect(locate(path)?.item.key).toBe(key)
  })

  it('finds nothing for a page outside the menu', () => {
    expect(locate('/account')).toBeUndefined()
  })
})
