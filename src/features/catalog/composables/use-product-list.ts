import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listProductsOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { exportProducts } from '@/shared/api/generated/sdk.gen'
import type { ListProductsData, ProductPage } from '@/shared/api/generated/types.gen'
import { withoutPage } from '@/shared/lib/list-filters'

interface ProductList {
  readonly productPage: Ref<ProductPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
  readonly exportFile: () => Promise<Blob>
}

export function useProductList(query: MaybeRefOrGetter<ListProductsData['query']>): ProductList {
  const list = useQuery(
    computed(() => ({
      ...listProductsOptions({ query: toValue(query) ?? {} }),
      placeholderData: keepPreviousData,
    })),
  )

  async function exportFile(): Promise<Blob> {
    const { data } = await exportProducts({
      query: withoutPage(toValue(query) ?? {}),
      parseAs: 'blob',
      throwOnError: true,
    })
    return data
  }

  return {
    productPage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
    exportFile,
  }
}
