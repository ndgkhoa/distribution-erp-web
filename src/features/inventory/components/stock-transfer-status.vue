<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { StockTransferStatus } from '@/shared/api/generated/types.gen'
import StatusBadge from '@/shared/components/status-badge.vue'

defineProps<{ status: StockTransferStatus }>()

const TONES = { draft: 'neutral', in_transit: 'info', received: 'success', cancelled: 'destructive' } as const

const { t } = useI18n()
</script>

<template>
  <StatusBadge :tone="TONES[status]" :label="t(`transfers.statuses.${status}`)" />
</template>
