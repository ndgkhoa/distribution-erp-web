import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listStockMovementsOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { exportStockMovements } from '@/shared/api/generated/sdk.gen'
import type { ListStockMovementsData, StockMovementPage } from '@/shared/api/generated/types.gen'
import { withoutPage } from '@/shared/lib/list-filters'

interface StockMovementList {
  readonly movementPage: Ref<StockMovementPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
  readonly exportFile: () => Promise<Blob>
}

export function useStockMovementList(
  query: MaybeRefOrGetter<ListStockMovementsData['query']>,
): StockMovementList {
  const list = useQuery(
    computed(() => ({
      ...listStockMovementsOptions({ query: toValue(query) ?? {} }),
      placeholderData: keepPreviousData,
    })),
  )

  async function exportFile(): Promise<Blob> {
    const { data } = await exportStockMovements({
      query: withoutPage(toValue(query) ?? {}),
      parseAs: 'blob',
      throwOnError: true,
    })
    return data
  }

  return {
    movementPage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
    exportFile,
  }
}
