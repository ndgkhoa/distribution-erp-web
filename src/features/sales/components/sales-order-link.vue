<script setup lang="ts">
import type { SalesOrderSummary } from '@/shared/api/generated/types.gen'
import { useLocalDate } from '@/shared/composables/use-local-date'

defineProps<{ order: SalesOrderSummary }>()

const { formatDate } = useLocalDate()
</script>

<template>
  <span class="grid">
    <RouterLink
      :to="`/sales-orders/${order.id}`"
      class="justify-self-start rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {{ order.number }}
    </RouterLink>
    <span class="text-xs text-muted-foreground tabular-nums">{{ formatDate(order.ordered_on) }}</span>
  </span>
</template>
