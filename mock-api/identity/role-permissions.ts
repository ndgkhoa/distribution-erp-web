import type { Permission, Role } from '#mock-api/generated/types.gen.ts'

const STOCK_WORK = ['stock.receive', 'stock.ship', 'stock.transfer', 'stock.count'] as const

const MANAGER = [
  'dashboard.finance',
  'product.read',
  'product.write',
  'product.cost',
  'partner.supplier',
  'partner.customer',
  'purchase.read',
  'purchase.create',
  'purchase.approve',
  'sale.read',
  'sale.create',
  'sale.override',
  'stock.read',
  'stock.count.approve',
] as const

export const ROLE_PERMISSIONS: Readonly<Record<Role, readonly Permission[]>> = {
  admin: [...MANAGER, ...STOCK_WORK, 'user.manage', 'settings.manage'],
  manager: MANAGER,
  buyer: [
    'product.read',
    'product.cost',
    'partner.supplier',
    'purchase.read',
    'purchase.create',
    'stock.read',
  ],
  warehouse: ['product.read', 'purchase.read', 'sale.read', 'stock.read', ...STOCK_WORK],
  sales: ['product.read', 'partner.customer', 'sale.read', 'sale.create', 'stock.read'],
}

export const WAREHOUSE_SCOPED_ROLES: readonly Role[] = ['warehouse']
export const OWN_ORDER_ROLES: readonly Role[] = ['sales']
