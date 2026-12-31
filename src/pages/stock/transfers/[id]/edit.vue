<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import EditStockTransfer from '@/features/inventory/components/edit-stock-transfer.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'transfers.edit', permission: 'stock.transfer' } })

const { t } = useI18n()
const route = useRoute('/stock/transfers/[id]/edit')
</script>

<template>
  <PageHeader :title="t('transfers.edit')" />
  <EditStockTransfer :key="route.params.id" :transfer-id="route.params.id" />
</template>
