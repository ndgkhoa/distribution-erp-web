<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import ReallocatePayment from '@/features/receivables/components/reallocate-payment.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'payments.reallocate', permission: 'payment.record' } })

const { t } = useI18n()
const route = useRoute('/payments/[id]/allocations')
</script>

<template>
  <PageHeader :title="t('payments.reallocate')" />
  <ReallocatePayment :key="route.params.id" :payment-id="route.params.id" />
</template>
