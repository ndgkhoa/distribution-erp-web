import { createColumnHelper } from '@tanstack/vue-table'
import { h } from 'vue'
import type { ComposerTranslation } from 'vue-i18n'

import StockTransferLink from '@/features/inventory/components/stock-transfer-link.vue'
import StockTransferStatus from '@/features/inventory/components/stock-transfer-status.vue'
import type { StockTransferSummary } from '@/shared/api/generated/types.gen'
import DocumentOrigin from '@/shared/components/document-origin.vue'
import type { ListColumn, ListTableFeatures } from '@/shared/lib/list-table'

const column = createColumnHelper<ListTableFeatures, StockTransferSummary>()

export const TRANSFER_FIGURES: readonly string[] = ['line_count']

export function createStockTransferColumns(t: ComposerTranslation): ListColumn<StockTransferSummary>[] {
  return column.columns([
    column.accessor('number', {
      header: t('transfers.number'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => h(StockTransferLink, { transfer: row.original }),
    }),
    column.accessor('status', {
      header: t('transfers.status'),
      enableSorting: false,
      cell: ({ getValue }) => h(StockTransferStatus, { status: getValue() }),
    }),
    column.accessor('from_warehouse.name', {
      id: 'from',
      header: t('transfers.from'),
      enableSorting: false,
    }),
    column.accessor('to_warehouse.name', {
      id: 'to',
      header: t('transfers.to'),
      enableSorting: false,
    }),
    column.accessor('line_count', {
      header: t('transfers.lineCount'),
      enableSorting: false,
    }),
    column.accessor('created_by.name', {
      id: 'creator',
      header: t('transfers.createdBy'),
      enableSorting: false,
      cell: ({ row }) => h(DocumentOrigin, { actor: row.original.created_by, at: row.original.created_at }),
    }),
  ])
}
