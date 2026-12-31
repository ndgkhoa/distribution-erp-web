<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import CreateGoodsReceipt from '@/features/purchasing/components/create-goods-receipt.vue'
import PageHeader from '@/shared/components/page-header.vue'
import { Button } from '@/shared/ui/button'

definePage({ meta: { title: 'receipts.create', permission: 'stock.receive' } })

const { t } = useI18n()
const route = useRoute('/receipts/new')
const orderId = computed(() => (typeof route.query.order === 'string' ? route.query.order : undefined))
</script>

<template>
  <PageHeader :title="t('receipts.create')" />
  <CreateGoodsReceipt v-if="orderId" :key="orderId" :order-id="orderId" />
  <Button v-else class="justify-self-start" as-child>
    <RouterLink to="/purchase-orders?status=approved">{{ t('receipts.chooseOrder') }}</RouterLink>
  </Button>
</template>
