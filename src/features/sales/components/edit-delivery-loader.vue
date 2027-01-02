<script setup lang="ts">
import EditDelivery from '@/features/sales/components/edit-delivery.vue'
import { useDelivery } from '@/features/sales/composables/use-delivery'
import QueryState from '@/shared/components/query-state.vue'
import { useFirstLoaded } from '@/shared/composables/use-first-loaded'

const props = defineProps<{ deliveryId: string }>()

const { data, isFetching, error, refetch } = useDelivery(props.deliveryId)
const delivery = useFirstLoaded({ data, isFetching })
</script>

<template>
  <QueryState :is-loading="!delivery && !error" :error="error" @retry="refetch">
    <EditDelivery v-if="delivery" :delivery="delivery" />
  </QueryState>
</template>
