<script setup lang="ts">
import EditGoodsReceipt from '@/features/purchasing/components/edit-goods-receipt.vue'
import { useGoodsReceipt } from '@/features/purchasing/composables/use-goods-receipt'
import QueryState from '@/shared/components/query-state.vue'

const props = defineProps<{ receiptId: string }>()

const { data: receipt, isPending, error, refetch } = useGoodsReceipt(props.receiptId)
</script>

<template>
  <QueryState :is-loading="isPending" :error="error" @retry="refetch">
    <EditGoodsReceipt v-if="receipt" :receipt="receipt" />
  </QueryState>
</template>
