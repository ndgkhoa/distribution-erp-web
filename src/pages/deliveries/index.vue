<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import DeliveryList from '@/features/sales/components/delivery-list.vue'
import PageHeader from '@/shared/components/page-header.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { Button } from '@/shared/ui/button'

definePage({ meta: { title: 'menu.items.deliveries', permission: 'sale.read' } })

const { t } = useI18n()
const { can } = useCurrentUser()
</script>

<template>
  <PageHeader :title="t('menu.items.deliveries')">
    <Button v-if="can('stock.ship')" as-child>
      <RouterLink to="/sales-orders?status=confirmed">{{ t('deliveries.chooseOrder') }}</RouterLink>
    </Button>
  </PageHeader>
  <DeliveryList />
</template>
