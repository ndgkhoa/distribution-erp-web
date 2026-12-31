<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import EditDeliveryLoader from '@/features/sales/components/edit-delivery-loader.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'deliveries.edit', permission: 'stock.ship' } })

const { t } = useI18n()
const route = useRoute('/deliveries/[id]/edit')
</script>

<template>
  <PageHeader :title="t('deliveries.edit')" />
  <EditDeliveryLoader :key="route.params.id" :delivery-id="route.params.id" />
</template>
