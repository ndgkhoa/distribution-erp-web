import { createColumnHelper } from '@tanstack/vue-table'
import { h } from 'vue'
import type { ComposerTranslation } from 'vue-i18n'

import StockCountLink from '@/features/inventory/components/stock-count-link.vue'
import StockCountStatus from '@/features/inventory/components/stock-count-status.vue'
import type { StockCountSummary } from '@/shared/api/generated/types.gen'
import DocumentOrigin from '@/shared/components/document-origin.vue'
import type { ListColumn, ListTableFeatures } from '@/shared/lib/list-table'

const column = createColumnHelper<ListTableFeatures, StockCountSummary>()

export const COUNT_FIGURES: readonly string[] = ['counted', 'difference_count']

export function createStockCountColumns(t: ComposerTranslation): ListColumn<StockCountSummary>[] {
  return column.columns([
    column.accessor('number', {
      header: t('counts.number'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => h(StockCountLink, { count: row.original }),
    }),
    column.accessor('status', {
      header: t('counts.status'),
      enableSorting: false,
      cell: ({ getValue }) => h(StockCountStatus, { status: getValue() }),
    }),
    column.accessor('warehouse.name', {
      id: 'warehouse',
      header: t('stock.warehouse'),
      enableSorting: false,
    }),
    column.accessor('category_name', {
      header: t('counts.scope'),
      enableSorting: false,
      cell: ({ getValue }) => getValue() ?? t('counts.everyProduct'),
    }),
    column.accessor(({ counted_line_count, line_count }) => `${counted_line_count}/${line_count}`, {
      id: 'counted',
      header: t('counts.countedLines'),
      enableSorting: false,
    }),
    column.accessor('difference_count', {
      header: t('counts.differentLines'),
      enableSorting: false,
    }),
    column.accessor('created_by.name', {
      id: 'counter',
      header: t('counts.openedBy'),
      enableSorting: false,
      cell: ({ row }) => h(DocumentOrigin, { actor: row.original.created_by, at: row.original.created_at }),
    }),
  ])
}
