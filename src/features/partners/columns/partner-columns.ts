import { createColumnHelper } from '@tanstack/vue-table'
import { h } from 'vue'
import type { ComposerTranslation } from 'vue-i18n'

import PartnerLink from '@/features/partners/components/partner-link.vue'
import type { Partner } from '@/shared/api/generated/types.gen'
import StatusBadge from '@/shared/components/status-badge.vue'
import type { ListColumn, ListTableFeatures } from '@/shared/lib/list-table'

interface ColumnOptions {
  readonly t: ComposerTranslation
  readonly formatPaymentTerms: (days: number) => string
}

const column = createColumnHelper<ListTableFeatures, Partner>()

export function createPartnerColumns({ t, formatPaymentTerms }: ColumnOptions): ListColumn<Partner>[] {
  return column.columns([
    column.accessor('name', {
      header: t('partners.name'),
      enableHiding: false,
      cell: ({ row }) => h(PartnerLink, { partner: row.original }),
    }),
    column.accessor('roles', {
      header: t('partners.role'),
      enableSorting: false,
      cell: ({ getValue }) =>
        getValue()
          .map((role) => t(`partners.roles.${role}`))
          .join(', '),
    }),
    column.accessor('tax_code', {
      header: t('partners.taxCode'),
      enableSorting: false,
      cell: ({ getValue }) => getValue() ?? t('partners.none'),
    }),
    column.accessor('payment_terms_days', {
      header: t('partners.paymentTerms'),
      enableSorting: false,
      cell: ({ getValue }) => formatPaymentTerms(getValue()),
    }),
    column.accessor('status', {
      header: t('partners.status'),
      enableSorting: false,
      cell: ({ getValue }) =>
        h(StatusBadge, {
          tone: getValue() === 'active' ? 'success' : 'neutral',
          label: t(`partners.statuses.${getValue()}`),
        }),
    }),
  ])
}
