<script setup lang="ts">
import type { StockProduct } from '@/shared/api/generated/types.gen'

defineProps<{ product: StockProduct }>()
</script>

<template>
  <span class="grid min-w-48 whitespace-normal">
    <RouterLink
      :to="`/products/${product.id}`"
      class="justify-self-start rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {{ product.name }}
    </RouterLink>
    <span class="text-xs text-muted-foreground">{{ product.sku }} · {{ product.unit }}</span>
  </span>
</template>
