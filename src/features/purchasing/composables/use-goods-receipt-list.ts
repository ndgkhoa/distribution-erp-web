import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listGoodsReceiptsOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { GoodsReceiptPage, ListGoodsReceiptsData } from '@/shared/api/generated/types.gen'

interface GoodsReceiptList {
  readonly receiptPage: Ref<GoodsReceiptPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
}

export function useGoodsReceiptList(
  query: MaybeRefOrGetter<ListGoodsReceiptsData['query']>,
): GoodsReceiptList {
  const list = useQuery(
    computed(() => ({
      ...listGoodsReceiptsOptions({ query: toValue(query) ?? {} }),
      placeholderData: keepPreviousData,
    })),
  )

  return {
    receiptPage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
  }
}
