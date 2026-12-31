<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { GoodsReceiptStatus } from '@/shared/api/generated/types.gen'
import StatusBadge from '@/shared/components/status-badge.vue'

defineProps<{ status: GoodsReceiptStatus }>()

const TONES = { draft: 'neutral', posted: 'success', cancelled: 'destructive' } as const

const { t } = useI18n()
</script>

<template>
  <StatusBadge :tone="TONES[status]" :label="t(`receipts.statuses.${status}`)" />
</template>
