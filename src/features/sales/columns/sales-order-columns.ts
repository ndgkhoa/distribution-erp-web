import { createColumnHelper } from '@tanstack/vue-table'
import { h } from 'vue'

import SalesOrderLink from '@/features/sales/components/sales-order-link.vue'
import SalesOrderStatus from '@/features/sales/components/sales-order-status.vue'
import type { SalesOrderSummary } from '@/shared/api/generated/types.gen'
import type { ListColumn, ListTableFeatures } from '@/shared/lib/list-table'

interface OrderColumnTexts {
  readonly t: (key: string) => string
  readonly formatDate: (date: string) => string
  readonly formatMoney: (amount: number) => string
}

const column = createColumnHelper<ListTableFeatures, SalesOrderSummary>()

export const SALE_FIGURES: readonly string[] = ['total']

export function createSalesOrderColumns({
  t,
  formatDate,
  formatMoney,
}: OrderColumnTexts): ListColumn<SalesOrderSummary>[] {
  return column.columns([
    column.accessor('number', {
      header: t('orders.number'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => h(SalesOrderLink, { order: row.original }),
    }),
    column.accessor('status', {
      header: t('orders.status'),
      enableSorting: false,
      cell: ({ getValue }) => h(SalesOrderStatus, { status: getValue() }),
    }),
    column.accessor('customer.name', {
      id: 'customer',
      header: t('sales.customer'),
      enableSorting: false,
      cell: ({ getValue }) => h('span', { class: 'block min-w-32 whitespace-normal' }, getValue()),
    }),
    column.accessor('warehouse.name', {
      id: 'warehouse',
      header: t('sales.warehouse'),
      enableSorting: false,
    }),
    column.accessor('expected_on', {
      header: t('sales.expectedOn'),
      enableSorting: false,
      cell: ({ row }) => (row.original.expected_on ? formatDate(row.original.expected_on) : ''),
    }),
    column.accessor('delivery_status', {
      header: t('sales.delivery'),
      enableSorting: false,
      cell: ({ getValue }) => t(`sales.deliveryStatuses.${getValue()}`),
    }),
    column.accessor('total', {
      header: t('orders.total'),
      enableSorting: false,
      cell: ({ row }) => formatMoney(row.original.total),
    }),
  ])
}
