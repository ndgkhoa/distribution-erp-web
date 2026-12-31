import type { UseQueryReturnType } from '@tanstack/vue-query'
import { useQuery } from '@tanstack/vue-query'

import { getProductOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { Problem, Product } from '@/shared/api/generated/types.gen'

export function useProduct(id: string): UseQueryReturnType<Product, Problem> {
  return useQuery(getProductOptions({ path: { id } }))
}
