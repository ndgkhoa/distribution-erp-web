import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listStockMovementsOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { ListStockMovementsData, StockMovementPage } from '@/shared/api/generated/types.gen'

interface StockMovementList {
  readonly movementPage: Ref<StockMovementPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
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

  return {
    movementPage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
  }
}
