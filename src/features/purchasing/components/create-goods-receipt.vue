<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import GoodsReceiptForm from '@/features/purchasing/components/goods-receipt-form.vue'
import { useGoodsReceiptCreation } from '@/features/purchasing/composables/use-goods-receipt-changes'
import { usePurchaseOrder } from '@/features/purchasing/composables/use-purchase-order'
import type { UpdateGoodsReceiptRequest } from '@/shared/api/generated/types.gen'
import QueryState from '@/shared/components/query-state.vue'

const props = defineProps<{ orderId: string }>()

const { t } = useI18n()
const router = useRouter()
const { data: order, isPending: isLoading, error: orderError, refetch } = usePurchaseOrder(props.orderId)
const { mutateAsync: createReceipt, isPending, isSuccess, error } = useGoodsReceiptCreation()

async function save(content: Omit<UpdateGoodsReceiptRequest, 'version'>): Promise<void> {
  const receipt = await createReceipt({ order_id: props.orderId, ...content }).catch(() => undefined)
  if (!receipt) return
  toast.success(t('receipts.saved', { number: receipt.number }))
  await router.push(`/receipts/${receipt.id}`)
}
</script>

<template>
  <QueryState :is-loading="isLoading" :error="orderError" @retry="refetch">
    <GoodsReceiptForm
      v-if="order"
      :order="order"
      :is-saving="isPending"
      :is-saved="isSuccess"
      :error="error"
      @save="save"
      @cancel="router.push(`/purchase-orders/${orderId}`)"
    />
  </QueryState>
</template>
