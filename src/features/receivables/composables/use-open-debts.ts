import type { UseQueryReturnType } from '@tanstack/vue-query'
import { useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter } from 'vue'
import { computed, toValue } from 'vue'

import { listOpenDebtsOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { OpenDebts, Problem } from '@/shared/api/generated/types.gen'

export function useOpenDebts(
  customerId: MaybeRefOrGetter<string | undefined>,
): UseQueryReturnType<OpenDebts, Problem> {
  return useQuery(
    computed(() => ({
      ...listOpenDebtsOptions({ path: { id: toValue(customerId) ?? '' } }),
      enabled: Boolean(toValue(customerId)),
      staleTime: 0,
    })),
  )
}
