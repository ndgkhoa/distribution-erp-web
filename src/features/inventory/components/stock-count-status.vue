<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { StockCountStatus } from '@/shared/api/generated/types.gen'
import StatusBadge from '@/shared/components/status-badge.vue'

defineProps<{ status: StockCountStatus }>()

const TONES = {
  draft: 'neutral',
  pending_approval: 'warning',
  posted: 'success',
  cancelled: 'destructive',
} as const

const { t } = useI18n()
</script>

<template>
  <StatusBadge :tone="TONES[status]" :label="t(`counts.statuses.${status}`)" />
</template>
