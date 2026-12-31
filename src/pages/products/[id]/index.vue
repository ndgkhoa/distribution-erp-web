<script setup lang="ts">
import { useRoute } from 'vue-router'

import ProductDetails from '@/features/catalog/components/product-details.vue'
import ProductStock from '@/features/inventory/components/product-stock.vue'

definePage({ meta: { title: 'products.details', permission: 'product.read' } })

const route = useRoute('/products/[id]/')
</script>

<template>
  <ProductDetails :key="route.params.id" v-slot="{ product }" :product-id="route.params.id">
    <ProductStock :product="product" />
  </ProductDetails>
</template>
