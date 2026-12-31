<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import UserForm from '@/features/identity/components/user-form.vue'
import { useUpdateUser } from '@/features/identity/composables/use-update-user'
import type { CreateUserRequest, User } from '@/shared/api/generated/types.gen'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/ui/dialog'

const props = defineProps<{ user: User }>()
const emit = defineEmits<{ close: [] }>()

const { t } = useI18n()
const { mutate: updateUser, isPending, error } = useUpdateUser()

function save({ role, warehouse_ids }: CreateUserRequest): void {
  updateUser(
    { id: props.user.id, changes: { role, warehouse_ids: warehouse_ids ?? [] } },
    {
      onSuccess: () => {
        emit('close')
        toast.success(t('users.saved', { name: props.user.full_name }))
      },
    },
  )
}
</script>

<template>
  <Dialog open @update:open="$emit('close')">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('users.edit') }}</DialogTitle>
        <DialogDescription>{{ user.full_name }} · {{ user.email }}</DialogDescription>
      </DialogHeader>
      <UserForm
        :user="user"
        :is-saving="isPending"
        :error="error"
        :submit-label="t('save')"
        @save="save"
        @cancel="$emit('close')"
      />
    </DialogContent>
  </Dialog>
</template>
