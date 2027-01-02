<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import GoodsReceiptActions from '@/features/purchasing/components/goods-receipt-actions.vue'
import GoodsReceiptLines from '@/features/purchasing/components/goods-receipt-lines.vue'
import GoodsReceiptStatus from '@/features/purchasing/components/goods-receipt-status.vue'
import GoodsReceiptVoucher from '@/features/purchasing/components/goods-receipt-voucher.vue'
import { useGoodsReceipt } from '@/features/purchasing/composables/use-goods-receipt'
import DocumentHistory from '@/shared/components/document-history.vue'
import DocumentLink from '@/shared/components/document-link.vue'
import PageHeader from '@/shared/components/page-header.vue'
import PrintButton from '@/shared/components/print-button.vue'
import QueryState from '@/shared/components/query-state.vue'
import { useLocalDate } from '@/shared/composables/use-local-date'

const props = defineProps<{ receiptId: string }>()

const { t } = useI18n()
const { formatDateTime } = useLocalDate()
const { data: receipt, isPending, error, refetch } = useGoodsReceipt(props.receiptId)
const facts = computed(() => {
  if (!receipt.value) return []
  const { supplier, warehouse, delivery_note, created_by, posted_at, rejected_outcome, note } = receipt.value
  return [
    { label: t('receipts.supplier'), text: supplier.name },
    { label: t('receipts.warehouse'), text: warehouse.name },
    { label: t('receipts.deliveryNote'), text: delivery_note ?? t('receipts.notGiven') },
    { label: t('receipts.createdBy'), text: created_by.name },
    ...(posted_at ? [{ label: t('receipts.postedAt'), text: formatDateTime(posted_at) }] : []),
    ...(rejected_outcome
      ? [{ label: t('receipts.rejected'), text: t(`receipts.outcomes.${rejected_outcome}`) }]
      : []),
    ...(note ? [{ label: t('receipts.note'), text: note }] : []),
  ]
})
</script>

<template>
  <QueryState :is-loading="isPending" :error="error" @retry="refetch">
    <template v-if="receipt">
      <PageHeader :title="receipt.number">
        <div class="flex flex-wrap items-center gap-2">
          <PrintButton v-slot="{ company }"
            ><GoodsReceiptVoucher :receipt="receipt" :company="company" /></PrintButton
          ><GoodsReceiptActions :receipt="receipt" /></div
      ></PageHeader>
      <section class="grid gap-4 rounded-lg border bg-card p-4 md:p-6">
        <GoodsReceiptStatus class="justify-self-start" :status="receipt.status" />
        <dl class="grid grid-cols-2 gap-4 text-sm lg:grid-cols-4">
          <div class="grid content-start gap-1">
            <dt class="text-muted-foreground">{{ t('receipts.order') }}</dt>
            <dd class="grid">
              <DocumentLink :to="`/purchase-orders/${receipt.order.id}`" :number="receipt.order.name" />
            </dd>
          </div>
          <div v-for="fact in facts" :key="fact.label" class="grid content-start gap-1">
            <dt class="text-muted-foreground">{{ fact.label }}</dt>
            <dd class="font-medium wrap-anywhere">{{ fact.text }}</dd>
          </div>
        </dl>
      </section>
      <GoodsReceiptLines :receipt="receipt" />
      <DocumentHistory :entries="receipt.history" />
    </template>
  </QueryState>
</template>
