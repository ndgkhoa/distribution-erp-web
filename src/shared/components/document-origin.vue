<script setup lang="ts">
import type { NamedReference } from '@/shared/api/generated/types.gen'
import { useLocalDate } from '@/shared/composables/use-local-date'

defineProps<{ actor: NamedReference; at: string }>()

const { formatDateTime } = useLocalDate()
</script>

<template>
  <span class="grid">
    <span>{{ actor.name }}</span>
    <span class="text-xs text-muted-foreground tabular-nums">{{ formatDateTime(at) }}</span>
  </span>
</template>
