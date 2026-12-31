<script setup lang="ts" generic="Value extends string">
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'

defineProps<{
  label: string
  anyLabel: string
  options: readonly { readonly value: Value; readonly label: string }[]
  selected: Value | undefined
}>()

const emit = defineEmits<{ select: [value: string | undefined] }>()

const ANY = 'any'

function select(value: unknown): void {
  emit('select', value === ANY ? undefined : String(value))
}
</script>

<template>
  <Select :model-value="selected ?? ANY" @update:model-value="select">
    <SelectTrigger class="w-full bg-card sm:w-44" :aria-label="label">
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      <SelectItem :value="ANY">{{ anyLabel }}</SelectItem>
      <SelectItem v-for="option in options" :key="option.value" :value="option.value">
        {{ option.label }}
      </SelectItem>
    </SelectContent>
  </Select>
</template>
