import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listSalesOrdersOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { exportSalesOrders } from '@/shared/api/generated/sdk.gen'
import type { ListSalesOrdersData, SalesOrderPage } from '@/shared/api/generated/types.gen'
import { withoutPage } from '@/shared/lib/list-filters'

interface SalesOrderList {
  readonly orderPage: Ref<SalesOrderPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
  readonly exportFile: () => Promise<Blob>
}

export function useSalesOrderList(query: MaybeRefOrGetter<ListSalesOrdersData['query']>): SalesOrderList {
  const list = useQuery(
    computed(() => ({
      ...listSalesOrdersOptions({ query: toValue(query) ?? {} }),
      placeholderData: keepPreviousData,
    })),
  )

  async function exportFile(): Promise<Blob> {
    const { data } = await exportSalesOrders({
      query: withoutPage(toValue(query) ?? {}),
      parseAs: 'blob',
      throwOnError: true,
    })
    return data
  }

  return {
    orderPage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
    exportFile,
  }
}
