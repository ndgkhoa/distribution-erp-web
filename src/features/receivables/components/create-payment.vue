<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import PaymentForm from '@/features/receivables/components/payment-form.vue'
import { usePaymentCreation } from '@/features/receivables/composables/use-payment-changes'
import type { PaymentRequest } from '@/shared/api/generated/types.gen'

const { t } = useI18n()
const router = useRouter()
const { mutateAsync: createPayment, isPending, isSuccess, error } = usePaymentCreation()

async function save(request: PaymentRequest): Promise<void> {
  const payment = await createPayment(request).catch(() => undefined)
  if (!payment) return
  toast.success(t('payments.saved', { number: payment.number }))
  await router.push(`/payments/${payment.id}`)
}
</script>

<template>
  <PaymentForm
    :is-saving="isPending"
    :is-saved="isSuccess"
    :error="error"
    @save="save"
    @cancel="router.push('/payments')"
  />
</template>
