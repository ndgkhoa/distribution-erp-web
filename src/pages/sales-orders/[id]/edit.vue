<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import EditSalesOrder from '@/features/sales/components/edit-sales-order.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'sales.edit', permission: 'sale.create' } })

const { t } = useI18n()
const route = useRoute('/sales-orders/[id]/edit')
</script>

<template>
  <PageHeader :title="t('sales.edit')" />
  <EditSalesOrder :key="route.params.id" :order-id="route.params.id" />
</template>
