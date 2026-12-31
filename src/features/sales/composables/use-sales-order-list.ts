import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listSalesOrdersOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { ListSalesOrdersData, SalesOrderPage } from '@/shared/api/generated/types.gen'

interface SalesOrderList {
  readonly orderPage: Ref<SalesOrderPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
}

export function useSalesOrderList(query: MaybeRefOrGetter<ListSalesOrdersData['query']>): SalesOrderList {
  const list = useQuery(
    computed(() => ({
      ...listSalesOrdersOptions({ query: toValue(query) ?? {} }),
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
