import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listPaymentsOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { exportPayments } from '@/shared/api/generated/sdk.gen'
import type { ListPaymentsData, PaymentPage } from '@/shared/api/generated/types.gen'
import { withoutPage } from '@/shared/lib/list-filters'

interface PaymentList {
  readonly paymentPage: Ref<PaymentPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
  readonly exportFile: () => Promise<Blob>
}

export function usePaymentList(query: MaybeRefOrGetter<ListPaymentsData['query']>): PaymentList {
  const list = useQuery(
    computed(() => ({
      ...listPaymentsOptions({ query: toValue(query) ?? {} }),
      placeholderData: keepPreviousData,
    })),
  )

  async function exportFile(): Promise<Blob> {
    const { data } = await exportPayments({
      query: withoutPage(toValue(query) ?? {}),
      parseAs: 'blob',
      throwOnError: true,
    })
    return data
  }

  return {
    paymentPage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
    exportFile,
  }
}
