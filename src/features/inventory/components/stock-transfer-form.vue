<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import StockTransferLineFields from '@/features/inventory/components/stock-transfer-line-fields.vue'
import {
  toTransferFormValues,
  toTransferRequest,
  zStockTransferForm,
} from '@/features/inventory/schemas/stock-transfer-form-schema'
import type { StockTransfer, StockTransferRequest } from '@/shared/api/generated/types.gen'
import FormAlert from '@/shared/components/form-alert.vue'
import FormButtons from '@/shared/components/form-buttons.vue'
import FormSection from '@/shared/components/form-section.vue'
import SelectField from '@/shared/components/select-field.vue'
import TextField from '@/shared/components/text-field.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { useFieldError } from '@/shared/composables/use-field-error'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { useWarehouseOptions } from '@/shared/composables/use-warehouse-options'
import { validateForm } from '@/shared/lib/validate-form'

const props = defineProps<{ transfer?: StockTransfer | undefined; isSaving: boolean; error: unknown }>()
const emit = defineEmits<{ save: [request: StockTransferRequest]; cancel: [] }>()

const { t } = useI18n()
const { user } = useCurrentUser()
const { toMessage } = useProblemMessage()
const { toFieldError, toApiFieldError, hasFieldErrors } = useFieldError()
const { warehouseOptions, allWarehouseOptions } = useWarehouseOptions()
const form = useForm({
  defaultValues: toTransferFormValues(props.transfer, user.value?.warehouses[0]?.id ?? ''),
  validators: { onSubmit: validateForm(zStockTransferForm) },
  onSubmit: ({ value }) => {
    emit('save', toTransferRequest(value))
  },
})
const { Field } = form
const sourceId = form.useSelector(({ values }) => values.from_warehouse_id)
const wasSubmitted = form.useSelector(({ submissionAttempts }) => submissionAttempts > 0)
const values = form.useSelector((state) => state.values)
const destinations = computed(() => allWarehouseOptions.value.filter(({ value }) => value !== sourceId.value))
const invalidLines = computed(() => {
  if (!wasSubmitted.value) return new Set<number>()
  const issues = zStockTransferForm.safeParse(values.value).error?.issues ?? []
  return new Set(issues.flatMap(({ path }) => (typeof path[1] === 'number' ? [path[1]] : [])))
})

function errorOf(name: string, errors: readonly unknown[]): string | undefined {
  return toFieldError(errors) ?? toApiFieldError(props.error, name)
}

function changeSource(id: string): void {
  form.setFieldValue('from_warehouse_id', id)
  form.setFieldValue('lines', [])
  if (form.state.values.to_warehouse_id === id) form.setFieldValue('to_warehouse_id', '')
}
</script>

<template>
  <form class="grid grid-cols-1 gap-4" novalidate @submit.prevent="form.handleSubmit()">
    <FormAlert v-if="error && !hasFieldErrors(error)" :message="toMessage(error)" />
    <FormSection :title="t('transfers.route')">
      <Field v-slot="{ state }" name="from_warehouse_id">
        <SelectField
          :model-value="state.value"
          :label="t('transfers.from')"
          :options="warehouseOptions"
          :error="errorOf('from_warehouse_id', state.meta.errors)"
          @update:model-value="changeSource"
        />
      </Field>
      <Field v-slot="{ field, state }" name="to_warehouse_id">
        <SelectField
          :model-value="state.value"
          :label="t('transfers.to')"
          :options="destinations"
          :error="errorOf('to_warehouse_id', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
      <Field v-slot="{ field, state }" name="note">
        <TextField
          class="@lg:col-span-2"
          :model-value="state.value"
          autocomplete="off"
          :label="t('transfers.note')"
          :error="errorOf('note', state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
    </FormSection>
    <Field v-if="sourceId" v-slot="{ field, state }" name="lines">
      <StockTransferLineFields
        :model-value="state.value"
        :warehouse-id="sourceId"
        :invalid-lines="invalidLines"
        :error="state.value.length === 0 ? errorOf('lines', state.meta.errors) : undefined"
        @update:model-value="field.handleChange"
      />
    </Field>
    <FormButtons :submit-label="t('transfers.save')" :is-saving="isSaving" @cancel="$emit('cancel')" />
  </form>
</template>
