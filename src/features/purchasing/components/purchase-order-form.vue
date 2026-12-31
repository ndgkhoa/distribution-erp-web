<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import PurchaseOrderLineFields from '@/features/purchasing/components/purchase-order-line-fields.vue'
import SupplierField from '@/features/purchasing/components/supplier-field.vue'
import {
  toOrderFormValues,
  toOrderRequest,
  zPurchaseOrderForm,
} from '@/features/purchasing/schemas/purchase-order-form-schema'
import type { PurchaseOrder, PurchaseOrderRequest } from '@/shared/api/generated/types.gen'
import FormAlert from '@/shared/components/form-alert.vue'
import FormButtons from '@/shared/components/form-buttons.vue'
import FormSection from '@/shared/components/form-section.vue'
import LeaveGuard from '@/shared/components/leave-guard.vue'
import SelectField from '@/shared/components/select-field.vue'
import TextField from '@/shared/components/text-field.vue'
import { useFieldError } from '@/shared/composables/use-field-error'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { useWarehouseOptions } from '@/shared/composables/use-warehouse-options'
import { validateForm } from '@/shared/lib/validate-form'
import { toLocalDate } from '#kernel/local-date.ts'

const props = defineProps<{
  order?: PurchaseOrder | undefined
  isSaving: boolean
  isSaved: boolean
  error: unknown
}>()
const emit = defineEmits<{ save: [request: PurchaseOrderRequest]; cancel: [] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { toFieldError, toApiFieldError, hasFieldErrors } = useFieldError()
const { allWarehouseOptions } = useWarehouseOptions()
const form = useForm({
  defaultValues: toOrderFormValues(props.order),
  validators: { onSubmit: validateForm(zPurchaseOrderForm) },
  onSubmit: ({ value }) => {
    emit('save', toOrderRequest(value))
  },
})
const { Field } = form
const orderedOn = props.order?.ordered_on ?? toLocalDate(new Date())
const values = form.useSelector((state) => state.values)
const isDirty = form.useSelector((state) => state.isDirty)
const wasSubmitted = form.useSelector(({ submissionAttempts }) => submissionAttempts > 0)
const invalidFields = computed(() => {
  const fields = new Map<number, Set<string>>()
  if (!wasSubmitted.value) return fields
  for (const { path } of zPurchaseOrderForm.safeParse(values.value).error?.issues ?? []) {
    const [, index, field] = path
    if (typeof index === 'number') fields.set(index, (fields.get(index) ?? new Set()).add(String(field)))
  }
  return fields
})
const lineErrors = computed(
  () =>
    new Map(
      values.value.lines.flatMap((_, index) => {
        const message =
          toApiFieldError(props.error, `lines[${index}].product_id`) ??
          toApiFieldError(props.error, `lines[${index}].unit_id`)
        return message ? [[index, message] as const] : []
      }),
    ),
)

function errorOf(name: string, errors: readonly unknown[]): string | undefined {
  return toFieldError(errors) ?? toApiFieldError(props.error, name)
}
</script>

<template>
  <form class="grid grid-cols-1 gap-4" novalidate @submit.prevent="form.handleSubmit()">
    <LeaveGuard :has-unsaved-input="isDirty && !isSaved" />
    <FormAlert v-if="error && !hasFieldErrors(error)" :message="toMessage(error)" />
    <FormSection :title="t('orders.general')">
      <Field v-slot="{ field, state }" name="supplier">
        <SupplierField
          :model-value="state.value"
          :error="errorOf('supplier_id', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
      <Field v-slot="{ field, state }" name="warehouse_id">
        <SelectField
          :model-value="state.value"
          :label="t('orders.warehouse')"
          :options="allWarehouseOptions"
          :error="errorOf('warehouse_id', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
      <Field v-slot="{ field, state }" name="expected_on">
        <TextField
          type="date"
          :model-value="state.value"
          :label="t('orders.expectedOn')"
          :error="errorOf('expected_on', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
      <Field v-slot="{ field, state }" name="note">
        <TextField
          :model-value="state.value"
          autocomplete="off"
          :label="t('orders.note')"
          :error="errorOf('note', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
    </FormSection>
    <Field v-slot="{ field, state }" name="lines">
      <PurchaseOrderLineFields
        :model-value="state.value"
        :ordered-on="orderedOn"
        :invalid-fields="invalidFields"
        :line-errors="lineErrors"
        :error="state.value.length === 0 ? errorOf('lines', state.meta.errors) : undefined"
        @update:model-value="field.handleChange"
      />
    </Field>
    <FormButtons :submit-label="t('orders.save')" :is-saving="isSaving" @cancel="$emit('cancel')" />
  </form>
</template>
