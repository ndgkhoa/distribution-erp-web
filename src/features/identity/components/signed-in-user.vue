<script setup lang="ts">
import { LogOut } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import { useSignOut } from '@/features/identity/composables/use-sign-out'
import type { Me } from '@/shared/api/generated/types.gen'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

defineProps<{ user: Me }>()
const emit = defineEmits<{ signedOut: [] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { mutate: signOut, isPending, error } = useSignOut()

function leave(): void {
  signOut(undefined, {
    onSuccess: () => {
      emit('signedOut')
    },
  })
}
</script>

<template>
  <div class="flex items-center gap-3">
    <p v-if="error" role="alert" class="text-sm text-destructive">{{ toMessage(error) }}</p>
    <div class="text-right text-sm leading-tight">
      <p class="font-medium">{{ user.full_name }}</p>
      <p class="text-muted-foreground">{{ t(`roles.${user.role}`) }}</p>
    </div>
    <Button variant="outline" size="sm" type="button" :disabled="isPending" @click="leave">
      <LogOut aria-hidden="true" />
      {{ t('signOut') }}
    </Button>
  </div>
</template>
