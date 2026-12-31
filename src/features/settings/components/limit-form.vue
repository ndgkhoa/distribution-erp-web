<script setup lang="ts">
import { LoaderCircle } from '@lucide/vue'
import { useForm } from '@tanstack/vue-form'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import { useCompanySettings } from '@/features/settings/composables/use-company-settings'
import type { Settings } from '@/shared/api/generated/types.gen'
import { zSettings } from '@/shared/api/generated/zod.gen'
import FormAlert from '@/shared/components/form-alert.vue'
import NumberField from '@/shared/components/number-field.vue'
import TextField from '@/shared/components/text-field.vue'
import { useFieldError } from '@/shared/composables/use-field-error'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

const props = defineProps<{ settings: Settings }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { toFieldError, toApiFieldError, hasFieldErrors } = useFieldError()
const {
  update: { mutate: updateSettings, isPending, error },
} = useCompanySettings()
const form = useForm({
  defaultValues: { ...props.settings },
  validators: { onSubmit: zSettings },
  onSubmit: ({ value }) => {
    updateSettings(value, {
      onSuccess: () => {
        toast.success(t('settings.limits.saved'))
      },
    })
  },
})
const { Field } = form
</script>

<template>
  <form
    class="grid max-w-lg gap-5 rounded-lg border bg-card p-6"
    novalidate
    @submit.prevent="form.handleSubmit()"
  >
    <FormAlert v-if="error && !hasFieldErrors(error)" :message="toMessage(error)" />
    <Field name="company_name">
      <template #default="{ field, state }">
        <TextField
          :model-value="state.value"
          autocomplete="off"
          :label="t('settings.limits.companyName')"
          :error="toFieldError(state.meta.errors) ?? toApiFieldError(error, 'company_name')"
          @update:model-value="field.handleChange"
        />
      </template>
    </Field>
    <Field name="company_address">
      <template #default="{ field, state }">
        <TextField
          :model-value="state.value"
          autocomplete="off"
          :label="t('settings.limits.companyAddress')"
          :error="toFieldError(state.meta.errors) ?? toApiFieldError(error, 'company_address')"
          @update:model-value="field.handleChange"
        />
      </template>
    </Field>
    <Field name="company_tax_code">
      <template #default="{ field, state }">
        <TextField
          :model-value="state.value"
          autocomplete="off"
          :label="t('settings.limits.companyTaxCode')"
          :error="toFieldError(state.meta.errors) ?? toApiFieldError(error, 'company_tax_code')"
          @update:model-value="field.handleChange"
        />
      </template>
    </Field>
    <Field name="approval_threshold">
      <template #default="{ field, state }">
        <NumberField
          :model-value="state.value"
          suffix="đ"
          :label="t('settings.limits.approvalThreshold')"
          :hint="t('settings.limits.approvalThresholdHint')"
          :error="toFieldError(state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </template>
    </Field>
    <Field name="discount_limit_percent">
      <template #default="{ field, state }">
        <NumberField
          :model-value="state.value"
          suffix="%"
          :label="t('settings.limits.discountLimit')"
          :hint="t('settings.limits.discountLimitHint')"
          :error="toFieldError(state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </template>
    </Field>
    <Button type="submit" class="justify-self-start" :disabled="isPending">
      <LoaderCircle v-if="isPending" aria-hidden="true" class="animate-spin" />
      {{ t('save') }}
    </Button>
  </form>
</template>
