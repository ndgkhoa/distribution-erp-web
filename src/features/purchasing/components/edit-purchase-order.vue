<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import PurchaseOrderForm from '@/features/purchasing/components/purchase-order-form.vue'
import { usePurchaseOrder } from '@/features/purchasing/composables/use-purchase-order'
import { usePurchaseOrderUpdate } from '@/features/purchasing/composables/use-purchase-order-changes'
import type { PurchaseOrderRequest } from '@/shared/api/generated/types.gen'
import QueryState from '@/shared/components/query-state.vue'
import { useFirstLoaded } from '@/shared/composables/use-first-loaded'

const props = defineProps<{ orderId: string }>()

const { t } = useI18n()
const router = useRouter()
const { data, isFetching, error: orderError, refetch } = usePurchaseOrder(props.orderId)
const order = useFirstLoaded({ data, isFetching })
const { mutateAsync: updateOrder, isPending, isSuccess, error } = usePurchaseOrderUpdate(props.orderId)

async function save(version: number, request: PurchaseOrderRequest): Promise<void> {
  const saved = await updateOrder({ version, ...request }).catch(() => undefined)
  if (!saved) return
  toast.success(t('orders.saved', { number: saved.number }))
  await showOrder()
}

async function showOrder(): Promise<void> {
  await router.push(`/purchase-orders/${props.orderId}`)
}
</script>

<template>
  <QueryState :is-loading="!order && !orderError" :error="orderError" @retry="refetch">
    <PurchaseOrderForm
      v-if="order"
      :order="order"
      :is-saving="isPending"
      :is-saved="isSuccess"
      :error="error"
      @save="save(order.version, $event)"
      @cancel="showOrder"
    />
  </QueryState>
</template>
