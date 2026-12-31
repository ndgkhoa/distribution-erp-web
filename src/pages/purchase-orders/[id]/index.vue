<script setup lang="ts">
import { useRoute } from 'vue-router'

import PurchaseOrderDetails from '@/features/purchasing/components/purchase-order-details.vue'

definePage({ meta: { title: 'orders.details', permission: 'purchase.read' } })

const route = useRoute('/purchase-orders/[id]/')
</script>

<template>
  <PurchaseOrderDetails :key="route.params.id" :order-id="route.params.id" />
</template>
