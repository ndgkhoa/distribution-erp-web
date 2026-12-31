<script setup lang="ts">
import { ShieldAlert } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Permission } from '@/shared/api/generated/types.gen'
import { useCurrentUser } from '@/shared/composables/use-current-user'

const props = defineProps<{ permission: Permission | readonly Permission[] | undefined }>()

const { t } = useI18n()
const { can } = useCurrentUser()
const isAllowed = computed(() => !props.permission || [props.permission].flat().some(can))
</script>

<template>
  <slot v-if="isAllowed" />
  <div v-else class="grid justify-items-center gap-2 py-24 text-center">
    <ShieldAlert aria-hidden="true" class="size-10 text-muted-foreground" />
    <h1 class="text-xl font-semibold">{{ t('forbidden.title') }}</h1>
    <p class="max-w-md text-sm text-muted-foreground">{{ t('forbidden.detail') }}</p>
  </div>
</template>
