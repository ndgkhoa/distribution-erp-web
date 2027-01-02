import type { UseQueryReturnType } from '@tanstack/vue-query'
import { useQuery } from '@tanstack/vue-query'

import { getSalesOrderOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { Problem, SalesOrder } from '@/shared/api/generated/types.gen'

export function useSalesOrder(id: string): UseQueryReturnType<SalesOrder, Problem> {
  return useQuery({ ...getSalesOrderOptions({ path: { id } }), staleTime: 0 })
}
