import { useQuery } from '@tanstack/vue-query'
import type { ComputedRef } from 'vue'
import { computed } from 'vue'

import { getHealthOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'

export type ApiStatus = 'checking' | 'online' | 'offline'

export function useApiStatus(): { status: ComputedRef<ApiStatus> } {
  const query = useQuery({ ...getHealthOptions(), retry: false })
  const status = computed<ApiStatus>(() => {
    if (query.isPending.value) return 'checking'
    return query.isError.value ? 'offline' : 'online'
  })

  return { status }
}
