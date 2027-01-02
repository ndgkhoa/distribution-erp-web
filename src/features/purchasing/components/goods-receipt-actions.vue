<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import type { ReasonedStep } from '@/features/purchasing/composables/use-goods-receipt-changes'
import { useGoodsReceiptChanges } from '@/features/purchasing/composables/use-goods-receipt-changes'
import type { GoodsReceipt } from '@/shared/api/generated/types.gen'
import ConfirmDialog from '@/shared/components/confirm-dialog.vue'
import ReasonDialog from '@/shared/components/reason-dialog.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

const props = defineProps<{ receipt: GoodsReceipt }>()

const REASONED_STEPS: readonly ReasonedStep[] = ['cancel', 'destroy_rejected', 'return_rejected']

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { posting, reasonedStep } = useGoodsReceiptChanges(props.receipt.id)
const isPostingOpen = ref(false)
const openReason = ref<ReasonedStep>()
const allowed = computed(
  () => new Set(props.receipt.allowed_actions.filter((entry) => entry.allowed).map(({ action }) => action)),
)
const reasonedSteps = computed(() => REASONED_STEPS.filter((step) => allowed.value.has(step)))
const reasonEffect = computed(() => {
  const isPosted = props.receipt.status === 'posted'
  return openReason.value === 'cancel' && !isPosted
    ? t('receipts.cancelDraftEffect')
    : t(`receipts.stepEffects.${openReason.value}`)
})
const isSaving = computed(() => posting.isPending.value || reasonedStep.isPending.value)

function post(): void {
  posting.mutate({ version: props.receipt.version }, { onSuccess: tell('post'), onError: showFailure })
}

function takeReasonedStep(step: ReasonedStep, reason: string): void {
  reasonedStep.mutate(
    { step, version: props.receipt.version, reason },
    {
      onSuccess: tell(step),
      onError: showFailure,
      onSettled: () => {
        openReason.value = undefined
      },
    },
  )
}

function tell(action: ReasonedStep | 'post'): () => void {
  return () => {
    toast.success(t(`receipts.done.${action}`, { number: props.receipt.number }))
  }
}

function showFailure(failure: unknown): void {
  toast.error(toMessage(failure))
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <Button
      v-for="step in reasonedSteps"
      :key="step"
      variant="outline"
      type="button"
      :disabled="isSaving"
      @click="openReason = step"
    >
      {{ t(`receipts.steps.${step}`) }}
    </Button>
    <Button v-if="allowed.has('edit')" variant="outline" as-child>
      <RouterLink :to="`/receipts/${receipt.id}/edit`">{{ t('receipts.edit') }}</RouterLink>
    </Button>
    <Button v-if="allowed.has('post')" type="button" :disabled="isSaving" @click="isPostingOpen = true">
      {{ t('receipts.post') }}
    </Button>
  </div>
  <ConfirmDialog
    v-model:open="isPostingOpen"
    :title="t('receipts.postTitle', { number: receipt.number })"
    :description="t('receipts.postEffect', { warehouse: receipt.warehouse.name })"
    :confirm-label="t('receipts.post')"
    @confirm="post"
  />
  <ReasonDialog
    v-if="openReason"
    :title="t(`receipts.stepTitles.${openReason}`, { number: receipt.number })"
    :description="reasonEffect"
    :confirm-label="t(`receipts.steps.${openReason}`)"
    :is-saving="isSaving"
    @close="openReason = undefined"
    @confirm="takeReasonedStep(openReason, $event)"
  />
</template>
