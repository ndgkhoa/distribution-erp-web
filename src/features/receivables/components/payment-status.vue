<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { PaymentStatus } from '@/shared/api/generated/types.gen'
import StatusBadge from '@/shared/components/status-badge.vue'

defineProps<{ status: PaymentStatus }>()

const TONES = { posted: 'success', cancelled: 'destructive' } as const

const { t } = useI18n()
</script>

<template>
  <StatusBadge :tone="TONES[status]" :label="t(`payments.statuses.${status}`)" />
</template>
