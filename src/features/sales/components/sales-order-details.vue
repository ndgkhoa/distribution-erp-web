<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import CustomerCredit from '@/features/sales/components/customer-credit.vue'
import OrderDeliveries from '@/features/sales/components/order-deliveries.vue'
import SalesOrderActions from '@/features/sales/components/sales-order-actions.vue'
import SalesOrderLines from '@/features/sales/components/sales-order-lines.vue'
import SalesOrderSheet from '@/features/sales/components/sales-order-sheet.vue'
import SalesOrderStatus from '@/features/sales/components/sales-order-status.vue'
import { useSalesOrder } from '@/features/sales/composables/use-sales-order'
import DocumentHistory from '@/shared/components/document-history.vue'
import PageHeader from '@/shared/components/page-header.vue'
import PrintButton from '@/shared/components/print-button.vue'
import QueryState from '@/shared/components/query-state.vue'
import { useLocalDate } from '@/shared/composables/use-local-date'

const props = defineProps<{ orderId: string }>()

const { t } = useI18n()
const { formatDate } = useLocalDate()
const { data: order, isPending, error, refetch } = useSalesOrder(props.orderId)
const facts = computed(() => {
  if (!order.value) return []
  const {
    customer,
    warehouse,
    delivery_address,
    ordered_on,
    expected_on,
    delivery_status,
    created_by,
    note,
  } = order.value
  return [
    { label: t('sales.customer'), text: customer.name },
    { label: t('sales.deliveryAddress'), text: delivery_address },
    { label: t('sales.warehouse'), text: warehouse.name },
    { label: t('orders.orderedOn'), text: formatDate(ordered_on) },
    { label: t('sales.expectedOn'), text: expected_on ? formatDate(expected_on) : t('orders.notSet') },
    { label: t('sales.delivery'), text: t(`sales.deliveryStatuses.${delivery_status}`) },
    { label: t('orders.createdBy'), text: created_by.name },
    ...(note ? [{ label: t('orders.note'), text: note }] : []),
  ]
})
</script>

<template>
  <QueryState :is-loading="isPending" :error="error" @retry="refetch">
    <template v-if="order">
      <PageHeader :title="order.number">
        <div class="flex flex-wrap items-start gap-2">
          <PrintButton v-slot="{ company }"><SalesOrderSheet :order="order" :company="company" /></PrintButton
          ><SalesOrderActions :order="order" /></div
      ></PageHeader>
      <section class="grid gap-4 rounded-lg border bg-card p-4 md:p-6">
        <SalesOrderStatus class="justify-self-start" :status="order.status" />
        <dl class="grid grid-cols-2 gap-4 text-sm lg:grid-cols-4">
          <div v-for="fact in facts" :key="fact.label" class="grid content-start gap-1">
            <dt class="text-muted-foreground">{{ fact.label }}</dt>
            <dd class="font-medium wrap-anywhere">{{ fact.text }}</dd>
          </div>
        </dl>
      </section>
      <CustomerCredit v-if="order.credit" :credit="order.credit" :total="order.total" />
      <SalesOrderLines :order="order" />
      <OrderDeliveries :order-id="order.id" />
      <DocumentHistory :entries="order.history" />
    </template>
  </QueryState>
</template>
