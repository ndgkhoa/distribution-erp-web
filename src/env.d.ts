import 'vue-router'

import type { Permission } from '@/shared/api/generated/types.gen'

declare global {
  interface ImportMetaEnv {
    readonly VITE_API_MODE?: 'mock' | 'http'
    readonly VITE_SAMPLE_DATA?: 'fixed'
    readonly VITE_SENTRY_DSN?: string
  }
}

declare module 'vue-router' {
  interface RouteMeta {
    readonly isPublic?: boolean
    readonly isBare?: boolean
    readonly permission?: Permission | readonly Permission[]
    readonly title?:
      | 'dashboard.title'
      | 'account.title'
      | 'signIn.title'
      | 'notFound.title'
      | 'menu.items.users'
      | 'menu.items.partners'
      | 'menu.items.products'
      | 'menu.items.settings'
      | 'menu.items.stock'
      | 'menu.items.movements'
      | 'menu.items.counts'
      | 'menu.items.transfers'
      | 'transfers.create'
      | 'transfers.edit'
      | 'transfers.details'
      | 'menu.items.purchaseOrders'
      | 'orders.create'
      | 'orders.edit'
      | 'orders.details'
      | 'menu.items.receipts'
      | 'receipts.create'
      | 'receipts.edit'
      | 'receipts.details'
      | 'menu.items.salesOrders'
      | 'sales.create'
      | 'sales.edit'
      | 'sales.details'
      | 'menu.items.receivables'
      | 'receivables.ledger'
      | 'menu.items.payments'
      | 'payments.create'
      | 'payments.details'
      | 'payments.reallocate'
      | 'menu.items.deliveries'
      | 'deliveries.create'
      | 'deliveries.edit'
      | 'deliveries.details'
      | 'counts.open'
      | 'counts.details'
      | 'partners.create'
      | 'partners.details'
      | 'partners.edit'
      | 'products.create'
      | 'products.details'
      | 'products.edit'
      | 'temporaryPassword.title'
  }
}
