<script setup lang="ts">
import type { StockCountSummary } from '@/shared/api/generated/types.gen'
import { useLocalDate } from '@/shared/composables/use-local-date'

defineProps<{ count: StockCountSummary }>()

const { formatDateTime } = useLocalDate()
</script>

<template>
  <span class="grid">
    <span>{{ count.created_by.name }}</span>
    <span class="text-xs text-muted-foreground tabular-nums">{{ formatDateTime(count.created_at) }}</span>
  </span>
</template>
