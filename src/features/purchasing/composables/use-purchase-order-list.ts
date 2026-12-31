import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listPurchaseOrdersOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { exportPurchaseOrders } from '@/shared/api/generated/sdk.gen'
import type { ListPurchaseOrdersData, PurchaseOrderPage } from '@/shared/api/generated/types.gen'
import { withoutPage } from '@/shared/lib/list-filters'

interface PurchaseOrderList {
  readonly orderPage: Ref<PurchaseOrderPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
  readonly exportFile: () => Promise<Blob>
}

export function usePurchaseOrderList(
  query: MaybeRefOrGetter<ListPurchaseOrdersData['query']>,
): PurchaseOrderList {
  const list = useQuery(
    computed(() => ({
      ...listPurchaseOrdersOptions({ query: toValue(query) ?? {} }),
      placeholderData: keepPreviousData,
    })),
  )

  async function exportFile(): Promise<Blob> {
    const { data } = await exportPurchaseOrders({
      query: withoutPage(toValue(query) ?? {}),
      parseAs: 'blob',
      throwOnError: true,
    })
    return data
  }

  return {
    orderPage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
    exportFile,
  }
}
