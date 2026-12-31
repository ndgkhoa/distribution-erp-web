<script setup lang="ts">
import { LoaderCircle } from '@lucide/vue'
import { useForm } from '@tanstack/vue-form'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import { useChangePassword } from '@/features/identity/composables/use-change-password'
import { zChangePasswordForm } from '@/features/identity/schemas/change-password-schema'
import FormAlert from '@/shared/components/form-alert.vue'
import PasswordField from '@/shared/components/password-field.vue'
import { useFieldError } from '@/shared/composables/use-field-error'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

const emit = defineEmits<{ changed: [] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { toFieldError } = useFieldError()
const { mutate: changePassword, isPending, error } = useChangePassword()
const form = useForm({
  defaultValues: { current_password: '', new_password: '', confirmation: '' },
  validators: { onSubmit: zChangePasswordForm },
  onSubmit: ({ value: { current_password, new_password }, formApi }) => {
    changePassword(
      { current_password, new_password },
      {
        onSuccess: () => {
          formApi.reset()
          toast.success(t('account.passwordChanged'))
          emit('changed')
        },
      },
    )
  },
})
const { Field } = form
</script>

<template>
  <form class="grid max-w-sm gap-5" novalidate @submit.prevent="form.handleSubmit()">
    <FormAlert v-if="error" :message="toMessage(error)" />
    <Field name="current_password">
      <template #default="{ field, state }">
        <PasswordField
          :model-value="state.value"
          autocomplete="current-password"
          :label="t('account.currentPassword')"
          :error="toFieldError(state.meta.errors)"
          @update:model-value="field.handleChange"
          @blur="field.handleBlur"
        />
      </template>
    </Field>
    <Field name="new_password">
      <template #default="{ field, state }">
        <PasswordField
          :model-value="state.value"
          autocomplete="new-password"
          :label="t('account.newPassword')"
          :hint="t('account.newPasswordHint')"
          :error="toFieldError(state.meta.errors)"
          @update:model-value="field.handleChange"
          @blur="field.handleBlur"
        />
      </template>
    </Field>
    <Field name="confirmation">
      <template #default="{ field, state }">
        <PasswordField
          :model-value="state.value"
          autocomplete="new-password"
          :label="t('account.confirmation')"
          :error="toFieldError(state.meta.errors)"
          @update:model-value="field.handleChange"
          @blur="field.handleBlur"
        />
      </template>
    </Field>
    <Button type="submit" class="justify-self-start" :disabled="isPending">
      <LoaderCircle v-if="isPending" aria-hidden="true" class="animate-spin" />
      {{ t('account.changePassword') }}
    </Button>
  </form>
</template>
