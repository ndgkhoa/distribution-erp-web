<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import OpenStockCount from '@/features/inventory/components/open-stock-count.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'counts.open', permission: 'stock.count' } })

const { t } = useI18n()
</script>

<template>
  <PageHeader :title="t('counts.open')" />
  <OpenStockCount />
</template>
