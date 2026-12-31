<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import CreatePurchaseOrder from '@/features/purchasing/components/create-purchase-order.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'orders.create', permission: 'purchase.create' } })

const { t } = useI18n()
</script>

<template>
  <PageHeader :title="t('orders.create')" />
  <CreatePurchaseOrder />
</template>
