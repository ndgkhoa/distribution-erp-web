<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import SalesOrderForm from '@/features/sales/components/sales-order-form.vue'
import { useSalesOrder } from '@/features/sales/composables/use-sales-order'
import { useSalesOrderUpdate } from '@/features/sales/composables/use-sales-order-changes'
import type { SalesOrderRequest } from '@/shared/api/generated/types.gen'
import QueryState from '@/shared/components/query-state.vue'
import { useFirstLoaded } from '@/shared/composables/use-first-loaded'

const props = defineProps<{ orderId: string }>()

const { t } = useI18n()
const router = useRouter()
const { data, isFetching, error: orderError, refetch } = useSalesOrder(props.orderId)
const order = useFirstLoaded({ data, isFetching })
const { mutateAsync: updateOrder, isPending, isSuccess, error } = useSalesOrderUpdate(props.orderId)

async function save(version: number, request: SalesOrderRequest): Promise<void> {
  const saved = await updateOrder({ version, ...request }).catch(() => undefined)
  if (!saved) return
  toast.success(t('orders.saved', { number: saved.number }))
  await showOrder()
}

async function showOrder(): Promise<void> {
  await router.push(`/sales-orders/${props.orderId}`)
}
</script>

<template>
  <QueryState :is-loading="!order && !orderError" :error="orderError" @retry="refetch">
    <SalesOrderForm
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
