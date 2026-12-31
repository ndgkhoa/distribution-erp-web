<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import { useDeliveryChanges } from '@/features/sales/composables/use-delivery-changes'
import type { Delivery } from '@/shared/api/generated/types.gen'
import ConfirmDialog from '@/shared/components/confirm-dialog.vue'
import ReasonDialog from '@/shared/components/reason-dialog.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

const props = defineProps<{ delivery: Delivery }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { posting, cancellation } = useDeliveryChanges(props.delivery.id)
const isPostingOpen = ref(false)
const isCancellationOpen = ref(false)
const allowed = computed(
  () => new Set(props.delivery.allowed_actions.filter((entry) => entry.allowed).map(({ action }) => action)),
)
const isSaving = computed(() => posting.isPending.value || cancellation.isPending.value)

function post(): void {
  posting.mutate({ version: props.delivery.version }, { onSuccess: tell('post'), onError: showFailure })
}

function cancel(reason: string): void {
  cancellation.mutate(
    { version: props.delivery.version, reason },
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
    toast.success(t(`deliveries.done.${action}`, { number: props.delivery.number }))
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
      {{ t('deliveries.cancel') }}
    </Button>
    <Button v-if="allowed.has('edit')" variant="outline" as-child>
      <RouterLink :to="`/deliveries/${delivery.id}/edit`">{{ t('deliveries.edit') }}</RouterLink>
    </Button>
    <Button v-if="allowed.has('post')" type="button" :disabled="isSaving" @click="isPostingOpen = true">
      {{ t('deliveries.post') }}
    </Button>
  </div>
  <ConfirmDialog
    v-model:open="isPostingOpen"
    :title="t('deliveries.postTitle', { number: delivery.number })"
    :description="t('deliveries.postEffect', { warehouse: delivery.warehouse.name })"
    :confirm-label="t('deliveries.post')"
    @confirm="post"
  />
  <ReasonDialog
    v-if="isCancellationOpen"
    :title="t('deliveries.cancelTitle', { number: delivery.number })"
    :description="
      t(delivery.status === 'posted' ? 'deliveries.cancelPostedEffect' : 'deliveries.cancelEffect')
    "
    :confirm-label="t('deliveries.cancel')"
    :is-saving="isSaving"
    @close="isCancellationOpen = false"
    @confirm="cancel"
  />
</template>
