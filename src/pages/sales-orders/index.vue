<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import SalesOrderList from '@/features/sales/components/sales-order-list.vue'
import PageHeader from '@/shared/components/page-header.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { Button } from '@/shared/ui/button'

definePage({ meta: { title: 'menu.items.salesOrders', permission: 'sale.read' } })

const { t } = useI18n()
const { can } = useCurrentUser()
</script>

<template>
  <PageHeader :title="t('menu.items.salesOrders')">
    <Button v-if="can('sale.create')" as-child>
      <RouterLink to="/sales-orders/new">
        <Plus aria-hidden="true" />
        {{ t('sales.create') }}
      </RouterLink>
    </Button>
  </PageHeader>
  <SalesOrderList />
</template>
