import { useQuery } from '@tanstack/vue-query'
import type { Ref } from 'vue'

import { getMeOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { Me, Permission } from '@/shared/api/generated/types.gen'

interface CurrentUser {
  readonly user: Ref<Me | undefined>
  readonly can: (permission: Permission) => boolean
  readonly reload: () => Promise<unknown>
}

export function useCurrentUser(): CurrentUser {
  const query = useQuery(getMeOptions())

  function can(permission: Permission): boolean {
    return query.data.value?.permissions.includes(permission) ?? false
  }

  return { user: query.data, can, reload: () => query.refetch() }
}
