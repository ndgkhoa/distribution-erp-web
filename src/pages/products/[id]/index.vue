<script setup lang="ts">
import { useRoute } from 'vue-router'

import ProductDetails from '@/features/catalog/components/product-details.vue'

definePage({ meta: { title: 'products.details', permission: 'product.read' } })

const route = useRoute('/products/[id]/')
</script>

<template>
  <ProductDetails :key="route.params.id" :product-id="route.params.id" />
</template>
