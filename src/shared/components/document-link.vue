<script setup lang="ts">
defineProps<{ to: string; number: string }>()
</script>

<template>
  <RouterLink
    :to="to"
    class="justify-self-start rounded-sm font-medium tabular-nums underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
  >
    {{ number }}
  </RouterLink>
</template>
