<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import CreateStockTransfer from '@/features/inventory/components/create-stock-transfer.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'transfers.create', permission: 'stock.transfer' } })

const { t } = useI18n()
</script>

<template>
  <PageHeader :title="t('transfers.create')" />
  <CreateStockTransfer />
</template>
