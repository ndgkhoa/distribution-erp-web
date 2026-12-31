<script setup lang="ts">
import { useMoney } from '@/shared/composables/use-money'

defineProps<{ label: string; amount: number }>()

const { formatMoney } = useMoney()
</script>

<template>
  <p>
    <span class="text-muted-foreground">{{ label }}</span>
    {{ ' ' }}
    <span class="font-semibold">{{ formatMoney(amount) }}</span>
  </p>
</template>
