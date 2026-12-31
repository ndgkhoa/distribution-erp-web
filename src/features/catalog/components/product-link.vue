<script setup lang="ts">
import ProductImage from '@/features/catalog/components/product-image.vue'
import type { Product } from '@/shared/api/generated/types.gen'

defineProps<{ product: Product }>()
</script>

<template>
  <span class="flex items-center gap-3">
    <ProductImage :image="product.image" class="size-9 shrink-0" />
    <RouterLink
      :to="`/products/${product.id}`"
      class="rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {{ product.name }}
    </RouterLink>
  </span>
</template>
