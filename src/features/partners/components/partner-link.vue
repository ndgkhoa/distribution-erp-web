<script setup lang="ts">
import type { Partner } from '@/shared/api/generated/types.gen'

defineProps<{ partner: Partner }>()
</script>

<template>
  <RouterLink
    :to="`/partners/${partner.id}`"
    class="inline-block min-w-56 rounded-sm font-medium whitespace-normal underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
  >
    {{ partner.name }}
  </RouterLink>
</template>
