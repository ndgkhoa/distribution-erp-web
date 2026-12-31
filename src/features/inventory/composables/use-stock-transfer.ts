import type { UseQueryReturnType } from '@tanstack/vue-query'
import { useQuery } from '@tanstack/vue-query'

import { getStockTransferOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { Problem, StockTransfer } from '@/shared/api/generated/types.gen'

export function useStockTransfer(id: string): UseQueryReturnType<StockTransfer, Problem> {
  return useQuery(getStockTransferOptions({ path: { id } }))
}
