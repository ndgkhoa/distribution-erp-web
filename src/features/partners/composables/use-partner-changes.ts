import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { getPartnerQueryKey, listPartnersQueryKey } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { createPartner, deletePartner, updatePartner } from '@/shared/api/generated/sdk.gen'
import type { CreatePartnerRequest, Partner, UpdatePartnerRequest } from '@/shared/api/generated/types.gen'

interface PartnerUpdate {
  readonly id: string
  readonly changes: UpdatePartnerRequest
}

interface PartnerChanges {
  readonly creation: UseMutationReturnType<Partner, Error, CreatePartnerRequest, unknown>
  readonly update: UseMutationReturnType<Partner, Error, PartnerUpdate, unknown>
  readonly deletion: UseMutationReturnType<void, Error, string, unknown>
}

export function usePartnerChanges(): PartnerChanges {
  const queryClient = useQueryClient()

  function refreshLists(): Promise<void> {
    return queryClient.invalidateQueries({ queryKey: listPartnersQueryKey() })
  }

  const creation = useMutation({
    mutationFn: async (body: CreatePartnerRequest) => {
      const { data } = await createPartner({ body, throwOnError: true })
      return data
    },
    onSuccess: refreshLists,
  })
  const update = useMutation({
    mutationFn: async ({ id, changes }: PartnerUpdate) => {
      const { data } = await updatePartner({ path: { id }, body: changes, throwOnError: true })
      return data
    },
    onSuccess: async (partner) => {
      queryClient.setQueryData(getPartnerQueryKey({ path: { id: partner.id } }), partner)
      await refreshLists()
    },
  })
  const deletion = useMutation({
    mutationFn: async (id: string) => {
      await deletePartner({ path: { id }, throwOnError: true })
    },
    onSuccess: refreshLists,
  })

  return { creation, update, deletion }
}
