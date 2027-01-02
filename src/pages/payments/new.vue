<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import CreatePayment from '@/features/receivables/components/create-payment.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'payments.create', permission: 'payment.record' } })

const { t } = useI18n()
</script>

<template>
  <PageHeader :title="t('payments.create')" />
  <CreatePayment />
</template>
