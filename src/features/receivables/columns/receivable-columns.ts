import { createColumnHelper } from '@tanstack/vue-table'
import { h } from 'vue'

import type { CustomerReceivable } from '@/shared/api/generated/types.gen'
import DocumentLink from '@/shared/components/document-link.vue'
import type { ListColumn, ListTableFeatures } from '@/shared/lib/list-table'

interface ReceivableColumnTexts {
  readonly t: (key: string) => string
  readonly formatMoney: (amount: number) => string
}

const AGES = ['not_due', 'days_1_30', 'days_31_60', 'days_61_90', 'over_90'] as const

const column = createColumnHelper<ListTableFeatures, CustomerReceivable>()

export const RECEIVABLE_FIGURES: readonly string[] = ['owed', ...AGES, 'prepaid']

export function createReceivableColumns({
  t,
  formatMoney,
}: ReceivableColumnTexts): ListColumn<CustomerReceivable>[] {
  return column.columns([
    column.accessor('name', {
      header: t('receivables.customer'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) =>
        h(DocumentLink, {
          class: 'block min-w-40 whitespace-normal',
          to: `/receivables/${row.original.id}`,
          number: row.original.name,
        }),
    }),
    column.accessor('owed', {
      header: t('receivables.owed'),
      enableSorting: false,
      cell: ({ getValue }) => h('span', { class: 'font-medium' }, formatMoney(getValue())),
    }),
    ...AGES.map((age) =>
      column.accessor(age, {
        header: t(`receivables.ages.${age}`),
        enableSorting: false,
        cell: ({ getValue }) => (getValue() > 0 ? formatMoney(getValue()) : ''),
      }),
    ),
    column.accessor('prepaid', {
      header: t('receivables.prepaid'),
      enableSorting: false,
      cell: ({ getValue }) => (getValue() > 0 ? formatMoney(getValue()) : ''),
    }),
  ])
}
