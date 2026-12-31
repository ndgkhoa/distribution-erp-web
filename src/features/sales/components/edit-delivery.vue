<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import DeliveryForm from '@/features/sales/components/delivery-form.vue'
import { useDeliveryChanges } from '@/features/sales/composables/use-delivery-changes'
import { useSalesOrder } from '@/features/sales/composables/use-sales-order'
import type { Delivery, UpdateDeliveryRequest } from '@/shared/api/generated/types.gen'
import QueryState from '@/shared/components/query-state.vue'

const props = defineProps<{ delivery: Delivery }>()

const { t } = useI18n()
const router = useRouter()
const {
  data: order,
  isPending: isLoading,
  error: orderError,
  refetch,
} = useSalesOrder(props.delivery.order.id)
const {
  update: { mutateAsync: updateDelivery, isPending, isSuccess, error },
} = useDeliveryChanges(props.delivery.id)

async function save(content: Omit<UpdateDeliveryRequest, 'version'>): Promise<void> {
  const saved = await updateDelivery({ version: props.delivery.version, ...content }).catch(() => undefined)
  if (!saved) return
  toast.success(t('deliveries.saved', { number: saved.number }))
  await showDelivery()
}

async function showDelivery(): Promise<void> {
  await router.push(`/deliveries/${props.delivery.id}`)
}
</script>

<template>
  <QueryState :is-loading="isLoading" :error="orderError" @retry="refetch">
    <DeliveryForm
      v-if="order"
      :order="order"
      :delivery="delivery"
      :is-saving="isPending"
      :is-saved="isSuccess"
      :error="error"
      @save="save"
      @cancel="showDelivery"
    />
  </QueryState>
</template>
