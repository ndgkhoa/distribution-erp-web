<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{ icon: Component; title: string; detail?: string | undefined }>()
defineSlots<{ default?: () => unknown }>()
</script>

<template>
  <div class="grid justify-items-center gap-2 px-4 py-14 text-center">
    <component :is="icon" aria-hidden="true" class="size-8 text-muted-foreground" />
    <p class="font-medium">{{ title }}</p>
    <p v-if="detail" class="max-w-md text-sm text-muted-foreground">{{ detail }}</p>
    <div class="mt-2 empty:hidden"><slot /></div>
  </div>
</template>
