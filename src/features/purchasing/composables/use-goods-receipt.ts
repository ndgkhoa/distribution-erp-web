import type { UseQueryReturnType } from '@tanstack/vue-query'
import { useQuery } from '@tanstack/vue-query'

import { getGoodsReceiptOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { GoodsReceipt, Problem } from '@/shared/api/generated/types.gen'

export function useGoodsReceipt(id: string): UseQueryReturnType<GoodsReceipt, Problem> {
  return useQuery(getGoodsReceiptOptions({ path: { id } }))
}
