import { createColumnHelper } from '@tanstack/vue-table'
import { h } from 'vue'
import type { ComposerTranslation } from 'vue-i18n'

import type { User } from '@/shared/api/generated/types.gen'
import StatusBadge from '@/shared/components/status-badge.vue'
import type { ListColumn, ListTableFeatures } from '@/shared/lib/list-table'

const column = createColumnHelper<ListTableFeatures, User>()

export function createUserColumns(t: ComposerTranslation): ListColumn<User>[] {
  return column.columns([
    column.accessor('full_name', { header: t('account.fullName'), enableHiding: false }),
    column.accessor('email', { header: t('signIn.email') }),
    column.accessor('role', { header: t('account.role'), cell: ({ getValue }) => t(`roles.${getValue()}`) }),
    column.accessor((user) => user.warehouses.map(({ name }) => name).join(', '), {
      id: 'warehouses',
      header: t('users.warehouses'),
      enableSorting: false,
      cell: ({ getValue }) => getValue() || t('users.allWarehouses'),
    }),
    column.accessor('status', {
      header: t('users.status'),
      enableSorting: false,
      cell: ({ getValue }) =>
        h(StatusBadge, {
          tone: getValue() === 'locked' ? 'destructive' : 'success',
          label: t(`users.statuses.${getValue()}`),
        }),
    }),
  ])
}
