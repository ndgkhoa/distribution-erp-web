import type { ComputedRef } from 'vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { PartnerRole, Permission } from '@/shared/api/generated/types.gen'
import { zPartnerRole } from '@/shared/api/generated/zod.gen'
import { useCurrentUser } from '@/shared/composables/use-current-user'

interface RoleOption {
  readonly value: PartnerRole
  readonly label: string
}

export function usePartnerRoles(): { roleOptions: ComputedRef<RoleOption[]> } {
  const { t } = useI18n()
  const { can } = useCurrentUser()
  const permissions: Record<PartnerRole, Permission> = {
    customer: 'partner.customer',
    supplier: 'partner.supplier',
  }
  const roleOptions = computed(() =>
    zPartnerRole.options
      .filter((role) => can(permissions[role]))
      .map((role) => ({ value: role, label: t(`partners.roles.${role}`) })),
  )

  return { roleOptions }
}
