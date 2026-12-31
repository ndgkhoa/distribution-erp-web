<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { SalesOrderStatus } from '@/shared/api/generated/types.gen'
import StatusBadge from '@/shared/components/status-badge.vue'

defineProps<{ status: SalesOrderStatus }>()

const TONES = {
  draft: 'neutral',
  confirmed: 'info',
  completed: 'success',
  closed: 'neutral',
  cancelled: 'destructive',
} as const

const { t } = useI18n()
</script>

<template>
  <StatusBadge :tone="TONES[status]" :label="t(`sales.statuses.${status}`)" />
</template>
