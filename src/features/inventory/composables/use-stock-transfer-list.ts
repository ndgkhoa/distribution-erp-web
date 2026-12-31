import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listStockTransfersOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { ListStockTransfersData, StockTransferPage } from '@/shared/api/generated/types.gen'

interface StockTransferList {
  readonly transferPage: Ref<StockTransferPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
}

export function useStockTransferList(
  query: MaybeRefOrGetter<ListStockTransfersData['query']>,
): StockTransferList {
  const list = useQuery(
    computed(() => ({
      ...listStockTransfersOptions({ query: toValue(query) ?? {} }),
      placeholderData: keepPreviousData,
    })),
  )

  return {
    transferPage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
  }
}
