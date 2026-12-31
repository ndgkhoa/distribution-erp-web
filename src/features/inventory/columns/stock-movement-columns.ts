import { createColumnHelper } from '@tanstack/vue-table'
import { h } from 'vue'
import type { ComposerTranslation } from 'vue-i18n'

import StockDocument from '@/features/inventory/components/stock-document.vue'
import StockProductLink from '@/features/inventory/components/stock-product-link.vue'
import type { StockMovement } from '@/shared/api/generated/types.gen'
import type { ListColumn, ListTableFeatures } from '@/shared/lib/list-table'

interface ColumnOptions {
  readonly t: ComposerTranslation
  readonly formatNumber: (quantity: number) => string
  readonly formatChange: (quantity: number) => string
  readonly formatMoney: (amount: number) => string
  readonly formatDateTime: (moment: string) => string
  readonly canSeeCost: boolean
}

const column = createColumnHelper<ListTableFeatures, StockMovement>()

export const MOVEMENT_FIGURES: readonly string[] = ['quantity', 'on_hand_after', 'value']

export function createStockMovementColumns(options: ColumnOptions): ListColumn<StockMovement>[] {
  const { t, formatNumber, formatChange, formatMoney, formatDateTime, canSeeCost } = options
  const value = column.accessor('value', {
    header: t('stock.value'),
    enableSorting: false,
    cell: ({ getValue }) => formatMoney(getValue() ?? 0),
  })

  return column.columns([
    column.accessor('at', {
      header: t('stock.time'),
      enableSorting: false,
      cell: ({ getValue }) => formatDateTime(getValue()),
    }),
    column.accessor('document_number', {
      header: t('stock.document'),
      enableSorting: false,
      cell: ({ row }) => h(StockDocument, { movement: row.original }),
    }),
    column.accessor('product.name', {
      id: 'name',
      header: t('stock.product'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => h(StockProductLink, { product: row.original.product }),
    }),
    column.accessor('warehouse.name', {
      id: 'warehouse',
      header: t('stock.warehouse'),
      enableSorting: false,
    }),
    column.accessor('quantity', {
      header: t('stock.quantity'),
      enableSorting: false,
      cell: ({ getValue }) => formatChange(getValue()),
    }),
    column.accessor('on_hand_after', {
      header: t('stock.onHandAfter'),
      enableSorting: false,
      cell: ({ getValue }) => formatNumber(getValue()),
    }),
    ...(canSeeCost ? [value] : []),
    column.accessor('created_by.name', {
      id: 'actor',
      header: t('stock.actor'),
      enableSorting: false,
    }),
  ])
}
