import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listStockCountsOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { ListStockCountsData, StockCountPage } from '@/shared/api/generated/types.gen'

interface StockCountList {
  readonly countPage: Ref<StockCountPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
}

export function useStockCountList(query: MaybeRefOrGetter<ListStockCountsData['query']>): StockCountList {
  const list = useQuery(
    computed(() => ({
      ...listStockCountsOptions({ query: toValue(query) ?? {} }),
      placeholderData: keepPreviousData,
    })),
  )

  return {
    countPage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
  }
}
