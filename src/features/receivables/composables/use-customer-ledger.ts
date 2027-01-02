import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { getCustomerLedgerOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { exportCustomerLedger } from '@/shared/api/generated/sdk.gen'
import type { CustomerLedger, GetCustomerLedgerData } from '@/shared/api/generated/types.gen'

interface LedgerOfCustomer {
  readonly ledger: Ref<CustomerLedger | undefined>
  readonly isPending: Ref<boolean>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
  readonly exportFile: () => Promise<Blob>
}

export function useCustomerLedger(
  id: string,
  range: MaybeRefOrGetter<GetCustomerLedgerData['query']>,
): LedgerOfCustomer {
  const list = useQuery(
    computed(() => ({
      ...getCustomerLedgerOptions({ path: { id }, query: toValue(range) ?? {} }),
      placeholderData: keepPreviousData,
      staleTime: 0,
    })),
  )

  async function exportFile(): Promise<Blob> {
    const { data } = await exportCustomerLedger({
      path: { id },
      query: toValue(range) ?? {},
      parseAs: 'blob',
      throwOnError: true,
    })
    return data
  }

  return {
    ledger: list.data,
    isPending: list.isPending,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
    exportFile,
  }
}
