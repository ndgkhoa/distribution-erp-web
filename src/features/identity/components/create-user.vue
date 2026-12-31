<script setup lang="ts">
import { UserPlus } from '@lucide/vue'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

import TemporaryPasswordDialog from '@/features/identity/components/temporary-password-dialog.vue'
import UserForm from '@/features/identity/components/user-form.vue'
import { useCreateUser } from '@/features/identity/composables/use-create-user'
import type { CreatedUser, CreateUserRequest } from '@/shared/api/generated/types.gen'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog'

const { t } = useI18n()
const { mutate, isPending, error, reset } = useCreateUser()
const isOpen = ref(false)
const createdUser = ref<CreatedUser>()

function openForm(isOpening: boolean): void {
  reset()
  isOpen.value = isOpening
}

function createUser(request: CreateUserRequest): void {
  mutate(request, {
    onSuccess: (created) => {
      isOpen.value = false
      createdUser.value = created
    },
  })
}
</script>

<template>
  <Dialog :open="isOpen" @update:open="openForm">
    <DialogTrigger as-child>
      <Button type="button">
        <UserPlus aria-hidden="true" />
        {{ t('users.create') }}
      </Button>
    </DialogTrigger>
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('users.create') }}</DialogTitle>
        <DialogDescription>{{ t('users.createHint') }}</DialogDescription>
      </DialogHeader>
      <UserForm
        :is-saving="isPending"
        :error="error"
        :submit-label="t('users.create')"
        @save="createUser"
        @cancel="isOpen = false"
      />
    </DialogContent>
  </Dialog>
  <TemporaryPasswordDialog
    v-if="createdUser"
    :user-name="createdUser.user.full_name"
    :password="createdUser.temporary_password"
    @close="createdUser = undefined"
  />
</template>
