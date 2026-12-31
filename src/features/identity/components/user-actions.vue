<script setup lang="ts">
import { KeyRound, Lock, LockOpen, Pencil } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import type { User } from '@/shared/api/generated/types.gen'
import RowActions from '@/shared/components/row-actions.vue'
import { DropdownMenuItem } from '@/shared/ui/dropdown-menu'

defineProps<{ user: User }>()
defineEmits<{ edit: []; resetPassword: []; changeStatus: [status: User['status']] }>()

const { t } = useI18n()
</script>

<template>
  <RowActions :name="user.full_name">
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
  </RowActions>
</template>
