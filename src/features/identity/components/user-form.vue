<script setup lang="ts">
import { LoaderCircle } from '@lucide/vue'
import { useForm } from '@tanstack/vue-form'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { useUpdateUser } from '@/features/identity/composables/use-update-user'
import { needsWarehouses, zUserForm } from '@/features/identity/schemas/user-schema'
import type { User, WarehouseSummary } from '@/shared/api/generated/types.gen'
import { zRole } from '@/shared/api/generated/zod.gen'
import CheckboxGroup from '@/shared/components/checkbox-group.vue'
import FormAlert from '@/shared/components/form-alert.vue'
import SelectField from '@/shared/components/select-field.vue'
import { useFieldError } from '@/shared/composables/use-field-error'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

const props = defineProps<{ user: User; warehouses: readonly WarehouseSummary[] }>()
const emit = defineEmits<{ saved: [user: User]; cancel: [] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { toFieldError } = useFieldError()
const { mutate: updateUser, isPending, error } = useUpdateUser()
const roleOptions = computed(() => zRole.options.map((role) => ({ value: role, label: t(`roles.${role}`) })))
const warehouseOptions = computed(() => props.warehouses.map(({ id, name }) => ({ value: id, label: name })))
const form = useForm({
  defaultValues: { role: props.user.role, warehouse_ids: props.user.warehouses.map(({ id }) => id) },
  validators: { onSubmit: zUserForm },
  onSubmit: ({ value }) => {
    updateUser(
      { id: props.user.id, changes: value },
      {
        onSuccess: (user) => {
          emit('saved', user)
        },
      },
    )
  },
})
const role = form.useSelector((state) => state.values.role)
const { Field } = form
</script>

<template>
  <form class="grid gap-5" novalidate @submit.prevent="form.handleSubmit()">
    <FormAlert v-if="error" :message="toMessage(error)" />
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
      <Button type="submit" :disabled="isPending">
        <LoaderCircle v-if="isPending" aria-hidden="true" class="animate-spin" />
        {{ t('save') }}
      </Button>
    </div>
  </form>
</template>
