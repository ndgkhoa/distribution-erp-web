import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { getDashboardOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { Dashboard, GetDashboardData } from '@/shared/api/generated/types.gen'

interface DashboardFigures {
  readonly dashboard: Ref<Dashboard | undefined>
  readonly isPending: Ref<boolean>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
}

export function useDashboard(range: MaybeRefOrGetter<GetDashboardData['query']>): DashboardFigures {
  const figures = useQuery(
    computed(() => ({
      ...getDashboardOptions({ query: toValue(range) }),
      placeholderData: keepPreviousData,
      staleTime: 0,
    })),
  )

  return {
    dashboard: figures.data,
    isPending: figures.isPending,
    isFetching: figures.isFetching,
    error: figures.error,
    reload: () => figures.refetch(),
  }
}
