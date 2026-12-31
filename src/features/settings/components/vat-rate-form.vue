<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { useI18n } from 'vue-i18n'

import { zVatRateForm } from '@/features/settings/schemas/vat-rate-schema'
import type { AddVatRateRequest, VatRate } from '@/shared/api/generated/types.gen'
import FormAlert from '@/shared/components/form-alert.vue'
import FormButtons from '@/shared/components/form-buttons.vue'
import NumberField from '@/shared/components/number-field.vue'
import TextField from '@/shared/components/text-field.vue'
import { useFieldError } from '@/shared/composables/use-field-error'
import { useProblemMessage } from '@/shared/composables/use-problem-message'

const props = defineProps<{ rate?: VatRate | undefined; isSaving: boolean; error: unknown }>()
const emit = defineEmits<{ save: [rate: AddVatRateRequest]; cancel: [] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { toFieldError, toApiFieldError, hasFieldErrors } = useFieldError()
const form = useForm({
  defaultValues: {
    percent: props.rate?.percent ?? 10,
    valid_from: props.rate?.valid_from ?? '',
    valid_to: props.rate?.valid_to ?? '',
  },
  validators: { onSubmit: zVatRateForm },
  onSubmit: ({ value }) => {
    emit('save', { ...value, valid_to: value.valid_to || null })
  },
})
const { Field } = form
</script>

<template>
  <form class="grid gap-5" novalidate @submit.prevent="form.handleSubmit()">
    <FormAlert v-if="error && !hasFieldErrors(error)" :message="toMessage(error)" />
    <template v-if="!rate">
      <Field name="percent">
        <template #default="{ field, state }">
          <NumberField
            :model-value="state.value"
            suffix="%"
            :label="t('settings.vat.percent')"
            :error="toFieldError(state.meta.errors)"
            @update:model-value="field.handleChange"
          />
        </template>
      </Field>
      <Field name="valid_from">
        <template #default="{ field, state }">
          <TextField
            :model-value="state.value"
            type="date"
            :label="t('settings.vat.validFrom')"
            :error="toFieldError(state.meta.errors) ?? toApiFieldError(error, 'valid_from')"
            @update:model-value="field.handleChange"
          />
        </template>
      </Field>
    </template>
    <Field name="valid_to">
      <template #default="{ field, state }">
        <TextField
          :model-value="state.value"
          type="date"
          :label="t('settings.vat.validTo')"
          :hint="t('settings.vat.validToHint')"
          :error="toFieldError(state.meta.errors) ?? toApiFieldError(error, 'valid_to')"
          @update:model-value="field.handleChange"
        />
      </template>
    </Field>
    <FormButtons :submit-label="t('save')" :is-saving="isSaving" @cancel="$emit('cancel')" />
  </form>
</template>
