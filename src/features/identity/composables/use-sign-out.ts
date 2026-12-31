import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { setAccessToken } from '@/shared/api/access-token'
import { deleteCurrentSession } from '@/shared/api/generated/sdk.gen'

export function useSignOut(): UseMutationReturnType<void, Error, void, unknown> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      await deleteCurrentSession({ throwOnError: true })
      setAccessToken(undefined)
      queryClient.clear()
    },
  })
}
