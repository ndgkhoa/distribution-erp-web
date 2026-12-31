import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listStockOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { exportStock } from '@/shared/api/generated/sdk.gen'
import type { ListStockData, StockPage } from '@/shared/api/generated/types.gen'
import { withoutPage } from '@/shared/lib/list-filters'

interface StockList {
  readonly stockPage: Ref<StockPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
  readonly exportFile: () => Promise<Blob>
}

export function useStockList(query: MaybeRefOrGetter<ListStockData['query']>): StockList {
  const list = useQuery(
    computed(() => ({
      ...listStockOptions({ query: toValue(query) ?? {} }),
      placeholderData: keepPreviousData,
    })),
  )

  async function exportFile(): Promise<Blob> {
    const { data } = await exportStock({
      query: withoutPage(toValue(query) ?? {}),
      parseAs: 'blob',
      throwOnError: true,
    })
    return data
  }

  return {
    stockPage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
    exportFile,
  }
}
