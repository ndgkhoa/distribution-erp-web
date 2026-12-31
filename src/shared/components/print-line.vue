<script setup lang="ts">
defineProps<{ label: string; text?: string | null }>()
</script>

<template>
  <p class="flex items-baseline gap-1">
    <span class="shrink-0">{{ label }}</span>
    <span class="min-h-5 flex-1 border-b border-dotted border-black">{{ text }}</span>
  </p>
</template>
