import { createColumnHelper } from '@tanstack/vue-table'
import { h } from 'vue'

import PaymentStatus from '@/features/receivables/components/payment-status.vue'
import type { PaymentSummary } from '@/shared/api/generated/types.gen'
import DocumentLink from '@/shared/components/document-link.vue'
import type { ListColumn, ListTableFeatures } from '@/shared/lib/list-table'

interface PaymentColumnTexts {
  readonly t: (key: string) => string
  readonly formatDateTime: (moment: string) => string
  readonly formatMoney: (amount: number) => string
}

const column = createColumnHelper<ListTableFeatures, PaymentSummary>()

export const PAYMENT_FIGURES: readonly string[] = ['amount', 'prepaid']

export function createPaymentColumns({
  t,
  formatDateTime,
  formatMoney,
}: PaymentColumnTexts): ListColumn<PaymentSummary>[] {
  return column.columns([
    column.accessor('number', {
      header: t('payments.number'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => h(DocumentLink, { to: `/payments/${row.original.id}`, number: row.original.number }),
    }),
    column.accessor('status', {
      header: t('payments.status'),
      enableSorting: false,
      cell: ({ getValue }) => h(PaymentStatus, { status: getValue() }),
    }),
    column.accessor('customer.name', {
      id: 'customer',
      header: t('payments.customer'),
      enableSorting: false,
      cell: ({ getValue }) => h('span', { class: 'block min-w-32 whitespace-normal' }, getValue()),
    }),
    column.accessor('method', {
      header: t('payments.method'),
      enableSorting: false,
      cell: ({ getValue }) => t(`payments.methods.${getValue()}`),
    }),
    column.accessor('created_at', {
      header: t('payments.recordedAt'),
      enableSorting: false,
      cell: ({ getValue }) => formatDateTime(getValue()),
    }),
    column.accessor('amount', {
      header: t('payments.amount'),
      enableSorting: false,
      cell: ({ getValue }) => formatMoney(getValue()),
    }),
    column.accessor('prepaid', {
      header: t('payments.prepaid'),
      enableSorting: false,
      cell: ({ getValue }) => (getValue() > 0 ? formatMoney(getValue()) : ''),
    }),
  ])
}
