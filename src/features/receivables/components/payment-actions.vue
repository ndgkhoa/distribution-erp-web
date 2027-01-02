<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import { usePaymentChanges } from '@/features/receivables/composables/use-payment-changes'
import type { Payment } from '@/shared/api/generated/types.gen'
import ReasonDialog from '@/shared/components/reason-dialog.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

const props = defineProps<{ payment: Payment }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const {
  cancellation: { mutate: cancelPayment, isPending },
} = usePaymentChanges(props.payment.id)
const isCancellationOpen = ref(false)
const allowed = computed(
  () => new Set(props.payment.allowed_actions.filter((entry) => entry.allowed).map(({ action }) => action)),
)

function cancel(reason: string): void {
  cancelPayment(
    { version: props.payment.version, reason },
    {
      onSuccess: () => {
        toast.success(t('payments.done.cancel', { number: props.payment.number }))
      },
      onError: (failure) => {
        toast.error(toMessage(failure))
      },
      onSettled: () => {
        isCancellationOpen.value = false
      },
    },
  )
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <Button
      v-if="allowed.has('cancel')"
      variant="outline"
      type="button"
      :disabled="isPending"
      @click="isCancellationOpen = true"
    >
      {{ t('payments.cancel') }}
    </Button>
    <Button v-if="allowed.has('reallocate')" variant="outline" as-child>
      <RouterLink :to="`/payments/${payment.id}/allocations`">{{ t('payments.reallocate') }}</RouterLink>
    </Button>
  </div>
  <ReasonDialog
    v-if="isCancellationOpen"
    :title="t('payments.cancelTitle', { number: payment.number })"
    :description="t('payments.cancelEffect')"
    :confirm-label="t('payments.cancel')"
    :is-saving="isPending"
    @close="isCancellationOpen = false"
    @confirm="cancel"
  />
</template>
