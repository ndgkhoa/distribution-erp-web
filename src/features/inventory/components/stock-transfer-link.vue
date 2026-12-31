<script setup lang="ts">
import type { StockTransferSummary } from '@/shared/api/generated/types.gen'

defineProps<{ transfer: StockTransferSummary }>()
</script>

<template>
  <RouterLink
    :to="`/stock/transfers/${transfer.id}`"
    class="rounded-sm font-medium tabular-nums underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
  >
    {{ transfer.number }}
  </RouterLink>
</template>
