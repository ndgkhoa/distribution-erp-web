import { useQuery } from '@tanstack/vue-query'
import type { Ref } from 'vue'

import { listWorkItemsOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { WorkItem } from '@/shared/api/generated/types.gen'

interface WorkItems {
  readonly workItems: Ref<WorkItem[] | undefined>
  readonly isPending: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
}

export function useWorkItems(): WorkItems {
  const list = useQuery({ ...listWorkItemsOptions(), staleTime: 0 })

  return { workItems: list.data, isPending: list.isPending, error: list.error, reload: () => list.refetch() }
}
