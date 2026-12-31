<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { useI18n } from 'vue-i18n'

import { useSignIn } from '@/features/identity/composables/use-sign-in'
import { zCreateSessionRequest } from '@/shared/api/generated/zod.gen'
import TextField from '@/shared/components/text-field.vue'
import { useFieldError } from '@/shared/composables/use-field-error'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

const emit = defineEmits<{ signedIn: [] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { toFieldError } = useFieldError()
const { mutate: signIn, isPending, error } = useSignIn()
const form = useForm({
  defaultValues: { email: '', password: '' },
  validators: { onSubmit: zCreateSessionRequest },
  onSubmit: ({ value }) => {
    signIn(value, {
      onSuccess: () => {
        emit('signedIn')
      },
    })
  },
})
const { Field } = form
</script>

<template>
  <form class="grid gap-4" novalidate @submit.prevent="form.handleSubmit()">
    <Field name="email">
      <template #default="{ field, state }">
        <TextField
          :model-value="state.value"
          type="email"
          autocomplete="username"
          :label="t('signIn.email')"
          :error="toFieldError(state.meta.errors)"
          @update:model-value="field.handleChange"
          @blur="field.handleBlur"
        />
      </template>
    </Field>
    <Field name="password">
      <template #default="{ field, state }">
        <TextField
          :model-value="state.value"
          type="password"
          autocomplete="current-password"
          :label="t('signIn.password')"
          :error="toFieldError(state.meta.errors)"
          @update:model-value="field.handleChange"
          @blur="field.handleBlur"
        />
      </template>
    </Field>
    <p v-if="error" role="alert" class="text-sm text-destructive">{{ toMessage(error) }}</p>
    <Button type="submit" :disabled="isPending">{{ t('signIn.submit') }}</Button>
  </form>
</template>
