<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import { useApiStatus } from '@/features/system/composables/use-api-status'

const DOT_COLORS = { checking: 'bg-muted-foreground', online: 'bg-success', offline: 'bg-destructive' }

const { t } = useI18n()
const { status } = useApiStatus()
</script>

<template>
  <p role="status" class="flex items-center gap-2 text-sm">
    <span aria-hidden="true" class="size-2 rounded-full" :class="DOT_COLORS[status]" />
    {{ t(`apiStatus.${status}`) }}
  </p>
</template>
