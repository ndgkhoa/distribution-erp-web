<script setup lang="ts">
import EditGoodsReceipt from '@/features/purchasing/components/edit-goods-receipt.vue'
import { useGoodsReceipt } from '@/features/purchasing/composables/use-goods-receipt'
import QueryState from '@/shared/components/query-state.vue'
import { useFirstLoaded } from '@/shared/composables/use-first-loaded'

const props = defineProps<{ receiptId: string }>()

const { data, isFetching, error, refetch } = useGoodsReceipt(props.receiptId)
const receipt = useFirstLoaded({ data, isFetching })
</script>

<template>
  <QueryState :is-loading="!receipt && !error" :error="error" @retry="refetch">
    <EditGoodsReceipt v-if="receipt" :receipt="receipt" />
  </QueryState>
</template>
