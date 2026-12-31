<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import StockMovementList from '@/features/inventory/components/stock-movement-list.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'menu.items.movements', permission: 'stock.read' } })

const { t } = useI18n()
</script>

<template>
  <PageHeader :title="t('menu.items.movements')" />
  <StockMovementList />
</template>
