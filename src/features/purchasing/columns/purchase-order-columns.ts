import { createColumnHelper } from '@tanstack/vue-table'
import { h } from 'vue'

import PurchaseOrderLink from '@/features/purchasing/components/purchase-order-link.vue'
import PurchaseOrderStatus from '@/features/purchasing/components/purchase-order-status.vue'
import type { PurchaseOrderSummary } from '@/shared/api/generated/types.gen'
import type { ListColumn, ListTableFeatures } from '@/shared/lib/list-table'

interface OrderColumnTexts {
  readonly t: (key: string) => string
  readonly formatDate: (date: string) => string
  readonly formatMoney: (amount: number) => string
  readonly seesCost: boolean
}

const column = createColumnHelper<ListTableFeatures, PurchaseOrderSummary>()

export const ORDER_FIGURES: readonly string[] = ['total']

export function createPurchaseOrderColumns({
  t,
  formatDate,
  formatMoney,
  seesCost,
}: OrderColumnTexts): ListColumn<PurchaseOrderSummary>[] {
  const columns = column.columns([
    column.accessor('number', {
      header: t('orders.number'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => h(PurchaseOrderLink, { order: row.original }),
    }),
    column.accessor('status', {
      header: t('orders.status'),
      enableSorting: false,
      cell: ({ getValue }) => h(PurchaseOrderStatus, { status: getValue() }),
    }),
    column.accessor('supplier.name', {
      id: 'supplier',
      header: t('orders.supplier'),
      enableSorting: false,
      cell: ({ getValue }) => h('span', { class: 'block min-w-36 whitespace-normal' }, getValue()),
    }),
    column.accessor('warehouse.name', {
      id: 'warehouse',
      header: t('orders.warehouse'),
      enableSorting: false,
    }),
    column.accessor('expected_on', {
      header: t('orders.expectedOn'),
      enableSorting: false,
      cell: ({ row }) => (row.original.expected_on ? formatDate(row.original.expected_on) : ''),
    }),
    column.accessor('receipt_status', {
      header: t('orders.receipt'),
      enableSorting: false,
      cell: ({ getValue }) => t(`orders.receiptStatuses.${getValue()}`),
    }),
    column.accessor('total', {
      header: t('orders.total'),
      enableSorting: false,
      cell: ({ row }) => formatMoney(row.original.total ?? 0),
    }),
  ])
  return seesCost ? columns : columns.slice(0, -1)
}
