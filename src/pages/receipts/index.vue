<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import GoodsReceiptList from '@/features/purchasing/components/goods-receipt-list.vue'
import PageHeader from '@/shared/components/page-header.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { Button } from '@/shared/ui/button'

definePage({ meta: { title: 'menu.items.receipts', permission: 'purchase.read' } })

const { t } = useI18n()
const { can } = useCurrentUser()
</script>

<template>
  <PageHeader :title="t('menu.items.receipts')">
    <Button v-if="can('stock.receive')" as-child>
      <RouterLink to="/purchase-orders?status=approved">{{ t('receipts.chooseOrder') }}</RouterLink>
    </Button>
  </PageHeader>
  <GoodsReceiptList />
</template>
