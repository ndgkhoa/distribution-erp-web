import type { UseMutationReturnType } from '@tanstack/vue-query'
import { useMutation } from '@tanstack/vue-query'

import { uploadProductImage } from '@/shared/api/generated/sdk.gen'
import type { ProductImage } from '@/shared/api/generated/types.gen'

export function useUploadProductImage(): UseMutationReturnType<ProductImage, Error, File, unknown> {
  return useMutation({
    mutationFn: async (file: File) => {
      const { data } = await uploadProductImage({ body: file, throwOnError: true })
      return data
    },
  })
}
