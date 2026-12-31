import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { getProductQueryKey, listProductsQueryKey } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { createProduct, deleteProduct, updateProduct } from '@/shared/api/generated/sdk.gen'
import type { CreateProductRequest, Product, UpdateProductRequest } from '@/shared/api/generated/types.gen'

interface ProductUpdate {
  readonly id: string
  readonly changes: UpdateProductRequest
}

interface ProductChanges {
  readonly creation: UseMutationReturnType<Product, Error, CreateProductRequest, unknown>
  readonly update: UseMutationReturnType<Product, Error, ProductUpdate, unknown>
  readonly deletion: UseMutationReturnType<void, Error, string, unknown>
}

export function useProductChanges(): ProductChanges {
  const queryClient = useQueryClient()

  function refreshLists(): Promise<void> {
    return queryClient.invalidateQueries({ queryKey: listProductsQueryKey() })
  }

  const creation = useMutation({
    mutationFn: async (body: CreateProductRequest) => {
      const { data } = await createProduct({ body, throwOnError: true })
      return data
    },
    onSuccess: refreshLists,
  })
  const update = useMutation({
    mutationFn: async ({ id, changes }: ProductUpdate) => {
      const { data } = await updateProduct({ path: { id }, body: changes, throwOnError: true })
      return data
    },
    onSuccess: async (product) => {
      queryClient.setQueryData(getProductQueryKey({ path: { id: product.id } }), product)
      await refreshLists()
    },
  })
  const deletion = useMutation({
    mutationFn: async (id: string) => {
      await deleteProduct({ path: { id }, throwOnError: true })
    },
    onSuccess: refreshLists,
  })

  return { creation, update, deletion }
}
