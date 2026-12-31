<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import type { PlainStep, ReasonedStep } from '@/features/purchasing/composables/use-purchase-order-changes'
import { usePurchaseOrderSteps } from '@/features/purchasing/composables/use-purchase-order-changes'
import type { PurchaseOrder } from '@/shared/api/generated/types.gen'
import ConfirmDialog from '@/shared/components/confirm-dialog.vue'
import ReasonDialog from '@/shared/components/reason-dialog.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

const props = defineProps<{ order: PurchaseOrder }>()

const PLAIN_STEPS: readonly PlainStep[] = ['submit', 'approve']
const REASONED_STEPS: readonly ReasonedStep[] = ['cancel', 'close', 'reject']

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { plainStep, reasonedStep } = usePurchaseOrderSteps(props.order.id)
const isConfirming = ref(false)
const openReason = ref<ReasonedStep>()
const actions = computed(() => new Map(props.order.allowed_actions.map((entry) => [entry.action, entry])))
const nextStep = computed(() => PLAIN_STEPS.find((step) => actions.value.has(step)))
const reasonedSteps = computed(() => REASONED_STEPS.filter((step) => actions.value.get(step)?.allowed))
const obstacle = computed(() => {
  const reason = nextStep.value && actions.value.get(nextStep.value)?.reason
  return reason && t(`problems.${reason}`)
})
const isSaving = computed(() => plainStep.isPending.value || reasonedStep.isPending.value)

function takePlainStep(step: PlainStep): void {
  plainStep.mutate({ step, version: props.order.version }, { onSuccess: tell(step), onError: showFailure })
}

function takeReasonedStep(step: ReasonedStep, reason: string): void {
  reasonedStep.mutate(
    { step, version: props.order.version, reason },
    {
      onSuccess: tell(step),
      onError: showFailure,
      onSettled: () => {
        openReason.value = undefined
      },
    },
  )
}

function tell(step: PlainStep | ReasonedStep): () => void {
  return () => {
    toast.success(t(`orders.done.${step}`, { number: props.order.number }))
  }
}

function showFailure(failure: unknown): void {
  toast.error(toMessage(failure))
}
</script>

<template>
  <div class="grid justify-items-end gap-2">
    <div class="flex flex-wrap items-center justify-end gap-2">
      <Button
        v-for="step in reasonedSteps"
        :key="step"
        variant="outline"
        type="button"
        :disabled="isSaving"
        @click="openReason = step"
      >
        {{ t(`orders.steps.${step}`) }}
      </Button>
      <Button v-if="actions.has('edit')" variant="outline" as-child>
        <RouterLink :to="`/purchase-orders/${order.id}/edit`">{{ t('orders.edit') }}</RouterLink>
      </Button>
      <Button v-if="actions.get('receive')?.allowed" as-child>
        <RouterLink :to="`/receipts/new?order=${order.id}`">{{ t('receipts.create') }}</RouterLink>
      </Button>
      <Button
        v-if="nextStep"
        type="button"
        :disabled="isSaving || Boolean(obstacle)"
        :aria-describedby="obstacle && 'order-obstacle'"
        @click="isConfirming = true"
      >
        {{ t(`orders.steps.${nextStep}`) }}
      </Button>
    </div>
    <p v-if="obstacle" id="order-obstacle" class="text-sm text-muted-foreground">{{ obstacle }}</p>
  </div>
  <ConfirmDialog
    v-if="nextStep"
    v-model:open="isConfirming"
    :title="t(`orders.stepTitles.${nextStep}`, { number: order.number })"
    :description="t(`orders.stepEffects.${nextStep}`)"
    :confirm-label="t(`orders.steps.${nextStep}`)"
    @confirm="takePlainStep(nextStep)"
  />
  <ReasonDialog
    v-if="openReason"
    :title="t(`orders.stepTitles.${openReason}`, { number: order.number })"
    :description="t(`orders.stepEffects.${openReason}`)"
    :confirm-label="t(`orders.steps.${openReason}`)"
    :is-saving="isSaving"
    @close="openReason = undefined"
    @confirm="takeReasonedStep(openReason, $event)"
  />
</template>
