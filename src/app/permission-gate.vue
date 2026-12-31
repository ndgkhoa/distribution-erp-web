<script setup lang="ts">
import { ShieldAlert } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import type { Permission } from '@/shared/api/generated/types.gen'
import { useCurrentUser } from '@/shared/composables/use-current-user'

defineProps<{ permission: Permission | undefined }>()

const { t } = useI18n()
const { can } = useCurrentUser()
</script>

<template>
  <slot v-if="!permission || can(permission)" />
  <div v-else class="grid justify-items-center gap-2 py-24 text-center">
    <ShieldAlert aria-hidden="true" class="size-10 text-muted-foreground" />
    <h1 class="text-xl font-semibold">{{ t('forbidden.title') }}</h1>
    <p class="max-w-md text-sm text-muted-foreground">{{ t('forbidden.detail') }}</p>
  </div>
</template>
