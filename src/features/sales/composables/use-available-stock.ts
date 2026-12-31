import { useQueries } from '@tanstack/vue-query'
import type { ComputedRef, MaybeRefOrGetter } from 'vue'
import { computed, toValue } from 'vue'

import { listStockOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'

export function useAvailableStock(
  warehouseId: MaybeRefOrGetter<string>,
  productIds: MaybeRefOrGetter<readonly string[]>,
): ComputedRef<ReadonlyMap<string, number>> {
  const queries = useQueries({
    queries: computed(() =>
      toValue(productIds).map((productId) => ({
        ...listStockOptions({ query: { product_id: productId, warehouse_id: toValue(warehouseId) } }),
        enabled: toValue(warehouseId) !== '',
      })),
    ),
  })

  return computed(
    () =>
      new Map(
        queries.value.flatMap(({ data }) =>
          (data?.items ?? []).map(({ product, available }) => [product.id, available] as const),
        ),
      ),
  )
}
