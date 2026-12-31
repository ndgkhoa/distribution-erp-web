<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import GoodsReceiptForm from '@/features/purchasing/components/goods-receipt-form.vue'
import { useGoodsReceiptChanges } from '@/features/purchasing/composables/use-goods-receipt-changes'
import { usePurchaseOrder } from '@/features/purchasing/composables/use-purchase-order'
import type { GoodsReceipt, UpdateGoodsReceiptRequest } from '@/shared/api/generated/types.gen'
import QueryState from '@/shared/components/query-state.vue'

const props = defineProps<{ receipt: GoodsReceipt }>()

const { t } = useI18n()
const router = useRouter()
const {
  data: order,
  isPending: isLoading,
  error: orderError,
  refetch,
} = usePurchaseOrder(props.receipt.order.id)
const {
  update: { mutateAsync: updateReceipt, isPending, isSuccess, error },
} = useGoodsReceiptChanges(props.receipt.id)

async function save(content: Omit<UpdateGoodsReceiptRequest, 'version'>): Promise<void> {
  const saved = await updateReceipt({ version: props.receipt.version, ...content }).catch(() => undefined)
  if (!saved) return
  toast.success(t('receipts.saved', { number: saved.number }))
  await showReceipt()
}

async function showReceipt(): Promise<void> {
  await router.push(`/receipts/${props.receipt.id}`)
}
</script>

<template>
  <QueryState :is-loading="isLoading" :error="orderError" @retry="refetch">
    <GoodsReceiptForm
      v-if="order"
      :order="order"
      :receipt="receipt"
      :is-saving="isPending"
      :is-saved="isSuccess"
      :error="error"
      @save="save"
      @cancel="showReceipt"
    />
  </QueryState>
</template>
