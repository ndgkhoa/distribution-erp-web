<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { StockLine } from '@/shared/api/generated/types.gen'
import StatusBadge from '@/shared/components/status-badge.vue'

const props = defineProps<{ line: StockLine }>()

const { t } = useI18n()
const level = computed(() => {
  if (props.line.on_hand === 0) return { tone: 'destructive', label: t('stock.levels.out') } as const
  if (props.line.is_low) return { tone: 'warning', label: t('stock.levels.low') } as const
  return { tone: 'success', label: t('stock.levels.enough') } as const
})
</script>

<template>
  <StatusBadge :tone="level.tone" :label="level.label" />
</template>
