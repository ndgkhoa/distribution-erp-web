import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation } from '@tanstack/vue-query'

import { changePassword } from '@/shared/api/generated/sdk.gen'
import type { ChangePasswordRequest } from '@/shared/api/generated/types.gen'

export function useChangePassword(): UseMutationReturnType<void, Error, ChangePasswordRequest, unknown> {
  return useMutation({
    mutationFn: async (body: ChangePasswordRequest) => {
      await changePassword({ body, throwOnError: true })
    },
  })
}
