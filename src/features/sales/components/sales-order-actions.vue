<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import type { ReasonedStep } from '@/features/sales/composables/use-sales-order-changes'
import { useSalesOrderSteps } from '@/features/sales/composables/use-sales-order-changes'
import type { SalesOrder } from '@/shared/api/generated/types.gen'
import ConfirmDialog from '@/shared/components/confirm-dialog.vue'
import ReasonDialog from '@/shared/components/reason-dialog.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

const props = defineProps<{ order: SalesOrder }>()

const REASONED_STEPS: readonly ReasonedStep[] = ['cancel', 'close', 'approve_credit']

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { confirmation, reasonedStep } = useSalesOrderSteps(props.order.id)
const isConfirming = ref(false)
const openReason = ref<ReasonedStep>()
const actions = computed(() => new Map(props.order.allowed_actions.map((entry) => [entry.action, entry])))
const reasonedSteps = computed(() => REASONED_STEPS.filter((step) => actions.value.get(step)?.allowed))
const obstacle = computed(() => {
  const reason = actions.value.get('confirm')?.reason
  if (reason === 'insufficient_stock') return t('sales.shortOfStock')
  return reason && t(`problems.${reason}`)
})
const isSaving = computed(() => confirmation.isPending.value || reasonedStep.isPending.value)

function confirm(): void {
  confirmation.mutate({ version: props.order.version }, { onSuccess: tell('confirm'), onError: showFailure })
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

function tell(step: ReasonedStep | 'confirm'): () => void {
  return () => {
    toast.success(t(`sales.done.${step}`, { number: props.order.number }))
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
        {{ t(`sales.steps.${step}`) }}
      </Button>
      <Button v-if="actions.has('edit')" variant="outline" as-child>
        <RouterLink :to="`/sales-orders/${order.id}/edit`">{{ t('sales.edit') }}</RouterLink>
      </Button>
      <Button v-if="actions.has('deliver')" as-child>
        <RouterLink :to="`/deliveries/new?order=${order.id}`">{{ t('deliveries.create') }}</RouterLink>
      </Button>
      <Button
        v-if="actions.has('confirm')"
        type="button"
        :disabled="isSaving || Boolean(obstacle)"
        :aria-describedby="obstacle && 'order-obstacle'"
        @click="isConfirming = true"
      >
        {{ t('sales.steps.confirm') }}
      </Button>
    </div>
    <p v-if="obstacle" id="order-obstacle" class="text-sm text-muted-foreground">{{ obstacle }}</p>
  </div>
  <ConfirmDialog
    v-model:open="isConfirming"
    :title="t('sales.stepTitles.confirm', { number: order.number })"
    :description="t('sales.stepEffects.confirm', { warehouse: order.warehouse.name })"
    :confirm-label="t('sales.steps.confirm')"
    @confirm="confirm"
  />
  <ReasonDialog
    v-if="openReason"
    :title="t(`sales.stepTitles.${openReason}`, { number: order.number })"
    :description="t(`sales.stepEffects.${openReason}`)"
    :confirm-label="t(`sales.steps.${openReason}`)"
    :is-saving="isSaving"
    @close="openReason = undefined"
    @confirm="takeReasonedStep(openReason, $event)"
  />
</template>
