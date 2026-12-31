<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import StockList from '@/features/inventory/components/stock-list.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'menu.items.stock', permission: 'stock.read' } })

const { t } = useI18n()
</script>

<template>
  <PageHeader :title="t('menu.items.stock')" />
  <StockList />
</template>
