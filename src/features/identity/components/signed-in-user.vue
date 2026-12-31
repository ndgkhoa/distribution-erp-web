<script setup lang="ts">
import { ChevronDown, LogOut, UserRound } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { useSignOut } from '@/features/identity/composables/use-sign-out'
import type { Me } from '@/shared/api/generated/types.gen'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Avatar, AvatarFallback } from '@/shared/ui/avatar'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'

const props = defineProps<{ user: Me }>()
const emit = defineEmits<{ signedOut: [] }>()
defineSlots<{ extraItems?: () => unknown }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { mutate: signOut, isPending, error } = useSignOut()
const initials = computed(() => {
  const words = props.user.full_name.split(' ')
  return words
    .slice(-2)
    .map((word) => word.charAt(0))
    .join('')
})

function leave(): void {
  signOut(undefined, {
    onSuccess: () => {
      emit('signedOut')
    },
  })
}
</script>

<template>
  <p v-if="error" role="alert" class="text-sm text-destructive">{{ toMessage(error) }}</p>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button variant="ghost" type="button" class="h-10 gap-2 px-2" :disabled="isPending">
        <Avatar aria-hidden="true" class="size-8">
          <AvatarFallback class="bg-primary text-xs font-semibold text-primary-foreground">
            {{ initials }}
          </AvatarFallback>
        </Avatar>
        <span class="sr-only text-left leading-tight sm:not-sr-only sm:grid">
          <span>{{ user.full_name }}</span>
          <span class="text-xs font-normal text-muted-foreground">{{ t(`roles.${user.role}`) }}</span>
        </span>
        <ChevronDown aria-hidden="true" class="hidden text-muted-foreground sm:block" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="min-w-56">
      <DropdownMenuLabel class="grid gap-0.5">
        <span>{{ user.full_name }}</span>
        <span class="text-xs font-normal text-muted-foreground">{{ user.email }}</span>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem as-child>
        <RouterLink to="/account">
          <UserRound aria-hidden="true" />
          {{ t('account.title') }}
        </RouterLink>
      </DropdownMenuItem>
      <slot name="extraItems" />
      <DropdownMenuSeparator />
      <DropdownMenuItem @select="leave">
        <LogOut aria-hidden="true" />
        {{ t('signOut') }}
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
