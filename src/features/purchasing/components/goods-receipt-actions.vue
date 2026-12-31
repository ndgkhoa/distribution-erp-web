<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import { useGoodsReceiptChanges } from '@/features/purchasing/composables/use-goods-receipt-changes'
import type { GoodsReceipt } from '@/shared/api/generated/types.gen'
import ConfirmDialog from '@/shared/components/confirm-dialog.vue'
import ReasonDialog from '@/shared/components/reason-dialog.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

const props = defineProps<{ receipt: GoodsReceipt }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { posting, cancellation } = useGoodsReceiptChanges(props.receipt.id)
const isPostingOpen = ref(false)
const isCancellationOpen = ref(false)
const allowed = computed(
  () => new Set(props.receipt.allowed_actions.filter((entry) => entry.allowed).map(({ action }) => action)),
)
const isSaving = computed(() => posting.isPending.value || cancellation.isPending.value)

function post(): void {
  posting.mutate({ version: props.receipt.version }, { onSuccess: tell('post'), onError: showFailure })
}

function cancel(reason: string): void {
  cancellation.mutate(
    { version: props.receipt.version, reason },
    {
      onSuccess: tell('cancel'),
      onError: showFailure,
      onSettled: () => {
        isCancellationOpen.value = false
      },
    },
  )
}

function tell(action: 'post' | 'cancel'): () => void {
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
      v-if="allowed.has('cancel')"
      variant="outline"
      type="button"
      :disabled="isSaving"
      @click="isCancellationOpen = true"
    >
      {{ t('receipts.cancel') }}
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
    v-if="isCancellationOpen"
    :title="t('receipts.cancelTitle', { number: receipt.number })"
    :description="t(receipt.status === 'posted' ? 'receipts.cancelPostedEffect' : 'receipts.cancelEffect')"
    :confirm-label="t('receipts.cancel')"
    :is-saving="isSaving"
    @close="isCancellationOpen = false"
    @confirm="cancel"
  />
</template>
