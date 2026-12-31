import type { UseQueryReturnType } from '@tanstack/vue-query'
import { useQuery } from '@tanstack/vue-query'

import { getPartnerOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { Partner, Problem } from '@/shared/api/generated/types.gen'

export function usePartner(id: string): UseQueryReturnType<Partner, Problem> {
  return useQuery(getPartnerOptions({ path: { id } }))
}
