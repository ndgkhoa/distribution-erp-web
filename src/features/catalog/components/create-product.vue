<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import ProductForm from '@/features/catalog/components/product-form.vue'
import { useProductChanges } from '@/features/catalog/composables/use-product-changes'
import { useProductChoices } from '@/features/catalog/composables/use-product-choices'
import type { CreateProductRequest } from '@/shared/api/generated/types.gen'
import QueryState from '@/shared/components/query-state.vue'

const { t } = useI18n()
const router = useRouter()
const { choices, error: choicesError, reload } = useProductChoices()
const {
  creation: { mutateAsync: createProduct, isPending, error },
} = useProductChanges()

async function save(request: CreateProductRequest): Promise<void> {
  const product = await createProduct(request).catch(() => undefined)
  if (!product) return
  toast.success(t('products.saved', { name: product.name }))
  await router.push(`/products/${product.id}`)
}
</script>

<template>
  <QueryState :is-loading="!choices && !choicesError" :error="choicesError" @retry="reload">
    <ProductForm
      v-if="choices"
      :choices="choices"
      :is-saving="isPending"
      :error="error"
      @save="save"
      @cancel="router.push('/products')"
    />
  </QueryState>
</template>
