<script setup lang="ts">
import { useRoute } from 'vue-router'

import GoodsReceiptDetails from '@/features/purchasing/components/goods-receipt-details.vue'

definePage({ meta: { title: 'receipts.details', permission: 'purchase.read' } })

const route = useRoute('/receipts/[id]/')
</script>

<template>
  <GoodsReceiptDetails :key="route.params.id" :receipt-id="route.params.id" />
</template>
