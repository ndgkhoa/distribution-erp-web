<script setup lang="ts">
import { CircleAlert } from '@lucide/vue'

defineProps<{ message: string }>()
</script>

<template>
  <p class="flex items-center gap-1.5 text-sm text-destructive">
    <CircleAlert aria-hidden="true" class="size-4 shrink-0" />
    {{ message }}
  </p>
</template>
