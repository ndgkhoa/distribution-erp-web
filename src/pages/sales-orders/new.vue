<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import CreateSalesOrder from '@/features/sales/components/create-sales-order.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'sales.create', permission: 'sale.create' } })

const { t } = useI18n()
</script>

<template>
  <PageHeader :title="t('sales.create')" />
  <CreateSalesOrder />
</template>
