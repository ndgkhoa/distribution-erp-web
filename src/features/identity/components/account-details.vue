<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { Me } from '@/shared/api/generated/types.gen'

defineProps<{ user: Me }>()

const { t } = useI18n()
</script>

<template>
  <dl class="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[8rem_1fr]">
    <dt class="text-muted-foreground">{{ t('account.fullName') }}</dt>
    <dd>{{ user.full_name }}</dd>
    <dt class="text-muted-foreground">{{ t('signIn.email') }}</dt>
    <dd>{{ user.email }}</dd>
    <dt class="text-muted-foreground">{{ t('account.role') }}</dt>
    <dd>{{ t(`roles.${user.role}`) }}</dd>
    <dt class="text-muted-foreground">{{ t('account.warehouses') }}</dt>
    <dd>{{ user.warehouses.map(({ name }) => name).join(', ') }}</dd>
  </dl>
  <p class="text-sm text-muted-foreground">{{ t('account.managedBy') }}</p>
</template>
