<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import PaymentActions from '@/features/receivables/components/payment-actions.vue'
import PaymentAllocations from '@/features/receivables/components/payment-allocations.vue'
import PaymentStatus from '@/features/receivables/components/payment-status.vue'
import PaymentVoucher from '@/features/receivables/components/payment-voucher.vue'
import { usePayment } from '@/features/receivables/composables/use-payment'
import DocumentHistory from '@/shared/components/document-history.vue'
import PageHeader from '@/shared/components/page-header.vue'
import PrintButton from '@/shared/components/print-button.vue'
import QueryState from '@/shared/components/query-state.vue'
import { useLocalDate } from '@/shared/composables/use-local-date'
import { useMoney } from '@/shared/composables/use-money'

const props = defineProps<{ paymentId: string }>()

const { t } = useI18n()
const { formatDateTime } = useLocalDate()
const { formatMoney } = useMoney()
const { data: payment, isPending, error, refetch } = usePayment(props.paymentId)
const facts = computed(() => {
  if (!payment.value) return []
  const { amount, prepaid, method, created_by, created_at } = payment.value
  const { payer, bank_reference, cancelled_at, note } = payment.value
  return [
    { label: t('payments.amount'), text: formatMoney(amount) },
    { label: t('payments.prepaid'), text: formatMoney(prepaid) },
    { label: t('payments.method'), text: t(`payments.methods.${method}`) },
    { label: t('payments.recordedAt'), text: formatDateTime(created_at) },
    { label: t('payments.createdBy'), text: created_by.name },
    ...(payer ? [{ label: t('payments.payer'), text: payer }] : []),
    ...(bank_reference ? [{ label: t('payments.bankReference'), text: bank_reference }] : []),
    ...(cancelled_at ? [{ label: t('payments.cancelledAt'), text: formatDateTime(cancelled_at) }] : []),
    ...(note ? [{ label: t('payments.note'), text: note }] : []),
  ]
})
</script>

<template>
  <QueryState :is-loading="isPending" :error="error" @retry="refetch">
    <template v-if="payment">
      <PageHeader :title="payment.number">
        <div class="flex flex-wrap items-center gap-2">
          <PrintButton v-if="payment.method === 'cash'" v-slot="{ company }"
            ><PaymentVoucher :payment="payment" :company="company" /></PrintButton
          ><PaymentActions :payment="payment" /></div
      ></PageHeader>
      <section class="grid gap-4 rounded-lg border bg-card p-4 md:p-6">
        <PaymentStatus class="justify-self-start" :status="payment.status" />
        <dl class="grid grid-cols-2 gap-4 text-sm lg:grid-cols-4">
          <div class="grid content-start gap-1">
            <dt class="text-muted-foreground">{{ t('payments.customer') }}</dt>
            <dd>
              <RouterLink
                :to="`/partners/${payment.customer.id}`"
                class="rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >{{ payment.customer.name }}</RouterLink
              >
            </dd>
          </div>
          <div v-for="fact in facts" :key="fact.label" class="grid content-start gap-1">
            <dt class="text-muted-foreground">{{ fact.label }}</dt>
            <dd class="font-medium wrap-anywhere">{{ fact.text }}</dd>
          </div>
        </dl>
      </section>
      <PaymentAllocations :payment="payment" />
      <DocumentHistory :entries="payment.history" />
    </template>
  </QueryState>
</template>
