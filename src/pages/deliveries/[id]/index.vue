<script setup lang="ts">
import { useRoute } from 'vue-router'

import DeliveryDetails from '@/features/sales/components/delivery-details.vue'

definePage({ meta: { title: 'deliveries.details', permission: 'sale.read' } })

const route = useRoute('/deliveries/[id]/')
</script>

<template>
  <DeliveryDetails :key="route.params.id" :delivery-id="route.params.id" />
</template>
