<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import PurchaseOrderList from '@/features/purchasing/components/purchase-order-list.vue'
import PageHeader from '@/shared/components/page-header.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { Button } from '@/shared/ui/button'

definePage({ meta: { title: 'menu.items.purchaseOrders', permission: 'purchase.read' } })

const { t } = useI18n()
const { can } = useCurrentUser()
</script>

<template>
  <PageHeader :title="t('menu.items.purchaseOrders')">
    <Button v-if="can('purchase.create')" as-child>
      <RouterLink to="/purchase-orders/new">
        <Plus aria-hidden="true" />
        {{ t('orders.create') }}
      </RouterLink>
    </Button>
  </PageHeader>
  <PurchaseOrderList />
</template>
