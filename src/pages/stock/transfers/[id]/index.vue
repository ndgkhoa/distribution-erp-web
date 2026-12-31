<script setup lang="ts">
import { useRoute } from 'vue-router'

import StockTransferDetails from '@/features/inventory/components/stock-transfer-details.vue'

definePage({ meta: { title: 'transfers.details', permission: 'stock.transfer' } })

const route = useRoute('/stock/transfers/[id]/')
</script>

<template>
  <StockTransferDetails :key="route.params.id" :transfer-id="route.params.id" />
</template>
