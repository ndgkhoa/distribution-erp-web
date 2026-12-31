import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { listUsersQueryKey } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { createUser } from '@/shared/api/generated/sdk.gen'
import type { CreatedUser, CreateUserRequest } from '@/shared/api/generated/types.gen'

export function useCreateUser(): UseMutationReturnType<CreatedUser, Error, CreateUserRequest, unknown> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (body: CreateUserRequest) => {
      const { data } = await createUser({ body, throwOnError: true })
      return data
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: listUsersQueryKey() }),
  })
}
