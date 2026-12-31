import type { UseQueryReturnType } from '@tanstack/vue-query'
import { useQuery } from '@tanstack/vue-query'

import { getDeliveryOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { Delivery, Problem } from '@/shared/api/generated/types.gen'

export function useDelivery(id: string): UseQueryReturnType<Delivery, Problem> {
  return useQuery(getDeliveryOptions({ path: { id } }))
}
