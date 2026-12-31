<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import EditGoodsReceiptLoader from '@/features/purchasing/components/edit-goods-receipt-loader.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'receipts.edit', permission: 'stock.receive' } })

const { t } = useI18n()
const route = useRoute('/receipts/[id]/edit')
</script>

<template>
  <PageHeader :title="t('receipts.edit')" />
  <EditGoodsReceiptLoader :key="route.params.id" :receipt-id="route.params.id" />
</template>
