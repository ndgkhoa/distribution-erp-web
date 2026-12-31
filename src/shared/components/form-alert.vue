<script setup lang="ts">
import { CircleAlert } from '@lucide/vue'

defineProps<{ message: string }>()
</script>

<template>
  <p
    role="alert"
    class="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
  >
    <CircleAlert aria-hidden="true" class="size-4 shrink-0" />
    {{ message }}
  </p>
</template>
