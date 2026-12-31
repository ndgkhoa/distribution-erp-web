import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listDeliveriesOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { exportDeliveries } from '@/shared/api/generated/sdk.gen'
import type { DeliveryPage, ListDeliveriesData } from '@/shared/api/generated/types.gen'
import { withoutPage } from '@/shared/lib/list-filters'

interface DeliveryList {
  readonly deliveryPage: Ref<DeliveryPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
  readonly exportFile: () => Promise<Blob>
}

export function useDeliveryList(query: MaybeRefOrGetter<ListDeliveriesData['query']>): DeliveryList {
  const list = useQuery(
    computed(() => ({
      ...listDeliveriesOptions({ query: toValue(query) ?? {} }),
      placeholderData: keepPreviousData,
    })),
  )

  async function exportFile(): Promise<Blob> {
    const { data } = await exportDeliveries({
      query: withoutPage(toValue(query) ?? {}),
      parseAs: 'blob',
      throwOnError: true,
    })
    return data
  }

  return {
    deliveryPage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
    exportFile,
  }
}
