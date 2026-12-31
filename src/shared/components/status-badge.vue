<script setup lang="ts">
import { Badge } from '@/shared/ui/badge'

defineProps<{ tone: keyof typeof DOT_CLASSES; label: string }>()

const DOT_CLASSES = {
  success: 'bg-success',
  warning: 'bg-warning',
  destructive: 'bg-destructive',
  info: 'bg-primary',
  neutral: 'bg-muted-foreground',
} as const
</script>

<template>
  <Badge variant="outline" class="gap-1.5 bg-card font-normal">
    <span aria-hidden="true" class="size-2 rounded-full" :class="DOT_CLASSES[tone]" />
    {{ label }}
  </Badge>
</template>
