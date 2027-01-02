<script setup lang="ts">
import { useRoute } from 'vue-router'

import PaymentDetails from '@/features/receivables/components/payment-details.vue'

definePage({ meta: { title: 'payments.details', permission: 'payment.read' } })

const route = useRoute('/payments/[id]/')
</script>

<template>
  <PaymentDetails :key="route.params.id" :payment-id="route.params.id" />
</template>
