import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listProductsOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { ListProductsData, ProductPage } from '@/shared/api/generated/types.gen'

interface ProductList {
  readonly productPage: Ref<ProductPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
}

export function useProductList(query: MaybeRefOrGetter<ListProductsData['query']>): ProductList {
  const list = useQuery(
    computed(() => ({
      ...listProductsOptions({ query: toValue(query) ?? {} }),
      placeholderData: keepPreviousData,
    })),
  )

  return {
    productPage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
  }
}
