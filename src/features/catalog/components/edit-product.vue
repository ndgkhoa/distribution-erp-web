<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import ProductForm from '@/features/catalog/components/product-form.vue'
import { useProduct } from '@/features/catalog/composables/use-product'
import { useProductChanges } from '@/features/catalog/composables/use-product-changes'
import { useProductChoices } from '@/features/catalog/composables/use-product-choices'
import type { CreateProductRequest } from '@/shared/api/generated/types.gen'
import QueryState from '@/shared/components/query-state.vue'

const props = defineProps<{ productId: string }>()

const { t } = useI18n()
const router = useRouter()
const { data: product, isPending: isLoading, error: productError, refetch } = useProduct(props.productId)
const { choices, error: choicesError, reload } = useProductChoices()
const {
  update: { mutateAsync: updateProduct, isPending, error },
} = useProductChanges()

async function save(changes: CreateProductRequest): Promise<void> {
  const saved = await updateProduct({ id: props.productId, changes }).catch(() => undefined)
  if (!saved) return
  toast.success(t('products.saved', { name: saved.name }))
  await showProduct()
}

async function showProduct(): Promise<void> {
  await router.push(`/products/${props.productId}`)
}

async function retry(): Promise<void> {
  await Promise.all([refetch(), reload()])
}
</script>

<template>
  <QueryState
    :is-loading="isLoading || (!choices && !choicesError)"
    :error="productError ?? choicesError"
    @retry="retry"
  >
    <ProductForm
      v-if="product && choices"
      :product="product"
      :choices="choices"
      :is-saving="isPending"
      :error="error"
      @save="save"
      @cancel="showProduct"
    />
  </QueryState>
</template>
