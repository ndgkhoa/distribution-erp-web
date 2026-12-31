<script setup lang="ts">
import EditDelivery from '@/features/sales/components/edit-delivery.vue'
import { useDelivery } from '@/features/sales/composables/use-delivery'
import QueryState from '@/shared/components/query-state.vue'

const props = defineProps<{ deliveryId: string }>()

const { data: delivery, isPending, error, refetch } = useDelivery(props.deliveryId)
</script>

<template>
  <QueryState :is-loading="isPending" :error="error" @retry="refetch">
    <EditDelivery v-if="delivery" :delivery="delivery" />
  </QueryState>
</template>
