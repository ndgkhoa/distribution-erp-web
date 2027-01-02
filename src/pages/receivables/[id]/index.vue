<script setup lang="ts">
import { useRoute } from 'vue-router'

import CustomerLedger from '@/features/receivables/components/customer-ledger.vue'

definePage({ meta: { title: 'receivables.ledger', permission: 'payment.read' } })

const route = useRoute('/receivables/[id]/')
</script>

<template>
  <CustomerLedger :key="route.params.id" :customer-id="route.params.id" />
</template>
