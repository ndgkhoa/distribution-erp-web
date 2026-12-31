<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import OrderReceipts from '@/features/purchasing/components/order-receipts.vue'
import PurchaseOrderActions from '@/features/purchasing/components/purchase-order-actions.vue'
import PurchaseOrderLines from '@/features/purchasing/components/purchase-order-lines.vue'
import PurchaseOrderSheet from '@/features/purchasing/components/purchase-order-sheet.vue'
import PurchaseOrderStatus from '@/features/purchasing/components/purchase-order-status.vue'
import { usePurchaseOrder } from '@/features/purchasing/composables/use-purchase-order'
import DocumentHistory from '@/shared/components/document-history.vue'
import PageHeader from '@/shared/components/page-header.vue'
import PrintButton from '@/shared/components/print-button.vue'
import QueryState from '@/shared/components/query-state.vue'
import { useLocalDate } from '@/shared/composables/use-local-date'

const props = defineProps<{ orderId: string }>()

const { t } = useI18n()
const { formatDate } = useLocalDate()
const { data: order, isPending, error, refetch } = usePurchaseOrder(props.orderId)
const facts = computed(() => {
  if (!order.value) return []
  const { supplier, warehouse, ordered_on, expected_on, receipt_status, created_by, note } = order.value
  return [
    { label: t('orders.supplier'), text: supplier.name },
    { label: t('orders.warehouse'), text: warehouse.name },
    { label: t('orders.orderedOn'), text: formatDate(ordered_on) },
    { label: t('orders.expectedOn'), text: expected_on ? formatDate(expected_on) : t('orders.notSet') },
    { label: t('orders.receipt'), text: t(`orders.receiptStatuses.${receipt_status}`) },
    { label: t('orders.createdBy'), text: created_by.name },
    ...(note ? [{ label: t('orders.note'), text: note }] : []),
  ]
})
</script>

<template>
  <QueryState :is-loading="isPending" :error="error" @retry="refetch">
    <template v-if="order">
      <PageHeader :title="order.number">
        <div class="flex flex-wrap items-center gap-2">
          <PrintButton v-slot="{ company }"
            ><PurchaseOrderSheet :order="order" :company="company" /></PrintButton
          ><PurchaseOrderActions :order="order" /></div
      ></PageHeader>
      <section class="grid gap-4 rounded-lg border bg-card p-4 md:p-6">
        <PurchaseOrderStatus class="justify-self-start" :status="order.status" />
        <dl class="grid grid-cols-2 gap-4 text-sm lg:grid-cols-4">
          <div v-for="fact in facts" :key="fact.label" class="grid content-start gap-1">
            <dt class="text-muted-foreground">{{ fact.label }}</dt>
            <dd class="font-medium wrap-anywhere">{{ fact.text }}</dd>
          </div>
        </dl>
      </section>
      <PurchaseOrderLines :order="order" />
      <OrderReceipts :order-id="order.id" />
      <DocumentHistory :entries="order.history" />
    </template>
  </QueryState>
</template>
