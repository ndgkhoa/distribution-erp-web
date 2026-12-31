<script setup lang="ts">
import { useId } from 'vue'

import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'

defineProps<{ label: string; date: string | undefined }>()
const emit = defineEmits<{ select: [date: string | undefined] }>()

const id = useId()

function select(event: Event): void {
  if (event.target instanceof HTMLInputElement) emit('select', event.target.value || undefined)
}
</script>

<template>
  <div class="flex items-center gap-2">
    <Label :for="id" class="font-normal text-muted-foreground">{{ label }}</Label>
    <Input :id="id" type="date" class="w-36 bg-card" :model-value="date ?? ''" @change="select" />
  </div>
</template>
