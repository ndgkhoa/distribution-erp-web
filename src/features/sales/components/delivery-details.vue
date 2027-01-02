<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import DeliveryActions from '@/features/sales/components/delivery-actions.vue'
import DeliveryLines from '@/features/sales/components/delivery-lines.vue'
import DeliveryStatus from '@/features/sales/components/delivery-status.vue'
import DeliveryVoucher from '@/features/sales/components/delivery-voucher.vue'
import { useDelivery } from '@/features/sales/composables/use-delivery'
import DocumentHistory from '@/shared/components/document-history.vue'
import DocumentLink from '@/shared/components/document-link.vue'
import PageHeader from '@/shared/components/page-header.vue'
import PrintButton from '@/shared/components/print-button.vue'
import QueryState from '@/shared/components/query-state.vue'
import { useLocalDate } from '@/shared/composables/use-local-date'
import { useMoney } from '@/shared/composables/use-money'

const props = defineProps<{ deliveryId: string }>()

const { t } = useI18n()
const { formatDate, formatDateTime } = useLocalDate()
const { formatMoney } = useMoney()
const { data: delivery, isPending, error, refetch } = useDelivery(props.deliveryId)
const facts = computed(() => {
  if (!delivery.value) return []
  const {
    customer,
    delivery_address,
    recipient,
    warehouse,
    salesperson,
    created_by,
    posted_at,
    cancelled_at,
    note,
    debt,
  } = delivery.value
  return [
    { label: t('deliveries.customer'), text: customer.name },
    { label: t('deliveries.warehouse'), text: warehouse.name },
    { label: t('deliveries.deliveryAddress'), text: delivery_address },
    { label: t('deliveries.recipient'), text: recipient ?? t('deliveries.notGiven') },
    { label: t('deliveries.salesperson'), text: salesperson.name },
    { label: t('deliveries.createdBy'), text: created_by.name },
    ...(posted_at ? [{ label: t('deliveries.postedAt'), text: formatDateTime(posted_at) }] : []),
    ...(cancelled_at ? [{ label: t('deliveries.cancelledAt'), text: formatDateTime(cancelled_at) }] : []),
    ...(debt
      ? [
          { label: t('payments.debt'), text: formatMoney(debt.amount) },
          { label: t('payments.paid'), text: formatMoney(debt.paid) },
          { label: t('payments.dueOn'), text: formatDate(debt.due_on) },
        ]
      : []),
    ...(note ? [{ label: t('deliveries.note'), text: note }] : []),
  ]
})
</script>

<template>
  <QueryState :is-loading="isPending" :error="error" @retry="refetch">
    <template v-if="delivery">
      <PageHeader :title="delivery.number">
        <div class="flex flex-wrap items-center gap-2">
          <PrintButton v-slot="{ company }"
            ><DeliveryVoucher :delivery="delivery" :company="company" /></PrintButton
          ><DeliveryActions :delivery="delivery" /></div
      ></PageHeader>
      <section class="grid gap-4 rounded-lg border bg-card p-4 md:p-6">
        <DeliveryStatus class="justify-self-start" :status="delivery.status" />
        <dl class="grid grid-cols-2 gap-4 text-sm lg:grid-cols-4">
          <div class="grid content-start gap-1">
            <dt class="text-muted-foreground">{{ t('deliveries.order') }}</dt>
            <dd class="grid">
              <DocumentLink :to="`/sales-orders/${delivery.order.id}`" :number="delivery.order.name" />
            </dd>
          </div>
          <div v-for="fact in facts" :key="fact.label" class="grid content-start gap-1">
            <dt class="text-muted-foreground">{{ fact.label }}</dt>
            <dd class="font-medium wrap-anywhere">{{ fact.text }}</dd>
          </div>
        </dl>
      </section>
      <DeliveryLines :delivery="delivery" />
      <DocumentHistory :entries="delivery.history" />
    </template>
  </QueryState>
</template>
