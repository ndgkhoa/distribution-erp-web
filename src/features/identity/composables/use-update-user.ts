import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { listUsersQueryKey } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { updateUser } from '@/shared/api/generated/sdk.gen'
import type { UpdateUserRequest, User } from '@/shared/api/generated/types.gen'

interface UserChange {
  readonly id: string
  readonly changes: UpdateUserRequest
}

export function useUpdateUser(): UseMutationReturnType<User, Error, UserChange, unknown> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, changes }: UserChange) => {
      const { data } = await updateUser({ path: { id }, body: changes, throwOnError: true })
      return data
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: listUsersQueryKey() }),
  })
}
