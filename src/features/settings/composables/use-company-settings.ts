import type { UseMutationReturnType, UseQueryReturnType } from '@tanstack/vue-query'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'

import { getSettingsOptions, getSettingsQueryKey } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { updateSettings } from '@/shared/api/generated/sdk.gen'
import type { Problem, Settings } from '@/shared/api/generated/types.gen'

interface CompanySettings {
  readonly settings: UseQueryReturnType<Settings, Problem>
  readonly update: UseMutationReturnType<Settings, Error, Settings, unknown>
}

export function useCompanySettings(): CompanySettings {
  const queryClient = useQueryClient()
  const settings = useQuery(getSettingsOptions())
  const update = useMutation({
    mutationFn: async (body: Settings) => {
      const { data } = await updateSettings({ body, throwOnError: true })
      return data
    },
    onSuccess: (data) => {
      queryClient.setQueryData(getSettingsQueryKey(), data)
    },
  })

  return { settings, update }
}
