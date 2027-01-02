import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listReceivablesOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { exportReceivables } from '@/shared/api/generated/sdk.gen'
import type { ListReceivablesData, ReceivablePage } from '@/shared/api/generated/types.gen'
import { withoutPage } from '@/shared/lib/list-filters'

interface ReceivableList {
  readonly receivablePage: Ref<ReceivablePage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
  readonly exportFile: () => Promise<Blob>
}

export function useReceivableList(query: MaybeRefOrGetter<ListReceivablesData['query']>): ReceivableList {
  const list = useQuery(
    computed(() => ({
      ...listReceivablesOptions({ query: toValue(query) ?? {} }),
      placeholderData: keepPreviousData,
      staleTime: 0,
    })),
  )

  async function exportFile(): Promise<Blob> {
    const { data } = await exportReceivables({
      query: withoutPage(toValue(query) ?? {}),
      parseAs: 'blob',
      throwOnError: true,
    })
    return data
  }

  return {
    receivablePage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
    exportFile,
  }
}
