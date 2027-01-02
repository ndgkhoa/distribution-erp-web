<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { useI18n } from 'vue-i18n'

import AllocationSection from '@/features/receivables/components/allocation-section.vue'
import { useAllocationErrors } from '@/features/receivables/composables/use-allocation-errors'
import {
  toAllocationRequests,
  toAllocationRows,
  zReallocationForm,
} from '@/features/receivables/schemas/payment-form-schema'
import type { OpenDebt, Payment, PaymentAllocationRequest } from '@/shared/api/generated/types.gen'
import FormAlert from '@/shared/components/form-alert.vue'
import FormButtons from '@/shared/components/form-buttons.vue'
import LeaveGuard from '@/shared/components/leave-guard.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { validateForm } from '@/shared/lib/validate-form'

const props = defineProps<{
  payment: Payment
  debts: readonly OpenDebt[]
  isSaving: boolean
  isSaved: boolean
  error: unknown
}>()
const emit = defineEmits<{ save: [allocations: PaymentAllocationRequest[]]; cancel: [] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const form = useForm({
  defaultValues: { amount: props.payment.amount, allocations: toAllocationRows(props.payment, props.debts) },
  validators: { onSubmit: validateForm(zReallocationForm) },
  onSubmit: ({ value }) => {
    emit('save', toAllocationRequests(value.allocations))
  },
})
const values = form.useSelector((state) => state.values)
const isDirty = form.useSelector((state) => state.isDirty)
const wasSubmitted = form.useSelector(({ submissionAttempts }) => submissionAttempts > 0)
const { rowErrors, sumError } = useAllocationErrors({ schema: zReallocationForm, values, wasSubmitted })
</script>

<template>
  <form class="grid grid-cols-1 gap-4" novalidate @submit.prevent="form.handleSubmit()">
    <LeaveGuard :has-unsaved-input="isDirty && !isSaved" />
    <FormAlert v-if="error" :message="toMessage(error)" />
    <AllocationSection
      :model-value="values.allocations"
      :amount="payment.amount"
      :empty-text="t('payments.nothingOwed')"
      :row-errors="rowErrors"
      :sum-error="sumError"
      @update:model-value="form.setFieldValue('allocations', [...$event])"
    />
    <FormButtons :submit-label="t('payments.saveSplit')" :is-saving="isSaving" @cancel="$emit('cancel')" />
  </form>
</template>
