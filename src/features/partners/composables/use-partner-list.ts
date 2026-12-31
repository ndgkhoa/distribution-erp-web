import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listPartnersOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { exportPartners } from '@/shared/api/generated/sdk.gen'
import type { ListPartnersData, PartnerPage } from '@/shared/api/generated/types.gen'
import { withoutPage } from '@/shared/lib/list-filters'

interface PartnerList {
  readonly partnerPage: Ref<PartnerPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
  readonly exportFile: () => Promise<Blob>
}

export function usePartnerList(query: MaybeRefOrGetter<ListPartnersData['query']>): PartnerList {
  const list = useQuery(
    computed(() => ({
      ...listPartnersOptions({ query: toValue(query) ?? {} }),
      placeholderData: keepPreviousData,
    })),
  )

  async function exportFile(): Promise<Blob> {
    const { data } = await exportPartners({
      query: withoutPage(toValue(query) ?? {}),
      parseAs: 'blob',
      throwOnError: true,
    })
    return data
  }

  return {
    partnerPage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
    exportFile,
  }
}
