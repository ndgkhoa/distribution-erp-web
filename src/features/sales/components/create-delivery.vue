<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import DeliveryForm from '@/features/sales/components/delivery-form.vue'
import { useDeliveryCreation } from '@/features/sales/composables/use-delivery-changes'
import { useSalesOrder } from '@/features/sales/composables/use-sales-order'
import type { UpdateDeliveryRequest } from '@/shared/api/generated/types.gen'
import QueryState from '@/shared/components/query-state.vue'

const props = defineProps<{ orderId: string }>()

const { t } = useI18n()
const router = useRouter()
const { data: order, isPending: isLoading, error: orderError, refetch } = useSalesOrder(props.orderId)
const { mutateAsync: createDelivery, isPending, isSuccess, error } = useDeliveryCreation()

async function save(content: Omit<UpdateDeliveryRequest, 'version'>): Promise<void> {
  const delivery = await createDelivery({ order_id: props.orderId, ...content }).catch(() => undefined)
  if (!delivery) return
  toast.success(t('deliveries.saved', { number: delivery.number }))
  await router.push(`/deliveries/${delivery.id}`)
}
</script>

<template>
  <QueryState :is-loading="isLoading" :error="orderError" @retry="refetch">
    <DeliveryForm
      v-if="order"
      :order="order"
      :is-saving="isPending"
      :is-saved="isSuccess"
      :error="error"
      @save="save"
      @cancel="router.push(`/sales-orders/${orderId}`)"
    />
  </QueryState>
</template>
