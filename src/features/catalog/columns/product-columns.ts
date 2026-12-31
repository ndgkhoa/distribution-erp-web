import { createColumnHelper } from '@tanstack/vue-table'
import { h } from 'vue'
import type { ComposerTranslation } from 'vue-i18n'

import ProductLink from '@/features/catalog/components/product-link.vue'
import type { Product } from '@/shared/api/generated/types.gen'
import StatusBadge from '@/shared/components/status-badge.vue'
import type { ListColumn, ListTableFeatures } from '@/shared/lib/list-table'

interface ColumnOptions {
  readonly t: ComposerTranslation
  readonly formatMoney: (amount: number) => string
  readonly canSeeCost: boolean
}

const column = createColumnHelper<ListTableFeatures, Product>()

export const PRICE_COLUMNS: readonly string[] = ['sale_price', 'purchase_price']

export function createProductColumns({ t, formatMoney, canSeeCost }: ColumnOptions): ListColumn<Product>[] {
  const purchasePrice = column.accessor('purchase_price', {
    header: t('products.purchasePrice'),
    enableSorting: false,
    cell: ({ getValue }) => formatMoney(getValue() ?? 0),
  })

  return column.columns([
    column.accessor('name', {
      header: t('products.name'),
      enableHiding: false,
      cell: ({ row }) => h(ProductLink, { product: row.original }),
    }),
    column.accessor('sku', { header: t('products.sku') }),
    column.accessor('category.name', {
      id: 'category',
      header: t('products.category'),
      enableSorting: false,
    }),
    column.accessor('base_unit.name', { id: 'unit', header: t('products.unit'), enableSorting: false }),
    ...(canSeeCost ? [purchasePrice] : []),
    column.accessor('sale_price', {
      header: t('products.salePrice'),
      cell: ({ getValue }) => formatMoney(getValue()),
    }),
    column.accessor('status', {
      header: t('products.status'),
      enableSorting: false,
      cell: ({ getValue }) =>
        h(StatusBadge, {
          tone: getValue() === 'selling' ? 'success' : 'neutral',
          label: t(`products.statuses.${getValue()}`),
        }),
    }),
  ])
}
