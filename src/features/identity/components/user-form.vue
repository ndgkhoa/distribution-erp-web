<script setup lang="ts">
import { LoaderCircle } from '@lucide/vue'
import { useForm } from '@tanstack/vue-form'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { needsWarehouses, zUserForm } from '@/features/identity/schemas/user-schema'
import type { CreateUserRequest, User } from '@/shared/api/generated/types.gen'
import { zRole } from '@/shared/api/generated/zod.gen'
import CheckboxGroup from '@/shared/components/checkbox-group.vue'
import FormAlert from '@/shared/components/form-alert.vue'
import SelectField from '@/shared/components/select-field.vue'
import TextField from '@/shared/components/text-field.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { useFieldError } from '@/shared/composables/use-field-error'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

const props = defineProps<{ user?: User; isSaving: boolean; error: unknown; submitLabel: string }>()
const emit = defineEmits<{ save: [request: CreateUserRequest]; cancel: [] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { toFieldError, toApiFieldError, hasFieldErrors } = useFieldError()
const { user: currentUser } = useCurrentUser()
const roleOptions = computed(() => zRole.options.map((role) => ({ value: role, label: t(`roles.${role}`) })))
const warehouseOptions = computed(() =>
  (currentUser.value?.warehouses ?? []).map(({ id, name }) => ({ value: id, label: name })),
)
const form = useForm({
  defaultValues: {
    full_name: props.user?.full_name ?? '',
    email: props.user?.email ?? '',
    role: props.user?.role ?? zRole.enum.sales,
    warehouse_ids: props.user?.warehouses.map(({ id }) => id) ?? [],
  },
  validators: { onSubmit: zUserForm },
  onSubmit: ({ value }) => {
    emit('save', value)
  },
})
const role = form.useSelector((state) => state.values.role)
const { Field } = form
</script>

<template>
  <form class="grid gap-5" novalidate @submit.prevent="form.handleSubmit()">
    <FormAlert v-if="error && !hasFieldErrors(error)" :message="toMessage(error)" />
    <template v-if="!user">
      <Field name="full_name">
        <template #default="{ field, state }">
          <TextField
            :model-value="state.value"
            autocomplete="off"
            :label="t('account.fullName')"
            :error="toFieldError(state.meta.errors) ?? toApiFieldError(error, 'full_name')"
            @update:model-value="field.handleChange"
          />
        </template>
      </Field>
      <Field name="email">
        <template #default="{ field, state }">
          <TextField
            :model-value="state.value"
            type="email"
            autocomplete="off"
            :label="t('signIn.email')"
            :error="toFieldError(state.meta.errors) ?? toApiFieldError(error, 'email')"
            @update:model-value="field.handleChange"
          />
        </template>
      </Field>
    </template>
    <Field name="role">
      <template #default="{ field, state }">
        <SelectField
          :model-value="state.value"
          :label="t('account.role')"
          :options="roleOptions"
          :error="toFieldError(state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </template>
    </Field>
    <Field v-if="needsWarehouses(role)" name="warehouse_ids">
      <template #default="{ field, state }">
        <CheckboxGroup
          :model-value="state.value"
          :label="t('account.warehouses')"
          :options="warehouseOptions"
          :error="toFieldError(state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </template>
    </Field>
    <div class="flex justify-end gap-2">
      <Button variant="outline" type="button" @click="$emit('cancel')">{{ t('cancel') }}</Button>
      <Button type="submit" :disabled="isSaving">
        <LoaderCircle v-if="isSaving" aria-hidden="true" class="animate-spin" />
        {{ submitLabel }}
      </Button>
    </div>
  </form>
</template>
