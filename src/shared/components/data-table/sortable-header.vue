<script setup lang="ts">
import { ArrowDown, ArrowUp, ChevronsUpDown } from '@lucide/vue'

defineProps<{ direction: false | 'asc' | 'desc' }>()
defineEmits<{ sort: [] }>()
defineSlots<{ default: () => unknown }>()
</script>

<template>
  <button
    type="button"
    class="-mx-2 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
    @click="$emit('sort')"
  >
    <slot />
    <ArrowUp v-if="direction === 'asc'" aria-hidden="true" class="size-3.5" />
    <ArrowDown v-else-if="direction === 'desc'" aria-hidden="true" class="size-3.5" />
    <ChevronsUpDown v-else aria-hidden="true" class="size-3.5 text-muted-foreground" />
  </button>
</template>
