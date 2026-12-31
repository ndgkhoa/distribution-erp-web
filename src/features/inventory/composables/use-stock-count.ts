import type { UseQueryReturnType } from '@tanstack/vue-query'
import { useQuery } from '@tanstack/vue-query'

import { getStockCountOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { Problem, StockCount } from '@/shared/api/generated/types.gen'

export function useStockCount(id: string): UseQueryReturnType<StockCount, Problem> {
  return useQuery(getStockCountOptions({ path: { id } }))
}
