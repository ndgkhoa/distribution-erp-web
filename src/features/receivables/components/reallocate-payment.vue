<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import ReallocationForm from '@/features/receivables/components/reallocation-form.vue'
import { useOpenDebts } from '@/features/receivables/composables/use-open-debts'
import { usePayment } from '@/features/receivables/composables/use-payment'
import { usePaymentChanges } from '@/features/receivables/composables/use-payment-changes'
import type { PaymentAllocationRequest } from '@/shared/api/generated/types.gen'
import QueryState from '@/shared/components/query-state.vue'
import { useFirstLoaded } from '@/shared/composables/use-first-loaded'

const props = defineProps<{ paymentId: string }>()

const { t } = useI18n()
const router = useRouter()
const paymentQuery = usePayment(props.paymentId)
const payment = useFirstLoaded(paymentQuery)
const debtsQuery = useOpenDebts(() => payment.value?.customer.id)
const debts = useFirstLoaded(debtsQuery)
const loadError = computed(() => paymentQuery.error.value ?? debtsQuery.error.value)
const {
  reallocation: { mutateAsync: reallocate, isPending, isSuccess, error },
} = usePaymentChanges(props.paymentId)

async function reload(): Promise<void> {
  await Promise.all([paymentQuery.refetch(), debtsQuery.refetch()])
}

async function save(allocations: PaymentAllocationRequest[]): Promise<void> {
  if (!payment.value) return
  const saved = await reallocate({ version: payment.value.version, allocations }).catch(() => undefined)
  if (!saved) return
  toast.success(t('payments.done.reallocate', { number: saved.number }))
  await showPayment()
}

async function showPayment(): Promise<void> {
  await router.push(`/payments/${props.paymentId}`)
}
</script>

<template>
  <QueryState :is-loading="!(payment && debts) && !loadError" :error="loadError" @retry="reload">
    <ReallocationForm
      v-if="payment && debts"
      :payment="payment"
      :debts="debts.items"
      :is-saving="isPending"
      :is-saved="isSuccess"
      :error="error"
      @save="save"
      @cancel="showPayment"
    />
  </QueryState>
</template>
