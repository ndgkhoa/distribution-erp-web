<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Payment } from '@/shared/api/generated/types.gen'
import PrintLine from '@/shared/components/print-line.vue'
import PrintSignatures from '@/shared/components/print-signatures.vue'
import PrintVoucherHeader from '@/shared/components/print-voucher-header.vue'
import type { Company } from '@/shared/composables/use-company'
import { formatPrintNumber, toDayParts } from '@/shared/lib/print-format'
import { toAmountInWords } from '#kernel/amount-in-words.ts'

const props = defineProps<{ payment: Payment; company: Company }>()

const { t } = useI18n()
const warning = computed(() =>
  props.payment.status === 'cancelled' ? t('prints.payment.cancelled') : undefined,
)
const reason = computed(() => {
  const { note, allocations } = props.payment
  if (note) return note
  if (allocations.length === 0) return t('prints.payment.inAdvance')
  return t('prints.payment.forDeliveries', {
    numbers: allocations.map(({ delivery }) => delivery.name).join(', '),
  })
})
const amountInWords = computed(() => toAmountInWords(props.payment.amount))
const signers = computed(() => [
  { title: t('prints.payment.director') },
  { title: t('prints.payment.chiefAccountant') },
  { title: t('prints.payment.payer'), ...(props.payment.payer && { name: props.payment.payer }) },
  { title: t('prints.payment.preparedBy'), name: props.payment.created_by.name },
  { title: t('prints.payment.cashier') },
])
</script>

<template>
  <PrintVoucherHeader
    :company="company"
    :place="t('prints.address', { address: company.address })"
    :form="t('prints.payment.form')"
    :title="t('prints.payment.title')"
    :number="payment.number"
    :date="payment.created_at"
    :warning="warning"
  />
  <div class="mt-4 grid gap-1">
    <PrintLine :label="t('prints.payment.payerName')" :text="payment.payer" />
    <PrintLine
      :label="t('prints.payment.address')"
      :text="`${payment.customer.name}, ${payment.customer_address}`"
    />
    <PrintLine :label="t('prints.payment.reason')" :text="reason" />
    <PrintLine
      :label="t('prints.payment.amount')"
      :text="t('prints.payment.dong', { amount: formatPrintNumber(payment.amount) })"
    />
    <PrintLine :label="t('prints.payment.inWords')" :text="amountInWords" />
    <PrintLine :label="t('prints.payment.attachments')" />
  </div>
  <p class="mt-4 text-right italic">{{ t('prints.day', { ...toDayParts(payment.created_at) }) }}</p>
  <PrintSignatures class="mt-2" :signers="signers" />
  <div class="mt-4 grid gap-1">
    <PrintLine :label="t('prints.payment.receivedInWords')" />
    <p class="italic">{{ t('prints.payment.stamp') }}</p>
  </div>
</template>
