<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import PurchaseOrderForm from '@/features/purchasing/components/purchase-order-form.vue'
import { usePurchaseOrderCreation } from '@/features/purchasing/composables/use-purchase-order-changes'
import type { PurchaseOrderRequest } from '@/shared/api/generated/types.gen'

const { t } = useI18n()
const router = useRouter()
const { mutateAsync: createOrder, isPending, isSuccess, error } = usePurchaseOrderCreation()

async function save(request: PurchaseOrderRequest): Promise<void> {
  const order = await createOrder(request).catch(() => undefined)
  if (!order) return
  toast.success(t('orders.saved', { number: order.number }))
  await router.push(`/purchase-orders/${order.id}`)
}
</script>

<template>
  <PurchaseOrderForm
    :is-saving="isPending"
    :is-saved="isSuccess"
    :error="error"
    @save="save"
    @cancel="router.push('/purchase-orders')"
  />
</template>
