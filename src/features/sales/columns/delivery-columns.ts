import { createColumnHelper } from '@tanstack/vue-table'
import { h } from 'vue'

import DeliveryStatus from '@/features/sales/components/delivery-status.vue'
import type { DeliverySummary } from '@/shared/api/generated/types.gen'
import DocumentLink from '@/shared/components/document-link.vue'
import type { ListColumn, ListTableFeatures } from '@/shared/lib/list-table'

interface DeliveryColumnTexts {
  readonly t: (key: string) => string
  readonly formatDateTime: (moment: string) => string
  readonly formatMoney: (amount: number) => string
}

const column = createColumnHelper<ListTableFeatures, DeliverySummary>()

export const DELIVERY_FIGURES: readonly string[] = ['revenue']

export function createDeliveryColumns({
  t,
  formatDateTime,
  formatMoney,
}: DeliveryColumnTexts): ListColumn<DeliverySummary>[] {
  return column.columns([
    column.accessor('number', {
      header: t('deliveries.number'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) =>
        h(DocumentLink, { to: `/deliveries/${row.original.id}`, number: row.original.number }),
    }),
    column.accessor('status', {
      header: t('deliveries.status'),
      enableSorting: false,
      cell: ({ getValue }) => h(DeliveryStatus, { status: getValue() }),
    }),
    column.accessor('order.name', {
      id: 'order',
      header: t('deliveries.order'),
      enableSorting: false,
      cell: ({ row }) =>
        h(DocumentLink, {
          to: `/sales-orders/${row.original.order.id}`,
          number: row.original.order.name,
        }),
    }),
    column.accessor('customer.name', {
      id: 'customer',
      header: t('deliveries.customer'),
      enableSorting: false,
      cell: ({ getValue }) => h('span', { class: 'block min-w-32 whitespace-normal' }, getValue()),
    }),
    column.accessor('warehouse.name', {
      id: 'warehouse',
      header: t('deliveries.warehouse'),
      enableSorting: false,
    }),
    column.accessor('posted_at', {
      header: t('deliveries.postedAt'),
      enableSorting: false,
      cell: ({ row }) =>
        h('span', { class: 'grid whitespace-normal' }, [
          row.original.posted_at ? formatDateTime(row.original.posted_at) : '',
          row.original.cancelled_at
            ? h(
                'span',
                { class: 'text-xs text-muted-foreground' },
                `${t('deliveries.cancelledAt')} ${formatDateTime(row.original.cancelled_at)}`,
              )
            : undefined,
        ]),
    }),
    column.accessor('revenue', {
      header: t('deliveries.revenue'),
      enableSorting: false,
      cell: ({ row: { original } }) => (original.revenue === undefined ? '' : formatMoney(original.revenue)),
    }),
  ])
}
