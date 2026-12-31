<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import { useStockTransferChanges } from '@/features/inventory/composables/use-stock-transfer-changes'
import type { StockTransfer } from '@/shared/api/generated/types.gen'
import ConfirmDialog from '@/shared/components/confirm-dialog.vue'
import ReasonDialog from '@/shared/components/reason-dialog.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

type Step = 'dispatch' | 'receive'

const props = defineProps<{ transfer: StockTransfer }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { dispatch, receipt, cancellation } = useStockTransferChanges(props.transfer.id)
const steps = { dispatch, receive: receipt }
const isStepOpen = ref(false)
const isCancellationOpen = ref(false)
const allowed = computed(
  () => new Set(props.transfer.allowed_actions.filter((entry) => entry.allowed).map(({ action }) => action)),
)
const nextStep = computed<Step | undefined>(() => {
  if (allowed.value.has('dispatch')) return 'dispatch'
  return allowed.value.has('receive') ? 'receive' : undefined
})
const isSaving = computed(
  () => dispatch.isPending.value || receipt.isPending.value || cancellation.isPending.value,
)

function takeStep(step: Step): void {
  steps[step].mutate({ version: props.transfer.version }, { onSuccess: tell(step), onError: showFailure })
}

function cancel(reason: string): void {
  cancellation.mutate(
    { version: props.transfer.version, reason },
    {
      onSuccess: tell('cancel'),
      onError: showFailure,
      onSettled: () => {
        isCancellationOpen.value = false
      },
    },
  )
}

function tell(action: Step | 'cancel'): () => void {
  return () => {
    toast.success(t(`transfers.done.${action}`, { number: props.transfer.number }))
  }
}

function showFailure(failure: unknown): void {
  toast.error(toMessage(failure))
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <Button
      v-if="allowed.has('cancel')"
      variant="outline"
      type="button"
      :disabled="isSaving"
      @click="isCancellationOpen = true"
    >
      {{ t('transfers.cancel') }}
    </Button>
    <Button v-if="allowed.has('edit')" variant="outline" as-child>
      <RouterLink :to="`/stock/transfers/${transfer.id}/edit`">{{ t('transfers.edit') }}</RouterLink>
    </Button>
    <Button v-if="nextStep" type="button" :disabled="isSaving" @click="isStepOpen = true">
      {{ t(`transfers.steps.${nextStep}`) }}
    </Button>
  </div>
  <ConfirmDialog
    v-if="nextStep"
    v-model:open="isStepOpen"
    :title="t(`transfers.stepTitles.${nextStep}`, { number: transfer.number })"
    :description="t(`transfers.stepEffects.${nextStep}`, { warehouse: transfer.to_warehouse.name })"
    :confirm-label="t(`transfers.steps.${nextStep}`)"
    @confirm="takeStep(nextStep)"
  />
  <ReasonDialog
    v-if="isCancellationOpen"
    :title="t('transfers.cancelTitle', { number: transfer.number })"
    :description="
      t(transfer.status === 'in_transit' ? 'transfers.cancelSentEffect' : 'transfers.cancelEffect')
    "
    :confirm-label="t('transfers.cancel')"
    :is-saving="isSaving"
    @close="isCancellationOpen = false"
    @confirm="cancel"
  />
</template>
