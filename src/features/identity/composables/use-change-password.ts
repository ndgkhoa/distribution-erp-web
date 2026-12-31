import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { getMeQueryKey } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { changePassword } from '@/shared/api/generated/sdk.gen'
import type { ChangePasswordRequest } from '@/shared/api/generated/types.gen'

export function useChangePassword(): UseMutationReturnType<void, Error, ChangePasswordRequest, unknown> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (body: ChangePasswordRequest) => {
      await changePassword({ body, throwOnError: true })
    },
    onSuccess: () => queryClient.refetchQueries({ queryKey: getMeQueryKey() }),
  })
}
