<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import AllocationSection from '@/features/receivables/components/allocation-section.vue'
import { useAllocationErrors } from '@/features/receivables/composables/use-allocation-errors'
import { useOpenDebts } from '@/features/receivables/composables/use-open-debts'
import type { AllocationRow } from '@/features/receivables/schemas/payment-form-schema'
import {
  EMPTY_PAYMENT,
  spreadByDueDate,
  toPaymentRequest,
  zPaymentForm,
} from '@/features/receivables/schemas/payment-form-schema'
import type { PaymentRequest } from '@/shared/api/generated/types.gen'
import { zPaymentMethod } from '@/shared/api/generated/zod.gen'
import FormAlert from '@/shared/components/form-alert.vue'
import FormButtons from '@/shared/components/form-buttons.vue'
import FormSection from '@/shared/components/form-section.vue'
import LeaveGuard from '@/shared/components/leave-guard.vue'
import NumberField from '@/shared/components/number-field.vue'
import PartnerField from '@/shared/components/partner-field.vue'
import SelectField from '@/shared/components/select-field.vue'
import TextField from '@/shared/components/text-field.vue'
import { useFieldError } from '@/shared/composables/use-field-error'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { validateForm } from '@/shared/lib/validate-form'
import { Button } from '@/shared/ui/button'

const props = defineProps<{ isSaving: boolean; isSaved: boolean; error: unknown }>()
const emit = defineEmits<{ save: [request: PaymentRequest]; cancel: [] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { toFieldError, toApiFieldError, hasFieldErrors } = useFieldError()
const isChosenByHand = ref(false)
const form = useForm({
  defaultValues: EMPTY_PAYMENT,
  validators: { onSubmit: validateForm(zPaymentForm) },
  onSubmit: ({ value }) => {
    emit('save', toPaymentRequest(value, isChosenByHand.value))
  },
})
const { Field } = form
const values = form.useSelector((state) => state.values)
const isDirty = form.useSelector((state) => state.isDirty)
const wasSubmitted = form.useSelector(({ submissionAttempts }) => submissionAttempts > 0)
const customerId = computed(() => values.value.customer?.id)
const { data: debts, error: debtsError } = useOpenDebts(customerId)
const { rowErrors, sumError } = useAllocationErrors({ schema: zPaymentForm, values, wasSubmitted })
const methods = computed(() =>
  zPaymentMethod.options.map((method) => ({ value: method, label: t(`payments.methods.${method}`) })),
)
const emptyText = computed(() => t(customerId.value ? 'payments.nothingOwed' : 'payments.chooseCustomer'))

function spread(): void {
  isChosenByHand.value = false
  const openDebts = customerId.value ? (debts.value?.items ?? []) : []
  form.setFieldValue('allocations', spreadByDueDate(values.value.amount, openDebts))
}

function choose(rows: readonly AllocationRow[]): void {
  isChosenByHand.value = true
  form.setFieldValue('allocations', [...rows])
}

function errorOf(name: string, errors: readonly unknown[]): string | undefined {
  return toFieldError(errors) ?? toApiFieldError(props.error, name)
}

watch(customerId, spread)
watch([debts, () => values.value.amount], () => {
  if (!isChosenByHand.value) spread()
})
</script>

<template>
  <form class="grid grid-cols-1 gap-4" novalidate @submit.prevent="form.handleSubmit()">
    <LeaveGuard :has-unsaved-input="isDirty && !isSaved" />
    <FormAlert v-if="error && !hasFieldErrors(error)" :message="toMessage(error)" />
    <FormAlert v-if="debtsError" :message="toMessage(debtsError)" />
    <FormSection :title="t('payments.general')">
      <Field v-slot="{ field, state }" name="customer">
        <PartnerField
          role="customer"
          includes-inactive
          :model-value="state.value"
          :error="errorOf('customer_id', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
      <Field v-slot="{ field, state }" name="amount">
        <NumberField
          suffix="đ"
          :model-value="state.value"
          :label="t('payments.amount')"
          :error="errorOf('amount', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
      <Field v-slot="{ field, state }" name="method">
        <SelectField
          :model-value="state.value"
          :label="t('payments.method')"
          :options="methods"
          :error="errorOf('method', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
      <Field v-if="values.method === 'transfer'" v-slot="{ field, state }" name="bank_reference">
        <TextField
          :model-value="state.value"
          autocomplete="off"
          :label="t('payments.bankReference')"
          :error="errorOf('bank_reference', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
      <Field v-slot="{ field, state }" name="payer">
        <TextField
          :model-value="state.value"
          autocomplete="off"
          :label="t('payments.payer')"
          :error="errorOf('payer', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
      <Field v-slot="{ field, state }" name="note">
        <TextField
          :model-value="state.value"
          autocomplete="off"
          :label="t('payments.note')"
          :error="errorOf('note', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
    </FormSection>
    <AllocationSection
      :model-value="values.allocations"
      :amount="values.amount"
      :empty-text="emptyText"
      :row-errors="rowErrors"
      :sum-error="sumError"
      @update:model-value="choose"
    >
      <Button v-if="isChosenByHand" variant="outline" type="button" @click="spread">
        {{ t('payments.spread') }}
      </Button>
    </AllocationSection>
    <FormButtons :submit-label="t('payments.save')" :is-saving="isSaving" @cancel="$emit('cancel')" />
  </form>
</template>
