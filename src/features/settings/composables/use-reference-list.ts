import type { UseMutationReturnType, UseQueryReturnType } from '@tanstack/vue-query'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'

import {
  getMeQueryKey,
  listCategoriesQueryKey,
  listUnitsQueryKey,
  listWarehousesQueryKey,
} from '@/shared/api/generated/@tanstack/vue-query.gen'
import {
  createCategory,
  createUnit,
  createWarehouse,
  deleteCategory,
  deleteUnit,
  deleteWarehouse,
  listCategories,
  listUnits,
  listWarehouses,
  updateCategory,
  updateUnit,
  updateWarehouse,
} from '@/shared/api/generated/sdk.gen'
import type {
  CreateWarehouseRequest,
  ReferenceRecord,
  UpdateReferenceRequest,
} from '@/shared/api/generated/types.gen'

const throwOnError = true

const RESOURCES = {
  warehouses: {
    key: listWarehousesQueryKey,
    list: () => listWarehouses({ throwOnError }),
    create: (body: CreateWarehouseRequest) => createWarehouse({ body, throwOnError }),
    update: (id: string, body: UpdateReferenceRequest) =>
      updateWarehouse({ path: { id }, body, throwOnError }),
    delete: (id: string) => deleteWarehouse({ path: { id }, throwOnError }),
  },
  categories: {
    key: listCategoriesQueryKey,
    list: () => listCategories({ throwOnError }),
    create: ({ name }: CreateWarehouseRequest) => createCategory({ body: { name }, throwOnError }),
    update: (id: string, body: UpdateReferenceRequest) =>
      updateCategory({ path: { id }, body, throwOnError }),
    delete: (id: string) => deleteCategory({ path: { id }, throwOnError }),
  },
  units: {
    key: listUnitsQueryKey,
    list: () => listUnits({ throwOnError }),
    create: ({ name }: CreateWarehouseRequest) => createUnit({ body: { name }, throwOnError }),
    update: (id: string, body: UpdateReferenceRequest) => updateUnit({ path: { id }, body, throwOnError }),
    delete: (id: string) => deleteUnit({ path: { id }, throwOnError }),
  },
} as const

export type ReferenceKind = keyof typeof RESOURCES

export interface Reference extends ReferenceRecord {
  readonly code?: string
}

interface ReferenceChange {
  readonly id: string
  readonly changes: UpdateReferenceRequest
}

interface ReferenceList {
  readonly list: UseQueryReturnType<Reference[], Error>
  readonly creation: UseMutationReturnType<Reference, Error, CreateWarehouseRequest, unknown>
  readonly update: UseMutationReturnType<Reference, Error, ReferenceChange, unknown>
  readonly deletion: UseMutationReturnType<void, Error, string, unknown>
}

export function useReferenceList(kind: ReferenceKind): ReferenceList {
  const queryClient = useQueryClient()
  const resource = RESOURCES[kind]

  async function refresh(): Promise<void> {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: resource.key() }),
      queryClient.invalidateQueries({ queryKey: getMeQueryKey() }),
    ])
  }

  const list = useQuery({
    queryKey: resource.key(),
    queryFn: async (): Promise<Reference[]> => (await resource.list()).data,
  })
  const creation = useMutation({
    mutationFn: async (body: CreateWarehouseRequest): Promise<Reference> =>
      (await resource.create(body)).data,
    onSuccess: refresh,
  })
  const update = useMutation({
    mutationFn: async ({ id, changes }: ReferenceChange): Promise<Reference> =>
      (await resource.update(id, changes)).data,
    onSuccess: refresh,
  })
  const deletion = useMutation({
    mutationFn: async (id: string): Promise<void> => {
      await resource.delete(id)
    },
    onSuccess: refresh,
  })

  return { list, creation, update, deletion }
}
