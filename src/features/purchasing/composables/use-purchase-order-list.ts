import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listPurchaseOrdersOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { ListPurchaseOrdersData, PurchaseOrderPage } from '@/shared/api/generated/types.gen'

interface PurchaseOrderList {
  readonly orderPage: Ref<PurchaseOrderPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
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

  return {
    orderPage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
  }
}
