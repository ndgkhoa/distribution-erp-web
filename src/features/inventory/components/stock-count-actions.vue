<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import { useStockCountChanges } from '@/features/inventory/composables/use-stock-count-changes'
import type { StockCount, StockCountAction } from '@/shared/api/generated/types.gen'
import ConfirmDialog from '@/shared/components/confirm-dialog.vue'
import ReasonDialog from '@/shared/components/reason-dialog.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

type ReasonedAction = 'reject' | 'cancel'

const props = defineProps<{ count: StockCount }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { approval, rejection, cancellation } = useStockCountChanges(props.count.id)
const steps = { reject: rejection, cancel: cancellation }
const isApprovalOpen = ref(false)
const reasonedAction = ref<ReasonedAction>()
const actions = computed(
  () => new Map(props.count.allowed_actions.map(({ action, allowed }) => [action, allowed])),
)
const isSaving = computed(
  () => approval.isPending.value || rejection.isPending.value || cancellation.isPending.value,
)

function approve(): void {
  approval.mutate({ version: props.count.version }, { onSuccess: tell('approve'), onError: showFailure })
}

function takeStep(action: ReasonedAction, reason: string): void {
  steps[action].mutate(
    { version: props.count.version, reason },
    { onSuccess: tell(action), onError: showFailure, onSettled: closeReason },
  )
}

function tell(action: Extract<StockCountAction, 'approve' | ReasonedAction>): () => void {
  return () => {
    toast.success(t(`counts.done.${action}`, { number: props.count.number }))
  }
}

function showFailure(failure: unknown): void {
  toast.error(toMessage(failure))
}

function closeReason(): void {
  reasonedAction.value = undefined
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <Button
      v-if="actions.has('cancel')"
      variant="outline"
      type="button"
      :disabled="isSaving"
      @click="reasonedAction = 'cancel'"
    >
      {{ t('counts.cancel') }}
    </Button>
    <Button
      v-if="actions.has('reject')"
      variant="outline"
      type="button"
      :disabled="isSaving"
      @click="reasonedAction = 'reject'"
    >
      {{ t('counts.reject') }}
    </Button>
    <Button
      v-if="actions.has('approve')"
      type="button"
      :disabled="isSaving || !actions.get('approve')"
      @click="isApprovalOpen = true"
    >
      {{ t('counts.approve') }}
    </Button>
  </div>
  <ConfirmDialog
    v-model:open="isApprovalOpen"
    :title="t('counts.approveTitle', { number: count.number })"
    :description="t('counts.approveEffect', { count: count.difference_count })"
    :confirm-label="t('counts.approve')"
    @confirm="approve"
  />
  <ReasonDialog
    v-if="reasonedAction"
    :title="t(`counts.${reasonedAction}Title`, { number: count.number })"
    :description="
      t(count.status === 'posted' ? 'counts.cancelPostedEffect' : `counts.${reasonedAction}Effect`)
    "
    :confirm-label="t(`counts.${reasonedAction}`)"
    :is-saving="isSaving"
    @close="closeReason"
    @confirm="takeStep(reasonedAction, $event)"
  />
</template>
