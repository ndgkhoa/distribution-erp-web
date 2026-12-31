<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import SalesOrderForm from '@/features/sales/components/sales-order-form.vue'
import { useSalesOrderCreation } from '@/features/sales/composables/use-sales-order-changes'
import type { SalesOrderRequest } from '@/shared/api/generated/types.gen'

const { t } = useI18n()
const router = useRouter()
const { mutateAsync: createOrder, isPending, isSuccess, error } = useSalesOrderCreation()

async function save(request: SalesOrderRequest): Promise<void> {
  const order = await createOrder(request).catch(() => undefined)
  if (!order) return
  toast.success(t('orders.saved', { number: order.number }))
  await router.push(`/sales-orders/${order.id}`)
}
</script>

<template>
  <SalesOrderForm
    :is-saving="isPending"
    :is-saved="isSuccess"
    :error="error"
    @save="save"
    @cancel="router.push('/sales-orders')"
  />
</template>
