import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { setAccessToken } from '@/shared/api/access-token'
import { createSession } from '@/shared/api/generated/sdk.gen'
import type { CreateSessionRequest } from '@/shared/api/generated/types.gen'

export function useSignIn(): UseMutationReturnType<void, Error, CreateSessionRequest, unknown> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (body: CreateSessionRequest) => {
      const { data } = await createSession({ body, throwOnError: true })
      queryClient.clear()
      setAccessToken(data.access_token)
    },
  })
}
