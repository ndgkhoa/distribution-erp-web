import type { UseQueryReturnType } from '@tanstack/vue-query'
import { useQuery } from '@tanstack/vue-query'

import { getPurchaseOrderOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { Problem, PurchaseOrder } from '@/shared/api/generated/types.gen'

export function usePurchaseOrder(id: string): UseQueryReturnType<PurchaseOrder, Problem> {
  return useQuery(getPurchaseOrderOptions({ path: { id } }))
}
