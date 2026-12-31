<script setup lang="ts">
import { useId } from 'vue'

import FieldError from '@/shared/components/field-error.vue'
import { Checkbox } from '@/shared/ui/checkbox'
import { Label } from '@/shared/ui/label'

defineProps<{
  label: string
  options: readonly { readonly value: string; readonly label: string }[]
  error?: string | undefined
}>()
const selected = defineModel<string[]>({ required: true })

const id = useId()

function toggle(value: string): void {
  selected.value = selected.value.includes(value)
    ? selected.value.filter((candidate) => candidate !== value)
    : [...selected.value, value]
}
</script>

<template>
  <fieldset :aria-describedby="error && `${id}-error`">
    <legend class="mb-2 text-sm font-medium">{{ label }}</legend>
    <div class="grid gap-1">
      <Label v-for="option in options" :key="option.value" class="min-h-9 cursor-pointer font-normal">
        <Checkbox
          :model-value="selected.includes(option.value)"
          :aria-invalid="Boolean(error)"
          @update:model-value="toggle(option.value)"
        />
        {{ option.label }}
      </Label>
    </div>
    <FieldError v-if="error" :id="`${id}-error`" :message="error" />
  </fieldset>
</template>
