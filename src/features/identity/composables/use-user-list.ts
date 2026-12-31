import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { MaybeRefOrGetter, Ref } from 'vue'
import { computed, toValue } from 'vue'

import { listUsersOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { ListUsersData, UserPage } from '@/shared/api/generated/types.gen'

interface UserList {
  readonly userPage: Ref<UserPage | undefined>
  readonly isFetching: Ref<boolean>
  readonly error: Ref<unknown>
  readonly reload: () => Promise<unknown>
}

export function useUserList(query: MaybeRefOrGetter<ListUsersData['query']>): UserList {
  const list = useQuery(
    computed(() => ({
      ...listUsersOptions({ query: toValue(query) ?? {} }),
      placeholderData: keepPreviousData,
    })),
  )

  return {
    userPage: list.data,
    isFetching: list.isFetching,
    error: list.error,
    reload: () => list.refetch(),
  }
}
