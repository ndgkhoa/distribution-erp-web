<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import StockTransferList from '@/features/inventory/components/stock-transfer-list.vue'
import PageHeader from '@/shared/components/page-header.vue'
import { Button } from '@/shared/ui/button'

definePage({ meta: { title: 'menu.items.transfers', permission: 'stock.transfer' } })

const { t } = useI18n()
</script>

<template>
  <PageHeader :title="t('menu.items.transfers')">
    <Button as-child>
      <RouterLink to="/stock/transfers/new">
        <Plus aria-hidden="true" />
        {{ t('transfers.create') }}
      </RouterLink>
    </Button>
  </PageHeader>
  <StockTransferList />
</template>
