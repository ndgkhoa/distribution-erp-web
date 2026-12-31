<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import StockCountList from '@/features/inventory/components/stock-count-list.vue'
import PageHeader from '@/shared/components/page-header.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { Button } from '@/shared/ui/button'

definePage({ meta: { title: 'menu.items.counts', permission: ['stock.count', 'stock.count.approve'] } })

const { t } = useI18n()
const { can } = useCurrentUser()
</script>

<template>
  <PageHeader :title="t('menu.items.counts')">
    <Button v-if="can('stock.count')" as-child>
      <RouterLink to="/stock/counts/new">
        <Plus aria-hidden="true" />
        {{ t('counts.open') }}
      </RouterLink>
    </Button>
  </PageHeader>
  <StockCountList />
</template>
