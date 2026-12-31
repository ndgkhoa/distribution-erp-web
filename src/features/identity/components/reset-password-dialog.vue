<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import TemporaryPasswordDialog from '@/features/identity/components/temporary-password-dialog.vue'
import { useResetPassword } from '@/features/identity/composables/use-reset-password'
import type { User } from '@/shared/api/generated/types.gen'
import ConfirmDialog from '@/shared/components/confirm-dialog.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'

const props = defineProps<{ user: User }>()
const emit = defineEmits<{ close: [] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { mutate, data: password } = useResetPassword()
const isConfirmed = ref(false)

function resetPassword(): void {
  isConfirmed.value = true
  mutate(props.user.id, {
    onError: (error) => {
      emit('close')
      toast.error(toMessage(error))
    },
  })
}

function closeUnlessConfirmed(): void {
  if (!isConfirmed.value) emit('close')
}
</script>

<template>
  <TemporaryPasswordDialog
    v-if="password"
    :user-name="user.full_name"
    :password="password"
    @close="$emit('close')"
  />
  <ConfirmDialog
    v-else
    :open="!isConfirmed"
    :title="t('users.resetPasswordTitle', { name: user.full_name })"
    :description="t('users.resetPasswordEffect')"
    :confirm-label="t('users.resetPassword')"
    @confirm="resetPassword"
    @update:open="closeUnlessConfirmed"
  />
</template>
