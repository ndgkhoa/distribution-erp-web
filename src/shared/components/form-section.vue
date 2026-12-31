<script setup lang="ts">
import { useId } from 'vue'

defineProps<{ title: string; description?: string }>()
defineSlots<{ default: () => unknown }>()

const titleId = useId()
</script>

<template>
  <section :aria-labelledby="titleId" class="@container grid gap-5 rounded-lg border bg-card p-4 md:p-6">
    <div class="grid gap-1">
      <h2 :id="titleId" class="text-base font-semibold">{{ title }}</h2>
      <p v-if="description" class="text-sm text-muted-foreground">{{ description }}</p>
    </div>
    <div class="grid grid-cols-1 items-start gap-5 @lg:grid-cols-2"><slot /></div>
  </section>
</template>
