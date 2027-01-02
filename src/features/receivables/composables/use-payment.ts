import type { UseQueryReturnType } from '@tanstack/vue-query'
import { useQuery } from '@tanstack/vue-query'

import { getPaymentOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { Payment, Problem } from '@/shared/api/generated/types.gen'

export function usePayment(id: string): UseQueryReturnType<Payment, Problem> {
  return useQuery({ ...getPaymentOptions({ path: { id } }), staleTime: 0 })
}
