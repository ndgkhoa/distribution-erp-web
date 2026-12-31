<script setup lang="ts">
import { Ellipsis, KeyRound, Lock, LockOpen, Pencil } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import type { User } from '@/shared/api/generated/types.gen'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'

defineProps<{ user: User }>()
defineEmits<{ edit: []; resetPassword: []; changeStatus: [status: User['status']] }>()

const { t } = useI18n()
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button
        variant="ghost"
        size="icon"
        type="button"
        :aria-label="t('users.actionsFor', { name: user.full_name })"
      >
        <Ellipsis aria-hidden="true" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem @select="$emit('edit')">
        <Pencil aria-hidden="true" />
        {{ t('users.edit') }}
      </DropdownMenuItem>
      <DropdownMenuItem @select="$emit('resetPassword')">
        <KeyRound aria-hidden="true" />
        {{ t('users.resetPassword') }}
      </DropdownMenuItem>
      <DropdownMenuItem v-if="user.status === 'active'" @select="$emit('changeStatus', 'locked')">
        <Lock aria-hidden="true" />
        {{ t('users.lock') }}
      </DropdownMenuItem>
      <DropdownMenuItem v-else @select="$emit('changeStatus', 'active')">
        <LockOpen aria-hidden="true" />
        {{ t('users.unlock') }}
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
