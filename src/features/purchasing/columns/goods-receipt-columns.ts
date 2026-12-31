import { createColumnHelper } from '@tanstack/vue-table'
import { h } from 'vue'

import GoodsReceiptStatus from '@/features/purchasing/components/goods-receipt-status.vue'
import type { GoodsReceiptSummary } from '@/shared/api/generated/types.gen'
import DocumentLink from '@/shared/components/document-link.vue'
import type { ListColumn, ListTableFeatures } from '@/shared/lib/list-table'

interface ReceiptColumnTexts {
  readonly t: (key: string) => string
  readonly formatDateTime: (moment: string) => string
}

const column = createColumnHelper<ListTableFeatures, GoodsReceiptSummary>()

export const RECEIPT_FIGURES: readonly string[] = []

export function createGoodsReceiptColumns({
  t,
  formatDateTime,
}: ReceiptColumnTexts): ListColumn<GoodsReceiptSummary>[] {
  return column.columns([
    column.accessor('number', {
      header: t('receipts.number'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => h(DocumentLink, { to: `/receipts/${row.original.id}`, number: row.original.number }),
    }),
    column.accessor('status', {
      header: t('receipts.status'),
      enableSorting: false,
      cell: ({ getValue }) => h(GoodsReceiptStatus, { status: getValue() }),
    }),
    column.accessor('order.name', {
      id: 'order',
      header: t('receipts.order'),
      enableSorting: false,
      cell: ({ row }) =>
        h(DocumentLink, {
          to: `/purchase-orders/${row.original.order.id}`,
          number: row.original.order.name,
        }),
    }),
    column.accessor('supplier.name', {
      id: 'supplier',
      header: t('receipts.supplier'),
      enableSorting: false,
      cell: ({ getValue }) => h('span', { class: 'block min-w-36 whitespace-normal' }, getValue()),
    }),
    column.accessor('warehouse.name', {
      id: 'warehouse',
      header: t('receipts.warehouse'),
      enableSorting: false,
    }),
    column.accessor('posted_at', {
      header: t('receipts.postedAt'),
      enableSorting: false,
      cell: ({ row }) => (row.original.posted_at ? formatDateTime(row.original.posted_at) : ''),
    }),
  ])
}
