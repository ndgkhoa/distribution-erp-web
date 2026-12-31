<script setup lang="ts">
import { useRoute } from 'vue-router'

import SalesOrderDetails from '@/features/sales/components/sales-order-details.vue'

definePage({ meta: { title: 'sales.details', permission: 'sale.read' } })

const route = useRoute('/sales-orders/[id]/')
</script>

<template>
  <SalesOrderDetails :key="route.params.id" :order-id="route.params.id" />
</template>
