<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import EditPurchaseOrder from '@/features/purchasing/components/edit-purchase-order.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'orders.edit', permission: 'purchase.create' } })

const { t } = useI18n()
const route = useRoute('/purchase-orders/[id]/edit')
</script>

<template>
  <PageHeader :title="t('orders.edit')" />
  <EditPurchaseOrder :key="route.params.id" :order-id="route.params.id" />
</template>
