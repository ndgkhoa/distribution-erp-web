import { createColumnHelper } from '@tanstack/vue-table'
import { h } from 'vue'
import type { ComposerTranslation } from 'vue-i18n'

import StockLevelBadge from '@/features/inventory/components/stock-level-badge.vue'
import StockProductLink from '@/features/inventory/components/stock-product-link.vue'
import type { StockLine } from '@/shared/api/generated/types.gen'
import type { ListColumn, ListTableFeatures } from '@/shared/lib/list-table'

interface ColumnOptions {
  readonly t: ComposerTranslation
  readonly formatNumber: (quantity: number) => string
  readonly formatMoney: (amount: number) => string
  readonly canSeeCost: boolean
}

const column = createColumnHelper<ListTableFeatures, StockLine>()

export const STOCK_FIGURES: readonly string[] = [
  'on_hand',
  'reserved',
  'available',
  'incoming',
  'average_cost',
  'value',
]

export function createStockColumns({
  t,
  formatNumber,
  formatMoney,
  canSeeCost,
}: ColumnOptions): ListColumn<StockLine>[] {
  const costs = column.columns([
    column.accessor('average_cost', {
      header: t('stock.averageCost'),
      enableSorting: false,
      cell: ({ getValue }) => formatMoney(getValue() ?? 0),
    }),
    column.accessor('value', {
      header: t('stock.value'),
      enableSorting: false,
      cell: ({ getValue }) => formatMoney(getValue() ?? 0),
    }),
  ])

  return column.columns([
    column.accessor('product.name', {
      id: 'name',
      header: t('stock.product'),
      enableHiding: false,
      cell: ({ row }) => h(StockProductLink, { product: row.original.product }),
    }),
    column.accessor('warehouse.name', {
      id: 'warehouse',
      header: t('stock.warehouse'),
      enableSorting: false,
    }),
    column.accessor('is_low', {
      id: 'level',
      header: t('stock.level'),
      enableSorting: false,
      cell: ({ row }) => h(StockLevelBadge, { line: row.original }),
    }),
    column.accessor('on_hand', {
      header: t('stock.onHand'),
      cell: ({ getValue }) => formatNumber(getValue()),
    }),
    column.accessor('reserved', {
      header: t('stock.reserved'),
      enableSorting: false,
      cell: ({ getValue }) => formatNumber(getValue()),
    }),
    column.accessor('available', {
      header: t('stock.available'),
      cell: ({ getValue }) => formatNumber(getValue()),
    }),
    column.accessor('incoming', {
      header: t('stock.incoming'),
      enableSorting: false,
      cell: ({ getValue }) => formatNumber(getValue()),
    }),
    ...(canSeeCost ? costs : []),
  ])
}
