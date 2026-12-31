import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation } from '@tanstack/vue-query'

import { resetUserPassword } from '@/shared/api/generated/sdk.gen'

export function useResetPassword(): UseMutationReturnType<string, Error, string, unknown> {
  return useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await resetUserPassword({ path: { id: userId }, throwOnError: true })
      return data.temporary_password
    },
  })
}
