<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { PurchaseOrderStatus } from '@/shared/api/generated/types.gen'
import StatusBadge from '@/shared/components/status-badge.vue'

defineProps<{ status: PurchaseOrderStatus }>()

const TONES = {
  draft: 'neutral',
  pending_approval: 'warning',
  approved: 'info',
  completed: 'success',
  closed: 'neutral',
  cancelled: 'destructive',
} as const

const { t } = useI18n()
</script>

<template>
  <StatusBadge :tone="TONES[status]" :label="t(`orders.statuses.${status}`)" />
</template>
