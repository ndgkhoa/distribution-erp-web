import type { UseMutationReturnType, UseQueryReturnType } from '@tanstack/vue-query'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'

import {
  listVatCategoriesOptions,
  listVatCategoriesQueryKey,
} from '@/shared/api/generated/@tanstack/vue-query.gen'
import { addVatRate, deleteVatRate, updateVatRate } from '@/shared/api/generated/sdk.gen'
import type { AddVatRateRequest, Problem, VatCategory } from '@/shared/api/generated/types.gen'

type Change<Input> = UseMutationReturnType<void, Error, Input, unknown>

interface VatCategories {
  readonly list: UseQueryReturnType<VatCategory[], Problem>
  readonly addition: Change<{ categoryId: string; rate: AddVatRateRequest }>
  readonly endChange: Change<{ rateId: string; validTo: string | null }>
  readonly deletion: Change<string>
}

export function useVatCategories(): VatCategories {
  const queryClient = useQueryClient()

  function refresh(): Promise<void> {
    return queryClient.invalidateQueries({ queryKey: listVatCategoriesQueryKey() })
  }

  const list = useQuery(listVatCategoriesOptions())
  const addition = useMutation({
    mutationFn: async ({ categoryId, rate }: { categoryId: string; rate: AddVatRateRequest }) => {
      await addVatRate({ path: { id: categoryId }, body: rate, throwOnError: true })
    },
    onSuccess: refresh,
  })
  const endChange = useMutation({
    mutationFn: async ({ rateId, validTo }: { rateId: string; validTo: string | null }) => {
      await updateVatRate({ path: { id: rateId }, body: { valid_to: validTo }, throwOnError: true })
    },
    onSuccess: refresh,
  })
  const deletion = useMutation({
    mutationFn: async (rateId: string) => {
      await deleteVatRate({ path: { id: rateId }, throwOnError: true })
    },
    onSuccess: refresh,
  })

  return { list, addition, endChange, deletion }
}
