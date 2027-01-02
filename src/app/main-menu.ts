import {
  ArrowLeftRight,
  Banknote,
  Building2,
  ClipboardList,
  HandCoins,
  LayoutDashboard,
  Package,
  PackageCheck,
  ReceiptText,
  ScrollText,
  Settings,
  ShoppingCart,
  Truck,
  Users,
  Warehouse,
} from '@lucide/vue'
import type { Component } from 'vue'

import type { Permission } from '@/shared/api/generated/types.gen'
import type { Messages } from '@/shared/i18n/locales/vi'

interface MenuItem {
  readonly key: keyof Messages['menu']['items']
  readonly path: string
  readonly icon: Component
  readonly anyOf: readonly Permission[]
}

interface MenuGroup {
  readonly key: keyof Messages['menu']['groups']
  readonly items: readonly MenuItem[]
}

const MAIN_MENU: readonly MenuGroup[] = [
  { key: 'overview', items: [{ key: 'dashboard', path: '/', icon: LayoutDashboard, anyOf: [] }] },
  {
    key: 'purchasing',
    items: [
      { key: 'purchaseOrders', path: '/purchase-orders', icon: ShoppingCart, anyOf: ['purchase.read'] },
      { key: 'receipts', path: '/receipts', icon: PackageCheck, anyOf: ['purchase.read'] },
    ],
  },
  {
    key: 'inventory',
    items: [
      { key: 'stock', path: '/stock', icon: Warehouse, anyOf: ['stock.read'] },
      { key: 'movements', path: '/stock/movements', icon: ScrollText, anyOf: ['stock.read'] },
      { key: 'transfers', path: '/stock/transfers', icon: ArrowLeftRight, anyOf: ['stock.transfer'] },
      {
        key: 'counts',
        path: '/stock/counts',
        icon: ClipboardList,
        anyOf: ['stock.count', 'stock.count.approve'],
      },
    ],
  },
  {
    key: 'sales',
    items: [
      { key: 'salesOrders', path: '/sales-orders', icon: ReceiptText, anyOf: ['sale.read'] },
      { key: 'deliveries', path: '/deliveries', icon: Truck, anyOf: ['sale.read'] },
    ],
  },
  {
    key: 'receivables',
    items: [
      { key: 'receivables', path: '/receivables', icon: HandCoins, anyOf: ['payment.read'] },
      { key: 'payments', path: '/payments', icon: Banknote, anyOf: ['payment.read'] },
    ],
  },
  {
    key: 'catalog',
    items: [
      { key: 'products', path: '/products', icon: Package, anyOf: ['product.read'] },
      {
        key: 'partners',
        path: '/partners',
        icon: Building2,
        anyOf: ['partner.supplier', 'partner.customer'],
      },
    ],
  },
  {
    key: 'administration',
    items: [
      { key: 'users', path: '/users', icon: Users, anyOf: ['user.manage'] },
      { key: 'settings', path: '/settings', icon: Settings, anyOf: ['settings.manage'] },
    ],
  },
]

export function menuFor(can: (permission: Permission) => boolean): MenuGroup[] {
  return MAIN_MENU.map(({ key, items }) => ({
    key,
    items: items.filter(({ anyOf }) => anyOf.length === 0 || anyOf.some(can)),
  })).filter(({ items }) => items.length > 0)
}

export interface MenuLocation {
  readonly group: MenuGroup
  readonly item: MenuItem
}

export function locate(path: string): MenuLocation | undefined {
  const matches = MAIN_MENU.flatMap((group) =>
    group.items
      .filter((item) => path === item.path || (item.path !== '/' && path.startsWith(`${item.path}/`)))
      .map((item) => ({ group, item })),
  )
  return matches.sort((a, b) => b.item.path.length - a.item.path.length)[0]
}
