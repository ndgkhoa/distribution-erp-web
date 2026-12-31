<script setup lang="ts">
import { useRoute } from 'vue-router'

import StockCountDetails from '@/features/inventory/components/stock-count-details.vue'

definePage({ meta: { title: 'counts.details', permission: ['stock.count', 'stock.count.approve'] } })

const route = useRoute('/stock/counts/[id]')
</script>

<template>
  <StockCountDetails :key="route.params.id" :count-id="route.params.id" />
</template>
