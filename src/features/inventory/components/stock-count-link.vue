<script setup lang="ts">
import type { StockCountSummary } from '@/shared/api/generated/types.gen'

defineProps<{ count: StockCountSummary }>()
</script>

<template>
  <RouterLink
    :to="`/stock/counts/${count.id}`"
    class="rounded-sm font-medium tabular-nums underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
  >
    {{ count.number }}
  </RouterLink>
</template>
