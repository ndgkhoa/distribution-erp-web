<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import CreateDelivery from '@/features/sales/components/create-delivery.vue'
import PageHeader from '@/shared/components/page-header.vue'
import { Button } from '@/shared/ui/button'

definePage({ meta: { title: 'deliveries.create', permission: 'stock.ship' } })

const { t } = useI18n()
const route = useRoute('/deliveries/new')
const orderId = computed(() => (typeof route.query.order === 'string' ? route.query.order : undefined))
</script>

<template>
  <PageHeader :title="t('deliveries.create')" />
  <CreateDelivery v-if="orderId" :key="orderId" :order-id="orderId" />
  <Button v-else class="justify-self-start" as-child>
    <RouterLink to="/sales-orders?status=confirmed">{{ t('deliveries.chooseOrder') }}</RouterLink>
  </Button>
</template>
