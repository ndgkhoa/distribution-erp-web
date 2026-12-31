<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { useI18n } from 'vue-i18n'

import type { Reference } from '@/features/settings/composables/use-reference-list'
import { zReferenceForm } from '@/features/settings/schemas/reference-schema'
import type { CreateWarehouseRequest } from '@/shared/api/generated/types.gen'
import { zCreateWarehouseRequest } from '@/shared/api/generated/zod.gen'
import FormAlert from '@/shared/components/form-alert.vue'
import FormButtons from '@/shared/components/form-buttons.vue'
import TextField from '@/shared/components/text-field.vue'
import { useFieldError } from '@/shared/composables/use-field-error'
import { useProblemMessage } from '@/shared/composables/use-problem-message'

const props = defineProps<{
  record?: Reference | undefined
  needsCode: boolean
  isSaving: boolean
  error: unknown
}>()
const emit = defineEmits<{ save: [request: CreateWarehouseRequest]; cancel: [] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { toFieldError, toApiFieldError, hasFieldErrors } = useFieldError()
const form = useForm({
  defaultValues: { code: props.record?.code ?? '', name: props.record?.name ?? '' },
  validators: { onSubmit: props.needsCode ? zCreateWarehouseRequest : zReferenceForm },
  onSubmit: ({ value }) => {
    emit('save', value)
  },
})
const { Field } = form
</script>

<template>
  <form class="grid gap-5" novalidate @submit.prevent="form.handleSubmit()">
    <FormAlert v-if="error && !hasFieldErrors(error)" :message="toMessage(error)" />
    <Field v-if="needsCode && !record" name="code">
      <template #default="{ field, state }">
        <TextField
          :model-value="state.value"
          autocomplete="off"
          :label="t('settings.code')"
          :hint="t('settings.codeHint')"
          :error="toFieldError(state.meta.errors) ?? toApiFieldError(error, 'code')"
          @update:model-value="field.handleChange($event.toUpperCase())"
        />
      </template>
    </Field>
    <Field name="name">
      <template #default="{ field, state }">
        <TextField
          :model-value="state.value"
          autocomplete="off"
          :label="t('settings.name')"
          :error="toFieldError(state.meta.errors) ?? toApiFieldError(error, 'name')"
          @update:model-value="field.handleChange"
        />
      </template>
    </Field>
    <FormButtons :submit-label="t('save')" :is-saving="isSaving" @cancel="$emit('cancel')" />
  </form>
</template>
