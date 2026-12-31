<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { useI18n } from 'vue-i18n'

import DeliveryAddressField from '@/features/sales/components/delivery-address-field.vue'
import { useAvailableStock } from '@/features/sales/composables/use-available-stock'
import {
  toFirstAddress,
  toOrderFormValues,
  toOrderRequest,
  zSalesOrderForm,
} from '@/features/sales/schemas/sales-order-form-schema'
import type { Product, SalesOrder, SalesOrderRequest } from '@/shared/api/generated/types.gen'
import FormAlert from '@/shared/components/form-alert.vue'
import FormButtons from '@/shared/components/form-buttons.vue'
import FormSection from '@/shared/components/form-section.vue'
import LeaveGuard from '@/shared/components/leave-guard.vue'
import OrderLineFields from '@/shared/components/order-line-fields.vue'
import PartnerField from '@/shared/components/partner-field.vue'
import SelectField from '@/shared/components/select-field.vue'
import TextField from '@/shared/components/text-field.vue'
import { useFieldError } from '@/shared/composables/use-field-error'
import { useOrderLineErrors } from '@/shared/composables/use-order-line-errors'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { useWarehouseOptions } from '@/shared/composables/use-warehouse-options'
import { validateForm } from '@/shared/lib/validate-form'
import { toLocalDate } from '#kernel/local-date.ts'

const props = defineProps<{
  order?: SalesOrder | undefined
  isSaving: boolean
  isSaved: boolean
  error: unknown
}>()
const emit = defineEmits<{ save: [request: SalesOrderRequest]; cancel: [] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { toFieldError, toApiFieldError, hasFieldErrors } = useFieldError()
const { allWarehouseOptions } = useWarehouseOptions()
const form = useForm({
  defaultValues: toOrderFormValues(props.order),
  validators: { onSubmit: validateForm(zSalesOrderForm) },
  onSubmit: ({ value }) => {
    emit('save', toOrderRequest(value))
  },
})
const { Field } = form
const orderedOn = props.order?.ordered_on ?? toLocalDate(new Date())
const values = form.useSelector((state) => state.values)
const isDirty = form.useSelector((state) => state.isDirty)
const wasSubmitted = form.useSelector(({ submissionAttempts }) => submissionAttempts > 0)
const available = useAvailableStock(
  () => values.value.warehouse_id,
  () => values.value.lines.map(({ product_id }) => product_id),
)
const { invalidFields, lineErrors } = useOrderLineErrors({
  schema: zSalesOrderForm,
  values,
  wasSubmitted,
  error: () => props.error,
})

function priceOf({ sale_price }: Product): number {
  return sale_price
}

function errorOf(name: string, errors: readonly unknown[]): string | undefined {
  return toFieldError(errors) ?? toApiFieldError(props.error, name)
}
</script>

<template>
  <form class="grid grid-cols-1 gap-4" novalidate @submit.prevent="form.handleSubmit()">
    <LeaveGuard :has-unsaved-input="isDirty && !isSaved" />
    <FormAlert v-if="error && !hasFieldErrors(error)" :message="toMessage(error)" />
    <FormSection :title="t('orders.general')">
      <Field v-slot="{ field, state }" name="customer">
        <PartnerField
          role="customer"
          :model-value="state.value"
          :error="errorOf('customer_id', state.meta.errors)"
          @update:model-value="field.handleChange"
          @pick="form.setFieldValue('delivery_address', toFirstAddress($event))"
        />
      </Field>
      <Field v-slot="{ field, state }" name="warehouse_id">
        <SelectField
          :model-value="state.value"
          :label="t('sales.warehouse')"
          :options="allWarehouseOptions"
          :error="errorOf('warehouse_id', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
      <Field v-slot="{ field, state }" name="delivery_address">
        <DeliveryAddressField
          :model-value="state.value"
          :customer-id="values.customer?.id"
          :error="errorOf('delivery_address', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
      <Field v-slot="{ field, state }" name="expected_on">
        <TextField
          type="date"
          :model-value="state.value"
          :label="t('sales.expectedOn')"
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
      <OrderLineFields
        :model-value="state.value"
        :ordered-on="orderedOn"
        :invalid-fields="invalidFields"
        :line-errors="lineErrors"
        :price-of="priceOf"
        has-fixed-price
        :available="available"
        :error="state.value.length === 0 ? errorOf('lines', state.meta.errors) : undefined"
        @update:model-value="field.handleChange"
      />
    </Field>
    <FormButtons :submit-label="t('orders.save')" :is-saving="isSaving" @cancel="$emit('cancel')" />
  </form>
</template>
